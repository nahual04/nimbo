// Crea public/voz/ingles.json: cómo suenan, con sonidos del español, las palabras inglesas de los títulos y artistas.
// Uso: npm i --no-save cmu-pronouncing-dictionary an-array-of-spanish-words && node scripts/voces/ingles.mjs
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
const req = createRequire(process.env.MODULOS ? process.env.MODULOS + '/x.js' : import.meta.url);
const { dictionary } = await import(req.resolve('cmu-pronouncing-dictionary'));
const es = new Set(req('an-array-of-spanish-words'));
const quitar = (w) => w.normalize('NFD').replace(/[\u0300\u0301]/g, '');
const esSin = new Set([...es].map(quitar));

const datos = ['temas', 'extras'].flatMap((n) => Object.values(JSON.parse(readFileSync(new URL(`../../src/data/${n}.json`, import.meta.url)))).flatMap((d) => Object.values(d).flat()));
const wiki = Object.values(JSON.parse(readFileSync(new URL('../../src/data/wikipedia.json', import.meta.url)))).flatMap((d) => Object.values(d).flat());
const partir = (t) => (t.toLowerCase().match(/[\p{L}\p{M}']+/gu) ?? []).map((w) => w.replace(/'s$/, 's').replace(/'/g, ''));
const dic = new Map(Object.entries(dictionary).map(([w, p]) => [w.replace(/'/g, ''), p]));

// Un título está en inglés si contiene alguna palabra que solo existe allí.
const SENAL = /\b(the|of|and|my|you|your|to|love|is|it|on|for|with|this|what|all|we|be|i|i'm|don't|it's|by|from|at|out|up|down|girl|boy|man|night|world|life|time|one|two|good|bad|big|black|blue|red|live|new|dead|house|heart|never|when|how|who|like|get|go|let|back|in|her|his|she|he|they)\b/i;
const ESPANOL = /\b(el|la|los|las|del|un|una|y|que|con|por|en|mi|tu|al|se|de)\b|[ñáéíóú¿¡]/i;
// Ortografía que delata una palabra inglesa aunque el contexto no lo diga.
const FORMA = /w|k|sh|th|ph|gh|ck|ee|oo|ea|ou|igh|(bb|dd|ff|gg|mm|nn|pp|ss|tt)|^s[^aeiouhy]|[^aeiou]y(?![aeiou])|[bcfghjkmptv]$|[^aeiou]e?s$/;
const NOMBRES = new Set('james john george charles jane kate steve luke jake blake chase cole grace rose joe jean pete dave mike bruce prince alice jennifer julia robin paul dean gene lee ray taylor tyler peter jude jude jerry terry gary larry harry barry henry stevie jimi bruno ariana madonna beyonce eminem coldplay queen genesis oasis blur drake adele moore jones young stone turner cooper miller fisher parker walker hunter carter porter spencer lewis nelson wilson bowie page lennon clapton hendrix joplin presley'.split(' '));

const elegidas = new Set();
for (const [, titulo, extra = ''] of datos) {
  const ingles = SENAL.test(titulo) && !ESPANOL.test(titulo);
  for (const w of partir(titulo)) if ((ingles || FORMA.test(w)) && dic.has(w) && (ingles || !esSin.has(w))) elegidas.add(w);
  for (const w of partir(extra)) if ((FORMA.test(w) || NOMBRES.has(w)) && dic.has(w)) elegidas.add(w);
}
for (const [, t] of wiki) for (const w of partir(t)) if (FORMA.test(w) && dic.has(w) && !esSin.has(w)) elegidas.add(w);
for (const w of NOMBRES) if (dic.has(w)) elegidas.add(w);
// Escritas igual que una palabra española corriente: se leen en español.
for (const w of [...elegidas]) if (esSin.has(w) && !['the', 'of', 'time', 'love', 'one', 'like', 'live', 'game', 'home', 'come', 'james', 'rose', 'grace'].includes(w)) elegidas.delete(w);
for (const w of ['in', 'on', 'an', 'to', 'me', 'he', 'do', 'be', 'no', 'son', 'a']) elegidas.delete(w);

const V = { AA: 'a', AE: 'a', AH: 'a', AO: 'o', AW: 'aʊ', AY: 'aɪ', EH: 'e', ER: 'eɾ', EY: 'eɪ', IH: 'i', IY: 'i', OW: 'o', OY: 'oɪ', UH: 'u', UW: 'u' };
const K = { B: 'b', CH: 'tʃ', D: 'd', DH: 'd', F: 'f', G: 'g', HH: 'x', JH: 'ʝ', K: 'k', L: 'l', M: 'm', N: 'n', NG: 'n', P: 'p', R: 'ɾ', S: 's', SH: 'ʃ', T: 't', TH: 't', V: 'b', W: 'w', Y: 'j', Z: 's', ZH: 'ʝ' };
const sonido = (w) => {
  const ps = dic.get(w).split(' ');
  const una = ps.filter((p) => /\d/.test(p)).length === 1;
  return ps.map((p, i) => {
    const b = p.replace(/\d/, ''), n = p.at(-1);
    if (!V[b]) return b === 'R' && i === 0 ? 'r' : b === 'NG' && /g$/.test(w) ? 'ŋ' : K[b];
    // La vocal neutra inglesa se lee como está escrita.
    const v = b === 'AH' && n === '0' ? (/a/.test(w.slice(-2)) && i > ps.length - 3 ? 'a' : /on$|om$/.test(w) && i > ps.length - 3 ? 'o' : 'e') : V[b];
    return (n === '1' ? (una && ['the', 'of', 'and'].includes(w) ? '' : 'ˈ') : n === '2' ? 'ˌ' : '') + v;
  }).join('');
};
const FIJAS = { the: 'de', of: 'of', and: 'and', microsoft: 'mˈaɪkɾosoft', windows: 'wˈindous', playstation: 'pleɪstˈeɪʃon', xbox: 'ˈeksboks', nintendo: 'nintˈendo', junior: 'ʝˈunjoɾ', jr: 'ʝˈunjoɾ', jazz: 'ʝˈas', rock: 'rˈok', show: 'ʃˈou', nimbo: 'nˈimbo', facebook: 'fˈeɪsbuk', youtube: 'ʝˈutub', spotify: 'spˈotifaɪ', iphone: 'ˈaɪfon', beyonce: 'biˈonse', beyoncé: 'biˈonse', nasa: 'nˈasa' };
const salida = { ...Object.fromEntries([...elegidas].sort().map((w) => [w, sonido(w)])), ...FIJAS };
writeFileSync(new URL('../../public/voz/ingles.json', import.meta.url), JSON.stringify(salida));
console.log(Object.keys(salida).length, 'palabras', 'linkin,park,youth,nation,end,shakira,michael,jackson,love,animal,star,wars,friends,mario,kesha,james,cameron,the,of,barcelona,madrid,chile,jorge,beatles,harry,potter'.split(',').map((w) => `${w}=${salida[w] ?? '·'}`).join(' '));
