// Genera src/data/efemerides.json: un catálogo sin conexión de los 366 días.
// Fuentes: Wikidata (CC0, vía el espejo QLever) y Wikipedia en español (CC BY-SA 4.0).
// Uso: npm run datos            (temas de Wikidata, ~30 s)
//      npm run datos:historia   (Wikipedia, ~30 s)
import { writeFileSync } from 'node:fs';

const UA = { 'User-Agent': 'calendar-data/1.0' };
const PREFIX = `PREFIX wd: <http://www.wikidata.org/entity/> PREFIX p: <http://www.wikidata.org/prop/>
PREFIX wdt: <http://www.wikidata.org/prop/direct/> PREFIX psv: <http://www.wikidata.org/prop/statement/value/>
PREFIX wikibase: <http://wikiba.se/ontology#> PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX schema: <http://schema.org/> `;
const POR_DIA = 6;
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

async function pedir(url, opts = {}, intentos = 8) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, { ...opts, headers: { ...UA, ...opts.headers }, signal: AbortSignal.timeout(50000) });
      if (r.ok) return await r.json();
      throw new Error(`HTTP ${r.status}`);
    } catch (e) {
      if (i >= intentos - 1) throw e;
      await espera(5000 * (i + 1));
    }
  }
}

const etiqueta = (v, s) => `OPTIONAL { ${v} rdfs:label ${s}es. FILTER(LANG(${s}es)="es") }
 OPTIONAL { ${v} rdfs:label ${s}mul. FILTER(LANG(${s}mul)="mul") } OPTIONAL { ${v} rdfs:label ${s}en. FILTER(LANG(${s}en)="en") }`;

// Se pide la precisión de cada fecha: 11 = día exacto. Las de solo mes o año se descartan.
const consulta = ({ clases, via, prop, min, autor, excluir }) => `${PREFIX}
SELECT ?i ?c ?d ?pr ?s ?st ?les ?lmul ?len ?a ?aes ?amul ?aen ?w ?x WHERE {
 VALUES ?c { ${clases.map((c) => 'wd:' + c).join(' ')} } ?i wdt:${via} ?c; wikibase:sitelinks ?s; wikibase:statements ?st. FILTER(?s>=${min})
 ?i p:${prop}/psv:${prop} ?t. ?t wikibase:timeValue ?d; wikibase:timePrecision ?pr.
 ${etiqueta('?i', '?l')}
 ${autor ? `?i wdt:P175 ?a. ${etiqueta('?a', '?a')}` : ''}
 ${excluir ? `OPTIONAL { VALUES ?x { ${excluir.map((c) => 'wd:' + c).join(' ')} } ?i wdt:${via} ?x }` : ''}
 OPTIONAL { ?w schema:about ?i; schema:isPartOf <https://es.wikipedia.org/> }
}`;

const DEPORTES = {
  Q937857: 'fútbol', Q3665646: 'baloncesto', Q10833314: 'tenis', Q11338576: 'boxeo', Q10871364: 'béisbol',
  Q11513337: 'atletismo', Q10843402: 'natación', Q10841764: 'automovilismo', Q10349745: 'automovilismo', Q2309784: 'ciclismo',
  Q19204627: 'fútbol americano', Q13381572: 'gimnasia', Q3014296: 'motociclismo',
};
// Datos que en Wikidata solo tienen mes, contrastados a mano con Wikipedia en español.
const VERIFICADOS = [['10-09', 'musica', [2001, 'In the End', 'Linkin Park', 'cancion', 'In_the_End']]];
const TEMAS = {
  musica: { clases: ['Q134556', 'Q7366', 'Q105543609', 'Q482994', 'Q208569'], via: 'P31', prop: 'P577', min: 10, autor: true },
  peliculas: { clases: ['Q11424', 'Q202866', 'Q29168811'], via: 'P31', prop: 'P577', min: 22 },
  series: { clases: ['Q5398426', 'Q1259759', 'Q63952888', 'Q581714', 'Q117467246'], via: 'P31', prop: 'P580', min: 7 },
  videojuegos: { clases: ['Q7889'], via: 'P31', prop: 'P577', min: 8 },
  deportes: { clases: Object.keys(DEPORTES), via: 'P106', prop: 'P569', min: 38, excluir: ['Q82955', 'Q33999', 'Q10800557', 'Q10798782'] },
};

const claves = [];
for (let t = Date.UTC(2024, 0, 1); t < Date.UTC(2025, 0, 1); t += 864e5) claves.push(new Date(t).toISOString().slice(5, 10));
const archivo = (n) => new URL(`../src/data/${n}.json`, import.meta.url);

function resumen(dias, temas) {
  for (const t of temas) {
    const n = claves.map((k) => dias[k]?.[t]?.length ?? 0);
    console.log(t.padEnd(12), 'total', n.reduce((a, b) => a + b), 'días vacíos', n.filter((x) => !x).length);
  }
}

async function construirTemas() {
  const dias = Object.fromEntries(claves.map((k) => [k, Object.fromEntries(Object.keys(TEMAS).map((t) => [t, []]))]));
  for (const [k, t, dato] of VERIFICADOS) dias[k][t].push(dato);
  for (const [tema, cfg] of Object.entries(TEMAS)) {
    const url = 'https://qlever.dev/api/wikidata?' + new URLSearchParams({ query: consulta(cfg) });
    const filas = (await pedir(url, { headers: { Accept: 'application/sparql-results+json' } })).results.bindings;
    const items = new Map();
    for (const f of filas) {
      const v = (k) => f[k]?.value;
      const id = v('i').split('/').pop();
      const it = items.get(id) ?? { fechas: new Map(), autores: new Map(), clases: new Set(), s: +v('s'), st: +v('st') };
      it.w = v('w') ? decodeURIComponent(v('w').split('/wiki/')[1]) : '';
      // El título del artículo es más fiable que la etiqueta; se le quita la aclaración «(película)».
      it.titulo = (it.w && it.w.replace(/_/g, ' ').replace(/ \([^)]*\)$/, '')) || v('les') || v('lmul') || v('len');
      it.otroOficio ||= !!v('x');
      it.fechas.set(v('d'), Math.max(+v('pr'), it.fechas.get(v('d')) ?? 0));
      it.clases.add(v('c').split('/').pop());
      if (v('a')) it.autores.set(v('a'), v('aen') ?? v('amul') ?? v('aes'));
      items.set(id, it);
    }
    // Los deportistas se ordenan por datos acumulados: contar idiomas favorece fichas creadas por bots.
    const peso = (it) => (tema === 'deportes' ? it.st : it.s);
    for (const it of [...items.values()].sort((a, b) => peso(b) - peso(a))) {
      if (!it.titulo) continue;
      if (tema === 'deportes' && (!it.w || (it.otroOficio && it.s < 130))) continue;
      const [d, pr] = [...it.fechas].sort((a, b) => a[0].localeCompare(b[0]))[0];
      if (d.startsWith('-') || pr < 11) continue;
      const anio = +d.slice(0, 4);
      if (anio < 1850 || anio >= new Date().getFullYear()) continue;
      const lista = dias[d.slice(5, 10)]?.[tema];
      if (!lista || lista.length >= POR_DIA) continue;
      let extra = '';
      let tipo = '';
      if (tema === 'musica') {
        if (it.autores.size > 3) continue; // clásicos con docenas de versiones: autoría ambigua
        extra = [...it.autores.values()].filter(Boolean).join(' y ');
        if (!extra) continue;
        tipo = it.clases.has('Q482994') || it.clases.has('Q208569') ? 'album' : 'cancion';
      }
      if (tema === 'deportes') extra = DEPORTES[[...it.clases][0]];
      if (lista.some((x) => x[1] === it.titulo)) continue;
      lista.push([anio, it.titulo, extra, tipo, it.w]);
    }
    console.log(tema, 'filas', filas.length, 'items', items.size);
    await espera(1500);
  }
  writeFileSync(archivo('temas'), JSON.stringify(dias));
  resumen(dias, Object.keys(TEMAS));
}

// Efemérides de Wikipedia, sin tragedias: nadie quiere eso en voz alta a las 9 a. m.
const TRISTE = /muer|mata|masacr|asesin|atentad|bomb|terremot|sismo|seísmo|accident|víctim|ejecu|guerra|batalla|ataque|invad|incendi|naufrag|tsunami|huracán|genocid|fusil|suicid|explo[ts]|estrell|hund|golpe de estado|dictad|secuestr|erupción|epidemi|pandemi|violen|conden|tropas|derrot|nazi|ejércit|terroris|tiroteo|nuclear|inunda|ahorc|esclav|falle|sinies|sangri|captur|crisis|preso|cárcel|disturb|protest/i;
const DEPORTE = /fútbol|Juegos Olímpicos|baloncesto|\bNBA\b|\bFIFA\b|\bUEFA\b|\bNFL\b|béisbol|tenis|Fórmula 1|boxeo|Tour de Francia|maratón/i;

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

function limpiar(t) {
  let previo;
  do { previo = t; t = t.replace(/\{\{[^{}]*\}\}/g, ''); } while (t !== previo);
  return t
    .replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>|<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, '')
    .replace(/\[\[(?:Archivo|File|Imagen|Image):[^\]]*\]\]/gi, '')
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, '$1').replace(/\[https?:\S+\s?([^\]]*)\]/g, '$1')
    .replace(/'{2,}/g, '').replace(/&nbsp;/g, ' ').replace(/&\w+;/g, '')
    .replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, ' ').replace(/\s+([,.;:])/g, '$1').trim().replace(/[.;]$/, '');
}

/** Lee la sección «Acontecimientos» de los artículos «25 de diciembre», 50 por petición. */
async function construirHistoria() {
  const titulo = (k) => `${+k.slice(3)} de ${MESES[+k.slice(0, 2) - 1]}`;
  const clave = new Map(claves.map((k) => [titulo(k), k]));
  const dias = Object.fromEntries(claves.map((k) => [k, { deportes: [], historia: [] }]));
  for (let i = 0; i < claves.length; i += 50) {
    const p = new URLSearchParams({ action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', format: 'json', formatversion: '2', titles: claves.slice(i, i + 50).map(titulo).join('|') });
    const r = await pedir(`https://es.wikipedia.org/w/api.php?${p}`);
    for (const pag of r.query.pages) {
      const k = clave.get(pag.title);
      const texto = pag.revisions?.[0]?.slots.main.content ?? '';
      const seccion = texto.split(/^==\s*Acontecimientos\s*==\s*$/m)[1]?.split(/^==[^=]/m)[0] ?? '';
      const ev = [];
      for (const linea of seccion.split('\n')) {
        const m = linea.match(/^\*\s*(?:'{2,3})?\[{0,2}(\d{3,4})(?:\|[^\]]*)?\]{0,2}(?:'{2,3})?\s*(?::|—|–|-)\s*(.+)$/);
        if (!m) continue;
        const t = limpiar(m[2]);
        // El artículo a ampliar es el primer enlace que no sea un año ni una fecha.
        const enlace = [...m[2].matchAll(/\[\[([^|\]#]+)/g)].map((x) => x[1].trim()).find((x) => !/^\d|:/.test(x)) ?? '';
        if (+m[1] > 1400 && +m[1] < new Date().getFullYear() && t.length > 30 && t.length < 170 && !TRISTE.test(t) && !/[[\]{}|=]/.test(t)) ev.push([+m[1], t, '', '', enlace && (enlace[0].toUpperCase() + enlace.slice(1)).replace(/ /g, '_')]);
      }
      ev.sort((x, y) => y[0] - x[0]);
      const his = ev.filter((e) => !DEPORTE.test(e[1]));
      const paso = Math.max(1, his.length / POR_DIA); // repartir por épocas
      dias[k] = { deportes: ev.filter((e) => DEPORTE.test(e[1])).slice(0, 3), historia: Array.from({ length: Math.min(POR_DIA, his.length) }, (_, j) => his[Math.floor(j * paso)]) };
    }
    await espera(1500);
  }
  writeFileSync(archivo('wikipedia'), JSON.stringify(dias));
  resumen(dias, ['historia', 'deportes']);
}

await (process.argv[2] === 'historia' ? construirHistoria() : construirTemas());
