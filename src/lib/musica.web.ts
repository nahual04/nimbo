import { useSyncExternalStore } from 'react';
import type { Dato } from './datos';
import type { Pista, Reproduccion } from './musica';
import { sonar, soltar, tomar, vigente } from './sonido.web';

export const HAY_REPRODUCTOR = true;

const llano = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/&/g, ' and ').replace(/\(.*?\)|\[.*?\]/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** ¿Es el mismo nombre, salvo añadidos como «Remastered» o un «feat.»? */
const igual = (a: string, b: string) => {
  const [x, y] = [llano(a), llano(b)];
  return !!x && !!y && (x === y || ` ${x} `.includes(` ${y} `) || ` ${y} `.includes(` ${x} `));
};
const IMITACION = /karaoke|tribute|tributo|cover|made famous|in the style|instrumental|lullaby|8-bit/i;

type Fila = { previewUrl?: string; trackName: string; artistName: string; collectionName?: string; trackViewUrl: string };
const vistas = new Map<string, Promise<Pista | null>>();

/** Fragmento oficial de 30 segundos en el catálogo público de Apple. Null si no está esa canción.
 * Sin `media=music`: con él, Apple redirige a los iPhone a musics:// y la consulta falla. */
export function buscarPista(d: Dato): Promise<Pista | null> {
  const clave = [d.tema, d.tipo, d.titulo, d.extra].join('|');
  const previa = vistas.get(clave);
  if (previa) return previa;
  const cantante = d.tema === 'cantantes';
  const album = d.tipo === 'album';
  const buscar = async () => {
    const pais = /-([A-Z]{2})$/.exec(navigator.language)?.[1] ?? 'MX';
    for (const p of new Set([pais, 'US'])) {
      const q = new URLSearchParams({ term: cantante ? d.titulo : `${d.titulo} ${d.extra}`, entity: 'song', limit: '25', country: p, ...(cantante && { attribute: 'artistTerm' }) });
      const r = await fetch(`https://itunes.apple.com/search?${q}`, { signal: AbortSignal.timeout?.(8000) });
      if (!r.ok) throw new Error('itunes ' + r.status);
      const filas = ((await r.json()).results as Fila[]).filter((f) => f.previewUrl && !IMITACION.test(`${f.trackName} ${f.collectionName} ${f.artistName}`));
      const suyas = filas.filter((f) => igual(f.artistName, cantante ? d.titulo : d.extra));
      const f = cantante ? suyas[0]
        : album ? suyas.find((y) => llano(y.collectionName ?? '') === llano(d.titulo)) ?? suyas.find((y) => igual(y.collectionName ?? '', d.titulo))
          : suyas.find((y) => llano(y.trackName) === llano(d.titulo)) ?? suyas.find((y) => igual(y.trackName, d.titulo));
      if (f) return { audio: f.previewUrl!, titulo: f.trackName, artista: f.artistName, enlace: f.trackViewUrl };
    }
    return null;
  };
  const promesa = buscar();
  vistas.set(clave, promesa);
  promesa.catch(() => vistas.delete(clave)); // sin conexión: se vuelve a intentar
  return promesa;
}

const QUIETA: Reproduccion = { clave: null, fase: 'espera', avance: 0, fallida: null };
let actual = QUIETA;
let turno = -1;
const oyentes = new Set<() => void>();
const poner = (r: Partial<Reproduccion>) => { actual = { ...QUIETA, ...r }; oyentes.forEach((f) => f()); };

/** Debe llamarse directamente desde el toque. */
export function tocarPista(clave: string, pista: Promise<Pista | null>) {
  const mio = (turno = tomar(() => poner({})));
  poner({ clave });
  void (async () => {
    try {
      const p = await pista;
      if (!vigente(mio)) return;
      if (!p) throw new Error('sin fragmento');
      await sonar(mio, p.audio, () => poner({ clave, fase: 'suena' }), (avance) => poner({ clave, fase: 'suena', avance }));
      if (!vigente(mio)) return;
      soltar(mio);
      poner({});
    } catch {
      if (!vigente(mio)) return;
      soltar(mio);
      poner({ fallida: clave });
    }
  })();
}

export function pararPista() {
  soltar(turno);
  poner({});
}

const suscribir = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };
export const useReproduccion = () => useSyncExternalStore(suscribir, () => actual, () => QUIETA);
