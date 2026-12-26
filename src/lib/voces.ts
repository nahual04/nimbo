export type Genero = 'mujer' | 'hombre' | 'otra';
/** `caracter` describe la voz; `sistema` marca las del teléfono (solo en la app compilada). */
export type Voz = { id: string; nombre: string; region: string; caracter?: string; mejorada: boolean; genero: Genero };

export type VozPropia = Voz & {
  /** Archivo en public/voz y su peso en bytes. */
  modelo: string; peso: number;
  /** Persona dentro del modelo, tono respecto al original, duración y si pronuncia z como s. */
  persona: number; tono: number; pausa: number; seseo: boolean;
};

const VALERIA = { modelo: 'mx-mujer.bin', peso: 16440928, persona: 0, seseo: true, region: 'México', mejorada: false };
const PAREJA = { modelo: 'es-pareja.bin', peso: 19958908, seseo: false, region: 'España', mejorada: false };

/** Voces de Nimbo para la web: grabadas por personas distintas y afinadas para que ninguna se confunda con otra. */
export const VOCES_PROPIAS: VozPropia[] = [
  { ...VALERIA, id: 'nimbo:valeria', nombre: 'Valeria', caracter: 'Clara y cercana', genero: 'mujer', tono: 1, pausa: 0.95 },
  { ...PAREJA, id: 'nimbo:lucia', nombre: 'Lucía', caracter: 'Luminosa', genero: 'mujer', persona: 1, tono: 1, pausa: 1.05 },
  { ...VALERIA, id: 'nimbo:elena', nombre: 'Elena', caracter: 'Madura y serena', genero: 'mujer', tono: 0.88, pausa: 1 },
  { ...PAREJA, id: 'nimbo:sol', nombre: 'Sol', caracter: 'Joven y aguda', genero: 'mujer', persona: 1, tono: 1.13, pausa: 0.98 },
  { id: 'nimbo:diego', nombre: 'Diego', region: 'México', caracter: 'Cálida', mejorada: false, genero: 'hombre', modelo: 'mx-hombre.bin', peso: 16540604, persona: 0, tono: 1, pausa: 0.95, seseo: true },
  { ...PAREJA, id: 'nimbo:hugo', nombre: 'Hugo', caracter: 'Muy grave', genero: 'hombre', persona: 0, tono: 0.9, pausa: 1.05 },
  { id: 'nimbo:bruno', nombre: 'Bruno', region: 'España', caracter: 'Firme', mejorada: false, genero: 'hombre', modelo: 'es-hombre-1.bin', peso: 16540604, persona: 0, tono: 1, pausa: 1.08, seseo: false },
  { id: 'nimbo:mateo', nombre: 'Mateo', region: 'España', caracter: 'De narrador', mejorada: false, genero: 'hombre', modelo: 'es-hombre-2.bin', peso: 16540604, persona: 0, tono: 1.06, pausa: 1, seseo: false },
];

/** Frase de prueba de Ajustes. Viene grabada con cada voz en public/voz/muestras, para compararlas sin descargarlas. */
export const MUESTRA = 'Hola, soy Nimbo. Un día como hoy, en 2001, se lanzó la canción In the End, de Linkin Park.';
