import { useSyncExternalStore } from 'react';
import { adelantar as adelantarFrase, alCargar, decir, listarVoces, parar, prepararVoz, PROPIAS } from './motor';
import { VOCES_PROPIAS, type Voz } from './voces';

export type { Genero, Voz } from './voces';

export type AjusteVoz = { id?: string; ritmo: number; tono: number };

export const RITMOS = [{ v: 0.82, n: 'Pausado' }, { v: 1, n: 'Natural' }, { v: 1.18, n: 'Rápido' }];
export const TONOS = [{ v: 0.93, n: 'Grave' }, { v: 1, n: 'Natural' }, { v: 1.07, n: 'Agudo' }];
/** Cambios pequeños: con más, una voz de hombre pasaría por una de mujer. Corrige también los valores de versiones anteriores. */
export const tonoValido = (t: number) => (t < 0.97 ? 0.93 : t > 1.03 ? 1.07 : 1);

const REGIONES: Record<string, string> = {
  ES: 'España', MX: 'México', US: 'Estados Unidos', AR: 'Argentina', CO: 'Colombia', CL: 'Chile', PE: 'Perú', VE: 'Venezuela',
  UY: 'Uruguay', EC: 'Ecuador', GT: 'Guatemala', CR: 'Costa Rica', DO: 'Rep. Dominicana', '419': 'Latinoamérica',
};

// Voces sintéticas de Apple: se ofrecen, pero después de las naturales.
const SINTETICAS = /^(Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley|Abuel[ao])\b/;
const TRADUCIDAS: Record<string, string> = { Grandma: 'Abuela', Grandpa: 'Abuelo' };
// Ningún sistema dice si una voz es de hombre o de mujer: se reconoce por su nombre.
const HOMBRES = /\b(Jorge|Juan|Diego|Carlos|Eddy|Reed|Rocko|Grandpa|Abuelo|Pablo|Ra[uú]l|[AÁ]lvaro|Alonso|Tom[aá]s|Gonzalo|Lorenzo|Emilio|Luis|Andr[eé]s|Rodrigo|Alex|Manuel|Javier|V[ií]ctor|Mateo|Sebasti[aá]n|Mario|Marcelo|Roberto|Federico|Enrique|Miguel|Male|Hombre)\b|-x-(eed|eef|esd|esf)\b/i;
const MUJERES = /\b(M[oó]nica|Paulina|Marisol|Ang[eé]lica|Soledad|Isabela|Francisca|Jimena|Flo|Grandma|Abuela|Sandy|Shelley|Helena|Laura|Sabina|Elvira|Dalia|Elena|Salom[eé]|Catalina|Ximena|Paloma|Camila|Valentina|Paola|Teresa|Mar[ií]a|Andrea|Sof[ií]a|Karla|Marta|Lupe|Mia|Conchita|Luc[ií]a|Pen[eé]lope|Siri|Google|Female|Mujer)\b|-x-(eea|eec|sfb|esc)\b/i;

/** Marca las voces graves que Nimbo crea a partir de una del sistema. */
const GRAVE = '#grave';
const TONO_GRAVE = 0.55;

export async function vocesEnEspanol(): Promise<Voz[]> {
  if (PROPIAS) return PROPIAS;
  const cuenta: Record<string, number> = {};
  const voces = (await listarVoces())
    .filter((v) => /^es([-_]|$)/i.test(v.idioma))
    .sort((a, b) => Number(b.mejorada) - Number(a.mejorada) || Number(SINTETICAS.test(a.nombre)) - Number(SINTETICAS.test(b.nombre)) || a.idioma.localeCompare(b.idioma))
    .map((v): Voz => {
      const codigo = v.idioma.split(/[-_]/)[1]?.toUpperCase() ?? '';
      const region = REGIONES[codigo] ?? 'Español';
      cuenta[region] = (cuenta[region] ?? 0) + 1;
      // Android nombra sus voces con códigos («es-us-x-sfb-local») o solo con el idioma: mejor un número.
      const codificada = /^es[-_]|^(español|spanish)\b/i.test(v.nombre);
      const limpio = v.nombre.replace(/\s*\(.*\)$/, '').replace(/^Microsoft /, '').replace(/ (Online|Desktop|-).*$/, '');
      const genero = HOMBRES.test(v.nombre) ? 'hombre' : MUJERES.test(v.nombre) ? 'mujer' : 'otra';
      return { id: v.id, nombre: codificada ? `Voz ${cuenta[region]}` : TRADUCIDAS[limpio] ?? limpio, region, mejorada: v.mejorada, genero };
    });
  // Algunos teléfonos solo traen voces de mujer: se ofrecen versiones graves de las que haya.
  if (voces.length && !voces.some((v) => v.genero === 'hombre')) {
    const regiones = new Set<string>();
    for (const v of [...voces]) {
      if (regiones.has(v.region)) continue;
      regiones.add(v.region);
      voces.push({ ...v, id: v.id + GRAVE, nombre: 'Voz grave', mejorada: false, genero: 'hombre' });
    }
  }
  return voces;
}

/** Voz que se usa para un ajuste guardado. Si venía de una voz del teléfono, se mantiene al menos hombre o mujer. */
export function idVoz(id?: string) {
  if (!PROPIAS || PROPIAS.some((v) => v.id === id)) return id;
  return PROPIAS.find((v) => v.genero === (id && (HOMBRES.test(id) || id.endsWith(GRAVE)) ? 'hombre' : 'mujer'))?.id;
}

type Fase = 'espera' | 'suena';
type Lectura = { texto: string | null; fase: Fase; fallida: string | null };
const VACIA: Lectura = { texto: null, fase: 'espera', fallida: null };
let actual = VACIA;
let lectura = 0;
let avance = 0;
let carga: { modelo: string; valor: number } | null = null;
const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach((f) => f());
const poner = (texto: string | null, fallida: string | null = null, fase: Fase = 'espera') => {
  actual = { texto, fase, fallida };
  if (fase === 'espera') avance = 0;
  avisar();
};
alCargar((valor, modelo) => {
  if (valor === null && carga?.modelo !== modelo) return;
  carga = valor === null ? null : { modelo, valor };
  avisar();
});

/** Voz del sistema y tono que hay detrás de una voz elegida. */
export const vozReal = (v: AjusteVoz) => {
  const tono = tonoValido(v.tono);
  const id = idVoz(v.id);
  return id?.endsWith(GRAVE) ? { id: id.slice(0, -GRAVE.length), tono: tono * TONO_GRAVE } : { id, tono };
};

const limpiar = (t: string) => (PROPIAS ? t : t.replace(/[«»]/g, '')); // algunas voces del teléfono leen las comillas angulares

/** Lee en voz alta. Debe llamarse directamente desde el toque, sin esperas antes. */
export function hablar(texto: string, voz: AjusteVoz) {
  // Repetir la misma frase no debe apagarse con el final de la lectura anterior.
  const mia = ++lectura;
  const { id, tono } = vozReal(voz);
  poner(texto);
  const si = (f: () => void) => () => { if (mia === lectura) f(); };
  decir({
    texto: limpiar(texto),
    voz: id,
    ritmo: voz.ritmo,
    tono,
    alSonar: si(() => { if (actual.fase !== 'suena') poner(texto, null, 'suena'); }),
    alAvanzar: (v) => { if (mia === lectura) { avance = v; avisar(); } },
    alTerminar: si(() => poner(null)),
    alFallar: si(() => poner(null, texto)),
  });
}

export function callar() {
  lectura++;
  parar();
  if (actual.texto !== null) poner(null);
}

/** Deja la frase lista para que suene al instante cuando se toque. */
export function adelantar(texto: string, voz: AjusteVoz) {
  const { id, tono } = vozReal(voz);
  adelantarFrase({ texto: limpiar(texto), voz: id, ritmo: voz.ritmo, tono });
}
export const preparar = (voz: AjusteVoz, descargar = false) => prepararVoz(vozReal(voz).id, descargar);

const suscribir = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };
const useLectura = <R,>(leer: () => R) => useSyncExternalStore(suscribir, leer, leer);
/** Texto cuya lectura no llegó a sonar, o null. */
export const useFalloVoz = () => useLectura(() => actual.fallida);
/** Cómo va la lectura de un texto: null si no es la actual. */
export const useFase = (texto: string) => useLectura(() => (actual.texto === texto ? actual.fase : null));
/** Parte ya leída de un texto, de 0 a 1. */
export const useAvance = (texto: string) => useLectura(() => (actual.texto === texto ? avance : 0));
/** Porcentaje descargado de una voz, o null si no se está descargando. */
export const useDescarga = (id?: string) => useLectura(() => {
  const real = idVoz(id);
  return PROPIAS && carga && VOCES_PROPIAS.find((v) => v.id === real)?.modelo === carga.modelo ? carga.valor : null;
});
