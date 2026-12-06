C# КВЕСТ — C# тілін үйрететін браузер ойыны

ОЙЫНДЫ ІСКЕ ҚОСУ
  Архивті толық шығарып алып, index.html файлын браузерде (Chrome, Edge) ашыңыз.
  Интернет тек қаріптер үшін керек.
  Онлайн нұсқа: https://claude.ai/artifact/4e1RikwDjGHwSzwE9aVNrR

БАСҚАРУ
  Жүру: WASD немесе бағдар пернелері, тышқанмен басу
  Сөйлесу: E
  Кодты орындау: Ctrl + Enter

ФАЙЛДАР
  index.html              дайын ойын (бір файл)
  teacher.html            мұғалім беті (ойыншылардың деңгейі)
  src/config.js           қадағалау баптауы (dbUrl, код)
  src/sync.js             прогресті жіберу
  src/teacher.js          мұғалім бетінің коды
  src/engine.js           C# интерпретаторы
  src/quests.js           аймақтар, квесттер, сұрақтар
  src/art.js              графика
  src/game.js             ойын логикасы
  src/style.css           безендіру
  build.js                index.html құрастыру:  node build.js
  test.js                 тесттер:               node test.js
  CSharp-Quest-esep.docx  есеп (отчет)

ОЙЫНШЫЛАРДЫ ҚАДАҒАЛАУ (кім нешінші деңгейде)
  Ойын браузерде жұмыс істейді, сондықтан ортақ дерекқор керек. Тегін Firebase Realtime Database жеткілікті:
  1. console.firebase.google.com → "Add project" → Build → Realtime Database → "Create database".
  2. Rules қойындысына мынаны қойып, Publish басыңыз:
       { "rules": { "players": { ".read": true, ".write": true } } }
  3. Дерекқордың URL-ін көшіріңіз (https://...firebasedatabase.app) және src/config.js ішіне жазыңыз:
       dbUrl: 'https://...firebasedatabase.app',  teacherPin: '1234'
  4. node build.js іске қосыңыз — index.html мен teacher.html жаңарады.
  5. Екеуін де GitHub Pages-ке жүктеңіз. Мұғалім беті: .../teacher.html
  Ойыншының аты, деңгейі, XP, квест саны, қай аймақта екені, келесі тапсырмасы, Баг/жұлдыз/өмір
  және соңғы әрекет уақыты көрінеді. Жасыл нүкте — қазір онлайн.
  Ескерту: teacherPin тек браузерде тексеріледі, қатты қорғаныс емес. Сыныпқа жеткілікті,
  бірақ беттің сілтемесін оқушыларға бермеңіз.
