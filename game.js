/* Ойын: әлем, қозғалыс, диалог, сиқыр кітабы (код редакторы), Баг шайқасы, прогресс */
(function () {
'use strict';
const { ZONES, QUESTS, QUIZ, NEED, runQuest } = Quests;
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TILE = 16, ZW = 13, H = 11, W = ZW * ZONES.length, ROAD = 5;

/* ───── Прогресс (сақтау жабық болса да ойын жүреді) ───── */
const KEY = 'csharp-quest-v1';
const fresh = () => ({ name: '', done: {}, bugs: {}, code: {}, seen: {}, hearts: 3, x: 3, y: ROAD, muted: false, started: false });
let S = fresh();
try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && d.done && d.code && d.bugs) S = Object.assign(fresh(), d); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} if (window.Sync) Sync.push(snapshot); };

/* ───── Дыбыс ───── */
let audio = null;
function beep(notes, type) {
  if (S.muted) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    notes.forEach((f, i) => {
      const o = audio.createOscillator(), g = audio.createGain(), at = audio.currentTime + i * .09;
      o.type = type || 'square'; o.frequency.value = f;
      g.gain.setValueAtTime(.05, at); g.gain.exponentialRampToValueAtTime(.001, at + .12);
      o.connect(g); g.connect(audio.destination); o.start(at); o.stop(at + .13);
    });
  } catch (e) {}
}
const SFX = { talk: [440], ok: [523, 659, 784, 1047], bad: [220, 160], hit: [330, 520], open: [262, 392, 523], zone: [392, 494, 587] };

/* ───── Әлем картасы ───── */
const stations = [], teachers = [], bugs = [], decor = [], solid = new Set(), actors = new Map();
const key = (x, y) => x + ',' + y;
ZONES.forEach((zone, z) => {
  const x0 = z * ZW;
  const list = QUESTS.filter(q => q.zone === z);
  const spots = list.length === 2 ? [[4, 3], [8, 8]] : [[3, 3], [6, 8], [9, 3]];
  list.forEach((quest, i) => {
    const st = { type: 'quest', quest, zone: z, x: x0 + spots[i][0], y: spots[i][1] };
    stations.push(st); actors.set(key(st.x, st.y), st);
    solid.add(key(st.x, st.y - 1));
    actors.set(key(st.x, st.y - 1), st);
  });
  const teacher = { type: 'teacher', zone: z, x: x0 + 1, y: 3 };
  teachers.push(teacher); actors.set(key(teacher.x, teacher.y), teacher);
  const b = { type: 'bug', zone: z, id: zone.id, x: x0 + 10, y: 7 };
  bugs.push(b);
  for (let x = x0; x < x0 + ZW; x++) for (const y of [0, 1, 2, 9, 10]) {
    const r = (x * 37 + y * 91) % 11;
    const near = list.some((q, i) => Math.abs(x - x0 - spots[i][0]) < 2) || x === x0 + 1;
    const edge = y === 0 || y === 10;
    if (edge || (!near && r < (y === 1 ? 6 : 3))) { decor.push({ x, y, z, r }); solid.add(key(x, y)); }
  }
});
const zoneDone = (z) => QUESTS.filter(q => q.zone === z).every(q => S.done[q.id]);
const gateAt = (x, y) => y === ROAD && x % ZW === ZW - 1 && x < W - 1;
function blocked(x, y) {
  if (x < 0 || y < 1 || x >= W || y > 9) return true;
  if (x % ZW === ZW - 1) return !(y === ROAD && x < W - 1 && zoneDone(Math.floor(x / ZW)));
  return x === 0 || solid.has(key(x, y));
}
function actorAt(x, y) {
  const b = bugs.find(b => b.x === x && b.y === y && !S.bugs[b.id]);
  return b || actors.get(key(x, y)) || null;
}
const free = (x, y) => !blocked(x, y) && !actorAt(x, y);

/* ───── Кейіпкер ───── */
const hero = { x: S.x, y: S.y, fx: S.x, fy: S.y, t: 1, flip: false, path: [], goal: null, steps: 0 };
if (!free(hero.x, hero.y)) { hero.x = hero.fx = 3; hero.y = hero.fy = ROAD; }
const held = [];
let mode = 'title', particles = [], lastZone = -1;

function tryStep(dx, dy) {
  if (dx) hero.flip = dx < 0;
  const nx = hero.x + dx, ny = hero.y + dy;
  const a = actorAt(nx, ny);
  if (a) { interact(a); return false; }
  if (gateAt(nx, ny) && blocked(nx, ny)) { gateTalk(Math.floor(nx / ZW)); return false; }
  if (blocked(nx, ny)) return false;
  hero.fx = hero.x; hero.fy = hero.y; hero.x = nx; hero.y = ny; hero.t = 0; hero.steps++;
  return true;
}
function pathTo(tx, ty) {
  const start = key(hero.x, hero.y), prev = new Map([[start, null]]), queue = [[hero.x, hero.y]];
  const target = actorAt(tx, ty) || (gateAt(tx, ty) && blocked(tx, ty));
  while (queue.length) {
    const [x, y] = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      const hit = nx === tx && ny === ty;
      const actorHit = target && target !== true && actorAt(nx, ny) === target;
      if (!(hit && target) && !actorHit && !free(nx, ny)) continue;
      if (prev.has(key(nx, ny))) continue;
      prev.set(key(nx, ny), [x, y, dx, dy]);
      if (hit || actorHit) {
        const path = [];
        let cur = [nx, ny];
        while (prev.get(key(cur[0], cur[1]))) { const p = prev.get(key(cur[0], cur[1])); path.unshift([p[2], p[3]]); cur = [p[0], p[1]]; }
        return path;
      }
      queue.push([nx, ny]);
    }
  }
  return [];
}
function nearby() {
  for (const [dx, dy] of [[0, -1], [1, 0], [-1, 0], [0, 1]]) {
    const a = actorAt(hero.x + dx, hero.y + dy);
    if (a) return a;
  }
  return null;
}
function update(dt) {
  if (hero.t < 1) { hero.t = Math.min(1, hero.t + dt / 140); if (hero.t === 1) { S.x = hero.x; S.y = hero.y; save(); } }
  if (mode !== 'world' || hero.t < 1) return;
  if (held.length) { hero.path = []; const [dx, dy] = held[held.length - 1]; tryStep(dx, dy); }
  else if (hero.path.length) { const [dx, dy] = hero.path.shift(); if (!tryStep(dx, dy)) hero.path = []; }
  const z = Math.floor(hero.x / ZW);
  if (z !== lastZone) { lastZone = z; banner((z + 1) + '. ' + ZONES[z].name + ' — ' + ZONES[z].topic); hud(); beep(SFX.zone, 'triangle'); }
}

/* ───── Әлемді салу ───── */
const canvas = $('#world'), ctx = canvas.getContext('2d');
let scale = 3;
const THEME = [
  ['#69b34c', '#62a846', '#d8bd84'], ['#c9ab72', '#c2a26a', '#e6d2a2'], ['#3f7d3c', '#397236', '#a68a5c'], ['#6fb052', '#68a54c', '#d8bd84'],
  ['#4b4458', '#453e52', '#6d6478'], ['#8cb04a', '#83a644', '#c9a26a'], ['#8d7650', '#85704a', '#d9b860'], ['#35244a', '#302044', '#5a4474']
];
function resize() {
  const w = canvas.parentElement.clientWidth, h = canvas.parentElement.clientHeight;
  scale = Math.max(1, Math.min(h / (H * TILE), w / (9 * TILE)));
  canvas.width = Math.ceil(w / scale); canvas.height = Math.ceil(h / scale);
  ctx.imageSmoothingEnabled = false;
}
function camera() {
  const px = (hero.fx + (hero.x - hero.fx) * hero.t) * TILE;
  const cx = Math.max(0, Math.min(W * TILE - canvas.width, px + 8 - canvas.width / 2));
  return { x: W * TILE < canvas.width ? (W * TILE - canvas.width) / 2 : cx, y: -(canvas.height - H * TILE) / 2 };
}
function mark(x, y, kind, t) {
  const up = Math.floor(t / 350) % 2;
  if (kind === '!') { Art.rect(ctx, x + 5, y - 10 - up, 6, 10, '#2a1d1a'); Art.rect(ctx, x + 7, y - 9 - up, 2, 5, '#ffd54a'); Art.rect(ctx, x + 7, y - 3 - up, 2, 2, '#ffd54a'); }
  else if (kind === '✓') { Art.rect(ctx, x + 4, y - 6, 2, 2, '#4dff9a'); Art.rect(ctx, x + 6, y - 4, 2, 2, '#4dff9a'); Art.rect(ctx, x + 8, y - 6, 2, 2, '#4dff9a'); Art.rect(ctx, x + 10, y - 8, 2, 2, '#4dff9a'); }
  else { Art.rect(ctx, x + 4, y - 11 - up, 8, 11, '#2a1d1a'); [[6,10],[7,10],[8,10],[9,10],[9,9],[9,8],[8,7],[7,6],[7,5],[7,3]].forEach(([a, b]) => Art.rect(ctx, x + a, y - b - up, 1 + (b === 3), 1 + (b === 3), '#fff')); }
}
function draw(t) {
  const cam = camera();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  Art.rect(ctx, 0, 0, canvas.width, canvas.height, '#120e1f');
  ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
  const from = Math.max(0, Math.floor(cam.x / TILE)), to = Math.min(W - 1, Math.ceil((cam.x + canvas.width) / TILE));
  for (let x = from; x <= to; x++) {
    const z = Math.floor(x / ZW), th = THEME[z];
    for (let y = 0; y < H; y++) {
      Art.rect(ctx, x * TILE, y * TILE, TILE, TILE, y === ROAD ? th[2] : th[(x + y) % 2]);
      const n = (x * 53 + y * 29) % 17;
      if (n < 3) Art.rect(ctx, x * TILE + 3 + n * 4, y * TILE + 4 + n * 3, 2, 2, y === ROAD ? th[1] : th[2]);
    }
  }
  for (const d of decor) {
    if (d.x < from - 1 || d.x > to + 1) continue;
    const px = d.x * TILE, py = d.y * TILE;
    if (d.z === 4) Art.rock(ctx, px, py, '#6d6f82');
    else if (d.z === 7) { Art.rect(ctx, px + 2, py + 4, 12, 12, '#5a4474'); Art.rect(ctx, px + 2, py + 1, 3, 3, '#5a4474'); Art.rect(ctx, px + 11, py + 1, 3, 3, '#5a4474'); if (d.r < 3) Art.rect(ctx, px + 7, py + 7, 2, 3, '#ffd54a'); }
    else if ((d.z === 0 || d.z === 1) && d.y === 1 && d.r < 2) Art.house(ctx, px, py);
    else if (d.z === 6) { if (d.r % 3 === 0) Art.chest(ctx, px, py, d.r > 5); else Art.rock(ctx, px, py, '#a8925a'); }
    else if (d.z === 3 && d.r < 4) { Art.rect(ctx, px, py, 16, 16, '#2f7fd0'); Art.rect(ctx, px + 3 + Math.floor(t / 600 + d.x) % 4, py + 8, 6, 1, '#a8d8ff'); }
    else if (d.z === 5 && d.r < 5) { for (let i = 0; i < 4; i++) Art.rect(ctx, px + 2 + i * 4, py + 4 + (i % 2) * 2, 2, 10, '#e6c83a'); }
    else Art.tree(ctx, px, py, 1, d.z === 2 ? '#23592c' : '#2e7d3a');
  }
  /* аймақ шекаралары мен қақпалар */
  for (let z = 0; z < ZONES.length; z++) {
    const x = (z * ZW + ZW - 1) * TILE;
    if (x < cam.x - TILE || x > cam.x + canvas.width) continue;
    for (let y = 0; y < H; y++) {
      if (y === ROAD && z < ZONES.length - 1) continue;
      Art.rect(ctx, x + 1, y * TILE, 14, TILE, '#585b70'); Art.rect(ctx, x + 3, y * TILE + 2, 6, 4, '#7a7f93'); Art.rect(ctx, x + 7, y * TILE + 9, 6, 4, '#7a7f93');
    }
    if (z < ZONES.length - 1 && !zoneDone(z)) {
      Art.rect(ctx, x, ROAD * TILE, 16, 16, '#8a5226');
      for (let i = 2; i < 16; i += 4) Art.rect(ctx, x + i, ROAD * TILE, 1, 16, '#4a2c14');
      Art.rect(ctx, x + 5, ROAD * TILE + 6, 6, 5, '#ffd54a'); Art.rect(ctx, x + 6, ROAD * TILE + 3, 4, 3, '#c9a22e');
    }
  }
  for (const st of stations) {
    const done = !!S.done[st.quest.id], px = st.x * TILE, py = st.y * TILE;
    Art.prop(ctx, st.quest.id, px, py - TILE, done, t);
    Art.person(ctx, px + 2, py - 1, ZONES[(st.zone + 3) % ZONES.length].id, 0, st.x * TILE > hero.x * TILE);
    mark(px, py - TILE, done ? '✓' : '!', t);
  }
  for (const tc of teachers) {
    Art.person(ctx, tc.x * TILE + 2, tc.y * TILE - 1, ZONES[tc.zone].id);
    Art.rect(ctx, tc.x * TILE + 3, tc.y * TILE - 3, 10, 3, '#ffd54a');
    if (!S.seen[tc.zone]) mark(tc.x * TILE, tc.y * TILE - 4, '?', t);
  }
  for (const b of bugs) if (!S.bugs[b.id]) Art.bug(ctx, b.x * TILE + 1, b.y * TILE + 2 + Math.floor(t / 300 + b.zone) % 2);
  const hx = (hero.fx + (hero.x - hero.fx) * hero.t) * TILE, hy = (hero.fy + (hero.y - hero.fy) * hero.t) * TILE;
  ctx.globalAlpha = .25; Art.rect(ctx, hx + 3, hy + 13, 10, 3, '#000'); ctx.globalAlpha = 1;
  Art.person(ctx, hx + 2, hy - 1, 'hero', hero.t < 1 ? 1 + (hero.steps % 2) : 0, hero.flip);
  particles = particles.filter(p => p.life > 0);
  for (const p of particles) { p.x += p.vx; p.y += p.vy; p.vy += .03; p.life--; Art.rect(ctx, p.x, p.y, 2, 2, p.color); }
}
function celebrate(x, y) {
  for (let i = 0; i < 50; i++) particles.push({ x: x * TILE + 8, y: y * TILE, vx: (Math.random() - .5) * 2.4, vy: -Math.random() * 1.8, life: 40 + Math.random() * 30, color: ['#ffd54a', '#4dff9a', '#58d8ff', '#ff6aa8'][i % 4] });
}

let last = 0, sceneState = null;
function loop(t) {
  const dt = Math.min(50, t - last); last = t;
  update(dt);
  draw(t);
  if (sceneState) sceneState.draw(t);
  const a = mode === 'world' && nearby();
  const p = $('#prompt');
  p.hidden = !a;
  if (a) p.textContent = 'E / ✦ — ' + (a.type === 'bug' ? 'Багпен шайқасу' : a.type === 'teacher' ? ZONES[a.zone].teacher + ': сабақ тыңдау' : a.quest.who + ': ' + a.quest.name);
  requestAnimationFrame(loop);
}

/* ───── HUD ───── */
const xp = () => Object.values(S.done).reduce((a, d) => a + d.xp, 0) + Object.keys(S.bugs).length * 30;
const RANKS = ['Шәкірт', 'Кодшы', 'Шебер', 'Сиқыршы', 'Дана', 'C# батыры'];
const level = () => 1 + Math.floor(xp() / 300);
/* Мұғалімнің тақтасына жіберілетін қысқаша мәлімет */
function snapshot() {
  if (!S.started) return null;
  const next = stations.find(s => !S.done[s.quest.id]);
  const stars = QUESTS.reduce((a, q) => a + (S.done[q.id] ? (S.done[q.id].xp === 100 ? 3 : S.done[q.id].xp === 70 ? 2 : 1) : 0), 0);
  return {
    n: S.name || 'Батыр', lv: level(), rk: RANKS[Math.min(level() - 1, RANKS.length - 1)], xp: xp(),
    q: QUESTS.filter(q => S.done[q.id]).length, qt: QUESTS.length, bg: Object.keys(S.bugs).length, bt: bugs.length,
    st: stars, stt: QUESTS.length * 3, hp: S.hearts, z: ZONES[Math.floor(hero.x / ZW)].name, cur: next ? next.quest.name : 'Бәрі орындалды'
  };
}
function hud() {
  $('#who').textContent = S.name || 'Батыр';
  $('#rank').textContent = 'Деңгей ' + level() + ' · ' + RANKS[Math.min(level() - 1, RANKS.length - 1)];
  $('#xpbar').style.width = (xp() % 300) / 3 + '%';
  $('#hearts').textContent = '♥'.repeat(S.hearts) + '♡'.repeat(3 - S.hearts);
  $('#hearts').setAttribute('aria-label', 'Өмір: ' + S.hearts);
  const n = QUESTS.filter(q => S.done[q.id]).length;
  const next = stations.find(s => !S.done[s.quest.id]);
  const z = Math.floor(hero.x / ZW);
  $('#tracker').innerHTML = next
    ? `<b>Квест ${n}/${QUESTS.length}</b> ${next.zone < z ? '← ' : next.zone > z ? '→ ' : ''}${esc(next.quest.name)} <small>${ZONES[next.zone].name}</small>`
    : `<b>Барлық квест орындалды!</b> ${n}/${QUESTS.length}`;
  $('#mute').textContent = S.muted ? '🔇' : '🔊';
}
let bannerTimer = 0;
function banner(textValue) {
  const el = $('#banner');
  el.textContent = textValue; el.hidden = false;
  clearTimeout(bannerTimer); bannerTimer = setTimeout(() => { el.hidden = true; }, 2200);
}

/* ───── Терезелер ───── */
const modal = $('#modal');
function openModal(kind, html) {
  mode = kind; held.length = 0; hero.path = []; sceneState = null;
  modal.className = kind; modal.innerHTML = html; modal.hidden = false;
  modal.scrollTop = 0;
}
function closeModal() {
  mode = 'world'; sceneState = null; modal.hidden = true; modal.innerHTML = ''; held.length = 0;
  hud(); canvas.focus();
}
function dialog(who, pages, buttons) {
  let i = 0;
  const show = () => {
    const lastPage = i === pages.length - 1;
    openModal('dialog', `<div class="box"><div class="speaker">${esc(who)}</div><div class="say">${pages[i]}</div><div class="row">${
      lastPage ? buttons.map((b, k) => `<button class="${k ? '' : 'primary'}" data-k="${k}">${b[0]}</button>`).join('') : '<button class="primary" data-k="next">Әрі қарай ▶</button>'}</div></div>`);
    modal.querySelectorAll('[data-k]').forEach(btn => btn.onclick = () => {
      beep(SFX.talk);
      if (btn.dataset.k === 'next') { i++; show(); } else { closeModal(); const f = buttons[Number(btn.dataset.k)][1]; if (f) f(); }
    });
    modal.querySelector('button.primary').focus();
  };
  beep(SFX.talk);
  show();
}
function lessonHtml(z) {
  const zone = ZONES[z];
  return zone.lesson.map(p => `<p>${esc(p)}</p>`).join('') + `<pre>${highlight(zone.example)}</pre>`;
}
function interact(a) {
  hero.path = [];
  if (a.type === 'bug') return battle(a);
  if (a.type === 'teacher') {
    const zone = ZONES[a.zone];
    S.seen[a.zone] = true; save();
    return dialog(zone.teacher, [esc(zone.intro), ...zone.lesson.map(p => `<p>${esc(p)}</p>`), `<p>Мысал:</p><pre>${highlight(zone.example)}</pre>`], [['Түсіндім!']]);
  }
  const q = a.quest, done = S.done[q.id];
  dialog(q.who, [done ? 'Рақмет, батыр! Сенің сиқырың әлі жұмыс істеп тұр. Қайталап көргің келе ме?' : esc(q.story)],
    [[done ? 'Қайта орындау' : 'Квестті бастау', () => spellbook(a)], ['Кейін']]);
}
function gateTalk(z) {
  const left = QUESTS.filter(q => q.zone === z && !S.done[q.id]).map(q => q.name);
  dialog('Құлыптаулы қақпа', ['Қақпа ашылуы үшін осы аймақтағы квесттерді орында: <b>' + left.map(esc).join(', ') + '</b>.'], [['Жарайды']]);
}

/* ───── Код бояу ───── */
function highlight(src) {
  const re = /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|(\$?"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|\b(int|double|bool|string|char|void|var|if|else|for|while|do|foreach|in|break|continue|return|true|false|new|switch|case|default|static|class|using|const)\b|\b(\d+(?:\.\d+)?)\b|\b([A-Za-z_]\w*)(?=\s*\()/g;
  let out = '', from = 0, m;
  while ((m = re.exec(src))) {
    const cls = m[1] ? 'cm' : m[2] ? 'st' : m[3] ? 'kw' : m[4] ? 'nu' : 'fn';
    out += esc(src.slice(from, m.index)) + `<span class="${cls}">${esc(m[0])}</span>`;
    from = re.lastIndex;
  }
  return out + esc(src.slice(from));
}

/* ───── Сиқыр кітабы: квест + редактор + көрініс ───── */
function spellbook(station) {
  const q = station.quest, id = q.id;
  let helped = 0, fails = 0, anim = null, errLine = 0, onLine = 0;
  openModal('book', `
    <div class="bookhead"><div><small>${esc(ZONES[q.zone].name)} · ${esc(ZONES[q.zone].topic)}</small><h2>${esc(q.name)}</h2></div><button id="leave">✕ Әлемге оралу</button></div>
    <div class="spread">
      <div class="page">
        <canvas id="scene" width="400" height="220" role="img" aria-label="Квест көрінісі"></canvas>
        <div class="trial" id="trial"></div>
        <div id="result" aria-live="polite"></div>
        <pre class="console" id="console" hidden></pre>
        <div class="card"><b>Тапсырма</b><p>${esc(q.task)}</p>${q.need ? `<p class="dim">Міндетті: ${q.need.map(n => esc(NEED[n])).join(', ')}.</p>` : ''}
          <ul class="cmds">${q.cmds.map(c => `<li><code>${esc(c[0])}</code> — ${esc(c[1])}</li>`).join('')}</ul></div>
        <details class="card"><summary>Сабақ: ${esc(ZONES[q.zone].topic)}</summary>${lessonHtml(q.zone)}</details>
      </div>
      <div class="page">
        <div class="editor"><div class="gutter" id="gutter" aria-hidden="true"></div><div class="area"><pre id="paint" aria-hidden="true"></pre>
          <textarea id="code" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" aria-label="C# коды"></textarea></div></div>
        <div class="row keys">${['{ }', '( )', ';', '"', '++', '=', '<', '>', '!', '&&', '+', '%', '.', '[ ]'].map(k => `<button data-key="${esc(k)}">${esc(k)}</button>`).join('')}</div>
        <div class="row"><button class="primary" id="cast">▶ Сиқырды орындау</button><button id="hint">Көмек</button><button id="answer" hidden>Шешімі</button><button id="reset">Басынан</button></div>
      </div>
    </div>`);
  const code = $('#code'), paint = $('#paint'), gutter = $('#gutter'), result = $('#result'), consoleEl = $('#console'), trial = $('#trial');
  const sc = $('#scene').getContext('2d');
  sc.setTransform(2, 0, 0, 2, 0, 0);
  const preview = () => { const w = JSON.parse(JSON.stringify(q.scenarios[0])); if (id === 'banner' && S.name) w.name = S.name; return w; };
  let view = { world: preview(), out: '', hit: false };
  sceneState = { draw: (t) => Art.scene(sc, q, view.world, { t, out: view.out, hit: view.hit }) };

  code.value = typeof S.code[id] === 'string' ? S.code[id] : q.starter;
  const sync = () => { paint.scrollTop = code.scrollTop; paint.scrollLeft = code.scrollLeft; gutter.scrollTop = code.scrollTop; };
  function drawGutter() {
    gutter.innerHTML = code.value.split('\n').map((_, i) => `<div class="${errLine === i + 1 ? 'err' : onLine === i + 1 ? 'on' : ''}">${i + 1}</div>`).join('');
    gutter.scrollTop = code.scrollTop;
  }
  function redraw() { paint.innerHTML = highlight(code.value) + '\n\n\n'; drawGutter(); sync(); }
  const stopAnim = () => { if (anim) clearTimeout(anim.id); anim = null; $('#cast').textContent = '▶ Сиқырды орындау'; };
  code.addEventListener('scroll', sync);
  code.addEventListener('input', () => { stopAnim(); errLine = onLine = 0; S.code[id] = code.value; save(); redraw(); });
  function insert(str, back) {
    code.focus();
    code.setRangeText(str, code.selectionStart, code.selectionEnd, 'end');
    if (back) code.selectionStart = code.selectionEnd = code.selectionEnd - back;
    code.dispatchEvent(new Event('input'));
  }
  code.addEventListener('keydown', (e) => {
    if (e.isComposing) return;
    const a = code.selectionStart, before = code.value.slice(0, a), line = before.slice(before.lastIndexOf('\n') + 1);
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); cast(); }
    else if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); insert('    '); }
    else if (e.key === 'Escape') { e.stopPropagation(); code.blur(); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      const pad = /^[ \t]*/.exec(line)[0], open = before.trimEnd().endsWith('{');
      if (open && code.value[a] === '}') insert('\n' + pad + '    \n' + pad, pad.length + 1);
      else insert('\n' + pad + (open ? '    ' : ''));
    } else if (e.key === '}' && /^ {4,}$/.test(line) && a === code.selectionEnd) { e.preventDefault(); code.selectionStart = a - 4; insert('}'); }
  });
  modal.querySelectorAll('[data-key]').forEach(b => b.onclick = () => {
    const k = b.dataset.key;
    if (k === '{ }') insert('{  }', 2); else if (k === '( )') insert('()', 1); else if (k === '[ ]') insert('[]', 1); else insert(k);
  });

  function note(kind, title, body, extra) {
    result.innerHTML = `<div class="msg ${kind}"><b>${esc(title)}</b>${body ? `<p>${esc(body)}</p>` : ''}${extra || ''}</div>`;
    result.scrollIntoView({ block: 'nearest' });
  }
  function finish(res) {
    stopAnim();
    onLine = 0; errLine = res.line || 0; drawGutter();
    if (!res.ok) {
      beep(SFX.bad, 'sawtooth');
      if (++fails >= 3) $('#answer').hidden = false;
      return note('bad', res.title, res.message);
    }
    const reward = helped === 2 ? 40 : helped === 1 ? 70 : 100, old = S.done[id], zoneWas = zoneDone(q.zone), lv = level();
    if (!old || old.xp < reward) S.done[id] = { xp: reward };
    save(); hud(); beep(SFX.ok, 'triangle');
    const stars = helped === 2 ? 1 : helped === 1 ? 2 : 3;
    const extra = [];
    if (!old) extra.push('+' + reward + ' XP');
    if (level() > lv) extra.push('Жаңа деңгей: ' + level() + '!');
    if (!zoneWas && zoneDone(q.zone) && q.zone < ZONES.length - 1) extra.push('Қақпа ашылды!');
    note('ok', 'Квест орындалды! ' + '★'.repeat(stars) + '☆'.repeat(3 - stars), [res.message, ...extra].filter(Boolean).join(' '),
      '<div class="row"><button class="primary" id="back">Әлемге оралу ▶</button></div>');
    $('#back').onclick = leave;
    station.fresh = !old;
  }
  function cast() {
    if (anim) { const r = anim.res; stopAnim(); const lastRun = r.runs[r.runs.length - 1]; view = { world: lastRun.world, out: lastRun.output, hit: false }; consoleEl.textContent = lastRun.output; consoleEl.hidden = !lastRun.output; return finish(r); }
    const res = runQuest(q, code.value, S.name);
    errLine = onLine = 0; drawGutter(); result.innerHTML = '';
    const frames = [];
    res.runs.forEach((run, i) => {
      const label = res.runs.length > 1 || q.scenarios.length > 1 ? 'Сынақ ' + (i + 1) + ' / ' + q.scenarios.length : '';
      let out = '', world = run.start;
      frames.push({ world, out, label, wait: 500 });
      for (const ev of run.events) {
        if (ev.type === 'out') out += ev.text; else world = ev.state;
        frames.push({ world, out, label, line: ev.line, hit: ev.name === 'Attack', wait: run.events.length > 20 ? 90 : 380 });
        if (ev.name === 'Attack') frames.push({ world, out, label, line: ev.line, wait: 100 });
      }
      frames.push({ world: run.world, out, label, wait: 800 });
    });
    if (!frames.length) return finish(res);
    let i = 0;
    $('#cast').textContent = '⏩ Өткізіп жіберу';
    (function step() {
      const f = frames[i++];
      if (!f) return finish(res);
      view = { world: f.world, out: f.out, hit: f.hit };
      trial.textContent = f.label;
      consoleEl.textContent = f.out; consoleEl.hidden = !f.out; consoleEl.scrollTop = consoleEl.scrollHeight;
      if (onLine !== (f.line || 0)) { onLine = f.line || 0; drawGutter(); }
      if (f.hit) beep(SFX.hit);
      anim = { id: setTimeout(step, f.wait), res };
    })();
  }
  function leave() {
    stopAnim();
    closeModal();
    if (station.fresh) {
      station.fresh = false;
      celebrate(station.x, station.y - 1); beep(SFX.open, 'triangle');
      if (QUESTS.every(x => S.done[x.id])) setTimeout(victory, 1200);
      else if (zoneDone(q.zone) && q.zone < ZONES.length - 1) banner('Қақпа ашылды! Келесі: ' + ZONES[q.zone + 1].name);
    }
  }
  $('#cast').onclick = cast;
  $('#leave').onclick = leave;
  $('#hint').onclick = () => { helped = Math.max(helped, 1); $('#answer').hidden = false; note('', 'Көмек', q.hint); };
  $('#answer').onclick = () => { helped = 2; note('', 'Бір шешімі', 'Түсініп алып, өзің теріп көр.', `<pre>${highlight(q.solution)}</pre>`); };
  $('#reset').onclick = () => { stopAnim(); delete S.code[id]; save(); code.value = q.starter; errLine = onLine = 0; result.innerHTML = ''; trial.textContent = ''; consoleEl.hidden = true; view = { world: preview(), out: '', hit: false }; redraw(); };
  modal.leave = leave;
  redraw();
}

/* ───── Баг шайқасы: код не шығарады? ───── */
function battle(b) {
  const list = QUIZ[b.zone];
  let i = 0, hp = list.length;
  function ask() {
    const item = list[i % list.length];
    const options = [item.answer, ...item.wrong].map(v => [Math.random(), v]).sort((a, c) => a[0] - c[0]).map(a => a[1]);
    openModal('battle', `
      <div class="box">
        <div class="speaker">Баг құрты <span class="bar" aria-label="Багтың жаны">${'■'.repeat(hp)}${'□'.repeat(list.length - hp)}</span> <span class="lives">${'♥'.repeat(S.hearts)}${'♡'.repeat(3 - S.hearts)}</span></div>
        <p>Бұл код консольге не шығарады?</p>
        <pre>${highlight(item.code)}</pre>
        <div class="options">${options.map((o, k) => `<button data-k="${k}">${esc(o)}</button>`).join('')}</div>
        <div id="verdict" aria-live="polite"></div>
        <div class="row"><button id="flee">Қашу</button></div>
      </div>`);
    $('#flee').onclick = closeModal;
    modal.querySelectorAll('.options button').forEach(btn => btn.onclick = () => {
      const right = options[Number(btn.dataset.k)] === item.answer;
      modal.querySelectorAll('.options button').forEach(x => { x.disabled = true; if (options[Number(x.dataset.k)] === item.answer) x.classList.add('right'); });
      if (right) { hp--; beep(SFX.hit); } else { btn.classList.add('wrong'); S.hearts--; beep(SFX.bad, 'sawtooth'); save(); hud(); }
      i++;
      let msg = right ? 'Дәл тидің!' : 'Қате. Дұрыс жауап: ' + item.answer, next = 'Келесі сұрақ ▶', action = ask;
      if (hp === 0) { S.bugs[b.id] = true; save(); hud(); msg = 'Баг жойылды! +30 XP'; next = 'Жеңіс ▶'; action = () => { closeModal(); celebrate(b.x, b.y); beep(SFX.ok, 'triangle'); }; }
      else if (S.hearts <= 0) {
        msg = 'Өмірің таусылды. Ауылға қайтасың, орындаған квесттерің сақталады.'; next = 'Қайта тірілу ▶';
        S.hearts = 3; hero.x = hero.fx = 3; hero.y = hero.fy = ROAD; S.x = 3; S.y = ROAD; save(); action = closeModal;
      }
      $('#verdict').innerHTML = `<p class="${right ? 'good' : 'oops'}">${esc(msg)}</p><button class="primary" id="go">${next}</button>`;
      $('#flee').hidden = true;
      $('#go').onclick = action; $('#go').focus();
    });
  }
  beep(SFX.bad, 'square');
  ask();
}

/* ───── Кітапхана, бастапқы және соңғы экран ───── */
/* ───── Қатысушылар: кім қай деңгейде ───── */
function roster() {
  const ONLINE = 45000;
  openModal('book', `
    <div class="bookhead"><h2>Қатысушылар</h2><button id="leave">✕ Жабу</button></div>
    <div class="board" id="board"><div class="card dim">Жүктелуде…</div></div>`);
  $('#leave').onclick = closeModal;
  modal.leave = closeModal;
  const ago = (t) => { const s = Math.max(0, Math.round((Date.now() - t) / 1000)); return s < 45 ? 'қазір' : s < 3600 ? Math.round(s / 60) + ' мин бұрын' : s < 86400 ? Math.round(s / 3600) + ' сағ бұрын' : Math.round(s / 86400) + ' күн бұрын'; };
  let alive = true;
  const draw = (list, failed) => {
    const box = $('#board'); if (!alive || !box) return;
    if (failed) { box.innerHTML = '<div class="card">Тізімді алу мүмкін болмады. Интернетті тексеріп, қайта ашыңыз.</div>'; return; }
    list.sort((a, b) => (b.xp || 0) - (a.xp || 0));
    const now = Date.now(), on = list.filter(p => now - (p.t || 0) < ONLINE).length;
    box.innerHTML = `<p class="dim">Барлығы: <b>${list.length}</b> · Қазір онлайн: <b>${on}</b></p>
      <div class="scroll"><table><thead><tr><th>#</th><th>Аты</th><th>Деңгей</th><th class="num">XP</th><th>Квест</th><th>Қайда</th><th>Соңғы әрекет</th></tr></thead><tbody>
      ${list.map((p, i) => `<tr class="${p.id === Sync.pid ? 'me' : ''}"><td class="dim">${i + 1}</td>
        <td class="name"><span class="dot ${now - (p.t || 0) < ONLINE ? 'on' : ''}"></span>${esc(p.n)}${p.id === Sync.pid ? ' <small class="dim">(сен)</small>' : ''}</td>
        <td><span class="lvl">${esc(p.lv || 1)}</span> <span class="dim">${esc(p.rk)}</span></td>
        <td class="num">${esc(p.xp || 0)}</td>
        <td><span class="bar"><i style="width:${p.qt ? Math.round(100 * (p.q || 0) / p.qt) : 0}%"></i></span>${esc(p.q || 0)}/${esc(p.qt || 0)}</td>
        <td>${esc(p.z)}</td><td class="dim">${p.t ? ago(p.t) : '—'}</td></tr>`).join('')}
      </tbody></table></div>`;
  };
  if (!window.Sync || !Sync.enabled) { $('#board').innerHTML = '<div class="card">Қатысушылар тізімі қосылмаған (config.js ішінде dbUrl жоқ).</div>'; return; }
  const load = async () => { try { draw(await Sync.list()); } catch (e) { draw(null, true); } };
  Sync.now().then(load, load);
  const timer = setInterval(() => { if (mode === 'book' && $('#board')) load(); else { alive = false; clearInterval(timer); } }, 5000);
}
function grimoire() {
  const reached = Math.max(Math.floor(hero.x / ZW), ...QUESTS.filter(q => S.done[q.id]).map(q => q.zone), 0);
  openModal('book', `
    <div class="bookhead"><h2>Сиқыр кітабы</h2><button id="leave">✕ Жабу</button></div>
    ${ZONES.map((z, i) => i <= reached ? `<details class="card" ${i === Math.floor(hero.x / ZW) ? 'open' : ''}><summary>${i + 1}. ${esc(z.topic)} (${esc(z.name)})</summary>${lessonHtml(i)}</details>` : `<div class="card dim">${i + 1}. ??? — әлі ашылмаған</div>`).join('')}
    <div class="row"><button id="wipe">Ойынды басынан бастау</button></div>`);
  $('#leave').onclick = closeModal;
  modal.leave = closeModal;
  let armed = false;
  $('#wipe').onclick = (e) => {
    if (!armed) { armed = true; e.target.textContent = 'Барлық прогресс өшеді. Растау үшін тағы басыңыз'; return; }
    const muted = S.muted;
    S = fresh(); S.muted = muted; save();
    hero.x = hero.fx = 3; hero.y = hero.fy = ROAD; lastZone = -1;
    title();
  };
}
function title() {
  openModal('title', `
    <div class="box">
      <h1><b>C#</b> КВЕСТ</h1>
      <p>Баг вирусы патшалықтың кодын бүлдірді. 8 аймақты аралап, ${QUESTS.length} квест орында. Қаруың — C# коды.</p>
      <label for="name">Батырдың аты</label>
      <input id="name" maxlength="12" value="${esc(S.name)}" placeholder="Атыңды жаз" autocomplete="off">
      <div class="row"><button class="primary" id="start">${S.started ? 'Жалғастыру ▶' : 'Ойынды бастау ▶'}</button></div>
      <p class="dim">Жүру: WASD / бағдар пернелері, тышқанмен немесе саусақпен басу. Сөйлесу: E.</p>
    </div>`);
  const start = () => {
    S.name = $('#name').value.trim().slice(0, 12) || 'Батыр';
    const first = !S.started;
    S.started = true; save(); closeModal(); lastZone = -1; beep(SFX.open, 'triangle');
    if (first) dialog('Ақсақал', [esc(S.name) + ', келгенің қандай жақсы болды! ' + esc(ZONES[0].intro), 'Басында сары <b>!</b> тұрған адамдардың тапсырмасы бар. Сары жолақты ұстаздан сабақ тыңда. Жасыл құрттар — Багтың қызметшілері.'], [['Кеттік!']]);
  };
  $('#start').onclick = start;
  $('#name').onkeydown = (e) => { if (e.key === 'Enter') start(); };
}
function victory() {
  const stars = QUESTS.reduce((a, q) => a + (S.done[q.id] ? (S.done[q.id].xp === 100 ? 3 : S.done[q.id].xp === 70 ? 2 : 1) : 0), 0);
  openModal('title', `
    <div class="box">
      <h1>ЖЕҢІС!</h1>
      <p>${esc(S.name)}, сен Баг патшасын жеңіп, патшалықты құтқардың!</p>
      <p>★ ${stars} / ${QUESTS.length * 3} · ${xp()} XP · жойылған Баг: ${Object.keys(S.bugs).length} / ${bugs.length}</p>
      <p class="dim">Сен команда, айнымалы, if, for, while, кірістірілген цикл, массив және әдісті меңгердің. ${stars < QUESTS.length * 3 ? 'Квесттерді көмексіз қайта өтіп, барлық жұлдызды жина.' : 'Барлық жұлдыз сенікі!'}</p>
      <div class="row"><button class="primary" id="leave">Әлемге оралу</button></div>
    </div>`);
  $('#leave').onclick = closeModal;
  beep([523, 659, 784, 659, 784, 1047], 'triangle');
}

/* ───── Басқару ───── */
const DIRS = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && mode !== 'world' && mode !== 'title') { if ((mode === 'book') && modal.leave) modal.leave(); else closeModal(); return; }
  if (mode !== 'world') return;
  if (DIRS[e.code]) { e.preventDefault(); if (!e.repeat) { const d = DIRS[e.code]; held.push(d); if (hero.t === 1) { hero.path = []; tryStep(d[0], d[1]); } else hero.path = [d]; } }
  else if (['KeyE', 'Space', 'Enter'].includes(e.code)) { if (e.target.tagName === 'BUTTON') return; e.preventDefault(); const a = nearby(); if (a) interact(a); }
});
window.addEventListener('keyup', (e) => { const d = DIRS[e.code]; if (d) for (let i = held.length - 1; i >= 0; i--) if (held[i] === d || (held[i][0] === d[0] && held[i][1] === d[1])) held.splice(i, 1); });
window.addEventListener('blur', () => { held.length = 0; });
canvas.addEventListener('pointerdown', (e) => {
  if (mode !== 'world') return;
  const r = canvas.getBoundingClientRect(), cam = camera();
  const x = Math.floor(((e.clientX - r.left) / r.width * canvas.width + cam.x) / TILE);
  const y = Math.floor(((e.clientY - r.top) / r.height * canvas.height + cam.y) / TILE);
  const a = actorAt(x, y);
  if (a && Math.abs(x - hero.x) + Math.abs(y - hero.y) === 1) return interact(a);
  hero.path = pathTo(x, y);
});
document.querySelectorAll('[data-dir]').forEach(btn => {
  const [dx, dy] = btn.dataset.dir.split(',').map(Number), d = [dx, dy];
  const release = () => { const i = held.indexOf(d); if (i >= 0) held.splice(i, 1); };
  btn.addEventListener('pointerdown', (e) => { e.preventDefault(); if (mode === 'world') { held.push(d); if (hero.t === 1) tryStep(dx, dy); } });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(n => btn.addEventListener(n, release));
  btn.addEventListener('contextmenu', (e) => e.preventDefault());
});
$('#action').onclick = () => { if (mode === 'world') { const a = nearby(); if (a) interact(a); } };
$('#grimoire').onclick = () => { if (mode === 'world') grimoire(); };
$('#players').onclick = () => { if (mode === 'world') roster(); };
$('#mute').onclick = () => { S.muted = !S.muted; save(); hud(); };
window.addEventListener('resize', resize);

resize(); hud(); title();
requestAnimationFrame(loop);
window.Game = { hero, blocked, stations };
})();
