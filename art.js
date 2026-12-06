/* Пиксель графика: кейіпкерлер, әлем заттары және квест көріністері. Сырттан сурет жүктелмейді. */
(function (root) {
'use strict';

function rect(c, x, y, w, h, color) { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
function circle(c, x, y, r, color) { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
function tri(c, pts, color) { c.fillStyle = color; c.beginPath(); c.moveTo(pts[0], pts[1]); c.lineTo(pts[2], pts[3]); c.lineTo(pts[4], pts[5]); c.fill(); }
function text(c, s, x, y, color, size, align) {
  c.font = '600 ' + (size || 8) + 'px "JetBrains Mono", Consolas, monospace';
  c.textAlign = align || 'center'; c.textBaseline = 'middle';
  c.fillStyle = color || '#fff'; c.fillText(String(s), x, y);
}
function sprite(c, rows, pal, x, y, flip) {
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const color = pal[row[i]];
      if (color) rect(c, x + (flip ? row.length - 1 - i : i), y + j, 1, 1, color);
    }
  });
}

/* ───── Адамдар ───── */
const BODY = [
  '....hhhh....',
  '..hhhhhhhh..',
  '..hhhhhhhh..',
  '..hssssssh..',
  '..ssessess..',
  '..ssssssss..',
  '...sssmss...',
  '..cccccccc..',
  '.cccccccccc.',
  '.sccccccccs.',
  '.s.cccccc.s.',
  '...bbbbbb...',
  '...pppppp...'];
const LEGS = [['...pp..pp...', '...pp..pp...', '..ooo..ooo..'], ['..pp....pp..', '..pp....pp..', '.ooo....ooo.'], ['....pppp....', '....pppp....', '...oooooo...']];
const base = { s: '#f2c39b', e: '#23172b', m: '#b5645c', b: '#e2b13c', p: '#34406b', o: '#2a1d1a' };
const LOOKS = {
  hero: { h: '#4a2a1c', c: '#6d4df2' }, village: { h: '#e8e8ee', c: '#3f8f6b' }, market: { h: '#1d1d28', c: '#c2552f' },
  forest: { h: '#7a4a21', c: '#2f6b35' }, river: { h: '#d99a2b', c: '#2f7fb8' }, cave: { h: '#4b4b55', c: '#8a6a3a' },
  farm: { h: '#b5521f', c: '#b9a23a' }, treasury: { h: '#2a1a3a', c: '#9a2f5a' }, castle: { h: '#dfe3ff', c: '#3a2f8f' },
  friend: { h: '#7a4a21', c: '#2f9e5c' }, enemy: { h: '#181020', c: '#b32636', e: '#ff3b3b' }, kid: { h: '#33201a', c: '#e28a2b' }
};
function person(c, x, y, look, step, flip) {
  const pal = Object.assign({}, base, LOOKS[look] || LOOKS.hero);
  sprite(c, BODY.concat(LEGS[step || 0]), pal, Math.round(x), Math.round(y), flip);
}

/* ───── Құбыжықтар мен заттар ───── */
const BUG = [
  '..k........k..',
  '...k......k...',
  '....rrrrrr....',
  '..rrrrrrrrrr..',
  'k.rwwrrrrwwr.k',
  '.krwkrrrrkwrk.',
  '..rrrrrrrrrr..',
  'kkrrkkkkkkrrkk',
  '..rrrrrrrrrr..',
  '.k.rrrrrrrr.k.',
  'k...kk..kk...k'];
function bug(c, x, y, color) { sprite(c, BUG, { r: color || '#7bd13a', k: '#1b2410', w: '#fff' }, Math.round(x), Math.round(y)); }
function tree(c, x, y, h, leaf) {
  const s = h || 1;
  rect(c, x + 6, y + 10, 4, 6, '#6b4226');
  circle(c, x + 8, y + 8 - (s - 1) * 2, 6 + s, leaf || '#2e7d3a');
  circle(c, x + 6, y + 6 - (s - 1) * 2, 3, '#4fa352');
}
function rock(c, x, y, color) { circle(c, x + 8, y + 10, 6, color || '#77788a'); circle(c, x + 6, y + 8, 3, '#9a9cb0'); }
function house(c, x, y) {
  rect(c, x + 1, y + 7, 14, 9, '#d9b98a');
  tri(c, [x - 1, y + 8, x + 8, y, x + 17, y + 8], '#a34032');
  rect(c, x + 6, y + 10, 4, 6, '#5a3620');
  rect(c, x + 2, y + 9, 3, 3, '#7fd0ff');
}
function chest(c, x, y, open) {
  rect(c, x + 1, y + 7, 14, 8, '#8a5226'); rect(c, x + 1, y + 10, 14, 2, '#e2b13c');
  if (open) { rect(c, x + 2, y + 5, 12, 3, '#ffe27a'); rect(c, x + 1, y + 1, 14, 3, '#a8682f'); }
  else { rect(c, x + 1, y + 4, 14, 4, '#a8682f'); rect(c, x + 7, y + 8, 2, 4, '#ffe27a'); }
}
function gem(c, x, y, r, color) {
  tri(c, [x - r, y, x, y - r * .8, x + r, y], color || '#58d8ff');
  tri(c, [x - r, y, x, y + r * 1.2, x + r, y], color || '#2ea8e0');
  rect(c, x - r / 3, y - r / 3, 2, 2, '#fff');
}
function lamp(c, x, y, lit) {
  rect(c, x + 7, y + 5, 2, 11, '#3a3a46');
  if (lit) { c.globalAlpha = .35; circle(c, x + 8, y + 3, 9, '#ffd54a'); c.globalAlpha = 1; }
  rect(c, x + 5, y, 6, 6, lit ? '#ffe27a' : '#555a70');
}

/* Әлемдегі квест белгісі (орындалса — түрі өзгереді) */
function prop(c, id, x, y, done, t) {
  switch (id) {
    case 'gate': rect(c, x, y + 2, 16, 14, '#7a7f93'); rect(c, x + 3, y + 5, 10, 11, done ? '#15131f' : '#8a5226'); if (!done) rect(c, x + 7, y + 5, 1, 11, '#5a3620'); break;
    case 'lamps': lamp(c, x, y, done); break;
    case 'market': rect(c, x + 1, y + 8, 14, 8, '#8a5226'); for (let i = 0; i < 4; i++) rect(c, x + i * 4, y + 1, 4, 4, i % 2 ? '#fff' : '#d1443a'); if (!done) for (let i = 0; i < 3; i++) circle(c, x + 4 + i * 4, y + 9, 2, '#e8483f'); else text(c, '✓', x + 8, y + 11, '#ffe27a', 8); break;
    case 'bread': rect(c, x + 1, y + 3, 14, 13, '#9a5a48'); rect(c, x + 4, y + 8, 8, 6, done ? '#2a1d1a' : '#ff9a3a'); circle(c, x + 8, y + 3, 3, '#d89a4a'); break;
    case 'banner': rect(c, x + 3, y, 2, 16, '#6b4226'); rect(c, x + 5, y + 1, 10, 8, done ? '#6d4df2' : '#8b8e9c'); if (done) circle(c, x + 10, y + 5, 2, '#ffe27a'); break;
    case 'guard': rect(c, x + 1, y + 2, 3, 14, '#6b4226'); rect(c, x + 12, y + 2, 3, 14, '#6b4226'); rect(c, x + 4, y + 5, 8, 2, done ? '#2f9e5c' : '#b32636'); break;
    case 'weather': if (done) { circle(c, x + 8, y + 8, 5, '#ffd54a'); } else { circle(c, x + 5, y + 8, 4, '#cfd6e6'); circle(c, x + 10, y + 7, 5, '#cfd6e6'); rect(c, x + 5, y + 13, 1, 3, '#6ab7ff'); rect(c, x + 10, y + 13, 1, 3, '#6ab7ff'); } break;
    case 'bridge': rect(c, x, y, 16, 16, '#2f7fd0'); if (done) for (let i = 0; i < 4; i++) rect(c, x + i * 4, y + 5, 3, 7, '#a8682f'); else rect(c, x + 2 + Math.floor(t / 500) % 3, y + 7, 6, 1, '#a8d8ff'); break;
    case 'trees': if (done) tree(c, x, y, 2); else { rect(c, x + 3, y + 12, 10, 3, '#6b4226'); rect(c, x + 7, y + 9, 2, 3, '#4fa352'); } break;
    case 'vault': chest(c, x, y, done); break;
    case 'monster': if (done) { rock(c, x - 3, y + 2); rock(c, x + 4, y + 3); } else { rect(c, x + 2, y + 3, 12, 13, '#6d6f82'); rect(c, x + 4, y + 6, 3, 2, '#ff4a3a'); rect(c, x + 9, y + 6, 3, 2, '#ff4a3a'); rect(c, x, y + 8, 2, 6, '#6d6f82'); rect(c, x + 14, y + 8, 2, 6, '#6d6f82'); } break;
    case 'crystal': if (done) { c.globalAlpha = .3; circle(c, x + 8, y + 8, 8, '#b48cff'); c.globalAlpha = 1; } gem(c, x + 8, y + 7, 6, done ? '#c49bff' : '#6a6c80'); break;
    case 'field': case 'chess': rect(c, x, y + 2, 16, 14, '#7a4a26'); if (done) for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) if (id === 'field' || (r + k) % 2 === 0) rect(c, x + 1 + k * 4, y + 4 + r * 4, 2, 3, id === 'field' ? '#e6c83a' : '#ff6aa8'); break;
    case 'chests': chest(c, x, y, done); break;
    case 'gem': rect(c, x + 3, y + 11, 10, 5, '#8b8e9c'); gem(c, x + 8, y + 6, done ? 3 : 6); break;
    case 'shield': if (!done) { c.strokeStyle = '#8c6bff'; c.lineWidth = 2; for (let r = 3; r < 9; r += 2.5) { c.beginPath(); c.arc(x + 8, y + 8, r, 0, 7); c.stroke(); } } else rect(c, x + 4, y + 13, 8, 2, '#8c6bff'); break;
    case 'boss': if (done) gem(c, x + 8, y + 7, 7, '#ffd54a'); else bug(c, x + 1, y + 3 + (Math.floor(t / 300) % 2), '#c23a7a'); break;
  }
}

/* ───── Квест көрінісі: 200×110 ───── */
function sky(c, top, ground) { rect(c, 0, 0, 200, 80, top); rect(c, 0, 80, 200, 30, ground); }

function scene(c, quest, s, info) {
  const t = info.t || 0, bob = Math.floor(t / 400) % 2;
  c.clearRect(0, 0, 200, 110);
  switch (quest.scene) {
    case 'gate':
      sky(c, '#8fd0ff', '#5aa64a');
      rect(c, 90, 20, 100, 60, '#8b8e9c');
      for (let i = 90; i < 190; i += 20) rect(c, i, 12, 10, 8, '#8b8e9c');
      rect(c, 122, 36, 36, 44, '#241a2e');
      if (!s.open) { rect(c, 122, 36, 36, 44, '#8a5226'); rect(c, 139, 36, 2, 44, '#4a2c14'); circle(c, 135, 60, 2, '#ffe27a'); circle(c, 145, 60, 2, '#ffe27a'); }
      else text(c, 'АШЫҚ', 140, 30, '#fff');
      person(c, 100, 64, 'village'); person(c, 40, 64, 'hero');
      break;
    case 'lamps':
      sky(c, s.lit === 3 ? '#3b3a6b' : '#12122a', '#33352f');
      for (let i = 0; i < 3; i++) { c.save(); c.translate(45 + i * 50, 48); c.scale(2, 2); lamp(c, 0, 0, i < s.lit); c.restore(); }
      person(c, 14, 78, 'hero');
      break;
    case 'market':
      sky(c, '#ffd9a0', '#c9a26a');
      for (let i = 0; i < 8; i++) rect(c, 70 + i * 14, 18, 14, 12, i % 2 ? '#fff' : '#d1443a');
      rect(c, 70, 66, 112, 22, '#8a5226');
      for (let i = 0; i < s.count; i++) circle(c, 82 + i * 18, 62, 6, '#e8483f');
      text(c, '1 алма = ' + s.price + ' ₸', 126, 42, '#3a2210', 9);
      text(c, s.paid < 0 ? 'төленбеген' : 'төленді: ' + s.paid + ' ₸', 126, 98, '#3a2210', 9);
      person(c, 165, 46, 'market'); person(c, 30, 72, 'hero');
      break;
    case 'bread': {
      sky(c, '#f3d3b0', '#a9744f');
      for (let i = 0; i < s.breads; i++) { const x = 12 + (i % 15) * 12, y = 12 + Math.floor(i / 15) * 9; rect(c, x, y, 10, 6, '#d89a4a'); rect(c, x + 2, y + 1, 6, 1, '#f5c77a'); }
      for (let i = 0; i < s.kids; i++) { const x = 8 + i * 25; person(c, x, 70, 'kid'); text(c, s.each < 0 ? '?' : s.each, x + 6, 62, '#3a2210', 9); }
      rect(c, 164, 76, 30, 16, '#6b4226'); text(c, s.rest < 0 ? '?' : s.rest, 179, 84, '#fff', 9); text(c, 'себет', 179, 100, '#fff', 7);
      break;
    }
    case 'banner':
      sky(c, '#9fdcff', '#5aa64a');
      rect(c, 28, 14, 4, 74, '#6b4226'); rect(c, 168, 14, 4, 74, '#6b4226'); rect(c, 32, 20, 136, 36, '#6d4df2');
      text(c, (info.out || '').trim().split('\n')[0].slice(0, 28) || '. . .', 100, 38, '#fff', 8);
      person(c, 94, 74, 'friend', bob ? 2 : 0); text(c, s.name, 100, 68, '#18213a', 8);
      break;
    case 'guard':
      sky(c, s.alarm ? (bob ? '#7a2434' : '#4a1a2a') : '#7fb38a', '#3f6b35');
      for (let i = 0; i < 8; i++) tree(c, i * 26, 40 - (i % 2) * 6, 2, '#23592c');
      rect(c, 118, 44, 6, 44, '#6b4226'); rect(c, 154, 44, 6, 44, '#6b4226');
      if (!s.open) for (let y = 52; y < 84; y += 9) rect(c, 124, y, 30, 4, '#a8682f');
      person(c, s.open ? 133 : 96, 70, s.friend ? 'friend' : 'enemy');
      text(c, s.friend ? 'ДОС' : 'ЖАУ', s.open ? 139 : 102, 62, '#fff', 8);
      person(c, 174, 70, 'forest');
      if (s.alarm) text(c, 'ДАБЫЛ!', 60, 24, '#ffe27a', 14);
      break;
    case 'weather': {
      sky(c, s.t < 0 ? '#a9bfd6' : s.t < 20 ? '#8fc4e8' : '#ffd37a', s.t < 0 ? '#eef4ff' : '#5aa64a');
      if (s.t < 0) for (let i = 0; i < 30; i++) rect(c, (i * 47) % 200, (i * 23 + t / 40) % 80, 2, 2, '#fff');
      else circle(c, 170, 22, s.t >= 20 ? 14 : 9, '#ffd54a');
      text(c, s.t + '°C', 40, 24, '#18213a', 16);
      const w = s.wear[s.wear.length - 1];
      c.save(); c.translate(82, 36); c.scale(3, 3); person(c, 0, 0, 'hero');
      if (w) { rect(c, 2, 7, 8, w === 'тон' ? 7 : 4, w === 'тон' ? '#8a5226' : w === 'күрте' ? '#2f7fb8' : '#fff'); }
      c.restore();
      text(c, w || 'не киемін?', 100, 98, '#18213a', 9);
      break;
    }
    case 'bridge': {
      sky(c, '#9fdcff', '#5aa64a');
      const cell = 12, w = s.width * cell, x0 = 100 - w / 2;
      rect(c, x0, 80, w, 30, '#2f7fd0');
      for (let i = 0; i < 6; i++) rect(c, x0 + (i * 31 + t / 60) % (w - 8), 88 + (i % 3) * 7, 8, 1, '#a8d8ff');
      for (let i = 0; i < s.planks; i++) { rect(c, x0 + i * cell, 79, cell - 1, 5, '#a8682f'); rect(c, x0 + i * cell, 84, cell - 1, 1, '#5a3620'); }
      person(c, s.planks === s.width ? x0 + w + 2 : x0 - 14 + Math.max(0, s.planks - 1) * cell, 63, 'hero', s.planks % 2);
      text(c, 'ені: ' + s.width + '   тақтай: ' + s.planks, 100, 14, '#18213a', 9);
      break;
    }
    case 'trees':
      sky(c, '#bfe6ff', '#7a5a34');
      s.trees.forEach((h, i) => {
        const x = 24 + i * 23;
        rect(c, x - 2, 80 - h * 7, 4, h * 7, '#6b4226'); circle(c, x, 80 - h * 7, 7, '#2e7d3a');
        text(c, h, x, 92, '#fff', 8);
      });
      person(c, 4, 64, 'hero');
      break;
    case 'vault': {
      sky(c, '#2a2438', '#46405a');
      const open = s.code === s.n * (s.n + 1) / 2;
      rect(c, 60, 18, 80, 70, '#8b8e9c'); rect(c, 68, 26, 64, 54, open ? '#ffe27a' : '#4a4d60');
      if (open) { gem(c, 85, 55, 8); gem(c, 108, 62, 6, '#ff6aa8'); gem(c, 122, 48, 7, '#7bd13a'); }
      else { circle(c, 100, 53, 14, '#e2b13c'); text(c, s.code < 0 ? '?' : '✗', 100, 53, '#2a2438', 14); }
      text(c, 'n = ' + s.n, 100, 98, '#fff', 10);
      person(c, 28, 70, 'hero');
      break;
    }
    case 'monster': {
      sky(c, '#1f1a2e', '#3c3448');
      for (let i = 0; i < 10; i++) tri(c, [i * 22, 0, i * 22 + 8, 14 + (i % 3) * 5, i * 22 + 16, 0], '#3c3448');
      if (s.hp > 0) {
        c.save(); c.translate(112, 24 + (info.hit ? 2 : 0)); c.scale(3.5, 3.5); prop(c, 'monster', 0, 0, false, t); c.restore();
        rect(c, 114, 14, 52, 6, '#000'); rect(c, 115, 15, 50 * s.hp / s.max, 4, '#ff4a3a'); text(c, 'жаны: ' + s.hp, 140, 7, '#fff', 7);
      } else { for (let i = 0; i < 5; i++) rock(c, 110 + i * 11, 68 + (i % 2) * 4); text(c, 'ҚҰЛАДЫ!', 140, 45, '#ffe27a', 11); }
      person(c, info.hit ? 84 : 50, 68, 'hero', info.hit ? 1 : 0);
      if (info.hit) text(c, '✦', 108, 54, '#fff', 18);
      break;
    }
    case 'crystal': {
      sky(c, '#1b1730', '#37305a');
      const full = s.got >= s.need;
      if (full) { c.globalAlpha = .25 + bob * .15; circle(c, 100, 48, 46, '#c49bff'); c.globalAlpha = 1; }
      gem(c, 100, 42, 26, full ? '#c49bff' : '#6a6c80');
      text(c, 'керегі: ' + s.need + '   берілді: ' + (s.got < 0 ? '—' : s.got), 100, 96, '#fff', 9);
      person(c, 40, 66, 'hero');
      break;
    }
    case 'field': {
      sky(c, '#cdeeff', '#8a5a30');
      rect(c, 0, 0, 200, 110, '#5aa64a');
      const size = Math.min(Math.floor(180 / s.cols), Math.floor(92 / s.rows)), x0 = 100 - size * s.cols / 2, y0 = 60 - size * s.rows / 2;
      for (let r = 0; r < s.rows; r++) for (let k = 0; k < s.cols; k++) {
        const x = x0 + k * size, y = y0 + r * size;
        rect(c, x + 1, y + 1, size - 2, size - 2, '#7a4a26');
        if (s.planted.includes(r + ',' + k)) {
          rect(c, x + size / 2 - 1, y + size * .4, 2, size * .45, '#2e7d3a');
          circle(c, x + size / 2, y + size * .35, size * .18, quest.id === 'chess' ? '#ff6aa8' : '#e6c83a');
        }
      }
      text(c, s.rows + ' қатар × ' + s.cols + ' баған', 100, 7, '#fff', 8);
      break;
    }
    case 'chests': {
      sky(c, '#3a2c1c', '#6a5232');
      const n = Math.max(...s.keys) + 1, x0 = 100 - n * 18;
      for (let i = 0; i < n; i++) { c.save(); c.translate(x0 + i * 36 + 2, 48); c.scale(2, 2); chest(c, 0, 0, s.opened.includes(i)); c.restore(); text(c, i, x0 + i * 36 + 18, 90, '#fff', 10); }
      text(c, 'Keys() = { ' + s.keys.join(', ') + ' }', 100, 18, '#ffe27a', 9);
      break;
    }
    case 'gem': {
      sky(c, '#2b1f3f', '#4a3a66');
      const w = 200 / s.gems.length, max = Math.max(...s.gems);
      s.gems.forEach((g, i) => {
        const x = w * i + w / 2, taken = s.taken === g;
        rect(c, x - 12, 76, 24, 8, '#8b8e9c');
        gem(c, x, taken ? 34 : 58, 5 + 12 * g / max, taken ? '#ffd54a' : '#58d8ff');
        text(c, g, x, 94, '#fff', 9);
      });
      break;
    }
    case 'shield': {
      sky(c, '#181032', '#33264f');
      bug(c, 143, 52 + bob, '#c23a7a');
      const left = 3 - Math.floor(s.hits.length / 2);
      c.lineWidth = 3;
      for (let i = 0; i < left; i++) { c.strokeStyle = ['#8c6bff', '#58d8ff', '#ff6aa8'][i]; c.beginPath(); c.arc(150, 57, 18 + i * 8, 0, Math.PI * 2); c.stroke(); }
      person(c, 30, 66, 'hero');
      const last = s.hits[s.hits.length - 1];
      if (last) { circle(c, 80, 68, 10, last === 'F' ? '#ff7a2a' : '#a8e8ff'); text(c, last === 'F' ? 'от' : 'мұз', 80, 68, '#18102a', 7); }
      text(c, 'қалқан: ' + left, 60, 14, '#fff', 9);
      break;
    }
    case 'boss': {
      const dead = s.at >= s.nums.length;
      sky(c, '#2a0f24', '#4a2038');
      if (!dead) { c.save(); c.translate(122, 22 + bob * 2); c.scale(4.5, 4.5); bug(c, 0, 0, '#c23a7a'); c.restore(); rect(c, 140, 12, 28, 8, '#ffd54a'); tri(c, [140, 13, 143, 3, 147, 13], '#ffd54a'); tri(c, [150, 13, 154, 2, 158, 13], '#ffd54a'); tri(c, [161, 13, 165, 3, 168, 13], '#ffd54a'); }
      else text(c, 'ЖЕҢІС!', 150, 48, '#ffd54a', 16);
      person(c, 30, 66, 'hero', s.last === 'strike' ? 1 : 0);
      if (s.last === 'shield') { c.strokeStyle = '#58d8ff'; c.lineWidth = 3; c.beginPath(); c.arc(38, 74, 16, -1.2, 1.2); c.stroke(); }
      if (s.last === 'strike') text(c, '➤➤', 78, 72, '#ffe27a', 14);
      s.nums.forEach((n, i) => { rect(c, 8 + i * 20, 92, 17, 13, i < s.at ? '#3f6b35' : i === s.at ? '#ffd54a' : '#6a4a70'); text(c, n, 16 + i * 20, 99, i === s.at ? '#2a0f24' : '#fff', 8); });
      break;
    }
  }
}

root.Art = { rect, circle, text, person, bug, tree, rock, house, chest, gem, lamp, prop, scene };
})(window);
