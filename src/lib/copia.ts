import { REPRODUCTORES } from './enlaces';
import type { Estado, Evento } from './estado';
import { TEMAS } from './tema';

const CAMPOS = ['nombre', 'temas', 'voz', 'hablar', 'hora', 'minuto', 'eventos', 'reproductor'] as const;
export type Copia = Pick<Estado, (typeof CAMPOS)[number]>;

/** Lo que se guarda. El permiso de avisos no viaja: cada teléfono da el suyo. */
export const crearCopia = (e: Estado) =>
  JSON.stringify({ app: 'nimbo', version: 1, creada: new Date().toISOString(), datos: Object.fromEntries(CAMPOS.map((c) => [c, e[c]])) }, null, 2);

const numero = (n: unknown, min: number, max: number, defecto: number) => (typeof n === 'number' && n >= min && n <= max ? n : defecto);

/** Lee una copia y descarta lo que no sea válido. Devuelve null si el archivo no es de Nimbo. */
export function leerCopia(texto: string): Copia | null {
  try {
    const { app, datos: d } = JSON.parse(texto);
    if (app !== 'nimbo' || !d || typeof d !== 'object' || !Array.isArray(d.temas) || !Array.isArray(d.eventos)) return null;
    const temas = [...new Set(d.temas)].filter((t): t is Copia['temas'][number] => typeof t === 'string' && Object.hasOwn(TEMAS, t));
    if (!temas.length) return null;
    const eventos = (d.eventos as Evento[])
      .filter((x) => x && typeof x.id === 'string' && typeof x.titulo === 'string' && Number.isFinite(x.fecha) && Number.isFinite(x.creado) && /^#[0-9a-f]{6}$/i.test(x.color))
      .map((x) => ({ id: x.id, titulo: x.titulo.slice(0, 60), fecha: x.fecha, creado: x.creado, color: x.color, contador: x.contador !== false }));
    return {
      nombre: typeof d.nombre === 'string' ? d.nombre.slice(0, 30) : '',
      temas, eventos,
      voz: { id: typeof d.voz?.id === 'string' ? d.voz.id : undefined, ritmo: numero(d.voz?.ritmo, 0.5, 2, 1), tono: numero(d.voz?.tono, 0.5, 2, 1) },
      hablar: d.hablar !== false,
      hora: Math.floor(numero(d.hora, 0, 23, 9)), minuto: Math.floor(numero(d.minuto, 0, 59, 0)),
      reproductor: typeof d.reproductor === 'string' && Object.hasOwn(REPRODUCTORES, d.reproductor) ? d.reproductor : 'spotify',
    };
  } catch { return null; }
}
