/* Ойыншының прогресін мұғалімнің тақтасына жібереді (Firebase Realtime Database, REST). */
(function () {
'use strict';
const C = window.QUEST_CONFIG || {};
const base = String(C.dbUrl || '').replace(/\/+$/, '');
const PID = 'csharp-quest-pid';
let pid = '';
try { pid = localStorage.getItem(PID) || ''; } catch (e) {}
if (!pid) {
  pid = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  try { localStorage.setItem(PID, pid); } catch (e) {}
}
let snap = null, timer = 0;
async function send() {
  timer = 0;
  if (!base || !snap) return;
  let d = null;
  try { d = snap(); } catch (e) {}
  if (!d) return;
  d.t = Date.now();
  try { await fetch(base + '/players/' + pid + '.json', { method: 'PUT', body: JSON.stringify(d), keepalive: true }); } catch (e) {}
}
window.Sync = {
  enabled: !!base,
  /* прогресс өзгергенде шақырылады: 2 секундта бір реттен артық жібермейді */
  push(fn) { snap = fn; if (base && !timer) timer = setTimeout(send, 2000); },
  pid,
  now: send,
  async list() {
    const r = await fetch(base + '/players.json', { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const d = (await r.json()) || {};
    return Object.keys(d).map(id => Object.assign({ id }, d[id])).filter(x => x && typeof x === 'object');
  }
};
if (base) {
  setInterval(send, 20000); // «онлайн» белгісі үшін
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') send(); });
}
})();
