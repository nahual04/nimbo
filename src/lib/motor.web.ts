import type { Orden, VozSistema } from './motor';
import { sonar, soltar, tomar, vigente } from './sonido.web';
import { MUESTRA, VOCES_PROPIAS, type Voz } from './voces';

// Voces propias de Nimbo, iguales en todos los teléfonos. Se calculan en public/voz/trabajador.js.
export const PROPIAS: Voz[] | null = VOCES_PROPIAS;
export const listarVoces = async (): Promise<VozSistema[]> => [];

const BASE = __DEV__ ? '/voz/' : '/nimbo/voz/';

type Pedido = { resolver: (url: string) => void; rechazar: (e: Error) => void };
let hilo: Worker | null = null;
let numero = 0;
const pedidos = new Map<number, Pedido>();
const oyentes = new Set<(v: number | null, modelo: string) => void>();
const avisar = (v: number | null, modelo: string) => oyentes.forEach((f) => f(v, modelo));
/** Avance de la descarga de una voz (0 a 100), o null cuando está lista. */
export const alCargar = (f: (v: number | null, modelo: string) => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };

function trabajador() {
  if (hilo) return hilo;
  hilo = new Worker(BASE + 'trabajador.js', { type: 'module' });
  hilo.onmessage = ({ data }) => {
    if (data.tipo === 'carga') return avisar(data.valor, data.modelo);
    if (data.modelo) avisar(null, data.modelo);
    const p = pedidos.get(data.id);
    pedidos.delete(data.id);
    if (data.tipo === 'audio') p?.resolver(URL.createObjectURL(new Blob([data.audio], { type: 'audio/wav' })));
    else if (data.tipo === 'fallo') p?.rechazar(new Error(data.motivo ?? ''));
  };
  // Si el hilo muere (por ejemplo, sin memoria) se empieza de cero en el siguiente toque.
  hilo.onerror = () => {
    hilo?.terminate();
    hilo = null;
    pedidos.forEach((p) => p.rechazar(new Error('hilo')));
    pedidos.clear();
    listos.clear();
  };
  return hilo;
}

const vozDe = (id?: string) => VOCES_PROPIAS.find((v) => v.id === id) ?? VOCES_PROPIAS[0];

// Últimas frases calculadas: repetirlas es inmediato.
const listos = new Map<string, { id: number; url: Promise<string>; hecho: boolean }>();
type Frase = Pick<Orden, 'texto' | 'voz' | 'ritmo' | 'tono'>;

function pedir(o: Frase, solo = false) {
  const voz = vozDe(o.voz);
  const clave = [voz.id, o.ritmo, o.tono, o.texto].join('|');
  const previo = listos.get(clave);
  if (previo) return previo.url;
  const id = ++numero;
  const url = new Promise<string>((resolver, rechazar) => { pedidos.set(id, { resolver, rechazar }); });
  const entrada = { id, url, hecho: false };
  listos.set(clave, entrada);
  url.then(() => { entrada.hecho = true; }, () => { listos.delete(clave); });
  trabajador().postMessage({ tipo: 'leer', id, voz, texto: o.texto, ritmo: o.ritmo, tono: o.tono, solo });
  for (const [k, v] of listos) {
    if (listos.size <= 16) break;
    if (!v.hecho) continue;
    listos.delete(k);
    void v.url.then((u) => setTimeout(() => URL.revokeObjectURL(u), 60000));
  }
  return url;
}

/** Olvida lo pedido que aún no se ha calculado, para que lo siguiente no espere. */
function anularPendientes(menos?: string) {
  for (const [k, v] of listos) {
    if (v.hecho || k.endsWith('|' + menos)) continue;
    listos.delete(k);
    pedidos.delete(v.id);
    hilo?.postMessage({ tipo: 'anular', id: v.id });
  }
}

/** Trozos de una o dos frases: la primera suena mientras se calculan las demás. */
export function trocear(texto: string) {
  const trozos: string[] = [];
  for (const f of texto.match(/[^.!?]+(?:[.!?]+(?=\s|$)|[.!?]|$)/g) ?? [texto]) {
    const ultimo = trozos.length - 1;
    // Une iniciales («J. K. Rowling»), decimales y frases muy cortas con lo que sigue.
    if (ultimo >= 0 && (trozos[ultimo].trim().length < 40 || !/^\s/.test(f) || /(^|[\s.])\p{Lu}[.]$/u.test(trozos[ultimo]))) trozos[ultimo] += f;
    else trozos.push(f);
  }
  return trozos.map((t) => t.trim()).filter(Boolean);
}

// Safari no reproduce audio servido desde la copia sin conexión: se le da ya descargado.
const muestras = new Map<string, Promise<string>>();
function grabada(nombre: string) {
  const url = muestras.get(nombre) ?? fetch(`${BASE}muestras/${nombre}.m4a`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('muestra')))).then((b) => URL.createObjectURL(new Blob([b], { type: 'audio/mp4' }))); // sin el tipo, Safari lo rechaza
  muestras.set(nombre, url);
  url.catch(() => muestras.delete(nombre));
  return url;
}

let turno = 0;
export function decir({ texto, voz, ritmo, tono, alSonar, alAvanzar, alTerminar, alFallar }: Orden) {
  // Todo lo que exige el toque ocurre aquí, antes de cualquier espera.
  const mio = (turno = tomar(alTerminar));
  void (async () => {
    try {
      const muestra = texto === MUESTRA && ritmo === 1 && tono === 1;
      const trozos = muestra ? [texto] : trocear(texto);
      anularPendientes(trozos[0]);
      const total = trozos.reduce((n, t) => n + t.length, 0);
      let hecho = 0;
      const pide = (t: string) => pedir({ texto: t, voz, ritmo, tono });
      for (let i = 0; i < trozos.length; i++) {
        const url = muestra ? await grabada(vozDe(voz).id.slice(6)) : await pide(trozos[i]);
        if (!vigente(mio)) return;
        if (trozos[i + 1]) pide(trozos[i + 1]).catch(() => {});
        const parte = trozos[i].length / total;
        await sonar(mio, url, alSonar, (v) => alAvanzar(hecho + v * parte));
        if (!vigente(mio)) return;
        hecho += parte;
      }
      soltar(mio);
      alTerminar();
    } catch {
      if (!vigente(mio)) return;
      soltar(mio);
      alFallar();
    }
  })();
}

export function parar() {
  anularPendientes();
  soltar(turno);
}

/** Descarga una voz (`descargar`) o solo la deja lista si ya estaba descargada. */
export function prepararVoz(id?: string, descargar = false) {
  try { trabajador().postMessage({ tipo: 'preparar', voz: vozDe(id), descargar }); } catch { /* navegador sin hilos */ }
}

/** Calcula por adelantado lo que probablemente se va a escuchar, solo si la voz ya está abierta. */
export function adelantar(o: Frase) {
  const [primero] = trocear(o.texto);
  if (primero) pedir({ ...o, texto: primero }, true).catch(() => {});
}
