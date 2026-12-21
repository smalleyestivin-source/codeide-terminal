// node tests/web/phone-storage.test.js — prueba el reflejo con el teléfono (plugin SIMULADO; no es Android real)
const assert = require('assert');
require('../../src/terminal/terminal.js');
const calls = []; let entries = [];
globalThis.Capacitor = { isPluginAvailable: n => n === 'CodeIDEProyectos', Plugins: { CodeIDEProyectos: {
  list: async () => ({ entries }),
  write: async o => { calls.push(['write', o.p, o.data]); },
  mkdir: async o => { calls.push(['mkdir', o.p]); },
  remove: async o => { calls.push(['remove', o.p, o.rec]); } } } };
require('../../src/terminal/phone-storage.js');
const T = globalThis.CodeIDETerm;
let pass = 0; const ok = (n, f) => { try { f(); pass++; console.log('  ok  ' + n); } catch (e) { console.log('FALLA ' + n + ': ' + e.message); process.exitCode = 1; } };
const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  console.log('Rutas');
  ok('/home/x.txt -> x.txt', () => assert.strictEqual(T.phoneStorage.toRel('/home/x.txt'), 'x.txt'));
  ok('/home -> carpeta base', () => assert.strictEqual(T.phoneStorage.toRel('/home'), ''));
  ok('fuera de /home no se refleja', () => assert.strictEqual(T.phoneStorage.toRel('/etc/x'), null));
  console.log('Carga desde el teléfono');
  entries = [{ p: 'mi-web', d: true }, { p: 'mi-web/index.html', d: false, data: '<h1>hola</h1>' }, { p: 'a.py', d: false, data: 'print(1)' }, { p: '../escape', d: false, data: 'x' }];
  const s = new T.WebSession(); let o = ''; s.onData = d => { o += d; };
  await s.start(); await wait(5);
  ok('los archivos del teléfono aparecen en la terminal', () => assert.strictEqual(s.sh.fs.read('a.py', '/home'), 'print(1)'));
  ok('las carpetas también', () => assert.ok(s.sh.fs.get('mi-web', '/home') && s.sh.fs.get('mi-web', '/home').type === 'dir'));
  ok('una ruta con .. se ignora al cargar', () => assert.strictEqual(s.sh.fs.get('../escape', '/home'), s.sh.fs.get('escape', '/home')));
  ok('avisa que proyectos/ está activa', () => assert.ok(o.includes('Carpeta proyectos/ del teléfono activa')));
  console.log('Cambios que se reflejan');
  calls.length = 0;
  s.sh.fs.write('nuevo.txt', '/home', 'hola'); await wait(5);
  ok('crear un archivo se refleja', () => assert.deepStrictEqual(calls.pop(), ['write', 'nuevo.txt', 'hola']));
  s.sh.fs.mkdir('dir1/dir2', '/home', true); await wait(5);
  ok('crear carpetas se refleja, una por una', () => assert.deepStrictEqual(calls.filter(c => c[0] === 'mkdir').map(c => c[1]), ['dir1', 'dir1/dir2']));
  s.sh.fs.remove('nuevo.txt', '/home', false); await wait(5);
  ok('borrar se refleja', () => assert.deepStrictEqual(calls.pop(), ['remove', 'nuevo.txt', false]));
  s.sh.fs.mkdir('/etc', '/', true); calls.length = 0; s.sh.fs.write('/etc/otro.txt', '/home', 'x'); await wait(5);
  ok('un archivo fuera de /home no se envía al teléfono', () => assert.strictEqual(calls.length, 0));
  console.log('Sin teléfono (navegador): no cambia nada');
  globalThis.Capacitor = undefined;
  const v = new T.VFS(null); const c0 = calls.length; v.write('x', '/', 'y');
  ok('sin mirror, escribir funciona igual y no llama a nada', () => { assert.strictEqual(v.read('x', '/'), 'y'); assert.strictEqual(calls.length, c0); });
  console.log(`\n${pass} pruebas superadas` + (process.exitCode ? ' — HAY FALLAS' : ''));
})();
