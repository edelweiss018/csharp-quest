/* Тест: node test.js */
const { runCSharp } = require('./src/engine.js');
const { ZONES, QUESTS, QUIZ, runQuest } = require('./src/quests.js');
let bad = 0, total = 0;
const ok = (c, name, extra) => { total++; if (!c) { bad++; console.log('FAIL', name, extra || ''); } };

for (const q of QUESTS) {
  const r = runQuest(q, q.solution, 'Тест');
  ok(r.ok, 'solution ' + q.id, r.title + ' ' + r.message);
  ok(!runQuest(q, q.starter, 'Тест').ok, 'starter must not pass ' + q.id);
  ok(!runQuest(q, '', 'Тест').ok, 'empty must not pass ' + q.id);
  ok(JSON.stringify(q.scenarios).length > 2 && q.hint && q.story && q.cmds.length, 'fields ' + q.id);
}
// мәліметті қолмен жазып алдау өтпеуі керек
const by = (id) => QUESTS.find(q => q.id === id);
ok(!runQuest(by('market'), 'int a = 48; Pay(a);').ok, 'hardcode market');
ok(!runQuest(by('bridge'), 'for (int i = 0; i < 6; i++) PlacePlank();').ok, 'hardcode bridge');
ok(!runQuest(by('monster'), 'while (MonsterAlive()) { }').ok, 'infinite loop');
ok(!runQuest(by('lamps'), 'while (true) LightLamp();').ok, 'too many');
ok(!runQuest(by('lamps'), 'lightlamp();').ok && /LightLamp/.test(runQuest(by('lamps'), 'lightlamp();').message), 'case hint');
ok(!runQuest(by('market'), 'Pay("x");').ok, 'type of arg');
ok(!runQuest(by('market'), 'int constructor = 1; toString();').ok, 'prototype names');
ok(!runQuest(by('lamps'), 'void LightLamp() { } ').ok, 'redefine');
ok(runQuest(by('chests'), 'foreach (var k in Keys()) OpenChest(k);').ok, 'var foreach');

for (const z of ZONES) {
  const api = { LightLamp: { ret: 'void', run() {} } };
  const r = runCSharp(z.example, { api });
  ok(!r.error, 'example ' + z.id, r.error && r.error.message);
}
ok(QUIZ.length === ZONES.length, 'quiz per zone');
for (const list of QUIZ) for (const item of list) {
  const r = runCSharp(item.code);
  ok(!r.error && item.answer.length > 0, 'quiz runs ' + item.code, r.error && r.error.message);
  ok(!item.wrong.includes(item.answer) && new Set(item.wrong).size === item.wrong.length, 'quiz options ' + item.code, item.answer);
}
console.log(QUIZ.flat().map(x => x.answer).join(' | '));
console.log(bad ? bad + ' failed of ' + total : 'ALL PASSED (' + total + ')');
process.exit(bad ? 1 : 0);
