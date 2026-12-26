// Lee en voz alta sin depender de las voces del teléfono. Corre aparte para no congelar la pantalla.
import * as ort from './ort.js';
import { fonemas } from './fonemas.js';

const ALMACEN = 'nimbo-voces-1';
const PESO_MOTOR = 14.8e6;
const HZ = 22050;
// Símbolo → número, igual en todas las voces.
const IDS = {" ": 3, "!": 4, ",": 8, ".": 10, ":": 11, ";": 12, "?": 13, "a": 14, "b": 15, "d": 17, "e": 18, "f": 19, "i": 21, "j": 22, "k": 23, "l": 24, "m": 25, "n": 26, "o": 27, "p": 28, "r": 30, "s": 31, "t": 32, "u": 33, "w": 35, "x": 36, "ð": 41, "ŋ": 44, "ɛ": 61, "ɡ": 66, "ɣ": 68, "ɪ": 74, "ɲ": 82, "ɾ": 92, "ʃ": 96, "ʊ": 100, "ʎ": 104, "ʝ": 115, "ʲ": 119, "ˈ": 120, "ˌ": 121, "β": 125, "θ": 126, "g": 154};

ort.env.wasm.numThreads = 1;
ort.env.logLevel = 'error';

const url = (f) => new URL(f, import.meta.url).href;
const almacen = () => caches.open(ALMACEN).catch(() => null);
export const guardado = async (f) => !!(await (await almacen())?.match(url(f)));

/** Descarga un archivo una sola vez y avisa del avance. */
async function traer(f, avance) {
  const caja = await almacen();
  const previo = await caja?.match(url(f));
  if (previo) return previo.arrayBuffer();
  const r = await fetch(url(f));
  if (!r.ok || !r.body) throw new Error('descarga ' + r.status);
  const trozos = [];
  let n = 0;
  for (const lector = r.body.getReader(); ;) {
    const { done, value } = await lector.read();
    if (done) break;
    trozos.push(value);
    n += value.length;
    avance(n);
  }
  const datos = await new Blob(trozos).arrayBuffer();
  // Sin espacio para guardarla, la voz funciona igual pero se descargará otra vez.
  await caja?.put(url(f), new Response(datos)).catch(() => {});
  return datos;
}

/** Los pesos viajan en 8 bits para que la descarga sea cuatro veces menor. */
function desplegar(buf) {
  const n = new DataView(buf).getUint32(0, true);
  const cab = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  const rel = (x) => x + ((4 - (x % 4)) % 4);
  let p = 4 + n;
  const grafo = new Uint8Array(buf, p, cab.grafo);
  p = rel(p + cab.grafo);
  const o = new Float32Array(cab.total / 4);
  let k = 0;
  for (const [a, c, b] of cab.tab) {
    if (!a) {
      const h = new Uint16Array(buf, p, c);
      for (let i = 0; i < c; i++) {
        const x = h[i], e = (x >> 10) & 31, f = x & 1023;
        o[k++] = (x >> 15 ? -1 : 1) * (e ? 2 ** (e - 15) * (1 + f / 1024) : (2 ** -14 * f) / 1024);
      }
      p = rel(p + c * 2);
    } else {
      const s = new Float32Array(buf, p, c);
      const q = new Int8Array(buf, p + c * 4, a * c * b);
      let j = 0;
      for (let x = 0; x < a; x++) for (let y = 0; y < c; y++) for (let z = 0; z < b; z++) o[k++] = q[j++] * s[y];
      p = rel(p + c * 4 + j);
    }
  }
  return { grafo, pesos: new Uint8Array(o.buffer) };
}

let ingles = null;
let abierta = { modelo: '', sesion: null };
async function abrir(modelo, peso) {
  if (abierta.modelo === modelo) return abierta.sesion;
  const faltaMotor = !ort.env.wasm.wasmBinary && !(await guardado('ort.wasm'));
  const total = peso + (faltaMotor ? PESO_MOTOR : 0);
  const falta = faltaMotor || !(await guardado(modelo));
  let previo = 0, ultimo = -1;
  const avance = (n) => {
    const v = Math.min(99, Math.floor((100 * (previo + n)) / total));
    if (falta && v !== ultimo) postMessage({ tipo: 'carga', modelo, valor: (ultimo = v) });
  };
  avance(0);
  if (!ort.env.wasm.wasmBinary) ort.env.wasm.wasmBinary = await traer('ort.wasm', avance);
  if (faltaMotor) previo = PESO_MOTOR;
  const { grafo, pesos } = desplegar(await traer(modelo, avance));
  ingles ??= await fetch(url('ingles.json')).then((r) => r.json()).catch(() => null);
  // Una sola voz en memoria a la vez.
  await abierta.sesion?.release();
  abierta = { modelo: '', sesion: null };
  const sesion = await ort.InferenceSession.create(grafo, { executionProviders: ['wasm'], externalData: [{ path: 'pesos', data: pesos }] });
  abierta = { modelo, sesion };
  return sesion;
}

function wav(a, hz) {
  const v = new DataView(new ArrayBuffer(44 + a.length * 2));
  const t = (i, s) => [...s].forEach((c, k) => v.setUint8(i + k, c.charCodeAt(0)));
  t(0, 'RIFF'); v.setUint32(4, 36 + a.length * 2, true); t(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, hz, true); v.setUint32(28, hz * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); t(36, 'data'); v.setUint32(40, a.length * 2, true);
  // Todas las voces suenan igual de fuerte.
  let max = 0.01;
  for (const x of a) max = Math.max(max, Math.abs(x));
  for (let i = 0; i < a.length; i++) v.setInt16(44 + i * 2, (a[i] / max) * 30000, true);
  return v.buffer;
}

async function leer({ texto, voz, ritmo, tono }) {
  const s = await abrir(voz.modelo, voz.peso);
  // Subir los hercios sube el tono; alargar la frase lo compensa para no cambiar el ritmo.
  const t = voz.tono * tono;
  const partes = [];
  for (const f of fonemas(texto, { seseo: voz.seseo, ingles: ingles ?? {} })) {
    const ids = [1, 0];
    for (const c of f) if (IDS[c] !== undefined) ids.push(IDS[c], 0);
    ids.push(2);
    const entrada = {
      input: new ort.Tensor('int64', BigInt64Array.from(ids, BigInt), [1, ids.length]),
      input_lengths: new ort.Tensor('int64', BigInt64Array.of(BigInt(ids.length)), [1]),
      scales: new ort.Tensor('float32', Float32Array.of(0.5, (voz.pausa * t) / ritmo, 0.4), [3]),
    };
    if (s.inputNames.includes('sid')) entrada.sid = new ort.Tensor('int64', BigInt64Array.of(BigInt(voz.persona)), [1]);
    partes.push((await s.run(entrada))[s.outputNames[0]].data, new Float32Array(HZ * 0.18));
  }
  if (!partes.length) throw new Error('sin texto');
  const a = new Float32Array(partes.reduce((n, p) => n + p.length, 0));
  partes.reduce((n, p) => (a.set(p, n), n + p.length), 0);
  return wav(a, Math.round(HZ * t));
}

// De uno en uno; lo que ya no se espera se descarta sin calcularlo.
let cola = Promise.resolve();
const anulados = new Set();
onmessage = ({ data }) => {
  if (data.tipo === 'anular') return void anulados.add(data.id);
  cola = cola.then(async () => {
    try {
      if (anulados.delete(data.id)) return;
      if (data.tipo === 'preparar') {
        // Al abrir la app solo se prepara lo ya descargado: los datos móviles se gastan cuando se elige una voz.
        if (!data.descargar && !((await guardado('ort.wasm')) && (await guardado(data.voz.modelo)))) return;
        await abrir(data.voz.modelo, data.voz.peso);
        postMessage({ tipo: 'lista', modelo: data.voz.modelo });
        return;
      }
      if (data.solo && abierta.modelo !== data.voz.modelo) { postMessage({ tipo: 'fallo', id: data.id }); return; }
      const audio = await leer(data);
      postMessage({ tipo: 'audio', id: data.id, modelo: data.voz.modelo, audio }, [audio]);
    } catch (e) {
      postMessage({ tipo: 'fallo', id: data.id, modelo: data.voz?.modelo, motivo: String(e?.message ?? e) });
    }
  });
};
