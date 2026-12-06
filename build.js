/* src/ ішіндегі файлдардан бір index.html құрастырады: node build.js */
const fs = require('fs');
const path = require('path');
const read = (f) => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
const script = (f) => '<script>\n' + read(f).replace(/<\/script/gi, '<\\/script') + '\n</script>';

const html = `<!DOCTYPE html>
<html lang="kk">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>C# Квест</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600&family=JetBrains+Mono:wght@400;600&family=Press+Start+2P&display=swap">
<style>
${read('style.css')}</style>
</head>
<body>
<div id="game">
  <div id="hud">
    <div><div id="who"></div><div id="rank"></div></div>
    <div class="xp" aria-label="Тәжірибе"><span id="xpbar"></span></div>
    <div id="hearts"></div>
    <div id="tracker"></div>
    <button id="players">👥 Қатысушылар</button>
    <button id="grimoire">📖 Кітап</button>
    <button id="mute" aria-label="Дыбыс">🔊</button>
  </div>
  <div id="stage">
    <canvas id="world" tabindex="0" aria-label="Ойын әлемі"></canvas>
    <div id="banner" hidden></div>
    <div id="prompt" hidden></div>
    <div id="pad" aria-label="Жүру батырмалары">
      <span></span><button data-dir="0,-1" aria-label="Жоғары">▲</button><span></span>
      <button data-dir="-1,0" aria-label="Солға">◀</button><span></span><button data-dir="1,0" aria-label="Оңға">▶</button>
      <span></span><button data-dir="0,1" aria-label="Төмен">▼</button><span></span>
    </div>
    <button id="action" aria-label="Сөйлесу">✦</button>
  </div>
  <div id="modal" hidden></div>
</div>
${script('config.js')}
${script('sync.js')}
${script('engine.js')}
${script('quests.js')}
${script('art.js')}
${script('game.js')}
</body>
</html>
`;
fs.writeFileSync(path.join(__dirname, 'index.html'), html);
console.log('index.html', Math.round(Buffer.byteLength(html) / 1024) + ' KB');

/* Мұғалім беті: ойыншылардың деңгейін көру үшін */
const teacher = `<!DOCTYPE html>
<html lang="kk">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>C# Квест · Мұғалім беті</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600&family=Press+Start+2P&display=swap">
<style>
${read('teacher.css')}</style>
</head>
<body>
<div id="app"></div>
${script('config.js')}
${script('teacher.js')}
</body>
</html>
`;
fs.writeFileSync(path.join(__dirname, 'teacher.html'), teacher);
console.log('teacher.html', Math.round(Buffer.byteLength(teacher) / 1024) + ' KB');
