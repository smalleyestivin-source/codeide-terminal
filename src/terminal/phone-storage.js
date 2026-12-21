/* Carpeta proyectos/ en el teléfono. La carpeta del teléfono corresponde a /home en la terminal web,
   y Linux la verá montada en /home/proyectos (paso aparte). Solo se activa dentro de la APK (plugin CodeIDEProyectos). */
(function (root) {
'use strict';
const T = root.CodeIDETerm;
const PLUG = () => (root.Capacitor && root.Capacitor.isPluginAvailable && root.Capacitor.isPluginAvailable('CodeIDEProyectos')) ? root.Capacitor.Plugins.CodeIDEProyectos : null;
const toRel = abs => (abs === '/home') ? '' : (abs.startsWith('/home/') ? abs.slice(6) : null);   // fuera de /home no se refleja

function buildTree(entries) {
  const tree = { type: 'dir', children: {} };
  for (const e of entries || []) {
    const parts = String(e.p || '').split('/').filter(Boolean); if (!parts.length || parts.includes('..')) continue;
    let n = tree;
    for (let i = 0; i < parts.length - 1; i++) { const s = parts[i]; if (!n.children[s] || n.children[s].type !== 'dir') n.children[s] = { type: 'dir', children: {} }; n = n.children[s]; }
    const name = parts[parts.length - 1];
    n.children[name] = e.d ? { type: 'dir', children: {} } : { type: 'file', data: String(e.data == null ? '' : e.data) };
  }
  return tree;
}

const api = {
  // Carga proyectos/ del teléfono en la terminal y activa el reflejo. Devuelve true si se activó.
  async attach(fs) {
    const P = PLUG(); if (!P || !fs) return false;
    const r = await P.list();
    const tree = buildTree(r && r.entries);
    fs.root = { type: 'dir', children: { home: tree } };
    fs.mirror = {
      write: (abs, data) => { const rel = toRel(abs); if (rel === null) return; return P.write({ p: rel, data }); },
      mkdir: abs => { const rel = toRel(abs); if (rel === null || rel === '') return; return P.mkdir({ p: rel }); },
      remove: (abs, rec) => { const rel = toRel(abs); if (rel === null || rel === '') return; return P.remove({ p: rel, rec }); }
    };
    fs.mirrorError = e => { try { (root.console || console).warn('proyectos/: no se pudo reflejar el cambio: ' + (e && e.message || e)); } catch (x) {} };
    fs.save();   // deja la copia del navegador al día (por si no hay teléfono después)
    return true;
  },
  buildTree, toRel
};
if (T && T.WebSession) {
  const origStart = T.WebSession.prototype.start;
  T.WebSession.prototype.start = async function () {
    if (!this._phoneDone) {
      this._phoneDone = true;
      try { if (await api.attach(this.sh.fs)) this.io.print('Carpeta proyectos/ del teléfono activa.'); }
      catch (e) { this.io.printErr('No se pudo leer proyectos/ del teléfono: ' + (e && e.message || e)); }
    }
    return origStart.call(this);
  };
}
if (T) { T.phoneStorage = api; }
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
