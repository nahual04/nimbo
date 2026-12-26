import extrasJson from '@/data/extras.json';
import temasJson from '@/data/temas.json';
import wikipediaJson from '@/data/wikipedia.json';
import type { Reproductor } from './enlaces';
import { MESES } from './fechas';
import type { TemaId } from './tema';

export type Dato = { tema: TemaId; dia: string; anio: number; titulo: string; extra: string; tipo: string; wiki: string };
/** año, título, detalle, tipo, artículo de Wikipedia (1 = se llama igual que el título) */
type Fila = [number, string, string, string, string | 1];
type Catalogo = Record<string, Partial<Record<TemaId, Fila[]>>>;

const temas = temasJson as unknown as Catalogo;
const extras = extrasJson as unknown as Catalogo;
const wikipedia = wikipediaJson as unknown as Catalogo;

const aDato = (tema: TemaId, dia: string, tipo?: string) => (f: Fila): Dato =>
  ({ tema, dia, anio: f[0], titulo: f[1], extra: f[2], tipo: tipo ?? f[3], wiki: f[4] === 1 ? f[1].replace(/ /g, '_') : f[4] });

export const claveDia = (iso: string) => iso.slice(5);

/** Datos guardados en el teléfono para un día (MM-DD) y un tema. */
export function datosDe(dia: string, tema: TemaId): Dato[] {
  const sucesos = (wikipedia[dia]?.[tema] ?? []).map(aDato(tema, dia, 'suceso'));
  return [...sucesos, ...(temas[dia]?.[tema] ?? extras[dia]?.[tema] ?? []).map(aDato(tema, dia))].filter((d) => d.anio < new Date().getFullYear());
}

function azar(semilla: string) {
  let h = 2166136261;
  for (let i = 0; i < semilla.length; i++) h = Math.imul(h ^ semilla.charCodeAt(i), 16777619);
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

/** Dato al azar pero estable: la misma fecha y los mismos gustos dan siempre el mismo. */
export function datoDelDia(iso: string, gustos: TemaId[], vuelta = 0): Dato | null {
  const dia = claveDia(iso);
  const conDatos = gustos.filter((t) => datosDe(dia, t).length);
  if (!conDatos.length) return null;
  const tema = conDatos[(Math.floor(azar(iso + 'tema') * conDatos.length) + vuelta) % conDatos.length];
  const lista = datosDe(dia, tema);
  // La lista va de más a menos conocido: elevar el azar favorece a los primeros.
  return lista[(Math.floor(azar(iso + tema) ** 1.8 * lista.length) + Math.floor(vuelta / conDatos.length)) % lista.length];
}

const DE_LA = ['natación', 'gimnasia'];
const FIGURA: Partial<Record<TemaId, string>> = {
  literatura: 'de la literatura', ciencia: 'de la ciencia', arte: 'del arte', actores: 'del cine y la televisión',
  cantantes: 'de la música', tecnologia: 'de la tecnología', moda: 'de la moda',
};
function hecho(d: Dato) {
  if (d.tipo === 'nace') return `nació ${d.titulo}, figura ${FIGURA[d.tema]}`;
  if (d.tipo === 'libro') return `se publicó «${d.titulo}»${d.extra ? `, de ${d.extra}` : ''}`;
  if (d.tipo === 'espacio') return `partió hacia el espacio ${d.titulo}`;
  if (d.tipo === 'anime') return `se estrenó el anime «${d.titulo}»`;
  if (d.tipo === 'manga') return `empezó a publicarse el manga «${d.titulo}»`;
  if (d.tipo === 'pelicula') return `se estrenó la película de anime «${d.titulo}»`;
  if (d.tipo === 'lanza') return `se lanzó ${d.titulo}`;
  if (d.tipo === 'abre') return `se inauguró este lugar: ${d.titulo}`;
  if (d.tema === 'musica') return d.tipo === 'album' ? `salió el álbum «${d.titulo}», de ${d.extra}` : `se lanzó la canción «${d.titulo}», de ${d.extra}`;
  if (d.tema === 'peliculas') return `se estrenó la película «${d.titulo}»`;
  if (d.tema === 'series') return `se estrenó la serie «${d.titulo}»`;
  if (d.tema === 'videojuegos') return `salió el videojuego «${d.titulo}»`;
  return `nació ${d.titulo}, figura ${DE_LA.includes(d.extra) ? 'de la' : 'del'} ${d.extra}`;
}

/** Frase completa. `hoy` decide entre «Un día como hoy» y «Un 9 de octubre». */
export function frase(d: Dato, hoy = true) {
  const [m, dd] = d.dia.split('-').map(Number);
  const inicio = hoy ? `Un día como hoy, en ${d.anio}` : `Un ${dd} de ${MESES[m - 1]} de ${d.anio}`;
  if (d.tipo === 'suceso') return `${inicio}: ${d.titulo}.`;
  return `${inicio}${hoy ? ',' : ''} ${hecho(d)}.`.replace(/\.\.$/, '.');
}

export const tituloCorto = (d: Dato) => (d.tipo === 'suceso' ? d.titulo.charAt(0).toUpperCase() + d.titulo.slice(1) : d.titulo);

/** Quién firma la obra, si se sabe. */
export const autoria = (d: Dato) => ((d.tema === 'musica' || d.tipo === 'libro') && d.extra ? d.extra : '');

// ---------- En vivo ----------

async function json(url: string, ms: number, accept = 'application/json') {
  const corte = new AbortController();
  const t = setTimeout(() => corte.abort(), ms);
  try {
    const r = await fetch(url, { headers: { Accept: accept }, signal: corte.signal });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.json();
  } finally {
    clearTimeout(t);
  }
}

export type Ficha = { texto: string; imagen?: string; url: string };

/** Resumen de Wikipedia para ampliar un dato. */
export async function ficha(wiki: string): Promise<Ficha | null> {
  if (!wiki) return null;
  const r = await json(`https://es.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(wiki)}`, 10000);
  return { texto: r.extract ?? '', imagen: r.thumbnail?.source, url: r.content_urls?.mobile?.page ?? `https://es.m.wikipedia.org/wiki/${encodeURIComponent(wiki)}` };
}

/** Enlace directo a la canción, el álbum o el artista, si Wikidata lo conoce. */
export async function enlaceDirecto(d: Dato, r: Reproductor): Promise<string | null> {
  if (!d.wiki || r === 'apple') return null;
  const album = d.tipo === 'album';
  const cantante = d.tema === 'cantantes';
  if (r !== 'spotify' && (album || cantante)) return null; // Wikidata solo guarda videos de canciones
  const [prop, base, forma] = r === 'spotify'
    ? [cantante ? 'P1902' : album ? 'P2205' : 'P2207', `https://open.spotify.com/${cantante ? 'artist' : album ? 'album' : 'track'}/`, /^[A-Za-z0-9]{22}$/] as const
    : ['P1651', r === 'ytmusic' ? 'https://music.youtube.com/watch?v=' : 'https://www.youtube.com/watch?v=', /^[\w-]{11}$/] as const;
  const x = await json(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&origin=*&props=claims&sites=eswiki&titles=${encodeURIComponent(d.wiki.replace(/_/g, ' '))}`, 8000);
  const [entidad] = Object.values(x.entities ?? {}) as { claims?: Record<string, { rank: string; mainsnak: { datavalue?: { value: string } } }[]> }[];
  const lista = entidad?.claims?.[prop] ?? [];
  const id = (lista.find((c) => c.rank === 'preferred') ?? lista[0])?.mainsnak.datavalue?.value;
  return id && forma.test(id) ? base + id : null;
}

const CLASES: Partial<Record<TemaId, string[]>> = {
  musica: ['Q134556', 'Q7366', 'Q105543609', 'Q482994'],
  peliculas: ['Q11424', 'Q202866'],
  videojuegos: ['Q7889'],
};
const PREFIJOS = `PREFIX wd: <http://www.wikidata.org/entity/> PREFIX wdt: <http://www.wikidata.org/prop/direct/>
 PREFIX wikibase: <http://wikiba.se/ontology#>
PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>`;
const cache = new Map<string, Promise<Dato[]>>();

/** Consulta directa a Wikidata: añade lanzamientos que no están en el catálogo guardado. */
export function enVivo(dia: string, gustos: TemaId[]): Promise<Dato[]> {
  const ids = gustos.filter((t) => CLASES[t]);
  // Wikidata guarda como día 1 las fechas de las que solo conoce el mes o el año: ahí no es fiable.
  if (!ids.length || dia.endsWith('-01')) return Promise.resolve([]);
  const llave = dia + ids.join();
  const previa = cache.get(llave);
  if (previa) return previa;
  const promesa = consultar(dia, ids).catch((e) => {
    cache.delete(llave);
    throw e;
  });
  cache.set(llave, promesa);
  return promesa;
}

async function consultar(dia: string, ids: TemaId[]): Promise<Dato[]> {
  const fechas: string[] = [];
  for (let a = 1950; a < new Date().getFullYear(); a++) fechas.push(`"${a}-${dia}T00:00:00Z"^^xsd:dateTime`);
  const q = `${PREFIJOS} SELECT ?i ?d (SAMPLE(?k) AS ?c) (MAX(?l) AS ?s) (SAMPLE(?p) AS ?a) WHERE {
  VALUES ?d { ${fechas.join(' ')} } VALUES ?k { ${ids.flatMap((t) => CLASES[t]!).map((c) => 'wd:' + c).join(' ')} }
  ?i wdt:P577 ?d; wdt:P31 ?k; wikibase:sitelinks ?l. FILTER(?l>=12)
  FILTER NOT EXISTS { ?i wdt:P577 ?e. FILTER(?e<?d) } OPTIONAL { ?i wdt:P175 ?p }
 } GROUP BY ?i ?d ORDER BY DESC(?s) LIMIT 25`;
  const pedir = (base: string) => json(`${base}query=${encodeURIComponent(q)}`, 10000, 'application/sparql-results+json');
  // Servicio oficial primero; QLever, un espejo público de Wikidata, queda de respaldo.
  const r = await pedir('https://query.wikidata.org/sparql?format=json&').catch(() => pedir('https://qlever.dev/api/wikidata?'));
  type Celda = { value: string };
  const filas = r.results.bindings as { i: Celda; d: Celda; c: Celda; a?: Celda }[];
  if (!filas.length) return [];

  // Los nombres se piden aparte: incluirlos en la consulta la hace decenas de veces más lenta.
  const qid = (c?: Celda) => c?.value.split('/').pop() ?? '';
  const entidades = [...new Set(filas.flatMap((f) => [qid(f.i), qid(f.a)]).filter(Boolean))].slice(0, 50);
  const n = await json(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&origin=*&props=labels%7Csitelinks&languages=es%7Cmul%7Cen&sitefilter=eswiki&ids=${entidades.join('%7C')}`, 10000);
  const nombre = (id: string, orden: string[]): string => orden.map((l) => n.entities?.[id]?.labels?.[l]?.value).find(Boolean) ?? '';

  const vistos = new Set<string>();
  const salida: Dato[] = [];
  for (const f of filas) {
    const id = qid(f.i);
    const clase = qid(f.c);
    const tema = ids.find((t) => CLASES[t]!.includes(clase));
    const articulo: string = n.entities?.[id]?.sitelinks?.eswiki?.title ?? '';
    const titulo = articulo.replace(/ \([^)]*\)$/, '') || nombre(id, ['es', 'mul', 'en']);
    const extra = nombre(qid(f.a), ['en', 'mul', 'es']);
    if (!tema || !titulo || vistos.has(id) || (tema === 'musica' && !extra)) continue;
    vistos.add(id);
    salida.push({ tema, dia, anio: Number(f.d.value.slice(0, 4)), titulo, extra: tema === 'musica' ? extra : '', tipo: clase === 'Q482994' ? 'album' : '', wiki: articulo.replace(/ /g, '_') });
  }
  return salida;
}
