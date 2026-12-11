/* Enrutador de comandos: decide a qué motor va cada comando (web, Python web, JavaScript, Linux).
   Sin ejecutar nada: solo decide. Si hay más de un motor posible para un comando (por ejemplo python),
   el usuario elige, y la elección se puede recordar. Ver docs/ROADMAP.md. */
(function (root) {
'use strict';
const WEB_CMDS = ['help', 'ls', 'cd', 'pwd', 'cat', 'mkdir', 'touch', 'rm', 'echo', 'date', 'clear', 'run', 'debug', 'estado', 'ajustes'];
const PY_NAMES = ['python', 'python3'];

// ctx: { webPy: bool, linux: bool, linuxCmds: [nombres que existen en Linux], pref: { python: 'ask'|'web'|'linux' } }
function route(cmd, ctx) {
  const c = ctx || {}, pref = (c.pref && c.pref.python) || 'ask';
  if (WEB_CMDS.includes(cmd)) return { target: 'web' };
  if (cmd === 'py') return c.webPy ? { target: 'py' } : { target: 'none', error: 'py: Python web no está disponible' };
  if (cmd === 'js') return { target: 'js' };
  if (PY_NAMES.includes(cmd)) {
    const opts = [];
    if (c.webPy) opts.push('web');
    const linuxPy = PY_NAMES.some(n => (c.linuxCmds || []).includes(n));   // en Alpine el comando es python3
    if (c.linux && linuxPy) opts.push('linux');
    if (opts.length === 0) return { target: 'none', error: cmd + ': no hay Python disponible' };
    if (opts.length === 1) return { target: opts[0], note: 'Solo hay un Python disponible: ' + (opts[0] === 'web' ? 'Python web' : 'Python Linux') };
    if (pref === 'web' || pref === 'linux') return { target: pref };
    return { target: 'ask', options: opts };
  }
  if (c.linux && (c.linuxCmds || []).includes(cmd)) return { target: 'linux' };
  return { target: 'none', error: cmd + ': comando no encontrado (escribe help)' };
}

// Texto de la pregunta cuando hay dos Pythons.
function askText() {
  return ['Hay dos Python disponibles:',
    '  1) Python web (Pyodide): listo al instante, sin instalar nada, biblioteca limitada',
    '  2) Python Linux (Alpine): completo, hay que tenerlo instalado (apk add python3)',
    '¿Cuál usar? (1/2)  — añade "siempre" para recordar, por ejemplo: 2 siempre'].join('\n');
}
// Convierte la respuesta del usuario en { target, remember }.
function answer(text) {
  const m = /^\s*([12])\s*(siempre)?\s*$/i.exec(text || '');
  if (!m) return null;
  return { target: m[1] === '1' ? 'web' : 'linux', remember: !!m[2] };
}

const api = { route, askText, answer, WEB_CMDS };
root.CodeIDERouter = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
