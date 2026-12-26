export const C = {
  fondo: '#F3EEE3',
  papel: '#FFFDF8',
  tinta: '#17161A',
  gris: '#6B6660',
  linea: '#D9D2C4',
  violeta: '#6C4DF2',
  rojo: '#C93F33',
  sol: '#FFC83D',
  lima: '#C9DB74',
  rosa: '#F7B5D3',
  bosque: '#2F6B52',
} as const;

export type TemaId = 'musica' | 'peliculas' | 'series' | 'deportes' | 'videojuegos' | 'historia';

export const TEMAS: Record<TemaId, { nombre: string; color: string; sobre: string }> = {
  musica: { nombre: 'Música', color: C.violeta, sobre: '#FFFFFF' },
  peliculas: { nombre: 'Películas', color: C.rojo, sobre: '#FFFFFF' },
  series: { nombre: 'Series', color: C.sol, sobre: C.tinta },
  deportes: { nombre: 'Deportes', color: C.lima, sobre: C.tinta },
  videojuegos: { nombre: 'Videojuegos', color: C.rosa, sobre: C.tinta },
  historia: { nombre: 'Historia', color: C.bosque, sobre: '#FFFFFF' },
};
export const TEMA_IDS = Object.keys(TEMAS) as TemaId[];

export const COLORES_EVENTO = [C.violeta, C.sol, C.rojo, C.lima, C.rosa, C.bosque];
export const sobreColor = (c: string) => ([C.violeta, C.rojo, C.bosque, C.tinta] as string[]).includes(c) ? '#FFFFFF' : C.tinta;
