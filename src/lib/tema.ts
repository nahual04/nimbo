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
  naranja: '#F2925A',
  cielo: '#8CC5EA',
  noche: '#2A3170',
  menta: '#9FDCC4',
  coral: '#F58A85',
  vino: '#7B2546',
  lavanda: '#C9B8F7',
  azul: '#2861CC',
  arena: '#E3C18B',
  petroleo: '#1F5F66',
} as const;

export type TemaId = 'musica' | 'peliculas' | 'series' | 'deportes' | 'videojuegos' | 'historia'
  | 'literatura' | 'ciencia' | 'espacio' | 'arte' | 'anime' | 'actores' | 'cantantes' | 'tecnologia' | 'lugares' | 'moda';

export const TEMAS: Record<TemaId, { nombre: string; color: string; sobre: string }> = {
  musica: { nombre: 'Música', color: C.violeta, sobre: '#FFFFFF' },
  peliculas: { nombre: 'Películas', color: C.rojo, sobre: '#FFFFFF' },
  series: { nombre: 'Series', color: C.sol, sobre: C.tinta },
  deportes: { nombre: 'Deportes', color: C.lima, sobre: C.tinta },
  videojuegos: { nombre: 'Videojuegos', color: C.rosa, sobre: C.tinta },
  historia: { nombre: 'Historia', color: C.bosque, sobre: '#FFFFFF' },
  literatura: { nombre: 'Literatura', color: C.naranja, sobre: C.tinta },
  ciencia: { nombre: 'Ciencia', color: C.cielo, sobre: C.tinta },
  espacio: { nombre: 'Espacio', color: C.noche, sobre: '#FFFFFF' },
  arte: { nombre: 'Arte', color: C.menta, sobre: C.tinta },
  anime: { nombre: 'Anime y manga', color: C.coral, sobre: C.tinta },
  actores: { nombre: 'Actores', color: C.vino, sobre: '#FFFFFF' },
  cantantes: { nombre: 'Cantantes', color: C.lavanda, sobre: C.tinta },
  tecnologia: { nombre: 'Tecnología', color: C.azul, sobre: '#FFFFFF' },
  lugares: { nombre: 'Lugares', color: C.arena, sobre: C.tinta },
  moda: { nombre: 'Moda', color: C.petroleo, sobre: '#FFFFFF' },
};
export const TEMA_IDS = Object.keys(TEMAS) as TemaId[];

export const COLORES_EVENTO = [C.violeta, C.sol, C.rojo, C.lima, C.rosa, C.bosque];
export const sobreColor = (c: string) => ([C.violeta, C.rojo, C.bosque, C.tinta] as string[]).includes(c) ? '#FFFFFF' : C.tinta;
