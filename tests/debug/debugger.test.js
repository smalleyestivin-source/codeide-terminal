// node tests/debug/debugger.test.js — prueba el depurador con Python REAL (python3 del sistema); NO prueba Pyodide ni el teléfono
const assert = require('assert'), cp = require('child_process');
require('../../src/terminal/terminal.js');
const D = require('../../src/terminal/debugger.js');
let pass = 0; const ok = (n, f) => { try { f(); pass++; console.log('  ok  ' + n); } catch (e) { console.log('FALLA ' + n + ': ' + e.message); process.exitCode = 1; } };
function py(code) { const r = cp.spawnSync('python3', ['-c', D.RECORDER + "\n__codeide_run('" + D.b64utf8(code) + "')\n"], { encoding: 'utf8', input: '', maxBuffer: 64 * 1024 * 1024 }); return { lines: r.stdout.split('\n').filter(Boolean), err: r.stderr }; }
function rec(code) { const r = py(code); const x = D.parseRecording(r.lines); assert.ok(x, 'sin grabación: ' + r.err); return x; }
const ex = (code) => D.explain(rec(code), code.split('\n'));

console.log('Grabación');
let r = rec('def total(xs):\n    s = 0\n    for x in xs:\n        s = s + x\n    return s\nprint(total([1, 2, 3]))\n');
ok('programa correcto: sin error, salida real y pasos grabados', () => { assert.strictEqual(r.err, null); assert.strictEqual(r.out, '6\n'); assert.ok(r.steps.length >= 10); });
ok('la pila de funciones se graba', () => assert.ok(r.steps.some(s => s[1] === 'total' && s[4].join('>') === '<module>>total')));
ok('la salida del usuario no se mezcla con la grabación (una sola línea en stdout)', () => assert.strictEqual(py('print("hola")\nprint("otra")').lines.length, 1));
ok('texto con acentos y emoji viaja intacto', () => assert.strictEqual(rec('print("hola ñ áé 😀")').out, 'hola ñ áé 😀\n'));
ok('recursión muy profunda: la grabación sigue siendo de tamaño razonable', () => { const r2 = py('def f(n):\n    return f(n + 1)\nf(0)\n'); assert.ok(r2.lines[0].length < 1500000, String(r2.lines[0].length)); assert.ok(D.parseRecording(r2.lines).steps.some(s => /^\.\.\.\+/.test(s[4][0]))); });
ok('sys.exit() no cuenta como error', () => assert.strictEqual(rec('import sys\nx = 1\nsys.exit(0)\n').err, null));
ok('error de sintaxis: sin pasos y con línea', () => { const x = rec('def f(:\n    pass\n'); assert.strictEqual(x.steps.length, 0); assert.strictEqual(x.err.type, 'SyntaxError'); assert.strictEqual(x.err.line, 1); });
const t0 = Date.now(); r = rec('while True:\n    x = 1\n');
ok('bucle infinito: se corta por un límite (pasos o memoria), rápido', () => { assert.ok(['pasos', 'tamaño'].includes(r.stop)); assert.ok(r.steps.length <= 50000); assert.ok(Date.now() - t0 < 12000); });
ok('programa largo (20 000 iteraciones) se graba completo sin cortarse', () => { const x = rec('total = 0\nfor i in range(20000):\n    total = total + i\nprint(total)\n'); assert.strictEqual(x.stop, null); assert.ok(x.steps.length > 38000); assert.strictEqual(x.out, '199990000\n'); });
ok('programa que no ejecuta ninguna línea se marca como no rastreable', () => assert.strictEqual(rec('x = 1\n').traced, true));

console.log('Explicaciones (salen de lo grabado)');
ok('None escondido en una lista', () => { const e = ex('def total(items):\n    s = 0\n    for i in items:\n        s = s + i\n    return s\ndata = [1, 2, None, 4]\nprint(total(data))\n'); assert.ok(/TypeError en la línea 4/.test(e) && /«i» vale None/.test(e) && /s: 0 → 1 → 3/.test(e), e); });
ok('nombre mal escrito: sugiere el correcto', () => assert.ok(/¿Quisiste decir «total»\?/.test(ex('total = 5\nprint(totl)\n'))));
ok('nombre inexistente sin parecido', () => assert.ok(/no está definido en este punto/.test(ex('x = 1\nprint(zzzzzz)\n'))));
ok('IndexError: dice cuántos elementos tiene la lista', () => assert.ok(/«data» tiene 3 elementos: los índices válidos van de 0 a 2/.test(ex('data = [1, 2, 3]\nprint(data[5])\n'))));
ok('división por cero: señala la variable', () => assert.ok(/«b» vale 0/.test(ex('a = 10\nb = 0\nprint(a / b)\n'))));
ok('KeyError: muestra el diccionario', () => assert.ok(/«d» = \{'a': 1\}: esa clave no está ahí/.test(ex("d = {'a': 1}\nprint(d['b'])\n"))));
ok('texto + número', () => assert.ok(/mezclando texto con números/.test(ex('n = 5\nprint("edad: " + n)\n'))));
ok('módulo que no existe', () => assert.ok(/biblioteca estándar/.test(ex('import modulo_que_no_existe\n'))));
ok('recursión infinita', () => assert.ok(/caso base/.test(ex('def f(n):\n    return f(n + 1)\nf(0)\n'))));
ok('input() explica la limitación', () => assert.ok(/input\(\) todavía no está disponible/.test(ex('x = input()\nprint(x)\n'))));
ok('bucle infinito: dice qué línea se repite más', () => { const e = ex('while True:\n    x = 1\n'); assert.ok(/se ejecutó \d+ veces/.test(e) && /bucle/.test(e), e); });
ok('programa sin errores', () => assert.strictEqual(ex('x = 1\n'), 'El programa terminó sin errores.'));

console.log('Navegación');
const code = 'x = 1\nfor i in range(3):\n    x = x + i\nprint(x)\n';
let d = new D.Debugger(rec(code), code, 't.py'); const run = c => d.command(c).text;
ok('empieza en el paso 1 señalando la línea que va a ejecutarse', () => { assert.ok(/\[1\/\d+\] línea 1/.test(d.view()) && /▶ x = 1/.test(d.view())); });
ok('Enter avanza y muestra qué variable cambió', () => { const a = run(''), b = run(''); assert.ok(/línea 2/.test(a) && /x = 1 \(nueva\)/.test(a), a); assert.ok(/línea 3/.test(b) && /i = 0 \(nueva\)/.test(b), b); });
ok('p retrocede, i/f saltan al inicio y al final', () => { run('f'); assert.ok(/✔ Última línea/.test(d.view())); assert.ok(/primer paso/.test(run('i') + run('p'))); });
ok('c N salta a la próxima vez que se ejecuta esa línea', () => { run('i'); assert.ok(/línea 3/.test(run('c 3'))); const a = d.i; run('c 3'); assert.ok(d.i > a); });
ok('c N de una línea que no existe', () => assert.ok(/no se ejecutó/.test(run('c 99'))));
ok('w x muestra el historial de la variable', () => { const h = run('w x'); assert.ok(/valor|paso/.test(h) && /1/.test(h) && /4/.test(h), h); });
ok('v lista las variables con su longitud cuando aplica', () => { run('f'); assert.ok(/x = 4/.test(run('v'))); });
ok('o muestra la salida solo hasta el paso actual', () => { run('i'); assert.ok(/todavía no imprimió/.test(run('o'))); assert.strictEqual(run('o todo'), '4'); });
ok('comando desconocido y ayuda', () => { assert.ok(/no reconocido/.test(run('zzz'))); assert.ok(/Enter = siguiente/.test(run('?'))); });
ok('q cierra el depurador', () => assert.strictEqual(d.command('q').exit, true));
ok('al final del programa con error, avisa y remite a e', () => { const c = 'a = 1\nb = 0\nprint(a / b)\n'; d = new D.Debugger(rec(c), c, 'e.py'); run('f'); assert.ok(/Aquí falla: ZeroDivisionError/.test(d.view())); });

console.log('Integración con la terminal (motor Python simulado con python3 real)');
(async () => {
  const T = globalThis.CodeIDETerm, s = new T.WebSession(); let o = ''; s.onData = x => { o += x; };
  s.sh.eng.py = { run: async (c, io) => { const r = cp.spawnSync('python3', ['-c', c], { encoding: 'utf8', input: '' }); r.stdout.split('\n').filter(Boolean).forEach(l => io.print(l)); if (r.stderr) io.printErr(r.stderr); }, kill() {} };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  await s.start(); s.sh.fs.write('t.py', s.sh.cwd, 'a = 1\nb = a + 1\nprint(b)\n');
  o = ''; s.input('help\r'); await wait(30); ok('help menciona debug', () => assert.ok(o.includes('debug <archivo.py>')));
  o = ''; s.input('debug nada.py\r'); await wait(30); ok('archivo inexistente: error claro', () => assert.ok(o.includes('nada.py: no existe')));
  o = ''; s.input('debug t.py\r'); await wait(400); ok('debug graba, muestra el primer paso y cambia el prompt', () => assert.ok(o.includes('Grabados 3 pasos') && o.includes('(debug)') && o.includes('▶ a = 1')));
  o = ''; s.input('\r'); await wait(30); ok('Enter vacío avanza un paso', () => assert.ok(o.includes('[2/3]')));
  o = ''; s.input('q\r'); await wait(30); ok('q vuelve al prompt normal', () => assert.ok(o.includes('Depurador cerrado') && o.includes('codeide')));
  console.log(`\n${pass} pruebas superadas` + (process.exitCode ? ' — HAY FALLAS' : ''));
})();
