import type { Dato } from './datos';
import { MESES } from './fechas';

const q = encodeURIComponent;

export const REPRODUCTORES = {
  spotify: { nombre: 'Spotify', buscar: (t: string) => `https://open.spotify.com/search/${q(t)}` },
  apple: { nombre: 'Apple Music', buscar: (t: string) => `https://music.apple.com/search?term=${q(t)}` },
  ytmusic: { nombre: 'YouTube Music', buscar: (t: string) => `https://music.youtube.com/search?q=${q(t)}` },
  youtube: { nombre: 'YouTube', buscar: (t: string) => `https://www.youtube.com/results?search_query=${q(t)}` },
} as const;
export type Reproductor = keyof typeof REPRODUCTORES;
export const REPRODUCTOR_IDS = Object.keys(REPRODUCTORES) as Reproductor[];

/** Canciones, álbumes y cantantes se pueden escuchar. */
export const suena = (d: Dato) => d.tema === 'musica' || d.tema === 'cantantes';
export const enlaceCancion = (d: Dato, r: Reproductor) => REPRODUCTORES[r].buscar(`${d.titulo} ${d.tema === 'musica' ? d.extra : ''}`.trim());

/** Artículo de Wikipedia con todo lo ocurrido un día (MM-DD). */
export function diaEnLaWeb(dia: string) {
  const [m, d] = dia.split('-').map(Number);
  return `https://es.wikipedia.org/wiki/${q(`${d}_de_${MESES[m - 1]}`)}`;
}
export const buscarEnLaWeb = (d: Dato) => `https://www.google.com/search?q=${q(d.tipo === 'suceso' ? `${d.titulo} ${d.anio}` : `${d.titulo} ${d.extra}`.trim())}`;
