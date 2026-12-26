// Convierte texto en español a los fonemas (AFI) que esperan las voces de Nimbo.

const UNI = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve',
  'veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve'];
const DEC = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];
const CEN = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos'];

export function numero(n) {
  if (n < 30) return UNI[n];
  if (n < 100) return DEC[Math.floor(n / 10)] + (n % 10 ? 'i' + ({ 2: 'dós', 3: 'trés', 6: 'séis' }[n % 10] ?? UNI[n % 10]) : '');
  if (n === 100) return 'cien';
  if (n < 1000) return CEN[Math.floor(n / 100)] + (n % 100 ? ' ' + numero(n % 100) : '');
  const partes = (d, uno, varios) => {
    const k = Math.floor(n / d);
    const cabeza = k === 1 ? uno : `${numero(k).replace(/veintiuno$/, 'veintiún').replace(/uno$/, 'un')} ${varios}`;
    return cabeza + (n % d ? ' ' + numero(n % d) : '');
  };
  return n < 1e6 ? partes(1000, 'mil', 'mil') : n < 1e12 ? partes(1e6, 'un millón', 'millones') : String(n).split('').map((c) => UNI[+c]).join(' ');
}

const ROMANOS = { I: 1, V: 5, X: 10, L: 50, C: 100 };
const romano = (r) => [...r].reduce((t, c, i, a) => t + (ROMANOS[c] < (ROMANOS[a[i + 1]] ?? 0) ? -ROMANOS[c] : ROMANOS[c]), 0);
const REYES = /\b(Felipe|Carlos|Fernando|Alfonso|Enrique|Jorge|Eduardo|Pedro|Pablo|Pío|Luis|Guillermo|Napoleón|Jacobo|Nicolás|Alejandro|Juan|Federico|José|Ricardo|Leopoldo|Gustavo|Francisco|Clemente|Gregorio|Benedicto|León|Ramsés|Iván|Catalina|Isabel|Juana|Margarita) ([IVX]+)\b/g;
const ORDINALES = ['', 'primero', 'segundo', 'tercero', 'cuarto', 'quinto', 'sexto', 'séptimo', 'octavo', 'noveno', 'décimo'];
const LETRAS = { a: 'a', b: 'be', c: 'ce', d: 'de', e: 'e', f: 'efe', g: 'ge', h: 'hache', i: 'i', j: 'jota', k: 'ca', l: 'ele', m: 'eme', n: 'ene', ñ: 'eñe', o: 'o', p: 'pe', q: 'cu', r: 'erre', s: 'ese', t: 'te', u: 'u', v: 'uve', w: 'doble uve', x: 'equis', y: 'i griega', z: 'zeta' };
const deletrear = (s) => [...s.toLowerCase()].map((c) => LETRAS[c] ?? c).join(' ');

/** Escribe con palabras los números, siglas y símbolos. */
export function normalizar(texto) {
  return texto.normalize('NFC')
    .replace(/[«»"“”„]/g, '').replace(/[’‘`´]/g, "'").replace(/[–—]/g, ', ').replace(/…/g, '.')
    .replace(/\s*[([]\s*/g, ', ').replace(/\s*[)\]]/g, ',')
    .replace(/&/g, ' y ').replace(/%/g, ' por ciento').replace(/\+/g, ' más ').replace(/\bn\.?\s?[º°]/gi, 'número').replace(/(\d)\s?[º°]/g, '$1 grados').replace(/[ºª°]/g, '')
    .replace(REYES, (_, nombre, r) => `${nombre} ${ORDINALES[romano(r)] ? ORDINALES[romano(r)].slice(0, -1) + (/^(Isabel|Catalina|Juana|Margarita)$/.test(nombre) ? 'a' : 'o') : numero(romano(r))}`)
    .replace(/\b([IVXLC]{2,}|[VX])\b/g, (r) => numero(romano(r)))
    .replace(/(\d)[.\s](?=\d{3}(?!\d))/g, '$1')
    .replace(/(\d+)([,.])(\d+)/g, (_, a, c, b) => `${a} ${c === ',' ? 'coma' : 'punto'} ${b}`)
    .replace(/\d+/g, (d) => ` ${d.length > 1 && d[0] === '0' ? [...d].map((c) => UNI[+c]).join(' ') : numero(Number(d))} `)
    // P.O.D., U.S.A.
    .replace(/(?:\p{Lu}\.){2,}/gu, (s) => ` ${deletrear(s.replace(/\./g, ''))} `)
    // Siglas que no se pueden leer como palabra: FBI, DVD
    .replace(/\p{L}+/gu, (s) => (!/^\p{Lu}{2,5}$/u.test(s) || (/[AEIOUÁÉÍÓÚ]/.test(s) && !/[^AEIOUÁÉÍÓÚ]{3}|[^AEIOUÁÉÍÓÚLRNSDZ]$/.test(s)) ? s : ` ${deletrear(s)} `));
}

const ATONAS = new Set('el la los las lo le les de del al a en y e o u que se me te nos su sus mi mis tu con por si ni sin'.split(' '));
const quitarTilde = (c) => c.normalize('NFD').replace(/\p{M}/gu, '').normalize('NFC');
const VOCAL = /[aeiouáéíóúü]/;
const FUERTE = /[aeoáéíóú]/;

/** Fonemas de una palabra, con el acento como «ˈ» justo antes de la vocal. */
function palabra(p, seseo) {
  if (p === 'muy') return 'mˈuj';
  // Primero, las letras de otros idiomas.
  let s = [...p].map((c) => (/[áéíóúüñ]/.test(c) ? c : quitarTilde(c))).join('').replace(/ç/g, 's').replace(/ß/g, 'ss').replace(/ø/g, 'o').replace(/æ/g, 'e').replace(/[^a-záéíóúüñ]/g, '');
  if (!s) return '';
  if (!VOCAL.test(s) && !s.includes('y')) return deletrear(s).split(' ').map((l) => palabra(l, seseo)).join('');
  s = s.replace(/^(?=s[^aeiouáéíóúhyw])/, 'e').replace(/^ps(?=[aeiouáéíóú])/, 's').replace(/ph/g, 'f').replace(/th/g, 't').replace(/sh/g, 'ʃ').replace(/ck/g, 'k')
    .replace(/([^lrcenoa])\1/g, '$1').replace(/tz/g, 's').replace(/y$/, (_, i) => (i && VOCAL.test(s[i - 1]) ? 'y' : 'i')).replace(/([^aeiouáéíóú])y(?=[^aeiouáéíóú]|$)/g, '$1i').replace(/^y(?=[^aeiouáéíóú])/, 'i');

  // Letras → sonidos. Cada elemento: { f: fonema, v: es vocal, t: lleva tilde }
  const z = seseo ? 's' : 'θ';
  const r = [];
  const pon = (f) => r.push({ f });
  for (let i = 0; i < s.length; i++) {
    const c = s[i], n = s[i + 1] ?? '', a = s[i - 1] ?? '';
    const suave = /[eiéí]/.test(n);
    if (VOCAL.test(c)) r.push({ f: quitarTilde(c).replace('ü', 'u'), v: true, t: /[áéíóú]/.test(c), l: c });
    else if (c === 'c') { if (n === 'h') { pon('tʃ'); i++; } else pon(suave ? z : 'k'); }
    else if (c === 'q') { pon('k'); if (n === 'u' && /[eiéí]/.test(s[i + 2] ?? '')) i++; }
    else if (c === 'g') { if (suave) pon('x'); else { pon('g'); if (n === 'u' && /[eiéí]/.test(s[i + 2] ?? '')) i++; } }
    else if (c === 'j') pon('x');
    else if (c === 'z') pon(z);
    else if (c === 'ñ') pon('ɲ');
    else if (c === 'l') { if (n === 'l') { if (i + 2 < s.length && VOCAL.test(s[i + 2])) pon(seseo ? 'ʝ' : 'ʎ'); else pon('l'); i++; } else pon('l'); }
    else if (c === 'r') { if (n === 'r') { pon('r'); i++; } else pon(!a || /[lns]/.test(a) ? 'r' : 'ɾ'); }
    else if (c === 'y') pon(n ? 'ʝ' : 'Y');
    else if (c === 'w') { if (VOCAL.test(n)) r.push({ f: 'w' }); else r.push({ f: 'u', v: true, l: 'u' }); }
    else if (c === 'x') { if (!a) pon('s'); else if (/^m[eé]xi[ck]|^oaxac|^texa/.test(s)) pon('x'); else { pon('k'); pon('s'); } }
    else if (c === 'h') { if (n === 'i' && /[eé]/.test(s[i + 2] ?? '') && !a) { r.push({ f: 'j' }); i++; } else if (n === 'u' && /[aeéi]/.test(s[i + 2] ?? '') && !a) { r.push({ f: 'w' }); i++; } }
    else if (c === 'v') pon('b');
    else pon(c);
    if (r.length > 1 && r.at(-1).f === r.at(-2).f && !r.at(-1).v) r.pop();
  }
  // Y final: hoy, rey, muy
  if (r.at(-1)?.f === 'Y') r[r.length - 1] = { f: 'i', v: true, l: 'y' };

  // Diptongos: la débil sin tilde junto a otra vocal pierde la sílaba.
  for (let i = 0; i < r.length; i++) {
    const x = r[i];
    if (!x.v || !/[iu]/.test(x.f) || x.t) continue;
    const sig = r[i + 1], ant = r[i - 1];
    if (ant?.v && !ant.semi && FUERTE.test(ant.l)) { x.semi = true; x.f = x.f === 'i' ? 'ɪ' : 'ʊ'; }
    else if (sig?.v && (FUERTE.test(sig.l) || (sig.f !== x.f && x.l !== 'ü')) && !(sig.t && /[íú]/.test(sig.l) && sig.f === x.f)) { x.semi = true; x.f = x.f === 'i' ? 'j' : 'w'; }
  }
  const nucleos = r.flatMap((x, i) => (x.v && !x.semi ? [i] : []));
  if (!nucleos.length) return r.map((x) => x.f).join('');
  let ac = nucleos.findIndex((i) => r[i].t);
  if (ac < 0) ac = nucleos.length === 1 ? 0 : /[aeiouns]$/.test(s) ? nucleos.length - 2 : nucleos.length - 1;
  // «-mente» conserva el acento del adjetivo; basta con el principal.
  const tonica = nucleos[ac], secundaria = ac >= 2 ? nucleos[0] : -1;
  const atona = ATONAS.has(p);
  return r.map((x, i) => {
    let f = x.f;
    if (f === 'e' && i === tonica && r[i + 1]?.f === 'n' && r[i + 2]?.f === 't') f = 'ɛ';
    // Hiato con i: día → dˈiʲa
    if (f === 'i' && !x.semi && r[i + 1]?.v && !r[i + 1].semi) f = 'iʲ';
    return (atona ? '' : i === tonica ? 'ˈ' : i === secundaria ? 'ˌ' : '') + f;
  }).join('');
}

/** Ajustes entre sonidos vecinos, también de una palabra a la siguiente. */
function enlazar(t) {
  return t
    .replace(/n(?= ?[bp])/g, 'm').replace(/n(?=g)/g, 'ŋ').replace(/(^| )i(?= ˈ?[aeou])/g, '$1iʲ')
    .replace(/b(?=[ ,.;:!?]|$)/g, 'B')
    .replace(/b/g, (_, i, s) => (/(^|[mn,.;:!?]) ?[ˈˌ]?$/.test(s.slice(Math.max(0, i - 3), i)) ? 'b' : 'β'))
    .replace(/d/g, (_, i, s) => (/(^|[nlm,.;:!?]) ?[ˈˌ]?$/.test(s.slice(Math.max(0, i - 3), i)) || /^d( ?[^ a-zɾˈˌ]| [^aeiouˈˌ]|$)/.test(s.slice(i, i + 3)) ? 'd' : 'ð'))
    .replace(/g/g, (_, i, s) => (/(^|[ŋnm,.;:!?]) ?[ˈˌ]?$/.test(s.slice(Math.max(0, i - 3), i)) || /^[nmɲ]/.test(s.slice(i + 1)) ? 'ɡ' : 'ɣ'))
    .replace(/B/g, 'b');
}

/** Texto → lista de frases en fonemas. `ingles`: pronunciación de palabras inglesas frecuentes en los datos. */
export function fonemas(texto, { seseo = true, ingles = {} } = {}) {
  const t = normalizar(texto).toLowerCase().replace(/[¿¡]/g, '');
  const salida = t.replace(/[\p{L}\p{M}'\u002d]+/gu, (p) => p.split('-').map((q) => {
    const limpia = q.replace(/'s$/, 's').replace(/'/g, '');
    return limpia ? (Object.hasOwn(ingles, limpia) ? ingles[limpia] : palabra(limpia, seseo)) : '';
  }).filter(Boolean).join(' ')).replace(/[^\p{L}\p{M}ˈˌʲ ,.;:!?]/gu, ' ')
    .replace(/\s+/g, ' ').replace(/ ([,.;:!?])/g, '$1').replace(/([,;:])[,;:]+/g, '$1').replace(/[,;:]+([.!?])/g, '$1').trim();
  return enlazar(salida).match(/[^.!?]+[.!?]*/g)?.map((f) => f.trim()).map((f) => (/[.!?]$/.test(f) ? f : f.replace(/[,;:]$/, '') + '.')).filter((f) => /\p{L}/u.test(f)) ?? [];
}
