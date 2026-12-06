/* Мұғалім беті: барлық ойыншының деңгейі мен прогресін нақты уақытта көрсетеді. */
(function () {
'use strict';
const C = window.QUEST_CONFIG || {};
const base = String(C.dbUrl || '').replace(/\/+$/, '');
const root = document.getElementById('app');
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ONLINE = 45000;
let sortBy = 'xp', timer = 0, err = '';
let players = [];

function ago(ms) {
  const s = Math.max(0, Math.round((Date.now() - ms) / 1000));
  if (s < 45) return 'қазір';
  if (s < 3600) return Math.round(s / 60) + ' мин бұрын';
  if (s < 86400) return Math.round(s / 3600) + ' сағ бұрын';
  return Math.round(s / 86400) + ' күн бұрын';
}

async function load() {
  try {
    const r = await fetch(base + '/players.json', { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const d = (await r.json()) || {};
    players = Object.keys(d).map(id => Object.assign({ id }, d[id])).filter(p => p && typeof p === 'object');
    err = '';
  } catch (e) {
    err = 'Деректі алу мүмкін болмады (' + e.message + '). Интернетті және config.js ішіндегі dbUrl-ды тексеріңіз.';
  }
  draw();
}

function draw() {
  const now = Date.now();
  const cmp = {
    xp: (a, b) => (b.xp || 0) - (a.xp || 0),
    name: (a, b) => String(a.n).localeCompare(String(b.n), 'kk'),
    seen: (a, b) => (b.t || 0) - (a.t || 0)
  }[sortBy];
  const list = players.slice().sort(cmp);
  const online = list.filter(p => now - (p.t || 0) < ONLINE).length;
  const byLevel = {};
  list.forEach(p => { byLevel[p.lv || 1] = (byLevel[p.lv || 1] || 0) + 1; });
  const finished = list.filter(p => p.q && p.q === p.qt).length;
  root.innerHTML = `
  <div class="wrap">
    <header>
      <div><h1>C# КВЕСТ · Мұғалім беті</h1><div class="sub">Әр 5 секунд сайын жаңарады</div></div>
      <div><button id="refresh">⟳ Жаңарту</button></div>
    </header>
    ${err ? `<div class="msg">${esc(err)}</div>` : ''}
    <div class="chips">
      <div class="chip">Ойыншы<b>${list.length}</b></div>
      <div class="chip">Қазір онлайн<b>${online}</b></div>
      <div class="chip">Ойынды бітірген<b>${finished}</b></div>
      ${Object.keys(byLevel).sort((a, b) => a - b).map(l => `<div class="chip lv">Деңгей ${l}<b>${byLevel[l]}</b></div>`).join('')}
    </div>
    <div class="scroll"><table>
      <thead><tr>
        <th>#</th>
        <th><a href="#" data-s="name" style="color:inherit">Аты</a></th>
        <th><a href="#" data-s="xp" style="color:inherit">Деңгей ▾</a></th>
        <th class="num">XP</th><th>Квест</th><th>Қазір қайда</th><th>Келесі тапсырма</th>
        <th class="num">Баг</th><th class="num">★</th><th class="num">♥</th>
        <th><a href="#" data-s="seen" style="color:inherit">Соңғы әрекет</a></th><th></th>
      </tr></thead>
      <tbody>${list.length ? list.map((p, i) => {
        const on = now - (p.t || 0) < ONLINE, pct = p.qt ? Math.round(100 * (p.q || 0) / p.qt) : 0;
        return `<tr>
          <td class="dim">${i + 1}</td>
          <td class="name"><span class="dot ${on ? 'on' : ''}"></span>${esc(p.n)}</td>
          <td><span class="lvl">${esc(p.lv || 1)}</span> <span class="dim">${esc(p.rk)}</span></td>
          <td class="num">${esc(p.xp || 0)}</td>
          <td><span class="bar"><i style="width:${pct}%"></i></span>${esc(p.q || 0)}/${esc(p.qt || 0)}</td>
          <td>${esc(p.z)}</td>
          <td class="${p.q && p.q === p.qt ? 'done' : 'dim'}">${esc(p.cur)}</td>
          <td class="num">${esc(p.bg || 0)}/${esc(p.bt || 0)}</td>
          <td class="num">${esc(p.st || 0)}/${esc(p.stt || 0)}</td>
          <td class="num">${esc(p.hp == null ? '' : p.hp)}</td>
          <td class="dim">${p.t ? ago(p.t) : '—'}</td>
          <td><button class="x" data-del="${esc(p.id)}" title="Тізімнен өшіру">✕</button></td>
        </tr>`;
      }).join('') : '<tr><td colspan="12" class="empty">Әзірге ешкім ойын бастаған жоқ</td></tr>'}</tbody>
    </table></div>
  </div>`;
  root.querySelector('#refresh').onclick = load;
  root.querySelectorAll('[data-s]').forEach(a => a.onclick = (e) => { e.preventDefault(); sortBy = a.dataset.s; draw(); });
  root.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
    const p = players.find(x => x.id === b.dataset.del);
    if (!p || !confirm('«' + p.n + '» тізімнен өшірілсін бе? (Ойыншы ойнай берсе, қайта пайда болады)')) return;
    try { await fetch(base + '/players/' + encodeURIComponent(p.id) + '.json', { method: 'DELETE' }); } catch (e) {}
    load();
  });
}

function start() {
  load();
  clearInterval(timer);
  timer = setInterval(load, 5000);
}

function gate() {
  if (!base) {
    root.innerHTML = '<div class="box"><h1>Баптау керек</h1><p>src/config.js ішіне dbUrl жазылмаған. README.txt-тегі «ОЙЫНШЫЛАРДЫ ҚАДАҒАЛАУ» бөлімін қараңыз.</p></div>';
    return;
  }
  const pin = String(C.teacherPin || '');
  if (!pin || sessionStorage.getItem('quest-teacher') === '1') return start();
  root.innerHTML = '<div class="box"><h1>Мұғалім коды</h1><div class="row"><input id="pin" type="password" autocomplete="off" placeholder="Код"><button class="primary" id="go">Кіру</button></div><p id="bad" class="sub"></p></div>';
  const go = () => {
    if (root.querySelector('#pin').value === pin) { try { sessionStorage.setItem('quest-teacher', '1'); } catch (e) {} start(); }
    else root.querySelector('#bad').textContent = 'Код дұрыс емес';
  };
  root.querySelector('#go').onclick = go;
  root.querySelector('#pin').onkeydown = (e) => { if (e.key === 'Enter') go(); };
}
gate();
})();
