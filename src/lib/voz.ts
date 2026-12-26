import { useSyncExternalStore } from 'react';
import { decir, listarVoces, parar } from './motor';

export type AjusteVoz = { id?: string; ritmo: number; tono: number };
export type Genero = 'mujer' | 'hombre' | 'otra';
export type Voz = { id: string; nombre: string; region: string; mejorada: boolean; genero: Genero };

export const RITMOS = [{ v: 0.82, n: 'Pausado' }, { v: 1, n: 'Natural' }, { v: 1.18, n: 'Rápido' }];
export const TONOS = [{ v: 0.75, n: 'Grave' }, { v: 1, n: 'Natural' }, { v: 1.3, n: 'Agudo' }];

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

type Lectura = { texto: string | null; fallida: string | null };
const VACIA: Lectura = { texto: null, fallida: null };
let actual = VACIA;
let lectura = 0;
const oyentes = new Set<() => void>();
const poner = (texto: string | null, fallida: string | null = null) => {
  actual = { texto, fallida };
  oyentes.forEach((f) => f());
};

/** Voz del sistema y tono que hay detrás de una voz elegida. */
export const vozReal = (v: AjusteVoz) => (v.id?.endsWith(GRAVE) ? { id: v.id.slice(0, -GRAVE.length), tono: v.tono * TONO_GRAVE } : { id: v.id, tono: v.tono });

/** Lee en voz alta. Debe llamarse directamente desde el toque, sin esperas antes. */
export function hablar(texto: string, voz: AjusteVoz) {
  // Repetir la misma frase no debe apagarse con el final de la lectura anterior.
  const mia = ++lectura;
  const { id, tono } = vozReal(voz);
  poner(texto);
  decir({
    texto: texto.replace(/[«»]/g, ''), // algunas voces leen las comillas angulares
    voz: id,
    ritmo: voz.ritmo,
    tono,
    alTerminar: () => { if (mia === lectura) poner(null); },
    alFallar: () => { if (mia === lectura) poner(null, texto); },
  });
}

export function callar() {
  lectura++;
  parar();
  if (actual.texto !== null) poner(null);
}

const suscribir = (f: () => void) => { oyentes.add(f); return () => oyentes.delete(f); };
/** Texto que se está leyendo ahora mismo, o null. */
export const useHablando = () => useSyncExternalStore(suscribir, () => actual, () => VACIA).texto;
/** Texto cuya lectura no llegó a sonar, o null. */
export const useFalloVoz = () => useSyncExternalStore(suscribir, () => actual, () => VACIA).fallida;
