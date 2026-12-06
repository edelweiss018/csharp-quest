/* Аймақтар, квесттер, Баг сұрақтары және квестті тексеру (графикасыз, таза логика) */
(function (root) {
'use strict';
const CSharp = typeof module !== 'undefined' && module.exports ? require('./engine.js') : root.CSharp;
const L = (...a) => a.join('\n');
const NEED = { for: 'for циклі', while: 'while циклі', loop: 'цикл', nested: 'цикл ішінде цикл', if: 'if шарты', variable: 'айнымалы', interp: '$"..." мәтіні', array: 'массив', foreach: 'foreach', method: 'өз әдісіңіз', call: 'әдісті шақыру' };

/* ───── Аймақтар мен мұғалімдердің сабақтары ───── */
const ZONES = [
{ id: 'village', name: 'Ауыл', topic: 'Командалар', teacher: 'Ақсақал',
  intro: 'Баг атты вирус патшалықтың бүкіл кодын бүлдірді! Біз саған C# сиқырын үйретеміз.',
  lesson: ['C# сиқыры командалардан тұрады. Олар жоғарыдан төмен қарай бірінен соң бірі орындалады.', 'Әр команданың соңына ; қойылады. Үлкен-кіші әріп маңызды.', 'Console.WriteLine("мәтін"); — дауыстап айту. Мәтін қос тырнақшаға алынады.'],
  example: L('Console.WriteLine("Сәлем!");', 'LightLamp();   // команданы шақыру') },
{ id: 'market', name: 'Базар', topic: 'Айнымалылар', teacher: 'Көпес',
  intro: 'Базарда бағалар күнде өзгереді. Санды есте сақтау үшін айнымалы керек.',
  lesson: ['Айнымалы — мән сақтайтын аты бар қорап: int price = 10;', 'int — бүтін сан, double — бөлшек сан, string — мәтін, bool — true/false.', '$"Сәлем, {name}!" — мәтін ішіне айнымалы қою. / — бүтін бөлу, % — қалдық.'],
  example: L('int apples = 5;', 'int total = apples * 20;', 'string name = "Аян";', 'Console.WriteLine($"{name}: {total}");') },
{ id: 'forest', name: 'Орман', topic: 'if / else', teacher: 'Орманшы',
  intro: 'Орманда әрқашан дұрыс шешім қабылдау керек. Мұнда шарт операторы көмектеседі.',
  lesson: ['if (шарт) { ... } — шарт ақиқат болса орындалады, әйтпесе else блогы.', 'Салыстыру: == != < > <= >=. Біріктіру: && (және), || (немесе), ! (емес).', 'Бірнеше нұсқа болса else if жазылады.'],
  example: L('int t = 5;', 'if (t < 0)', '{', '    Console.WriteLine("аяз");', '}', 'else if (t < 20)', '{', '    Console.WriteLine("салқын");', '}', 'else', '{', '    Console.WriteLine("жылы");', '}') },
{ id: 'river', name: 'Өзен', topic: 'for циклі', teacher: 'Құрылысшы',
  intro: 'Бір команданы жүз рет жазу — азап. for циклі оны өзі қайталайды.',
  lesson: ['for (бастапқы мән; шарт; қадам) — қайталау саны белгілі цикл.', 'for (int i = 0; i < 5; i++) — i 0,1,2,3,4 болады, блок 5 рет орындалады.', 'i айнымалысын цикл ішінде пайдалануға болады.'],
  example: L('int sum = 0;', 'for (int i = 1; i <= 10; i++)', '{', '    sum += i;', '}', 'Console.WriteLine(sum);   // 55') },
{ id: 'cave', name: 'Үңгір', topic: 'while циклі', teacher: 'Кенші',
  intro: 'Үңгірдегі құбыжыққа неше соққы керегін ешкім білмейді. while дәл осыған арналған.',
  lesson: ['while (шарт) { ... } — шарт ақиқат болып тұрғанша қайталайды.', 'Қайталау саны алдын ала белгісіз болса қолданылады.', 'Цикл ішінде бірдеңе өзгеруі керек, әйтпесе цикл шексіз болады.'],
  example: L('int n = 3;', 'while (n > 0)', '{', '    Console.WriteLine(n);', '    n--;', '}') },
{ id: 'farm', name: 'Егістік', topic: 'Кірістірілген цикл', teacher: 'Диқан',
  intro: 'Егістік — қатарлар мен бағандар. Цикл ішіне тағы бір цикл жазамыз.',
  lesson: ['Сыртқы циклдің әр айналымында ішкі цикл басынан аяғына дейін толық орындалады.', 'Әдетте сыртқы цикл — қатар (row), ішкі цикл — баған (col).', 'Нөмірлеу 0-ден басталады.'],
  example: L('for (int row = 0; row < 3; row++)', '{', '    for (int col = 0; col < 4; col++)', '    {', '        Console.Write("#");', '    }', '    Console.WriteLine();', '}') },
{ id: 'treasury', name: 'Қазына', topic: 'Массивтер', teacher: 'Қазынашы',
  intro: 'Мұнда жүздеген кілт пен асыл тас бар. Оларды массивте сақтаймыз.',
  lesson: ['int[] a = { 4, 8, 15 }; — бір типті бірнеше мән.', 'a[0] — бірінші элемент, a.Length — элементтер саны.', 'foreach (int x in a) — барлық элементті кезекпен алады.'],
  example: L('int[] a = { 4, 8, 15 };', 'foreach (int x in a)', '{', '    Console.WriteLine(x);', '}') },
{ id: 'castle', name: 'Баг қамалы', topic: 'Әдістер', teacher: 'Ұстаз сиқыршы',
  intro: 'Соңғы сынақ. Өз сиқырларыңды жасауды үйрен — оларды әдіс дейміз.',
  lesson: ['Әдіс — аты бар код бөлігі. Бір рет жазып, қанша рет болса да шақырасың.', 'void — тек іс орындайды. bool, int және т.б. — return арқылы мән қайтарады.', 'Жақшадағы параметр әдіске мән жеткізеді: bool IsBig(int x)'],
  example: L('bool IsBig(int x)', '{', '    return x > 100;', '}', 'void Shout()', '{', '    Console.WriteLine("Алға!");', '}', 'if (IsBig(500)) Shout();') }
];

/* ───── Квесттер ───── */
const cmd = (ret, params, run) => ({ ret, params, run });
const act = (run, params) => cmd('void', params || [], run);
const ask = (ret, key) => cmd(ret, [], (s) => s[key]);
const lines = (out) => out.replace(/\n$/, '').split('\n').map(x => x.trimEnd());
const wantOut = (res, text) => lines(res.output).join('\n') === text ? null : 'Күткенім: «' + text + '», ал естігенім: «' + (res.output.trim() || 'үнсіздік') + '».';

function fieldQuest(pattern) {
  return {
    api: {
      Rows: ask('int', 'rows'), Cols: ask('int', 'cols'),
      Plant: act((s, [r, c], fail) => {
        if (r < 0 || c < 0 || r >= s.rows || c >= s.cols) fail('Plant(' + r + ', ' + c + '): мұндай тор жоқ. Қатар 0..' + (s.rows - 1) + ', баған 0..' + (s.cols - 1) + '.');
        if (s.planted.includes(r + ',' + c)) fail('(' + r + ', ' + c + ') торына екі рет еккелі тұрсыз.');
        s.planted.push(r + ',' + c);
      }, ['int', 'int'])
    },
    check: (s) => {
      for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) {
        const should = pattern(r, c), done = s.planted.includes(r + ',' + c);
        if (should && !done) return '(' + r + ', ' + c + ') торы бос қалды.';
        if (!should && done) return '(' + r + ', ' + c + ') торына егуге болмайды еді.';
      }
      return null;
    }
  };
}

const QUESTS = [
{ id: 'gate', zone: 0, name: 'Қақпаның құпиясөзі', who: 'Қақпашы', scene: 'gate',
  story: 'Тоқта! Қақпа тек құпиясөзді естігенде ашылады. Дауыстап айт: Ашыл, қақпа!',
  task: 'Консольге дәл осы сөзді шығарыңыз: Ашыл, қақпа!',
  cmds: [['Console.WriteLine("...");', 'дауыстап айту']],
  scenarios: [{ open: false }], api: {},
  check: (s, res) => wantOut(res, 'Ашыл, қақпа!'), win: (s) => { s.open = true; },
  starter: 'Console.WriteLine("...");', solution: 'Console.WriteLine("Ашыл, қақпа!");',
  hint: 'Тырнақшаның ішін ауыстырыңыз. Үтір мен леп белгісін ұмытпаңыз.' },

{ id: 'lamps', zone: 0, name: 'Сөнген шамдар', who: 'Шамшы', scene: 'lamps',
  story: 'Баг көшедегі үш шамды да сөндіріп кетті. Қараңғыда қорқамын... Үшеуін де жағып берші!',
  task: 'Үш шамның бәрін жағыңыз.',
  cmds: [['LightLamp();', 'келесі шамды жағады']],
  scenarios: [{ lit: 0 }],
  api: { LightLamp: act((s, a, fail) => { if (s.lit >= 3) fail('Барлық шам жанып тұр, артық LightLamp() бар.'); s.lit++; }) },
  check: (s) => s.lit === 3 ? null : 'Жанған шам: ' + s.lit + ' / 3.',
  starter: 'LightLamp();\n', solution: L('LightLamp();', 'LightLamp();', 'LightLamp();'),
  hint: 'Бір команда бір шам жағады. Оны үш рет жазыңыз, әрқайсысының соңында ; болсын.' },

{ id: 'market', zone: 1, name: 'Алма саудасы', who: 'Сатушы', scene: 'market',
  story: 'Алма аласың ба? Бағасы да, саны да күнде өзгереді. Дәл есептеп төле!',
  task: 'Бағаны Price(), санын Count() арқылы біліп, айнымалыға сақтаңыз да, жалпы соманы төлеңіз.',
  cmds: [['int Price()', 'бір алманың бағасы'], ['int Count()', 'алма саны'], ['Pay(сома);', 'ақша төлеу']],
  need: ['variable'],
  scenarios: [{ price: 12, count: 4, paid: -1 }, { price: 25, count: 3, paid: -1 }],
  api: { Price: ask('int', 'price'), Count: ask('int', 'count'), Pay: act((s, [n], fail) => { if (s.paid >= 0) fail('Бір рет қана төленеді.'); s.paid = n; }, ['int']) },
  check: (s) => s.paid === s.price * s.count ? null : s.paid < 0 ? 'Ақша төленген жоқ. Pay(...) шақырыңыз.' : s.count + ' алма × ' + s.price + ' теңге, ал сіз ' + s.paid + ' төледіңіз.',
  starter: L('int price = Price();', '// санын да сақтап, төлеңіз', ''), solution: L('int price = Price();', 'int count = Count();', 'Pay(price * count);'),
  hint: 'int count = Count(); содан кейін Pay(price * count);' },

{ id: 'bread', zone: 1, name: 'Нан үлестіру', who: 'Наубайшы', scene: 'bread',
  story: 'Пешімнен нан шықты. Балаларға тең бөліп бер, артылғанын себетке сал.',
  task: 'Әр балаға тиетін нан санын GiveEach, артылғанын KeepRest командасына беріңіз.',
  cmds: [['int Breads()', 'нан саны'], ['int Kids()', 'бала саны'], ['GiveEach(n);', 'әр балаға n нан'], ['KeepRest(n);', 'себетке n нан']],
  need: ['variable'],
  scenarios: [{ breads: 17, kids: 5, each: -1, rest: -1 }, { breads: 29, kids: 6, each: -1, rest: -1 }],
  api: { Breads: ask('int', 'breads'), Kids: ask('int', 'kids'), GiveEach: act((s, [n]) => { s.each = n; }, ['int']), KeepRest: act((s, [n]) => { s.rest = n; }, ['int']) },
  check: (s) => s.each !== Math.floor(s.breads / s.kids) ? s.breads + ' нан, ' + s.kids + ' бала: әр балаға тиетін сан қате.' : s.rest !== s.breads % s.kids ? 'Себеттегі артылған нан саны қате.' : null,
  starter: L('int breads = Breads();', 'int kids = Kids();', ''), solution: L('int breads = Breads();', 'int kids = Kids();', 'GiveEach(breads / kids);', 'KeepRest(breads % kids);'),
  hint: '/ — әрқайсысына тиетіні, % — қалдық.' },

{ id: 'banner', zone: 1, name: 'Сәлемдесу туы', who: 'Жаршы', scene: 'banner',
  story: 'Қала қонақтарды атымен қарсы алады. Туға жазу керек, бірақ кім келетінін білмеймін!',
  task: 'PlayerName() арқылы атты алып, дәл осылай шығарыңыз: Қош келдің, АТЫ!',
  cmds: [['string PlayerName()', 'қонақтың аты'], ['Console.WriteLine(...);', 'туға жазу']],
  need: ['variable', 'interp'],
  scenarios: [{ name: 'Батыр' }, { name: 'Аружан' }],
  api: { PlayerName: ask('string', 'name') },
  check: (s, res) => wantOut(res, 'Қош келдің, ' + s.name + '!'),
  starter: L('string name = PlayerName();', ''), solution: L('string name = PlayerName();', 'Console.WriteLine($"Қош келдің, {name}!");'),
  hint: 'Console.WriteLine($"Қош келдің, {name}!");' },

{ id: 'guard', zone: 2, name: 'Орман күзеті', who: 'Күзетші', scene: 'guard',
  story: 'Мен ұйықтағым келеді. Дос келсе қақпаны аш, жау келсе дабыл қақ!',
  task: 'IsFriend() true болса OpenGate(), әйтпесе Alarm() шақырыңыз. Код әр қонақ үшін бөлек орындалады.',
  cmds: [['bool IsFriend()', 'келген дос па?'], ['OpenGate();', 'қақпаны ашу'], ['Alarm();', 'дабыл қағу']],
  need: ['if'],
  scenarios: [{ friend: true, open: false, alarm: false }, { friend: false, open: false, alarm: false }],
  api: { IsFriend: ask('bool', 'friend'), OpenGate: act((s) => { s.open = true; }), Alarm: act((s) => { s.alarm = true; }) },
  check: (s) => s.friend ? (s.open && !s.alarm ? null : 'Дос келді: тек қақпаны ашу керек.') : (s.alarm && !s.open ? null : 'Жау келді: тек дабыл қағу керек!'),
  starter: L('if (IsFriend())', '{', '    ', '}', ''), solution: L('if (IsFriend())', '{', '    OpenGate();', '}', 'else', '{', '    Alarm();', '}'),
  hint: 'if блогында OpenGate(); ал else блогында Alarm();' },

{ id: 'weather', zone: 2, name: 'Ауа райы киімі', who: 'Саяхатшы', scene: 'weather',
  story: 'Орманда ауа райы құбылып тұр. Не киетінімді айтып берші.',
  task: '0-ден төмен: WearCoat(). 0-ден 19-ға дейін: WearJacket(). 20 және жоғары: WearShirt().',
  cmds: [['int Temperature()', 'ауа температурасы'], ['WearCoat();', 'тон кию'], ['WearJacket();', 'күрте кию'], ['WearShirt();', 'жейде кию']],
  need: ['if'],
  scenarios: [-7, 12, 25, 0, 20].map(t => ({ t, wear: [] })),
  api: { Temperature: ask('int', 't'), WearCoat: act((s) => { s.wear.push('тон'); }), WearJacket: act((s) => { s.wear.push('күрте'); }), WearShirt: act((s) => { s.wear.push('жейде'); }) },
  check: (s) => { const want = s.t < 0 ? 'тон' : s.t < 20 ? 'күрте' : 'жейде'; return s.wear.length === 1 && s.wear[0] === want ? null : 'Температура ' + s.t + '°: тек ' + want + ' кию керек, ал сізде: ' + (s.wear.join(', ') || 'ештеңе') + '.'; },
  starter: L('int t = Temperature();', ''), solution: L('int t = Temperature();', 'if (t < 0) WearCoat();', 'else if (t < 20) WearJacket();', 'else WearShirt();'),
  hint: 'if (t < 0) ... else if (t < 20) ... else ...' },

{ id: 'bridge', zone: 3, name: 'Қираған көпір', who: 'Балықшы', scene: 'bridge',
  story: 'Баг көпірді қиратып кетті! Өзеннің ені әртүрлі жерде әртүрлі. Тақтайларды төсеп шық.',
  task: 'RiverWidth() санынша PlacePlank() шақырыңыз.',
  cmds: [['int RiverWidth()', 'өзен ені'], ['PlacePlank();', 'бір тақтай төсеу']],
  need: ['for'],
  scenarios: [{ width: 6, planks: 0 }, { width: 9, planks: 0 }],
  api: { RiverWidth: ask('int', 'width'), PlacePlank: act((s, a, fail) => { if (s.planks >= s.width) fail('Артық тақтай суға құлады! Өзен ені ' + s.width + '.'); s.planks++; }) },
  check: (s) => s.planks === s.width ? null : 'Көпір жетпей тұр: ' + s.planks + ' / ' + s.width + ' тақтай.',
  starter: L('int n = RiverWidth();', 'for (int i = 0; i < 1; i++)', '{', '    PlacePlank();', '}'), solution: L('int n = RiverWidth();', 'for (int i = 0; i < n; i++)', '{', '    PlacePlank();', '}'),
  hint: 'Шарттағы 1 санының орнына n жазыңыз.' },

{ id: 'trees', zone: 3, name: 'Бақ отырғызу', who: 'Бағбан', scene: 'trees',
  story: 'Бес ағаш отырғызғым келеді: біріншісінің биіктігі 1, екіншісі 2, ... бесіншісі 5.',
  task: 'for циклімен биіктігі 1-ден 5-ке дейінгі ағаштарды отырғызыңыз.',
  cmds: [['PlantTree(h);', 'биіктігі h ағаш отырғызу']],
  need: ['for'],
  scenarios: [{ trees: [] }],
  api: { PlantTree: act((s, [h], fail) => { if (s.trees.length >= 8) fail('Бақта орын қалмады!'); if (h < 1 || h > 8) fail('Ағаш биіктігі 1 мен 8 аралығында болуы керек.'); s.trees.push(h); }, ['int']) },
  check: (s) => s.trees.join() === '1,2,3,4,5' ? null : 'Ағаштар: ' + (s.trees.join(', ') || 'жоқ') + '. Керегі: 1, 2, 3, 4, 5.',
  starter: '', solution: L('for (int h = 1; h <= 5; h++)', '{', '    PlantTree(h);', '}'),
  hint: 'for (int i = 1; i <= 5; i++) және PlantTree(i);' },

{ id: 'vault', zone: 3, name: 'Есепші құлып', who: 'Қарт құлып', scene: 'vault',
  story: 'Мені ашу үшін 1-ден n-ге дейінгі барлық санның қосындысын тап.',
  task: 'LockNumber() — n саны. 1 + 2 + ... + n қосындысын есептеп, Unlock командасына беріңіз.',
  cmds: [['int LockNumber()', 'n саны'], ['Unlock(код);', 'құлыпты ашу']],
  need: ['for'],
  scenarios: [{ n: 100, code: -1 }, { n: 36, code: -1 }],
  api: { LockNumber: ask('int', 'n'), Unlock: act((s, [c], fail) => { if (s.code >= 0) fail('Бір ғана мүмкіндік бар: Unlock циклден кейін тұруы керек.'); s.code = c; }, ['int']) },
  check: (s) => s.code === s.n * (s.n + 1) / 2 ? null : s.code < 0 ? 'Unlock(...) шақырылмады.' : 'n = ' + s.n + ': ' + s.code + ' — қате код.',
  starter: L('int n = LockNumber();', 'int sum = 0;', ''), solution: L('int n = LockNumber();', 'int sum = 0;', 'for (int i = 1; i <= n; i++)', '{', '    sum += i;', '}', 'Unlock(sum);'),
  hint: 'Цикл ішінде sum += i; ал Unlock(sum); циклден кейін.' },

{ id: 'monster', zone: 4, name: 'Тас құбыжық', who: 'Жараланған кенші', scene: 'monster',
  story: 'Сақ бол! Тас құбыжықтың қанша жаны бар екенін білмеймін. Құлағанша соқ!',
  task: 'MonsterAlive() true болып тұрғанша Attack() шақырыңыз.',
  cmds: [['bool MonsterAlive()', 'құбыжық тірі ме?'], ['Attack();', 'бір соққы']],
  need: ['while'],
  scenarios: [{ hp: 3, max: 3 }, { hp: 7, max: 7 }],
  api: { MonsterAlive: cmd('bool', [], (s) => s.hp > 0), Attack: act((s, a, fail) => { if (s.hp <= 0) fail('Құбыжық құлап қалды, бос ауаны соғып тұрсыз!'); s.hp--; }) },
  check: (s) => s.hp === 0 ? null : 'Құбыжық әлі тірі: жаны ' + s.hp + '.',
  starter: '', solution: L('while (MonsterAlive())', '{', '    Attack();', '}'),
  hint: 'while (MonsterAlive()) { Attack(); }' },

{ id: 'crystal', zone: 4, name: 'Сиқырлы кристалл', who: 'Кристалл', scene: 'crystal',
  story: 'Мені оятуға қуат керек. Қуатың тек екі еселене алады...',
  task: 'power = 1-ден бастап, Needed() мәніне жеткенше (не асқанша) екі еселеп, Charge(power) шақырыңыз.',
  cmds: [['int Needed()', 'қажетті қуат'], ['Charge(power);', 'кристалды зарядтау']],
  need: ['while'],
  scenarios: [{ need: 100, got: -1 }, { need: 1000, got: -1 }],
  api: { Needed: ask('int', 'need'), Charge: act((s, [n], fail) => { if (s.got >= 0) fail('Charge бір рет қана, циклден кейін шақырылады.'); s.got = n; }, ['int']) },
  check: (s) => { let p = 1; while (p < s.need) p *= 2; return s.got === p ? null : 'Керегі ' + s.need + ': сіз ' + (s.got < 0 ? 'зарядтамадыңыз' : s.got + ' бердіңіз') + '.'; },
  starter: L('int power = 1;', ''), solution: L('int power = 1;', 'while (power < Needed())', '{', '    power *= 2;', '}', 'Charge(power);'),
  hint: 'while (power < Needed()) { power *= 2; } содан кейін Charge(power);' },

Object.assign({ id: 'field', zone: 5, name: 'Бидай егу', who: 'Диқанның ұлы', scene: 'field',
  story: 'Көктем келді! Алқаптың әр торына дән себу керек.',
  task: 'Rows() қатар, Cols() баған бар. Әр торға Plant(row, col) шақырыңыз.',
  cmds: [['int Rows()', 'қатар саны'], ['int Cols()', 'баған саны'], ['Plant(row, col);', 'бір торға егу']],
  need: ['nested'],
  scenarios: [{ rows: 3, cols: 5, planted: [] }, { rows: 4, cols: 7, planted: [] }],
  starter: L('for (int row = 0; row < Rows(); row++)', '{', '    // ішкі цикл', '}'),
  solution: L('for (int row = 0; row < Rows(); row++)', '{', '    for (int col = 0; col < Cols(); col++)', '    {', '        Plant(row, col);', '    }', '}'),
  hint: 'Ішіне for (int col = 0; col < Cols(); col++) жазып, Plant(row, col); шақырыңыз.' }, fieldQuest(() => true)),

Object.assign({ id: 'chess', zone: 5, name: 'Шахмат бақшасы', who: 'Патша бағбаны', scene: 'field',
  story: 'Патша гүлдерді шахмат тақтасы сияқты отырғызуды бұйырды.',
  task: '(row + col) жұп болатын торларға ғана Plant(row, col) шақырыңыз.',
  cmds: [['int Rows()', 'қатар саны'], ['int Cols()', 'баған саны'], ['Plant(row, col);', 'бір торға егу']],
  need: ['nested', 'if'],
  scenarios: [{ rows: 4, cols: 6, planted: [] }, { rows: 5, cols: 5, planted: [] }],
  starter: '',
  solution: L('for (int row = 0; row < Rows(); row++)', '{', '    for (int col = 0; col < Cols(); col++)', '    {', '        if ((row + col) % 2 == 0) Plant(row, col);', '    }', '}'),
  hint: 'Екі цикл ішіне: if ((row + col) % 2 == 0) Plant(row, col);' }, fieldQuest((r, c) => (r + c) % 2 === 0)),

{ id: 'chests', zone: 6, name: 'Сандық кілттері', who: 'Кілтші', scene: 'chests',
  story: 'Сандықтарды белгілі ретпен ашу керек. Реті мына массивте жазылған.',
  task: 'Keys() массивіндегі әр нөмірді foreach арқылы OpenChest командасына беріңіз.',
  cmds: [['int[] Keys()', 'сандық нөмірлерінің массиві'], ['OpenChest(n);', 'n-сандықты ашу']],
  need: ['foreach'],
  scenarios: [{ keys: [3, 0, 2], opened: [] }, { keys: [1, 4, 0, 2, 3], opened: [] }],
  api: { Keys: ask('int[]', 'keys'), OpenChest: act((s, [n], fail) => { if (n !== s.keys[s.opened.length]) fail('Тұзақ іске қосылды! ' + n + '-сандықтың кезегі емес.'); s.opened.push(n); }, ['int']) },
  check: (s) => s.opened.length === s.keys.length ? null : 'Ашылған сандық: ' + s.opened.length + ' / ' + s.keys.length + '.',
  starter: L('int[] keys = Keys();', ''), solution: L('int[] keys = Keys();', 'foreach (int k in keys)', '{', '    OpenChest(k);', '}'),
  hint: 'foreach (int k in keys) { OpenChest(k); }' },

{ id: 'gem', zone: 6, name: 'Ең үлкен алмас', who: 'Зергер', scene: 'gem',
  story: 'Патша тәжіне ең үлкен алмас керек. Таразыдан өткізіп тап!',
  task: 'Gems() массивіндегі ең үлкен санды тауып, TakeGem командасына беріңіз.',
  cmds: [['int[] Gems()', 'алмастардың салмағы'], ['TakeGem(салмақ);', 'алмасты алу']],
  need: ['array', 'loop', 'if'],
  scenarios: [{ gems: [14, 52, 9, 77, 31], taken: -1 }, { gems: [90, 12, 45], taken: -1 }, { gems: [5, 8, 63, 64], taken: -1 }],
  api: { Gems: ask('int[]', 'gems'), TakeGem: act((s, [n], fail) => { if (s.taken >= 0) fail('Бір ғана алмас алуға болады.'); s.taken = n; }, ['int']) },
  check: (s) => s.taken === Math.max(...s.gems) ? null : 'Алмастар: ' + s.gems.join(', ') + '. Сіз алғаныңыз ең үлкені емес.',
  starter: L('int[] gems = Gems();', 'int max = gems[0];', ''), solution: L('int[] gems = Gems();', 'int max = gems[0];', 'foreach (int g in gems)', '{', '    if (g > max) max = g;', '}', 'TakeGem(max);'),
  hint: 'Әр алмасты max-пен салыстырыңыз: if (g > max) max = g;' },

{ id: 'shield', zone: 7, name: 'Қамал қалқаны', who: 'Қалқан рухы', scene: 'shield',
  story: 'Баг үш қабат қалқан құрды. Әр қабатты алдымен от, содан кейін мұз бұзады.',
  task: 'Combo() әдісін жазыңыз: Fire(), сосын Ice(). Оны циклмен 3 рет шақырыңыз.',
  cmds: [['Fire();', 'от сиқыры'], ['Ice();', 'мұз сиқыры']],
  need: ['method', 'call', 'loop'],
  scenarios: [{ hits: '' }],
  api: {
    Fire: act((s, a, fail) => { if (s.hits.length >= 6 || s.hits.length % 2) fail('Қазір от кезегі емес!'); s.hits += 'F'; }),
    Ice: act((s, a, fail) => { if (s.hits.length >= 6 || !(s.hits.length % 2)) fail('Қазір мұз кезегі емес!'); s.hits += 'I'; })
  },
  check: (s) => s.hits.length === 6 ? null : 'Бұзылған қабат: ' + Math.floor(s.hits.length / 2) + ' / 3.',
  starter: L('void Combo()', '{', '    ', '}', ''), solution: L('void Combo()', '{', '    Fire();', '    Ice();', '}', 'for (int i = 0; i < 3; i++)', '{', '    Combo();', '}'),
  hint: 'Әдістің ішіне Fire(); Ice(); ал астына for циклімен Combo();' },

{ id: 'boss', zone: 7, name: 'Баг патшасы', who: 'БАГ ПАТШАСЫ', scene: 'boss',
  story: 'ХА-ХА! Менің сандарымды ешкім жеңе алмайды! Жұп санмен шабуылдасам қорған, тақ сан болса соққы бер... егер үлгерсең!',
  task: 'bool IsEven(int n) әдісін жазыңыз. BossAlive() болып тұрғанша: BossNumber() жұп болса Shield(), тақ болса Strike().',
  cmds: [['bool BossAlive()', 'бой тарттыма?'], ['int BossNumber()', 'патшаның кезекті саны'], ['Shield();', 'қорғану (жұп сан)'], ['Strike();', 'соққы (тақ сан)']],
  need: ['method', 'call', 'while', 'if'],
  scenarios: [{ nums: [4, 7, 3, 10, 5], at: 0, last: '' }, { nums: [9, 2, 8, 1, 6, 11, 13], at: 0, last: '' }],
  api: {
    BossAlive: cmd('bool', [], (s) => s.at < s.nums.length),
    BossNumber: cmd('int', [], (s) => s.at < s.nums.length ? s.nums[s.at] : 0),
    Shield: act((s, a, fail) => { if (s.at >= s.nums.length) fail('Шайқас бітті.'); if (s.nums[s.at] % 2 !== 0) fail(s.nums[s.at] + ' — тақ сан, қорғану емес, соққы керек еді!'); s.at++; s.last = 'shield'; }),
    Strike: act((s, a, fail) => { if (s.at >= s.nums.length) fail('Шайқас бітті.'); if (s.nums[s.at] % 2 === 0) fail(s.nums[s.at] + ' — жұп сан, патша соққы берді! Қорғану керек еді.'); s.at++; s.last = 'strike'; })
  },
  check: (s) => s.at === s.nums.length ? null : 'Баг патшасы әлі тірі!',
  starter: L('bool IsEven(int n)', '{', '    return false; // түзетіңіз', '}', ''),
  solution: L('bool IsEven(int n)', '{', '    return n % 2 == 0;', '}', 'while (BossAlive())', '{', '    if (IsEven(BossNumber())) Shield();', '    else Strike();', '}'),
  hint: 'return n % 2 == 0; сосын while (BossAlive()) ішінде if (IsEven(BossNumber())) Shield(); else Strike();' }
];

/* ───── Баг құрттарының сұрақтары: «экранға не шығады?» ─────
   Дұрыс жауапты интерпретатор кодты орындап есептейді. */
const q = (code, wrong) => ({ code, wrong });
const QUIZ = [
  [q(L('Console.Write("A");', 'Console.Write("B");'), ['A B', 'BA']), q('Console.WriteLine("2 + 2");', ['4', '22'])],
  [q(L('int x = 7;', 'x = x + 3;', 'Console.WriteLine(x);'), ['7', '73']), q('Console.WriteLine(17 % 5);', ['3', '3.4']), q(L('int a = 9;', 'Console.WriteLine(a / 2);'), ['4.5', '5'])],
  [q(L('int n = 10;', 'if (n > 10) Console.Write("иә");', 'else Console.Write("жоқ");'), ['иә', 'иәжоқ']), q(L('bool a = true;', 'Console.Write(a && !a);'), ['True', 'a'])],
  [q(L('for (int i = 0; i < 4; i++)', '{', '    Console.Write(i);', '}'), ['1234', '01234']), q(L('int s = 0;', 'for (int i = 1; i <= 4; i++) s += i;', 'Console.Write(s);'), ['4', '15'])],
  [q(L('int n = 20;', 'while (n > 5) n -= 6;', 'Console.Write(n);'), ['5', '8']), q(L('int k = 0;', 'do { k++; } while (k < 0);', 'Console.Write(k);'), ['0', '2'])],
  [q(L('for (int i = 0; i < 2; i++)', '    for (int j = 0; j < 3; j++)', '        Console.Write("*");'), ['*****', '***']), q(L('int c = 0;', 'for (int i = 0; i < 3; i++)', '    for (int j = 0; j < i; j++) c++;', 'Console.Write(c);'), ['9', '6'])],
  [q(L('int[] a = { 5, 6, 7 };', 'Console.Write(a[1]);'), ['5', '7']), q(L('int[] a = new int[4];', 'Console.Write(a.Length + a[0]);'), ['3', '40'])],
  [q(L('int F(int x) { return x * x + 1; }', 'Console.Write(F(F(1)));'), ['4', '2']), q(L('void P(int n) { for (int i = 0; i < n; i++) Console.Write("!"); }', 'P(2);', 'P(1);'), ['!!', '!'])]
].map(list => list.map(item => Object.assign(item, { answer: CSharp.runCSharp(item.code).output.replace(/\n$/, '') })));

/* ───── Квестті тексеру: код әр сынақ деректерімен бөлек орындалады ───── */
function runQuest(quest, code, playerName) {
  const runs = [];
  let features = new Set();
  const total = quest.scenarios.length;
  for (let i = 0; i < total; i++) {
    const world = JSON.parse(JSON.stringify(quest.scenarios[i]));
    if (quest.id === 'banner' && i === 0 && playerName) world.name = playerName;
    const start = JSON.parse(JSON.stringify(world));
    const res = CSharp.runCSharp(code, { api: quest.api, world });
    features = res.features;
    const run = { start, events: res.events, world: res.world, output: res.output };
    runs.push(run);
    const prefix = total > 1 ? (i + 1) + '-сынақ: ' : '';
    if (res.error) {
      const compile = res.error.kind === 'compile';
      return { ok: false, runs, features, line: res.error.line, title: (compile ? 'Компиляция қатесі' : 'Орындау қатесі') + ', ' + res.error.line + '-жол', message: (compile ? '' : prefix) + res.error.message };
    }
    const problem = quest.check(world, res);
    if (problem) return { ok: false, runs, features, title: 'Сиқыр іске аспады', message: prefix + problem };
    if (quest.win) quest.win(world);
  }
  const missing = (quest.need || []).filter(n => !features.has(n));
  if (missing.length) return { ok: false, runs, features, title: 'Нәтиже дұрыс, бірақ тәсіл басқа', message: 'Бұл квестте міндетті: ' + missing.map(n => NEED[n]).join(', ') + '.' };
  return { ok: true, runs, features, title: 'Квест орындалды!', message: total > 1 ? total + ' сынақтың бәрінен өтті.' : '' };
}

const api = { ZONES, QUESTS, QUIZ, NEED, runQuest };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else root.Quests = api;
})(typeof window !== 'undefined' ? window : globalThis);
