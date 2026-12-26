import * as Speech from 'expo-speech';
import { useSyncExternalStore } from 'react';

export type AjusteVoz = { id?: string; ritmo: number; tono: number };
export type Voz = { id: string; nombre: string; region: string; mejorada: boolean };

export const RITMOS = [{ v: 0.82, n: 'Pausado' }, { v: 1, n: 'Natural' }, { v: 1.18, n: 'Rápido' }];
export const TONOS = [{ v: 0.75, n: 'Grave' }, { v: 1, n: 'Natural' }, { v: 1.3, n: 'Agudo' }];

const REGIONES: Record<string, string> = {
  ES: 'España', MX: 'México', US: 'Estados Unidos', AR: 'Argentina', CO: 'Colombia', CL: 'Chile', PE: 'Perú', VE: 'Venezuela',
  UY: 'Uruguay', EC: 'Ecuador', GT: 'Guatemala', CR: 'Costa Rica', DO: 'Rep. Dominicana', '419': 'Latinoamérica',
};

// Voces sintéticas de Apple: se ofrecen, pero después de las naturales.
const SINTETICAS = /^(Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley)\b/;
const TRADUCIDAS: Record<string, string> = { Grandma: 'Abuela', Grandpa: 'Abuelo' };

export async function vocesEnEspanol(): Promise<Voz[]> {
  // En algunos teléfonos (y en Chrome) la lista tarda un momento en cargar.
  let todas = await Speech.getAvailableVoicesAsync().catch(() => []);
  for (let i = 0; i < 5 && !todas.length; i++) {
    await new Promise((r) => setTimeout(r, 300));
    todas = await Speech.getAvailableVoicesAsync().catch(() => []);
  }
  const cuenta: Record<string, number> = {};
  return todas
    .filter((v) => /^es([-_]|$)/i.test(v.language))
    .sort((a, b) => Number(b.quality === 'Enhanced') - Number(a.quality === 'Enhanced') || Number(SINTETICAS.test(a.name)) - Number(SINTETICAS.test(b.name)) || a.language.localeCompare(b.language))
    .map((v) => {
      const codigo = v.language.split(/[-_]/)[1]?.toUpperCase() ?? '';
      const region = REGIONES[codigo] ?? 'Español';
      cuenta[region] = (cuenta[region] ?? 0) + 1;
      // Android nombra sus voces con códigos («es-us-x-sfb-local»): mejor un número.
      const codificada = /^es[-_]/i.test(v.name);
      const limpio = v.name.replace(/\s*\(.*\)$/, '');
      return { id: v.identifier, nombre: codificada ? `Voz ${cuenta[region]}` : TRADUCIDAS[limpio] ?? limpio, region, mejorada: v.quality === 'Enhanced' };
    });
}

let actual: string | null = null;
let lectura = 0;
const oyentes = new Set<() => void>();
const poner = (t: string | null) => {
  actual = t;
  oyentes.forEach((f) => f());
};

export async function hablar(texto: string, voz: AjusteVoz) {
  await Speech.stop();
  // Repetir la misma frase no debe apagarse con el final de la lectura anterior.
  const mia = ++lectura;
  poner(texto);
  const fin = () => { if (mia === lectura) poner(null); };
  // Las comillas angulares se leen en voz alta en algunas voces.
  Speech.speak(texto.replace(/[«»]/g, ''), {
    language: 'es-MX', voice: voz.id, rate: voz.ritmo, pitch: voz.tono, onDone: fin, onStopped: fin, onError: fin,
  });
}

export function callar() {
  Speech.stop();
  poner(null);
}

/** Texto que se está leyendo ahora mismo, o null. */
export const useHablando = () =>
  useSyncExternalStore((f) => { oyentes.add(f); return () => oyentes.delete(f); }, () => actual, () => null);
