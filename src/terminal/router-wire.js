/* Conecta el enrutador (router.js) a la terminal web: python/python3 con pregunta, `ajustes` y `estado`.
   Linux todavía no está conectado desde aquí: los comandos de Linux se indican, no se ejecutan. */
(function (root) {
'use strict';
const T = root.CodeIDETerm, R = root.CodeIDERouter;
const KEY = 'codeide.prefs.v1';
function loadPrefs(store) { try { return JSON.parse((store && store.getItem(KEY)) || '{}'); } catch (e) { return {}; } }
function savePrefs(store, p) { try { store && store.setItem(KEY, JSON.stringify(p)); } catch (e) { /* sin almacenamiento: la preferencia solo dura esta sesión */ } }

if (T && T.ShellCore && R) {
  const SC = T.ShellCore, origRun = SC.prototype.run, origHelp = SC.prototype.cmds.help;
  SC.prototype.cmds.help = function () { return origHelp.call(this) + '\n  python [archivo]     Python (pregunta si hay dos)\n  estado               qué motores están disponibles\n  ajustes python web|linux|ask   elegir siempre el mismo Python'; };
  SC.prototype.ctx = function () {
    const p = loadPrefs(this.prefStore);
    return { webPy: !!this.eng.py, linux: !!this.linuxAvailable, linuxCmds: this.linuxCmds || [], pref: { python: p.python || 'ask' } };
  };
  SC.prototype.pyRun = async function (target, rest) {
    if (target === 'web') { try { return await this.script('py', rest); } catch (e) { return this.io.printErr(e.message); } }
    this.io.printErr('Python Linux todavía no está conectado desde la terminal web: abre la pestaña Linux y escribe python3 archivo.py');
  };
  SC.prototype.run = async function (line) {
    if (this.pendingPy) {
      const a = R.answer(line);
      if (!a) { this.io.print('Responde 1 o 2 (o 1 siempre / 2 siempre).'); return; }
      const rest = this.pendingPy; this.pendingPy = null;
      if (a.remember) { const p = loadPrefs(this.prefStore); p.python = a.target; savePrefs(this.prefStore, p); }
      return this.pyRun(a.target, rest);
    }
    const m = /^\s*(\S+)\s*([\s\S]*)$/.exec(line);
    if (!m) return origRun.call(this, line);
    const cmd = m[1], rest = m[2];
    if (cmd === 'python' || cmd === 'python3') {
      const r = R.route(cmd, this.ctx());
      if (r.error) return this.io.printErr(r.error);
      if (r.note) this.io.print(r.note);
      if (r.target === 'ask') { this.pendingPy = rest; return this.io.print(R.askText()); }
      return this.pyRun(r.target, rest);
    }
    if (cmd === 'estado') {
      const c = this.ctx();
      return this.io.print(['Motores:', '  Terminal web: sí', '  Python web (Pyodide): ' + (c.webPy ? 'sí' : 'no'),
        '  Linux (Alpine): ' + (c.linux ? 'sí' : 'no, no conectado desde la terminal web'),
        '  Preferencia de Python: ' + c.pref.python].join('\n'));
    }
    if (cmd === 'ajustes') {
      const v = rest.trim().split(/\s+/)[0];
      if (!v) { const p = loadPrefs(this.prefStore); return this.io.print('Python por defecto: ' + (p.python || 'ask') + '  (cambia con: ajustes python web|linux|ask)'); }
      const p = loadPrefs(this.prefStore);
      const pm = /^python\s+(web|linux|ask)$/.exec(rest.trim());
      if (!pm) return this.io.printErr('Uso: ajustes python web|linux|ask');
      p.python = pm[1]; savePrefs(this.prefStore, p);
      return this.io.print('Python por defecto: ' + pm[1]);
    }
    return origRun.call(this, line);
  };
}
if (typeof module !== 'undefined' && module.exports) module.exports = { loadPrefs, savePrefs, KEY };
})(globalThis);
