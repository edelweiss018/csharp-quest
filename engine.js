/* C# тілінің оқуға арналған ықшам интерпретаторы: лексер → парсер → тип тексеру → орындау */
(function (root) {
'use strict';

class CsError extends Error {
  constructor(msg, line, kind) { super(msg); this.line = line || 1; this.kind = kind || 'compile'; }
}
const fail = (m, l) => { throw new CsError(m, l, 'compile'); };
const crash = (m, l) => { throw new CsError(m, l, 'runtime'); };

/* ───────── Лексер ───────── */
const KEYWORDS = new Set(['int','double','bool','string','char','void','var','if','else','for','while','do','foreach','in','break','continue','return','true','false','new','switch','case','default','static','class','using','public','private','const','null']);
const PUNCT = ['++','--','+=','-=','*=','/=','%=','==','!=','<=','>=','&&','||','=>','+','-','*','/','%','=','<','>','!','(',')','{','}','[',']',';',',','.','?',':'];
const ESC = { n: '\n', t: '\t', '\\': '\\', '"': '"', "'": "'", r: '\r', '0': '\0' };

function lex(src, startLine) {
  const out = [];
  let i = 0, line = startLine || 1;
  const push = (type, value, extra) => out.push(Object.assign({ type, value, line }, extra));
  while (i < src.length) {
    const c = src[i];
    if (c === '\n') { line++; i++; continue; }
    if (/\s/.test(c)) { i++; continue; }
    if (src.startsWith('//', i)) { while (i < src.length && src[i] !== '\n') i++; continue; }
    if (src.startsWith('/*', i)) {
      const end = src.indexOf('*/', i + 2);
      if (end < 0) fail('Түсініктеме жабылмаған: */ белгісі жетіспейді.', line);
      line += src.slice(i, end).split('\n').length - 1; i = end + 2; continue;
    }
    if (c === '$' && src[i + 1] === '"') {
      i += 2;
      const parts = []; let text = '';
      for (;;) {
        if (i >= src.length || src[i] === '\n') fail('Мәтін жабылмаған: соңында " тырнақшасы керек.', line);
        const d = src[i];
        if (d === '"') { i++; break; }
        if (d === '\\') { if (!(src[i + 1] in ESC)) fail('Белгісіз escape таңбасы: \\' + src[i + 1], line); text += ESC[src[i + 1]]; i += 2; continue; }
        if (d === '{' && src[i + 1] === '{') { text += '{'; i += 2; continue; }
        if (d === '}' && src[i + 1] === '}') { text += '}'; i += 2; continue; }
        if (d === '}') fail('$"..." ішінде артық } жақшасы тұр.', line);
        if (d === '{') {
          let depth = 0, j = i + 1, colon = -1, q = false, inStr = '';
          for (; j < src.length && src[j] !== '\n'; j++) {
            const e = src[j];
            if (inStr) { if (e === '\\') j++; else if (e === inStr) inStr = ''; continue; }
            if (e === '"' || e === "'") inStr = e;
            else if (e === '(' || e === '[') depth++;
            else if (e === ')' || e === ']') depth--;
            else if (e === '?') q = true;
            else if (e === ':' && depth === 0 && !q && colon < 0) colon = j;
            else if (e === '}' && depth === 0) break;
          }
          if (src[j] !== '}') fail('$"..." ішіндегі { жақшасы жабылмаған.', line);
          parts.push(text); text = '';
          parts.push({ src: src.slice(i + 1, colon < 0 ? j : colon), format: colon < 0 ? null : src.slice(colon + 1, j), line });
          i = j + 1; continue;
        }
        text += d; i++;
      }
      parts.push(text);
      push('interp', parts); continue;
    }
    if (c === '"' || c === "'") {
      let s = ''; i++;
      for (;;) {
        if (i >= src.length || src[i] === '\n') fail(c === '"' ? 'Мәтін жабылмаған: соңында " тырнақшасы керек.' : "Таңба жабылмаған: соңында ' керек.", line);
        if (src[i] === c) { i++; break; }
        if (src[i] === '\\') { if (!(src[i + 1] in ESC)) fail('Белгісіз escape таңбасы: \\' + src[i + 1], line); s += ESC[src[i + 1]]; i += 2; continue; }
        s += src[i++];
      }
      if (c === "'" && s.length !== 1) fail("Бір тырнақша ' ' ішіне тек бір таңба жазылады. Мәтін үшін \" \" қолданыңыз.", line);
      push(c === '"' ? 'string' : 'char', s); continue;
    }
    if (/[0-9]/.test(c)) {
      const m = /^\d+(\.\d+)?/.exec(src.slice(i));
      i += m[0].length;
      if (i < src.length && /[\p{L}_]/u.test(src[i])) fail('Санға әріп жабысып тұр: ' + m[0] + src[i] + '. Айнымалы аты саннан басталмайды.', line);
      if (!m[1] && Number(m[0]) > 2147483647) fail('Сан int үшін тым үлкен: ' + m[0], line);
      push(m[1] ? 'double' : 'int', Number(m[0])); continue;
    }
    if (/[\p{L}_]/u.test(c)) {
      const m = /^[\p{L}_][\p{L}\p{N}_]*/u.exec(src.slice(i));
      i += m[0].length;
      push(KEYWORDS.has(m[0]) ? 'kw' : 'id', m[0]); continue;
    }
    const p = PUNCT.find(x => src.startsWith(x, i));
    if (!p) {
      if (c === ';' || c === '；') fail('Қате таңба. Кәдімгі ; қойыңыз.', line);
      fail('Түсініксіз таңба: ' + c, line);
    }
    push('p', p); i += p.length;
  }
  out.push({ type: 'eof', value: '', line });
  return out;
}

/* ───────── Парсер ───────── */
const TYPES = ['int','double','bool','string','char','void','var'];

function parse(src) {
  const toks = lex(src);
  let pos = 0, depth = 0;
  const peek = (n) => toks[Math.min(pos + (n || 0), toks.length - 1)];
  const is = (v, n) => { const t = peek(n); return (t.type === 'p' || t.type === 'kw') && t.value === v; };
  const next = () => toks[pos++] || toks[toks.length - 1];
  const eat = (v) => is(v) ? (pos++, true) : false;
  const prevLine = () => (toks[pos - 1] || toks[0]).line;
  function expect(v, hint) {
    if (is(v)) return next();
    const t = peek();
    if (v === ';') fail('Жол соңында ; (нүктелі үтір) жетіспейді.', prevLine());
    fail(hint || ('Мұнда «' + v + '» болуы керек' + (t.type === 'eof' ? ', бірақ код аяқталып қалды.' : ', ал сіз «' + tokText(t) + '» жаздыңыз.')), t.type === 'eof' ? prevLine() : t.line);
  }
  const tokText = (t) => t.type === 'string' ? '"' + t.value + '"' : t.type === 'interp' ? '$"..."' : String(t.value);
  function ident(what) {
    const t = peek();
    if (t.type === 'id') return next().value;
    if (t.type === 'kw') fail('«' + t.value + '» — C# тілінің кілт сөзі, оны ' + (what || 'ат') + ' ретінде қолдануға болмайды.', t.line);
    fail('Мұнда ' + (what || 'ат') + ' жазылуы керек.', t.line);
  }
  const isTypeStart = () => peek().type === 'kw' && TYPES.includes(peek().value);
  function parseType() {
    let t = next().value;
    if (is('[')) { next(); expect(']'); if (t === 'var' || t === 'void') fail('«' + t + '[]» деген тип жоқ. Мысалы, int[] деп жазыңыз.', prevLine()); t += '[]'; }
    return t;
  }

  function statement() {
    if (++depth > 80) fail('Код тым терең кірістірілген.', peek().line);
    try { return statementInner(); } finally { depth--; }
  }
  function statementInner() {
    const t = peek(), line = t.line;
    if (is('{')) return block();
    if (eat(';')) return { k: 'empty', line };
    if (is('const')) { next(); if (!isTypeStart()) fail('const сөзінен кейін тип керек: const int N = 5;', line); const d = declaration(); d.isConst = true; expect(';'); return d; }
    if (isTypeStart()) { const d = declaration(); expect(';'); return d; }
    if (eat('if')) {
      expect('(', 'if сөзінен кейін шарт жақша ( ) ішінде жазылады.');
      const cond = expr(); expect(')');
      const then = body(); let els = null;
      if (eat('else')) els = body();
      return { k: 'if', cond, then, els, line };
    }
    if (is('else')) fail('else алдында if жоқ. if-тен кейін артық ; немесе жақша қатесін тексеріңіз.', line);
    if (eat('while')) {
      expect('(', 'while сөзінен кейін шарт жақша ( ) ішінде жазылады.');
      const cond = expr(); expect(')');
      return { k: 'while', cond, body: body(), line };
    }
    if (eat('do')) {
      const b = body(); expect('while', 'do блогынан кейін while (шарт); жазылады.'); expect('(');
      const cond = expr(); expect(')'); expect(';');
      return { k: 'do', cond, body: b, line };
    }
    if (eat('for')) {
      expect('(', 'for сөзінен кейін ( ) жақшасы керек: for (int i = 0; i < 5; i++)');
      let init = null, cond = null; const step = [];
      if (!is(';')) init = isTypeStart() ? declaration() : { k: 'exprstmt', expr: expr(), line };
      expect(';', 'for ішіндегі бөліктер ; арқылы бөлінеді: for (int i = 0; i < 5; i++)');
      if (!is(';')) cond = expr();
      expect(';', 'for ішіндегі бөліктер ; арқылы бөлінеді: for (int i = 0; i < 5; i++)');
      if (!is(')')) do { step.push(expr()); } while (eat(','));
      expect(')');
      return { k: 'for', init, cond, step, body: body(), line };
    }
    if (eat('foreach')) {
      expect('(');
      if (!isTypeStart()) fail('foreach былай жазылады: foreach (int x in массив)', line);
      const type = parseType(), name = ident('айнымалы аты');
      expect('in', 'foreach ішінде in сөзі керек: foreach (int x in массив)');
      const seq = expr(); expect(')');
      return { k: 'foreach', type, name, seq, body: body(), line };
    }
    if (eat('switch')) return switchStmt(line);
    if (eat('break')) { expect(';'); return { k: 'break', line }; }
    if (eat('continue')) { expect(';'); return { k: 'continue', line }; }
    if (eat('return')) {
      const value = is(';') ? null : expr(); expect(';');
      return { k: 'return', value, line };
    }
    if (t.type === 'id' && ['For','If','While','Else','Int','Bool','String_','Foreach','Return'].includes(t.value)) fail('C# үлкен-кіші әріпті ажыратады: «' + t.value + '» емес, «' + t.value.toLowerCase() + '» деп жазыңыз.', line);
    const e = expr(); expect(';');
    return { k: 'exprstmt', expr: e, line };
  }
  function body() {
    if (isTypeStart() || is('const')) fail('Айнымалыны жариялау үшін { } блогы керек.', peek().line);
    if (peek().type === 'eof') fail('Мұнда команда немесе { } блогы жетіспейді.', prevLine());
    return statement();
  }
  function block() {
    const line = peek().line; expect('{');
    const list = [];
    while (!is('}')) {
      if (peek().type === 'eof') fail('Жабатын } жақшасы жетіспейді ({ ' + line + '-жолда ашылған).', prevLine());
      list.push(statement());
    }
    next();
    return { k: 'block', list, line };
  }
  function declaration() {
    const line = peek().line, type = parseType(), decls = [];
    do {
      const dl = peek().line, name = ident('айнымалы аты');
      let init = null;
      if (eat('=')) init = is('{') ? arrayLiteral(type) : expr();
      decls.push({ name, init, line: dl });
    } while (eat(','));
    return { k: 'decl', type, decls, line };
  }
  function arrayLiteral(type) {
    const line = peek().line;
    if (!type.endsWith('[]')) fail('{ } тізімі тек массивке беріледі: int[] a = { 1, 2, 3 };', line);
    return { k: 'newarr', elem: type.slice(0, -2), size: null, items: items(), line };
  }
  function items() {
    expect('{'); const list = [];
    while (!is('}')) { list.push(expr()); if (!eat(',')) break; }
    expect('}'); return list;
  }
  function switchStmt(line) {
    expect('('); const value = expr(); expect(')'); expect('{');
    const sections = [];
    while (!eat('}')) {
      const labels = [];
      while (is('case') || is('default')) {
        if (eat('case')) labels.push(expr()); else { next(); labels.push(null); }
        expect(':', 'case мәнінен кейін : қойылады.');
      }
      if (!labels.length) fail('switch ішінде case немесе default болуы керек.', peek().line);
      const list = [];
      while (!is('case') && !is('default') && !is('}')) {
        if (peek().type === 'eof') fail('switch-тің } жақшасы жетіспейді.', prevLine());
        list.push(statement());
      }
      sections.push({ labels, list, line: prevLine() });
    }
    return { k: 'switch', value, sections, line };
  }

  /* өрнектер: приоритет бойынша */
  function expr() {
    if (++depth > 120) fail('Өрнек тым күрделі.', peek().line);
    try {
      const left = ternary();
      const t = peek();
      if (t.type === 'p' && ['=','+=','-=','*=','/=','%='].includes(t.value)) {
        next();
        if (left.k !== 'var' && left.k !== 'index') fail('«' + t.value + '» белгісінің сол жағында айнымалы тұруы керек.', t.line);
        return { k: 'assign', op: t.value, target: left, value: expr(), line: t.line };
      }
      return left;
    } finally { depth--; }
  }
  function ternary() {
    const c = binary(0);
    if (is('?')) {
      const line = next().line, a = expr(); expect(':'); const b = expr();
      return { k: 'cond', c, a, b, line };
    }
    return c;
  }
  const LEVELS = [['||'], ['&&'], ['==','!='], ['<','>','<=','>='], ['+','-'], ['*','/','%']];
  function binary(level) {
    if (level === LEVELS.length) return unary();
    let left = binary(level + 1);
    while (peek().type === 'p' && LEVELS[level].includes(peek().value)) {
      const op = next();
      left = { k: 'bin', op: op.value, l: left, r: binary(level + 1), line: op.line };
    }
    return left;
  }
  function unary() {
    const t = peek();
    if (is('!') || is('-') || is('+')) { next(); return { k: 'unary', op: t.value, e: unary(), line: t.line }; }
    if (is('++') || is('--')) { next(); return incdec(t.value, unary(), true, t.line); }
    if (is('(') && peek(1).type === 'kw' && ['int','double','char'].includes(peek(1).value) && is(')', 2)) {
      next(); const type = next().value; next();
      return { k: 'cast', type, e: unary(), line: t.line };
    }
    return postfix();
  }
  function incdec(op, target, prefix, line) {
    if (target.k !== 'var' && target.k !== 'index') fail(op + ' тек айнымалыға қолданылады.', line);
    return { k: 'incdec', op, target, prefix, line };
  }
  function args() {
    const list = [];
    if (!is(')')) do { list.push(expr()); } while (eat(','));
    expect(')', 'Жабатын ) жақшасы жетіспейді.');
    return list;
  }
  function postfix() {
    let e = primary();
    for (;;) {
      const t = peek();
      if (eat('.')) {
        const nt = peek();
        if (nt.type !== 'id' && nt.type !== 'kw') fail('Нүктеден кейін ат жазылуы керек.', nt.line);
        const name = next().value;
        if (eat('(')) e = { k: 'method', obj: e, name, args: args(), line: nt.line };
        else e = { k: 'member', obj: e, name, line: nt.line };
      } else if (eat('[')) {
        const index = expr(); expect(']');
        e = { k: 'index', obj: e, index, line: t.line };
      } else if (is('(')) {
        if (e.k !== 'var') fail('Мұнда ( жақшасы артық.', t.line);
        next(); e = { k: 'call', name: e.name, args: args(), line: e.line };
      } else if (is('++') || is('--')) {
        next(); e = incdec(t.value, e, false, t.line);
      } else return e;
    }
  }
  function primary() {
    const t = next(), line = t.line;
    switch (t.type) {
      case 'int': case 'double': case 'string': case 'char': return { k: 'lit', t: t.type, v: t.value, line };
      case 'interp': return { k: 'interp', line, parts: t.value.map(p => typeof p === 'string' ? p : { e: subExpr(p), format: p.format }) };
      case 'id': return { k: 'var', name: t.value, line };
      case 'kw':
        if (t.value === 'true' || t.value === 'false') return { k: 'lit', t: 'bool', v: t.value === 'true', line };
        if ((t.value === 'int' || t.value === 'string') && is('.')) return { k: 'var', name: t.value, line };
        if (t.value === 'new') {
          if (!isTypeStart()) fail('new сөзінен кейін тип жазылады: new int[5]', line);
          const elem = next().value;
          expect('[', 'Массив былай құрылады: new int[5]');
          let size = null, list = null;
          if (!is(']')) size = expr();
          expect(']');
          if (is('{')) list = items();
          if (!size && !list) fail('Массив өлшемін немесе элементтерін көрсетіңіз: new int[5] не new int[] {1, 2}', line);
          return { k: 'newarr', elem, size, items: list, line };
        }
        break;
      case 'p':
        if (t.value === '(') { const e = expr(); expect(')', 'Жабатын ) жақшасы жетіспейді.'); return { k: 'paren', e, line }; }
        break;
      case 'eof': fail('Код аяқталмай қалды.', prevLine());
    }
    fail('Мұнда «' + tokText(t) + '» күтпеген жерде тұр.', line);
  }
  function subExpr(p) {
    const saved = toks.splice(0, toks.length, ...lex(p.src, p.line)), at = pos;
    pos = 0;
    try {
      const e = expr();
      if (peek().type !== 'eof') fail('$"..." ішіндегі { } жақшасында артық таңба бар.', p.line);
      return e;
    } finally { toks.splice(0, toks.length, ...saved); pos = at; }
  }

  /* жоғарғы деңгей: командалар, әдістер, немесе class Program { static void Main() } */
  const main = [], methods = [];
  function modifiers() { let any = false; while (is('static') || is('public') || is('private')) { next(); any = true; } return any; }
  function methodAhead() {
    let n = 0;
    if (!(peek().type === 'kw' && TYPES.includes(peek().value))) return false;
    n = 1;
    if (is('[', n)) n += 2;
    return peek(n).type === 'id' && is('(', n + 1);
  }
  function method() {
    const line = peek().line, ret = parseType(), name = ident('әдіс аты');
    if (ret === 'var') fail('Әдіс типі var бола алмайды.', line);
    expect('(');
    const params = [];
    if (!is(')')) do {
      if (!isTypeStart()) fail('Параметрдің типін көрсетіңіз: (int x)', peek().line);
      const type = parseType();
      if (type === 'var' || type === 'void') fail('Параметр типі «' + type + '» бола алмайды.', prevLine());
      params.push({ type, name: ident('параметр аты') });
    } while (eat(','));
    expect(')');
    return { ret, name, params, body: block(), line, at: main.length };
  }
  while (is('using')) { while (!is(';') && peek().type !== 'eof') next(); expect(';'); }
  while (peek().type !== 'eof') {
    const had = modifiers();
    if (eat('class')) {
      ident('класс аты'); expect('{');
      while (!eat('}')) {
        if (peek().type === 'eof') fail('class-тың } жақшасы жетіспейді.', prevLine());
        modifiers();
        if (!methodAhead()) fail('Бұл ойында class ішіне тек әдістер жазылады.', peek().line);
        const m = method();
        if (m.name === 'Main') main.push(...m.body.list); else { m.at = 0; methods.push(m); }
      }
    } else if (methodAhead()) methods.push(method());
    else {
      if (had) fail('static/public сөзінен кейін әдіс жазылуы керек.', peek().line);
      if (is('}')) fail('Артық } жақшасы тұр.', peek().line);
      main.push(statement());
    }
  }
  return { main, methods };
}

/* ───────── Тип тексеру ───────── */
const has = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
const numeric = (t) => t === 'int' || t === 'double' || t === 'char';
const assignable = (to, from) => to === from || (to === 'double' && (from === 'int' || from === 'char')) || (to === 'int' && from === 'char');
const promote = (a, b) => (a === 'double' || b === 'double') ? 'double' : 'int';

function check(prog, opts) {
  const features = new Set(), methods = new Map(), called = new Set();
  let loopDepth = 0, breakDepth = 0, current = null;
  const newScope = (parent, boundary) => ({ vars: new Map(), inner: new Set(), parent, boundary: !!boundary });
  function declare(sc, name, type, line, isConst) {
    for (let s = sc; s; s = s.boundary ? null : s.parent)
      if (s.vars.has(name)) fail('«' + name + '» айнымалысы бұрын жарияланған. Типін қайта жазбай, жай ғана мән беріңіз.', line);
    if (sc.inner.has(name)) fail('«' + name + '» аты ішкі блокта қолданылған. Басқа ат беріңіз.', line);
    for (let s = sc.boundary ? null : sc.parent; s; s = s.boundary ? null : s.parent) s.inner.add(name);
    const v = { type, isConst: !!isConst };
    sc.vars.set(name, v);
    return v;
  }
  function lookup(sc, name, line) {
    for (let s = sc; s; s = s.parent) if (s.vars.has(name)) return s.vars.get(name);
    fail('«' + name + '» деген айнымалы жоқ. Алдымен жариялаңыз (мысалы: int ' + name + ' = 0;) және әріптерін тексеріңіз.', line);
  }
  for (const m of prog.methods) {
    if (methods.has(m.name)) fail('«' + m.name + '» әдісі екі рет жазылған.', m.line);
    if (has(opts.api, m.name)) fail('«' + m.name + '» — ойынның дайын командасы. Өз әдісіңізге басқа ат беріңіз.', m.line);
    methods.set(m.name, m); features.add('method');
  }

  function expr(e, sc) { e.type = infer(e, sc); return e.type; }
  function value(e, sc) {
    const t = expr(e, sc);
    if (t === 'void') fail('Бұл әдіс ештеңе қайтармайды (void), оның нәтижесін қолдануға болмайды.', e.line);
    return t;
  }
  function need(e, sc, type, what) {
    const t = value(e, sc);
    if (!assignable(type, t)) fail(what + ' «' + type + '» болуы керек, ал мұнда «' + t + '».', e.line);
    return t;
  }
  function infer(e, sc) {
    switch (e.k) {
      case 'lit': return e.t;
      case 'paren': return expr(e.e, sc);
      case 'interp':
        features.add('interp');
        for (const p of e.parts) if (typeof p !== 'string') {
          const t = value(p.e, sc);
          if (p.format !== null && !(/^[Ff]\d?$/.test(p.format) && numeric(t))) fail('Бұл ойында тек {сан:F2} пішімі қолданылады.', e.line);
        }
        return 'string';
      case 'var': return lookup(sc, e.name, e.line).type;
      case 'unary': {
        const t = value(e.e, sc);
        if (e.op === '!') { if (t !== 'bool') fail('! белгісі тек bool мәніне қолданылады.', e.line); return 'bool'; }
        if (!numeric(t)) fail('«' + e.op + '» белгісі тек санға қолданылады.', e.line);
        return t === 'double' ? 'double' : 'int';
      }
      case 'cast': {
        const t = value(e.e, sc);
        if (!numeric(t)) fail('«' + t + '» типін (' + e.type + ') типіне түрлендіруге болмайды.', e.line);
        e.to = e.to || e.type; return e.to;
      }
      case 'bin': {
        const a = value(e.l, sc), b = value(e.r, sc), op = e.op;
        const bad = () => fail('«' + op + '» амалын «' + a + '» және «' + b + '» типтеріне қолдануға болмайды.', e.line);
        if (op === '&&' || op === '||') { if (a !== 'bool' || b !== 'bool') bad(); return 'bool'; }
        if (op === '==' || op === '!=') { if (!(a === b || (numeric(a) && numeric(b)))) bad(); return 'bool'; }
        if (op === '+' && (a === 'string' || b === 'string')) return 'string';
        if (!numeric(a) || !numeric(b)) bad();
        return ['<','>','<=','>='].includes(op) ? 'bool' : promote(a, b);
      }
      case 'cond': {
        need(e.c, sc, 'bool', 'Шарт');
        const a = value(e.a, sc), b = value(e.b, sc);
        if (assignable(a, b)) return a;
        if (assignable(b, a)) return b;
        fail('?: операторының екі нәтижесі бір типті болуы керек.', e.line);
      }
      case 'assign': {
        const t = target(e.target, sc);
        const v = value(e.value, sc);
        if (e.op === '=') {
          if (!assignable(t, v)) fail('«' + t + '» типіне «' + v + '» мәнін меншіктеуге болмайды.' + (t === 'int' && v === 'double' ? ' (int) арқылы түрлендіріңіз.' : ''), e.line);
        } else if (!(e.op === '+=' && t === 'string') && !(numeric(t) && numeric(v) && t !== 'char' && assignable(t, v))) {
          fail('«' + e.op + '» амалын «' + t + '» және «' + v + '» типтеріне қолдануға болмайды.', e.line);
        }
        return t;
      }
      case 'incdec': {
        const t = target(e.target, sc);
        if (!numeric(t)) fail(e.op + ' тек сан типіне қолданылады.', e.line);
        return t;
      }
      case 'newarr': {
        features.add('array');
        if (e.elem === 'var' || e.elem === 'void') fail('Мұндай массив болмайды.', e.line);
        if (e.size) need(e.size, sc, 'int', 'Массив өлшемі');
        if (e.items) for (const it of e.items) need(it, sc, e.elem, 'Массив элементі');
        if (e.size && e.items && !(e.size.k === 'lit' && e.size.v === e.items.length)) fail('Массив өлшемі элементтер санына сәйкес келмейді.', e.line);
        return e.elem + '[]';
      }
      case 'index': {
        const o = value(e.obj, sc);
        need(e.index, sc, 'int', 'Индекс');
        if (o === 'string') return 'char';
        if (!o.endsWith('[]')) fail('[ ] индексі тек массив пен мәтінге қолданылады.', e.line);
        return o.slice(0, -2);
      }
      case 'member': {
        if (e.obj.k === 'var' && e.obj.name === 'int' && (e.name === 'MaxValue' || e.name === 'MinValue')) { e.obj.type = 'static'; return 'int'; }
        const o = value(e.obj, sc);
        if (e.name === 'Length' && (o === 'string' || o.endsWith('[]'))) return 'int';
        if (e.name === 'length') fail('C#-та Length бас әріппен жазылады.', e.line);
        fail('«' + o + '» типінде «' + e.name + '» деген қасиет жоқ.', e.line);
      }
      case 'method': return methodCall(e, sc);
      case 'call': {
        const m = methods.get(e.name);
        const types = e.args.map(a => value(a, sc));
        if (m) {
          if (types.length !== m.params.length) fail('«' + e.name + '» әдісіне ' + m.params.length + ' аргумент керек, ал сіз ' + types.length + ' бердіңіз.', e.line);
          m.params.forEach((p, i) => { if (!assignable(p.type, types[i])) fail('«' + e.name + '» әдісінің ' + (i + 1) + '-аргументі «' + p.type + '» болуы керек.', e.line); });
          if (current !== m) called.add(m.name);
          return m.ret;
        }
        if (has(opts.api, e.name)) {
          const def = opts.api[e.name], params = def.params || [];
          if (types.length !== params.length) fail(e.name + '() командасына ' + params.length + ' аргумент керек, ал сіз ' + types.length + ' бердіңіз.', e.line);
          params.forEach((p, i) => { if (!assignable(p, types[i])) fail(e.name + '() командасының ' + (i + 1) + '-аргументі «' + p + '» болуы керек.', e.line); });
          return def.ret || 'void';
        }
        const close = [...methods.keys(), ...Object.keys(opts.api || {})].find(n => n.toLowerCase() === e.name.toLowerCase());
        fail('«' + e.name + '» деген әдіс жоқ.' + (close ? ' Мүмкін «' + close + '» шығар? Үлкен-кіші әріп маңызды.' : ''), e.line);
      }
    }
    fail('Бұл құрылым ойында қолдау таппайды.', e.line);
  }
  function target(e, sc) {
    if (e.k === 'var') {
      const v = lookup(sc, e.name, e.line);
      if (v.isConst) fail('«' + e.name + '» — const (тұрақты), оны өзгертуге болмайды.', e.line);
      if (v.isLoopVar) fail('foreach айнымалысын өзгертуге болмайды.', e.line);
      return (e.type = v.type);
    }
    const t = expr(e, sc);
    if (e.obj.type === 'string') fail('Мәтіннің таңбасын өзгертуге болмайды.', e.line);
    return t;
  }
  function methodCall(e, sc) {
    const name = e.name;
    if (e.obj.k === 'var' && ['Console','Math','Convert','int','string'].includes(e.obj.name)) {
      const types = e.args.map(a => value(a, sc));
      e.static = e.obj.name;
      if (e.static === 'Console') {
        if (name === 'WriteLine' && types.length <= 1) return 'void';
        if (name === 'Write' && types.length === 1) return 'void';
        if (name === 'WriteLine' || name === 'Write') fail('Бұл ойында Console.' + name + ' бір ғана мән алады. Біріктіру үшін + немесе $"..." қолданыңыз.', e.line);
        if (name === 'ReadLine') fail('Бұл ойында ReadLine қолданылмайды: мәндерді айнымалыға өзіңіз жазыңыз.', e.line);
        fail('Console.' + name + ' жоқ. Console.WriteLine деп жазыңыз (W және L бас әріп).', e.line);
      }
      if (e.static === 'Math') {
        const allNum = types.every(numeric);
        if (allNum && (name === 'Max' || name === 'Min') && types.length === 2) return promote(types[0], types[1]);
        if (allNum && name === 'Abs' && types.length === 1) return types[0] === 'double' ? 'double' : 'int';
        if (allNum && name === 'Pow' && types.length === 2) return 'double';
        if (allNum && name === 'Sqrt' && types.length === 1) return 'double';
        fail('Math.' + name + ' дұрыс шақырылмаған (бар әдістер: Max, Min, Abs, Pow, Sqrt).', e.line);
      }
      if (e.static === 'Convert' && name === 'ToString' && types.length === 1) return 'string';
      if (e.static === 'Convert' && name === 'ToInt32' && types.length === 1) return 'int';
      if (e.static === 'int' && name === 'Parse' && types[0] === 'string' && types.length === 1) return 'int';
      fail('«' + e.static + '.' + name + '» ойында жоқ.', e.line);
    }
    if (e.obj.k === 'var' && e.obj.name === 'console') fail('Console бас C әрпімен жазылады.', e.line);
    const o = value(e.obj, sc);
    e.args.forEach(a => value(a, sc));
    if (name === 'ToString' && !e.args.length) return 'string';
    if (o === 'string' && !e.args.length && (name === 'ToUpper' || name === 'ToLower')) return 'string';
    if (o === 'string' && name === 'Contains' && e.args.length === 1 && (e.args[0].type === 'string' || e.args[0].type === 'char')) return 'bool';
    fail('«' + o + '» типінде «' + name + '» әдісі жоқ.', e.line);
  }

  function stmt(s, sc) {
    switch (s.k) {
      case 'empty': return;
      case 'block': { const inner = newScope(sc); s.list.forEach(x => stmt(x, inner)); return; }
      case 'decl':
        for (const d of s.decls) {
          let type = s.type;
          if (type === 'void') fail('void типті айнымалы болмайды.', d.line);
          if (type === 'var') {
            if (!d.init) fail('var қолданғанда бірден мән беру керек: var x = 5;', d.line);
            if (s.decls.length > 1) fail('var арқылы тек бір айнымалы жарияланады.', d.line);
            type = value(d.init, sc);
          } else if (d.init) {
            const t = value(d.init, sc);
            if (!assignable(type, t)) fail('«' + type + ' ' + d.name + '» айнымалысына «' + t + '» мәнін беруге болмайды.' + (type === 'int' && t === 'string' ? ' Санды тырнақшасыз жазыңыз.' : ''), d.line);
          }
          if (s.isConst && !d.init) fail('const айнымалыға мән беру міндетті.', d.line);
          d.type = type;
          if (type.endsWith('[]')) features.add('array');
          features.add('variable');
          declare(sc, d.name, type, d.line, s.isConst);
        }
        return;
      case 'exprstmt': {
        const e = s.expr;
        if (!['assign','incdec','call','method'].includes(e.k)) fail((e.k === 'var' && has(opts.api, e.name)) || (e.k === 'var' && methods.has(e.name)) ? 'Әдісті шақыру үшін жақша керек: ' + e.name + '();' : 'Бұл жол команда емес. Мәнді айнымалыға меншіктеңіз немесе әдіс шақырыңыз.', s.line);
        expr(e, sc); return;
      }
      case 'if':
        features.add('if');
        need(s.cond, sc, 'bool', 'if шарты');
        stmt(s.then, newScope(sc));
        if (s.els) stmt(s.els, newScope(sc));
        return;
      case 'while': case 'do':
        need(s.cond, sc, 'bool', 'while шарты');
        loop(s.k, () => stmt(s.body, newScope(sc))); return;
      case 'for': {
        const inner = newScope(sc);
        if (s.init) stmt(s.init, inner);
        if (s.cond) need(s.cond, inner, 'bool', 'for шарты');
        for (const x of s.step) {
          if (!['assign','incdec','call','method'].includes(x.k)) fail('for-дың үшінші бөлігінде i++ сияқты амал болуы керек.', s.line);
          expr(x, inner);
        }
        loop('for', () => stmt(s.body, newScope(inner))); return;
      }
      case 'foreach': {
        const seq = value(s.seq, sc);
        if (seq !== 'string' && !seq.endsWith('[]')) fail('foreach тек массивті немесе мәтінді аралайды.', s.line);
        const el = seq === 'string' ? 'char' : seq.slice(0, -2);
        const type = s.type === 'var' ? el : s.type;
        if (!assignable(type, el)) fail('Массив элементтері «' + el + '», ал сіз «' + type + '» деп жаздыңыз.', s.line);
        const inner = newScope(sc);
        declare(inner, s.name, type, s.line).isLoopVar = true;
        loop('foreach', () => stmt(s.body, newScope(inner))); return;
      }
      case 'switch': {
        features.add('switch');
        const t = value(s.value, sc), inner = newScope(sc), seen = new Set();
        breakDepth++;
        for (const sec of s.sections) {
          for (const l of sec.labels) {
            if (l && l.k !== 'lit' && !(l.k === 'unary' && l.e.k === 'lit')) fail('case мәні тұрақты болуы керек.', l.line);
            if (l) need(l, inner, t, 'case мәні');
            const key = l ? JSON.stringify(l.k === 'lit' ? l.v : -l.e.v) : 'default';
            if (seen.has(key)) fail('Бірдей case екі рет жазылған.', sec.line);
            seen.add(key);
          }
          sec.list.forEach(x => stmt(x, inner));
          const last = sec.list[sec.list.length - 1];
          if (!last || !exits(last)) fail('Әр case соңында break; болуы керек.', sec.line);
        }
        breakDepth--; return;
      }
      case 'break': if (!breakDepth) fail('break тек цикл немесе switch ішінде жазылады.', s.line); return;
      case 'continue': if (!loopDepth) fail('continue тек цикл ішінде жазылады.', s.line); return;
      case 'return':
        if (!current) { if (s.value) fail('Мәнді тек әдіс ішінен қайтаруға болады.', s.line); return; }
        if (current.ret === 'void') { if (s.value) fail('void әдісі мән қайтармайды.', s.line); }
        else { if (!s.value) fail('return сөзінен кейін «' + current.ret + '» мәні керек.', s.line); need(s.value, sc, current.ret, 'Қайтарылатын мән'); }
        return;
    }
  }
  function loop(kind, run) {
    features.add(kind === 'do' ? 'while' : kind); features.add('loop');
    if (loopDepth) features.add('nested');
    loopDepth++; breakDepth++;
    run();
    loopDepth--; breakDepth--;
  }
  const exits = (s) => s.k === 'break' || s.k === 'return' || s.k === 'continue' || (s.k === 'block' && s.list.some(exits)) || (s.k === 'if' && !!s.els && exits(s.then) && exits(s.els));
  const hasBreak = (s) => !!s && (s.k === 'break' || (s.k === 'block' && s.list.some(hasBreak)) || (s.k === 'if' && (hasBreak(s.then) || hasBreak(s.els))));
  function returns(s) {
    switch (s.k) {
      case 'return': return true;
      case 'block': return s.list.some(returns);
      case 'if': return !!s.els && returns(s.then) && returns(s.els);
      case 'while': return s.cond.k === 'lit' && s.cond.v === true && !hasBreak(s.body);
      case 'switch': return s.sections.some(x => x.labels.includes(null)) && s.sections.every(x => x.list.some(returns));
      default: return false;
    }
  }

  const top = newScope(null);
  const methodScopes = [];
  const snapshot = () => { const s = newScope(null); top.vars.forEach((v, k) => s.vars.set(k, v)); return s; };
  for (let i = 0; i <= prog.main.length; i++) {
    for (const m of prog.methods) if (m.at === i) methodScopes.push([m, snapshot()]);
    if (i < prog.main.length) stmt(prog.main[i], top);
  }
  for (const [m, outer] of methodScopes) {
    current = m;
    const sc = newScope(outer, true);
    m.params.forEach(p => declare(sc, p.name, p.type, m.line));
    m.body.list.forEach(x => stmt(x, sc));
    if (m.ret !== 'void' && !returns(m.body)) fail('«' + m.name + '» әдісі барлық жағдайда мән қайтаруы (return) керек.', m.line);
    current = null;
  }
  if ([...methods.keys()].some(n => called.has(n))) features.add('call');
  return { features, methods };
}

/* ───────── Орындау ───────── */
const LIMIT = { steps: 100000, output: 6000, moves: 400, depth: 200, array: 10000 };
const BREAK = { s: 'break' }, CONTINUE = { s: 'continue' };

function format(v, type) {
  if (type === 'bool') return v ? 'True' : 'False';
  if (type === 'double') return Number.isNaN(v) ? 'NaN' : v === Infinity ? '∞' : v === -Infinity ? '-∞' : String(v);
  if (type.endsWith('[]')) return 'System.' + ({ int: 'Int32', double: 'Double', bool: 'Boolean', string: 'String', char: 'Char' })[type.slice(0, -2)] + '[]';
  return String(v);
}
const num = (v, t) => t === 'char' ? v.charCodeAt(0) : v;
function convert(v, from, to) {
  if (from === to) return v;
  if (to === 'double') return num(v, from);
  if (to === 'int') {
    const n = num(v, from);
    if (!(n > -2147483649 && n < 2147483648)) return -2147483648;
    return Math.trunc(n) | 0;
  }
  if (to === 'char') return String.fromCharCode(Math.trunc(num(v, from)) & 0xffff);
  return v;
}

function execute(prog, info, opts) {
  const events = [];
  let out = '', steps = 0, depth = 0, moves = 0, line = 1;
  const world = opts.world || {};
  const tick = (l) => {
    if (l) line = l;
    if (++steps > LIMIT.steps) crash('Цикл тоқтамай жатыр (шексіз цикл). Шартты және санауышты (i++) тексеріңіз.', line);
  };
  const env = (parent) => ({ vars: new Map(), parent });
  const find = (en, name) => { for (let e = en; e; e = e.parent) if (e.vars.has(name)) return e.vars.get(name); return null; };
  const globals = env(null);

  function write(text, l) {
    out += text;
    if (out.length > LIMIT.output) crash('Консольге тым көп мәтін шықты. Цикл шартын тексеріңіз.', l);
    events.push({ type: 'out', text, line: l });
  }
  function str(s, l) { if (s.length > LIMIT.output) crash('Мәтін тым ұзарып кетті.', l); return s; }

  function apiCall(name, args, l) {
    const def = opts.api[name], quiet = def.ret && def.ret !== 'void';
    if (!quiet && ++moves > LIMIT.moves) crash('Командалар тым көп орындалды. Цикл шартын тексеріңіз.', l);
    const result = def.run(world, args, (m) => crash(m, l));
    if (!quiet) events.push({ type: 'call', name, args, state: JSON.parse(JSON.stringify(world)), line: l });
    return Array.isArray(result) ? result.slice() : result;
  }

  /* сол жақ мән (айнымалы не массив элементі) */
  function ref(e, en) {
    if (e.k === 'var') {
      const cell = find(en, e.name);
      if (!cell) crash('«' + e.name + '» айнымалысы әлі құрылмаған.', e.line);
      return {
        get: () => { if (cell.v === undefined) crash('«' + e.name + '» айнымалысына мән берілмеген.', e.line); return cell.v; },
        set: (v) => { cell.v = v; }
      };
    }
    const arr = ev(e.obj, en), i = convert(ev(e.index, en), e.index.type, 'int');
    bounds(arr, i, e.line);
    return { get: () => arr[i], set: (v) => { arr[i] = v; } };
  }
  function bounds(a, i, l) {
    if (i < 0 || i >= a.length) crash('Индекс шекарадан шығып кетті (IndexOutOfRangeException): индекс ' + i + ', ал ұзындық ' + a.length + '. Индекстер 0-ден ' + (a.length - 1) + '-ге дейін.', l);
  }
  function arith(op, a, b, type, l) {
    if (type === 'double') return op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : op === '/' ? a / b : a % b;
    if ((op === '/' || op === '%') && b === 0) crash('Нөлге бөлуге болмайды (DivideByZeroException).', l);
    if (op === '+') return (a + b) | 0;
    if (op === '-') return (a - b) | 0;
    if (op === '*') return Math.imul(a, b);
    if (op === '/') return (a / b) | 0;
    return (a % b) | 0;
  }

  function ev(e, en) {
    switch (e.k) {
      case 'lit': return e.v;
      case 'paren': return ev(e.e, en);
      case 'var': return ref(e, en).get();
      case 'interp': return str(e.parts.map(p => {
        if (typeof p === 'string') return p;
        const v = ev(p.e, en);
        if (p.format !== null) return num(v, p.e.type).toFixed(p.format.length > 1 ? Number(p.format.slice(1)) : 2);
        return format(v, p.e.type);
      }).join(''), e.line);
      case 'unary': {
        const v = ev(e.e, en);
        if (e.op === '!') return !v;
        const n = num(v, e.e.type);
        if (e.op === '+') return n;
        return e.type === 'double' ? -n : (-n) | 0;
      }
      case 'cast': return convert(ev(e.e, en), e.e.type, e.to);
      case 'bin': {
        const op = e.op, a = ev(e.l, en);
        if (op === '&&') return a && ev(e.r, en);
        if (op === '||') return a || ev(e.r, en);
        const b = ev(e.r, en), at = e.l.type, bt = e.r.type;
        if (e.type === 'string') return str(format(a, at) + format(b, bt), e.line);
        const x = numeric(at) ? num(a, at) : a, y = numeric(bt) ? num(b, bt) : b;
        switch (op) {
          case '==': return x === y;
          case '!=': return x !== y;
          case '<': return x < y;
          case '>': return x > y;
          case '<=': return x <= y;
          case '>=': return x >= y;
        }
        return arith(op, x, y, e.type, e.line);
      }
      case 'cond': { const pick = ev(e.c, en) ? e.a : e.b; return convert(ev(pick, en), pick.type, e.type); }
      case 'assign': {
        const r = ref(e.target, en), t = e.target.type;
        let v;
        if (e.op === '=') v = convert(ev(e.value, en), e.value.type, t);
        else {
          const old = r.get(), rhs = ev(e.value, en);
          if (t === 'string') v = str(old + format(rhs, e.value.type), e.line);
          else v = arith(e.op[0], old, num(rhs, e.value.type), t, e.line);
        }
        r.set(v); return v;
      }
      case 'incdec': {
        const r = ref(e.target, en), t = e.target.type, old = r.get();
        const n = num(old, t) + (e.op === '++' ? 1 : -1);
        const v = t === 'double' ? n : t === 'char' ? String.fromCharCode(n & 0xffff) : n | 0;
        r.set(v);
        return e.prefix ? v : old;
      }
      case 'newarr': {
        const elem = e.elem;
        if (e.items) return e.items.map(it => convert(ev(it, en), it.type, elem));
        const n = ev(e.size, en);
        const len = convert(n, e.size.type, 'int');
        if (len < 0 || len > LIMIT.array) crash('Массив өлшемі 0 мен ' + LIMIT.array + ' аралығында болуы керек.', e.line);
        return new Array(len).fill(elem === 'string' ? '' : elem === 'bool' ? false : elem === 'char' ? '\0' : 0);
      }
      case 'index': {
        const o = ev(e.obj, en), i = convert(ev(e.index, en), e.index.type, 'int');
        bounds(o, i, e.line);
        return o[i];
      }
      case 'member':
        if (e.obj.type === 'static') return e.name === 'MaxValue' ? 2147483647 : -2147483648;
        return ev(e.obj, en).length;
      case 'method': return methodCall(e, en);
      case 'call': {
        const m = info.methods.get(e.name);
        if (!m) {
          const def = opts.api[e.name];
          tick(e.line);
          return apiCall(e.name, e.args.map((a, i) => convert(ev(a, en), a.type, def.params[i])), e.line);
        }
        const inner = env(globals);
        m.params.forEach((p, i) => inner.vars.set(p.name, { v: convert(ev(e.args[i], en), e.args[i].type, p.type) }));
        tick(e.line);
        if (++depth > LIMIT.depth) crash('Әдіс өзін тым көп шақырды (StackOverflowException). Тоқтау шартын тексеріңіз.', e.line);
        const sig = list(m.body.list, inner);
        depth--;
        return sig && sig.s === 'return' ? sig.v : undefined;
      }
    }
  }
  function methodCall(e, en) {
    const vals = () => e.args.map(a => ev(a, en));
    if (e.static) {
      const v = vals(), t = e.args.map(a => a.type);
      if (e.static === 'Console') {
        const text = v.length ? (t[0].endsWith('[]') && t[0] !== 'char[]' ? format(v[0], t[0]) : t[0] === 'char[]' ? v[0].join('') : format(v[0], t[0])) : '';
        write(e.name === 'WriteLine' ? text + '\n' : text, e.line);
        return;
      }
      if (e.static === 'Math') {
        const n = v.map((x, i) => num(x, t[i]));
        if (e.name === 'Abs' && e.type === 'int' && n[0] === -2147483648) crash('Math.Abs: мән тым үлкен (OverflowException).', e.line);
        return Math[e.name.toLowerCase()](...n);
      }
      if (e.name === 'ToString') return format(v[0], t[0]);
      if (t[0] === 'string') {
        if (!/^\s*[+-]?\d+\s*$/.test(v[0]) || Math.abs(Number(v[0])) > 2147483647) crash('«' + v[0] + '» мәтінін санға айналдыру мүмкін емес (FormatException).', e.line);
        return Number(v[0]) | 0;
      }
      if (t[0] === 'bool') return v[0] ? 1 : 0;
      const x = num(v[0], t[0]), f = Math.floor(x), diff = x - f;
      return (diff > 0.5 ? f + 1 : diff < 0.5 ? f : (f % 2 === 0 ? f : f + 1)) | 0;
    }
    const o = ev(e.obj, en), v = vals();
    if (e.name === 'ToString') return format(o, e.obj.type);
    if (e.name === 'ToUpper') return o.toUpperCase();
    if (e.name === 'ToLower') return o.toLowerCase();
    return o.includes(v[0]);
  }

  function list(stmts, en) {
    for (const s of stmts) { const sig = run(s, en); if (sig) return sig; }
    return null;
  }
  function run(s, en) {
    tick(s.line);
    switch (s.k) {
      case 'block': return list(s.list, env(en));
      case 'decl':
        for (const d of s.decls) {
          const cell = { v: undefined };
          if (d.init) cell.v = convert(ev(d.init, en), d.init.type, d.type);
          en.vars.set(d.name, cell);
        }
        return null;
      case 'exprstmt': ev(s.expr, en); return null;
      case 'if':
        if (ev(s.cond, en)) return run(s.then, env(en));
        return s.els ? run(s.els, env(en)) : null;
      case 'while':
        while (ev(s.cond, en)) {
          tick(s.line);
          const sig = run(s.body, env(en));
          if (sig === BREAK) break;
          if (sig && sig !== CONTINUE) return sig;
        }
        return null;
      case 'do':
        do {
          tick(s.line);
          const sig = run(s.body, env(en));
          if (sig === BREAK) break;
          if (sig && sig !== CONTINUE) return sig;
        } while (ev(s.cond, en));
        return null;
      case 'for': {
        const inner = env(en);
        if (s.init) run(s.init, inner);
        while (!s.cond || ev(s.cond, inner)) {
          tick(s.line);
          const sig = run(s.body, env(inner));
          if (sig === BREAK) break;
          if (sig && sig !== CONTINUE) return sig;
          for (const x of s.step) ev(x, inner);
        }
        return null;
      }
      case 'foreach': {
        const seq = ev(s.seq, en);
        const el = s.seq.type === 'string' ? 'char' : s.seq.type.slice(0, -2);
        const type = s.type === 'var' ? el : s.type;
        for (let i = 0; i < seq.length; i++) {
          tick(s.line);
          const inner = env(en);
          inner.vars.set(s.name, { v: convert(seq[i], el, type) });
          const sig = run(s.body, inner);
          if (sig === BREAK) break;
          if (sig && sig !== CONTINUE) return sig;
        }
        return null;
      }
      case 'switch': {
        const v = ev(s.value, en), t = s.value.type;
        const same = (l) => l && (numeric(t) ? num(ev(l, en), l.type) === num(v, t) : ev(l, en) === v);
        const sec = s.sections.find(x => x.labels.some(same)) || s.sections.find(x => x.labels.includes(null));
        if (!sec) return null;
        const sig = list(sec.list, env(en));
        return sig === BREAK ? null : sig;
      }
      case 'break': return BREAK;
      case 'continue': return CONTINUE;
      case 'return': return { s: 'return', v: s.value ? convert(ev(s.value, en), s.value.type, currentRet(s)) : undefined };
      default: return null;
    }
  }
  const retTypes = new Map();
  (function mapReturns() {
    const walk = (node, ret) => {
      if (!node || typeof node !== 'object') return;
      if (Array.isArray(node)) return node.forEach(n => walk(n, ret));
      if (node.k === 'return') retTypes.set(node, ret);
      for (const key of ['list', 'then', 'els', 'body', 'sections']) if (node[key]) walk(node[key], ret);
    };
    for (const m of prog.methods) walk(m.body, m.ret);
  })();
  function currentRet(s) { return retTypes.get(s) || s.value.type; }

  let error = null;
  try { list(prog.main, globals); }
  catch (err) {
    if (err instanceof CsError) error = err;
    else if (err instanceof RangeError) error = new CsError('Әдіс өзін тым көп шақырды (StackOverflowException).', line, 'runtime');
    else throw err;
  }
  return { events, output: out, error, features: info.features, world };
}

function runCSharp(source, opts) {
  opts = opts || {};
  try {
    const prog = parse(source);
    const info = check(prog, opts);
    return execute(prog, info, opts);
  } catch (err) {
    let e = err;
    if (!(e instanceof CsError)) {
      if (e instanceof RangeError) e = new CsError('Код тым күрделі, оны жеңілдетіңіз.', 1, 'compile');
      else e = new CsError('Бұл кодты оқу мүмкін болмады. Жақшалар мен ; белгілерін тексеріңіз.', 1, 'compile');
    }
    return { events: [], output: '', error: e, features: new Set(), world: opts.world || {} };
  }
}

const api = { runCSharp };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else root.CSharp = api;
})(typeof window !== 'undefined' ? window : globalThis);
