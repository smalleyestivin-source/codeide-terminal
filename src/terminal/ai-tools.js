/* Herramientas para una IA dentro de la terminal. SOLO modo personal: apagado por defecto.
   Activar: CODEIDE_TERMINAL_CONFIG.aiTools = 'personal'. Todas las rutas quedan dentro de /home/proyectos. */
(function (root) {
'use strict';
const BASE = '/home/proyectos';
const T = root.CodeIDETerm;

function enabled() { return (root.CODEIDE_TERMINAL_CONFIG || {}).aiTools === 'personal'; }

class AITools {
  constructor(shell) {
    if (!enabled()) throw new Error('Herramientas de IA desactivadas (aiTools no es "personal")');
    this.sh = shell; this.log = [];
    this.sh.fs.mkdir(BASE, '/', true);
  }
  // Convierte una ruta del usuario/IA en una ruta absoluta y comprueba que siga dentro de BASE.
  resolve(p) {
    if (typeof p !== 'string') throw new Error('ruta no válida');
    if (p === '' || p === '.' || p === '/') return BASE;
    const abs = this.sh.fs.abs(BASE + '/' + p.replace(/^\/+/, ''), '/');
    if (abs !== BASE && !abs.startsWith(BASE + '/')) throw new Error('ruta fuera de proyectos/: ' + p);
    return abs;
  }
  async callAsync(tool, args) {
    const fn = this[tool];
    if (typeof fn !== 'function' || !tool.startsWith('t_')) return this.record(tool, args, { error: 'herramienta desconocida: ' + tool });
    try { return this.record(tool, args, { value: await fn.call(this, args || {}) }); }
    catch (e) { return this.record(tool, args, { error: e.message }); }
  }
  record(tool, args, result) { this.log.push({ at: new Date().toISOString(), tool, args, ok: !result.error }); return result; }
  call(tool, args) {
    const fn = this[tool];
    if (typeof fn !== 'function' || !tool.startsWith('t_')) return this.record(tool, args, { error: 'herramienta desconocida: ' + tool });
    try { return this.record(tool, args, { value: fn.call(this, args || {}) }); }
    catch (e) { return this.record(tool, args, { error: e.message }); }
  }
  t_list({ path = '' }) {
    const abs = this.resolve(path), n = this.sh.fs.get(abs, '/');
    if (!n) throw new Error(path + ': no existe');
    if (n.type !== 'dir') throw new Error(path + ': no es una carpeta');
    return Object.keys(n.children).sort().map(k => n.children[k].type === 'dir' ? k + '/' : k);
  }
  t_read({ path }) {
    const d = this.sh.fs.read(this.resolve(path), '/');
    if (d === null) throw new Error(path + ': no existe');
    return d;
  }
  t_lines({ path, from = 1, to }) {
    const lines = this.t_read({ path }).split('\n');
    const a = Math.max(1, from | 0), b = Math.min(lines.length, to === undefined ? lines.length : to | 0);
    const out = []; for (let i = a; i <= b; i++) out.push(i + ': ' + lines[i - 1]);
    return out.join('\n');
  }
  t_search({ path = '', text }) {
    if (!text) throw new Error('falta el texto a buscar');
    const hits = [];
    const walk = (abs, rel) => {
      const n = this.sh.fs.get(abs, '/'); if (!n) return;
      if (n.type === 'file') { n.data.split('\n').forEach((l, i) => { if (l.includes(text)) hits.push(rel + ':' + (i + 1) + ': ' + l.trim()); }); return; }
      for (const k of Object.keys(n.children)) walk(abs + '/' + k, rel ? rel + '/' + k : k);
    };
    walk(this.resolve(path), path);
    return hits.slice(0, 200);
  }
  t_write({ path, content }) {
    if (typeof content !== 'string') throw new Error('content debe ser texto');
    const abs = this.resolve(path);
    this.sh.fs.mkdir(abs.slice(0, abs.lastIndexOf('/')) || BASE, '/', true);
    this.sh.fs.write(abs, '/', content);
    return 'escrito ' + path + ' (' + content.length + ' caracteres)';
  }
  // Ejecuta el archivo principal de una carpeta de proyecto, con los motores y límites de la terminal.
  async t_run({ path = '' }) {
    const dir = this.resolve(path), node = this.sh.fs.get(dir, '/');
    if (!node || node.type !== 'dir') throw new Error(path + ': no es una carpeta de proyecto');
    const main = ['main.py', 'index.py', 'main.js', 'index.js'].find(n => node.children[n] && node.children[n].type === 'file');
    if (!main) throw new Error('no hay main.py ni main.js en ' + path);
    const src = node.children[main].data, eng = this.sh.eng[main.endsWith('.py') ? 'py' : 'js'];
    if (!eng) throw new Error('motor no disponible para ' + main);
    const out = [], errs = [], io = this.sh.io, prev = io;
    this.sh.io = { print: t => out.push(String(t)), printErr: t => errs.push(String(t)), clear() {} };
    try { await eng.run(src, this.sh.io); } finally { this.sh.io = prev; }
    return { salida: out.join('\n'), errores: errs.join('\n') };
  }
}

const api = { AITools, enabled, BASE };
if (T) T.AITools = AITools;
root.CodeIDEAITools = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
