import type { Dato } from './datos';

export type Pista = { audio: string; titulo: string; artista: string; enlace: string };
export type Reproduccion = { clave: string | null; fase: 'espera' | 'suena'; avance: number; fallida: string | null };

// En la app compilada la canción se abre en la app de música: aquí no hay reproductor propio.
export const HAY_REPRODUCTOR = false;
export const buscarPista = async (_d: Dato): Promise<Pista | null> => null;
export const tocarPista = (_clave: string, _pista: Promise<Pista | null>) => {};
export const pararPista = () => {};
const QUIETA: Reproduccion = { clave: null, fase: 'espera', avance: 0, fallida: null };
export const useReproduccion = () => QUIETA;
