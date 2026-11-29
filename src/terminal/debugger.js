/* Depurador por grabación (Python): `debug archivo.py` ejecuta el programa UNA vez, graba cada línea con sus variables
   y permite avanzar y retroceder. Las explicaciones salen de lo grabado. No cambia variables en vivo ni admite input(). */
(function (root) {
'use strict';
const MARK = '\x1eCODEIDE:';
const RECORDER = 'MARK = ' + JSON.stringify(MARK) + `
import sys, io, json, time, base64, contextlib

class _Stop(BaseException):
    pass

def __codeide_record(b64, max_steps=50000, max_seconds=12.0):
    code = base64.b64decode(b64).decode('utf-8')
    steps, buf, t0, st = [], io.StringIO(), time.time(), {'stop': None, 'size': 0}
    def snap(f):
        vs, ln = {}, {}
        for k, v in list(f.f_locals.items()):
            if k.startswith('__') or len(vs) >= 30:
                continue
            try:
                r = repr(v)
            except Exception:
                r = '<no se puede mostrar>'
            vs[k] = r[:80]
            if isinstance(v, (list, tuple, dict, set, str)):
                ln[k] = len(v)
        return vs, ln
    def stack(f):
        names = []
        while f is not None:
            if f.f_code.co_filename == '<usercode>':
                names.append(f.f_code.co_name)
            f = f.f_back
        names = names[::-1]
        if len(names) > 6:
            names = ['...+%d' % (len(names) - 5)] + names[-5:]
        return names
    def tracer(frame, event, arg):
        if frame.f_code.co_filename != '<usercode>':
            return None
        if event == 'line':
            if len(steps) >= max_steps:
                st['stop'] = 'pasos'
                raise _Stop()
            if time.time() - t0 > max_seconds:
                st['stop'] = 'tiempo'
                raise _Stop()
            vs, ln = snap(frame)
            st['size'] += 60 + sum(len(k) + len(x) for k, x in vs.items())
            if st['size'] > 8000000:
                st['stop'] = 'tamaño'
                raise _Stop()
            steps.append([frame.f_lineno, frame.f_code.co_name, vs, len(buf.getvalue()), stack(frame), ln])
        return tracer
    try:
        compiled = compile(code, '<usercode>', 'exec')
    except SyntaxError as e:
        return {'steps': [], 'out': '', 'err': {'type': type(e).__name__, 'msg': str(e.msg), 'line': e.lineno or 1}, 'stop': None}
    err = None
    sys.settrace(tracer)
    try:
        with contextlib.redirect_stdout(buf):
            exec(compiled, {'__name__': '__main__'})
    except _Stop:
        pass
    except SystemExit:
        pass
    except BaseException as e:
        tb, line = e.__traceback__, None
        while tb is not None:
            if tb.tb_frame.f_code.co_filename == '<usercode>':
                line = tb.tb_lineno
            tb = tb.tb_next
        err = {'type': type(e).__name__, 'msg': str(e), 'line': line}
    finally:
        sys.settrace(None)
    return {'steps': steps, 'out': buf.getvalue(), 'err': err, 'stop': st['stop'], 'traced': len(steps) > 0 or not code.strip()}

def __codeide_run(b64):
    print(MARK + json.dumps(__codeide_record(b64)))
`;
const b64utf8 = s => typeof Buffer !== 'undefined' ? Buffer.from(s, 'utf8').toString('base64') : btoa(unescape(encodeURIComponent(s)));
const clip = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;
const lev = (a, b) => { const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; };
const BUILTINS = ['print', 'len', 'range', 'input', 'int', 'str', 'float', 'list', 'dict', 'set', 'tuple', 'sum', 'min', 'max', 'abs', 'sorted', 'enumerate', 'zip', 'open', 'round', 'bool'];

function parseRecording(lines) {
  const l = lines.find(x => x.startsWith(MARK));
  if (!l) return null;
  return JSON.parse(l.slice(MARK.length));
}

/* Variable «k»: cómo fue cambiando de valor a lo largo de los pasos (solo los cambios). */
function history(rec, k) {
  const out = []; let last;
  rec.steps.forEach((s, i) => { if (k in s[2] && s[2][k] !== last) { out.push({ paso: i + 1, linea: s[0], valor: s[2][k] }); last = s[2][k]; } });
  return out;
}

function explain(rec, src) {
  const steps = rec.steps;
  if (!rec.err) {
    if (!rec.stop) return 'El programa terminó sin errores.';
    const cnt = {}; steps.forEach(s => { cnt[s[0]] = (cnt[s[0]] || 0) + 1; });
    const top = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
    return `La grabación se cortó por el límite de ${rec.stop}. Puede haber un bucle muy largo o infinito.\n` +
      (top ? `La línea ${top} se ejecutó ${cnt[top]} veces: ${clip((src[top - 1] || '').trim(), 60)}\nRevisa la condición de salida del bucle.` : '');
  }
  if (rec.traced === false) return 'No pude seguir la ejecución en este entorno (el rastreo de líneas no funciona aquí). Prueba el depurador en la pestaña Linux, con python3 instalado.';
  const e = rec.err, last = [...steps].reverse().find(s => s[0] === e.line) || steps[steps.length - 1];
  const vars = last ? last[2] : {}, lens = last ? last[5] : {};
  const text = (src[e.line - 1] || '').trim();
  const ids = [...new Set((text.match(/[A-Za-z_]\w*/g) || []))];
  const used = ids.filter(k => k in vars);
  const out = [`✖ ${e.type} en la línea ${e.line}: ${e.msg}`]; if (text) out.push('    ' + clip(text, 70));
  const none = used.filter(k => vars[k] === 'None'), msg = e.msg || '';
  const noneHint = () => { (none.length ? none : Object.keys(vars).filter(k => vars[k] === 'None')).forEach(k => out.push(`→ «${k}» vale None en ese punto (desde el paso ${1 + rec.steps.findIndex(s => s[2][k] === 'None')}). Revisa de dónde sale ese valor.`)); };
  switch (e.type) {
    case 'TypeError':
      if (/NoneType/.test(msg)) noneHint();
      else if (/concatenate|must be str|unsupported operand/.test(msg) && /str/.test(msg)) out.push('→ Estás mezclando texto con números. Convierte con int(...) o str(...).');
      else if (/not subscriptable/.test(msg)) out.push('→ Usas [] sobre algo que no es una lista, diccionario o texto.');
      else if (/not callable/.test(msg)) out.push('→ Llamas con () algo que no es una función (¿una variable pisó el nombre de una función?).');
      else if (/positional argument/.test(msg)) out.push('→ El número de argumentos al llamar la función no coincide con su definición.');
      break;
    case 'AttributeError': if (/NoneType/.test(msg)) noneHint(); break;
    case 'NameError': {
      const m = /name '([^']+)'/.exec(msg), name = m && m[1];
      if (name) {
        const pool = [...new Set([...steps.flatMap(s => Object.keys(s[2])), ...BUILTINS])];
        const best = pool.map(p => [lev(name, p), p]).sort((a, b) => a[0] - b[0])[0];
        out.push(best && best[0] <= 2 ? `→ «${name}» no existe. ¿Quisiste decir «${best[1]}»?` : `→ «${name}» no está definido en este punto: asígnale un valor antes de usarlo.`);
      }
      break;
    }
    case 'UnboundLocalError': out.push('→ Usas una variable local antes de asignarle un valor dentro de la función.'); break;
    case 'IndexError': used.filter(k => k in lens).forEach(k => out.push(`→ «${k}» tiene ${lens[k]} elementos: los índices válidos van de 0 a ${Math.max(0, lens[k] - 1)}.`)); break;
    case 'KeyError': used.filter(k => /^\{/.test(vars[k])).forEach(k => out.push(`→ «${k}» = ${clip(vars[k], 60)}: esa clave no está ahí.`)); break;
    case 'ZeroDivisionError': used.filter(k => /^0(\.0)?$/.test(vars[k])).forEach(k => out.push(`→ «${k}» vale 0 en esa división.`)); break;
    case 'ValueError': if (/invalid literal/.test(msg)) out.push('→ Ese texto no es un número válido (¿letras o espacios?).'); break;
    case 'ModuleNotFoundError': case 'ImportError': out.push('→ Ese módulo no está disponible: esta terminal usa Python sin conexión, solo con su biblioteca estándar.'); break;
    case 'RecursionError': out.push('→ La función se llama a sí misma sin parar. Revisa el caso base (la condición que la detiene).'); break;
    case 'SyntaxError': case 'IndentationError': case 'TabError': out.push('→ Error de escritura: revisa paréntesis, comillas, dos puntos (:) y la indentación de esa línea.'); break;
    default: break;
  }
  if (/input\(/.test(text) || e.type === 'EOFError') out.push('→ input() todavía no está disponible en el depurador: usa valores fijos para depurar.');
  used.slice(0, 4).forEach(k => { const h = history(rec, k).slice(-5); if (h.length) out.push(`• ${k}: ${h.map(x => clip(x.valor, 20)).join(' → ')}`); });
  if (steps.length) out.push('Escribe v para ver las variables en ese punto, o w nombre para ver cómo cambió una.');
  return out.join('\n');
}

const HELP = ['Comandos (Enter = siguiente):', '  n [k]   avanzar k pasos        p [k]   retroceder', '  c N     ir a la línea N        i / f   inicio / final',
  '  v       variables ahora        w x     historial de la variable x', '  l       código alrededor       o       salida hasta aquí (o todo)', '  e       explicar el error      q       salir del depurador'].join('\n');

class Debugger {
  constructor(rec, src, file) { this.rec = rec; this.src = src.split('\n'); this.file = file || 'programa'; this.i = 0; }
  get n() { return this.rec.steps.length; }
  intro() {
    const r = this.rec;
    return `Grabados ${this.n} pasos de ${this.file}` + (r.stop ? ` (cortado por límite de ${r.stop})` : '') + (r.err ? ` · termina con ${r.err.type}` : '') + '.\nEnter = siguiente, ? = ayuda, q = salir.\n' + this.view();
  }
  codeAround(line, before, after) {
    const out = []; for (let k = Math.max(1, line - before); k <= Math.min(this.src.length, line + after); k++) out.push(String(k).padStart(3) + (k === line ? ' ▶ ' : '   ') + clip(this.src[k - 1], 56)); return out.join('\n');
  }
  changes() {
    const s = this.rec.steps[this.i], p = this.i > 0 ? this.rec.steps[this.i - 1] : null;
    const same = p && p[1] === s[1] && p[4].join('>') === s[4].join('>'), items = [];
    for (const [k, v] of Object.entries(s[2])) { if (!same) items.push(`${k} = ${clip(v, 24)}`); else if (!(k in p[2])) items.push(`${k} = ${clip(v, 24)} (nueva)`); else if (p[2][k] !== v) items.push(`${k}: ${clip(p[2][k], 14)} → ${clip(v, 24)}`); }
    return items.length ? (same ? 'cambió: ' : 'variables: ') + items.slice(0, 6).join('   ') + (items.length > 6 ? ' …' : '') : '';
  }
  view() {
    const s = this.rec.steps[this.i];
    const head = `[${this.i + 1}/${this.n}] línea ${s[0]}` + (s[1] !== '<module>' ? ` · en ${s[4].join(' › ')}` : '') + '  (va a ejecutarse)';
    let tail = '';
    if (this.i === this.n - 1) tail = this.rec.err ? `\n✖ Aquí falla: ${this.rec.err.type}. Escribe e para entender por qué.` : this.rec.stop ? '\n⏹ La grabación se cortó aquí.' : '\n✔ Última línea: el programa termina después.';
    return [head, this.codeAround(s[0], 1, 1), this.changes()].filter(Boolean).join('\n') + tail;
  }
  go(j) { const t = Math.max(0, Math.min(this.n - 1, j)); const same = t === this.i; this.i = t; return (same ? (t === 0 ? 'Ya estás en el primer paso.\n' : 'Ya estás en el último paso.\n') : '') + this.view(); }
  command(line) {
    const m = /^(\S+)\s*(.*)$/.exec(line.trim()), c = (m ? m[1] : 'n').toLowerCase(), a = m ? m[2].trim() : '', k = parseInt(a, 10) || 1, s = this.rec.steps[this.i];
    switch (c) {
      case 'n': case 's': return { text: this.go(this.i + k) };
      case 'p': case 'b': return { text: this.go(this.i - k) };
      case 'i': return { text: this.go(0) };
      case 'f': return { text: this.go(this.n - 1) };
      case 'c': case 'ir': {
        const N = parseInt(a, 10); if (!N) return { text: 'Uso: c <número de línea>' };
        let j = this.rec.steps.findIndex((x, idx) => idx > this.i && x[0] === N), wrap = '';
        if (j < 0) { j = this.rec.steps.findIndex(x => x[0] === N); wrap = j >= 0 ? '(desde el inicio)\n' : ''; }
        return { text: j < 0 ? `La línea ${N} no se ejecutó en la grabación.` : wrap + this.go(j) };
      }
      case 'v': { const e = Object.entries(s[2]); return { text: e.length ? e.map(([x, v]) => `${x} = ${clip(v, 60)}` + (x in s[5] ? `  (${s[5][x]} elementos)` : '')).join('\n') : '(sin variables todavía)' }; }
      case 'w': { if (!a) return { text: 'Uso: w <nombre de variable>' }; const h = history(this.rec, a); return { text: h.length ? h.slice(-12).map(x => `paso ${x.paso} (línea ${x.linea}): ${clip(x.valor, 50)}`).join('\n') : `No hay ninguna variable «${a}» en la grabación.` }; }
      case 'l': return { text: this.codeAround(s[0], 5, 5) };
      case 'o': { const o = a === 'todo' ? this.rec.out : this.rec.out.slice(0, s[3]); return { text: o ? o.replace(/\n$/, '') : '(todavía no imprimió nada)' }; }
      case 'e': return { text: explain(this.rec, this.src) };
      case 'q': case 'salir': case 'exit': return { text: 'Depurador cerrado.', exit: true };
      case '?': case 'h': case 'ayuda': return { text: HELP };
      default: return { text: `Comando no reconocido: ${c}. Escribe ? para ver los comandos.` };
    }
  }
}

/* ---------- Integración con la terminal web (se acopla sin modificar terminal.js) ---------- */
const T = root.CodeIDETerm;
if (T && T.ShellCore) {
  const SC = T.ShellCore, WS = T.WebSession, origRun = SC.prototype.run, origHelp = SC.prototype.cmds.help;
  SC.prototype.cmds.help = function () { return origHelp.call(this) + '\n  debug <archivo.py>   depura: graba y avanza paso a paso'; };
  SC.prototype.startDebug = async function (file) {
    const eng = this.eng.py; if (!eng) throw new Error('debug: el motor de Python no está disponible');
    const src = this.fs.read(file, this.cwd); if (src === null) throw new Error(file + ': no existe');
    const cap = [], errs = [];
    this.io.print('Grabando la ejecución (la primera vez Python tarda en cargar)…');
    this.running = eng;
    try { await eng.run(RECORDER + "\n__codeide_run('" + b64utf8(src) + "')\n", { print: t => cap.push(t), printErr: t => errs.push(t), clear() {} }); } finally { this.running = null; }
    const rec = parseRecording(cap);
    if (!rec) throw new Error('no se pudo grabar: ' + (errs.join(' ') || 'el motor no respondió'));
    if (!rec.steps.length) { this.io.print(explain(rec, src.split('\n'))); return; }
    this.dbg = new Debugger(rec, src, file); this.io.print(this.dbg.intro());
  };
  SC.prototype.run = async function (line) {
    if (this.dbg) { const r = this.dbg.command(line); if (r.text) this.io.print(r.text); if (r.exit) this.dbg = null; return; }
    const m = /^\s*debug\s+(\S+)\s*$/.exec(line);
    if (m) { try { await this.startDebug(m[1]); } catch (e) { this.io.printErr(e.message); } return; }
    return origRun.call(this, line);
  };
  if (WS) { const origPrompt = WS.prototype.prompt; WS.prototype.prompt = function () { if (this.sh.dbg) this.onData('\x1b[35m(debug)\x1b[0m '); else origPrompt.call(this); }; }
}
T && (T.Debugger = Debugger);
if (typeof module !== 'undefined' && module.exports) module.exports = { Debugger, explain, history, parseRecording, RECORDER, MARK, b64utf8 };
})(globalThis);
