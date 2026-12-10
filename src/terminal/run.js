/* Comando `run` de la terminal web: ejecuta el archivo principal de un proyecto según su extensión.
   Contrato: ver INTEGRATION.md. Carpeta de proyectos: proyectos/ (por verificar con el editor). */
(function (root) {
'use strict';
const T = root.CodeIDETerm;
const MAIN = ['main.py', 'index.py', 'main.js', 'index.js', 'index.html'];
const PROJECTS = 'proyectos';

function pickMain(fs, dir) {
  const d = fs.get(dir, '/'); if (!d || d.type !== 'dir') return null;
  for (const name of MAIN) if (d.children[name] && d.children[name].type === 'file') return name;
  const any = Object.keys(d.children).sort().find(k => d.children[k].type === 'file'); return any || null;
}
function safeProjectPath(p) {
  // Rechaza rutas que salgan de proyectos/ (sin «..» ni rutas absolutas).
  if (!p || p.startsWith('/') || p.split('/').includes('..')) return null;
  return PROJECTS + '/' + p.replace(/^\.\//, '');
}

if (T && T.ShellCore) {
  const SC = T.ShellCore, origRun = SC.prototype.run, origHelp = SC.prototype.cmds.help;
  SC.prototype.cmds.help = function () { return origHelp.call(this) + '\n  run [archivo]        ejecuta el archivo principal del proyecto'; };
  SC.prototype.runFile = async function (file) {
    if (!/\.(py|js)$/.test(file)) {
      if (/\.html?$/.test(file)) { this.io.print(file + ': HTML se abrirá en la vista previa del editor (aún no disponible en la terminal).'); return; }
      throw new Error('run: no sé ejecutar ' + file + ' (solo .py y .js)');
    }
    const src = this.fs.read(file, this.cwd); if (src === null) throw new Error(file + ': no existe');
    if (/\.py$/.test(file)) return this.script('py', src);
    return this.script('js', src);
  };
  SC.prototype.run = async function (line) {
    const m = /^\s*run(?:\s+(\S+))?\s*$/.exec(line);
    if (!m) return origRun.call(this, line);
    try {
      let file = m[1];
      if (!file) { file = pickMain(this.fs, this.cwd); if (!file) throw new Error('run: no hay archivos en este directorio'); }
      return await this.runFile(file);
    } catch (e) { this.io.printErr(e.message); }
  };
}
if (T) { T.safeProjectPath = safeProjectPath; T.pickMain = pickMain; }
if (typeof module !== 'undefined' && module.exports) module.exports = { pickMain, safeProjectPath, PROJECTS };
})(globalThis);
