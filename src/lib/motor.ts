import * as Speech from 'expo-speech';
import type { Voz } from './voces';

// Motor de voz en iOS y Android: usa las voces del teléfono. En la web se usa motor.web.ts.
export type VozSistema = { id: string; nombre: string; idioma: string; mejorada: boolean };
export type Orden = {
  texto: string; voz?: string; ritmo: number; tono: number;
  /** Empieza a sonar. */ alSonar: () => void;
  /** De 0 a 1. */ alAvanzar: (v: number) => void;
  alTerminar: () => void; alFallar: () => void;
};

/** Voces que trae la app; null si se usan las del teléfono. */
export const PROPIAS: Voz[] | null = null;

export async function listarVoces(): Promise<VozSistema[]> {
  let todas = await Speech.getAvailableVoicesAsync().catch(() => []);
  for (let i = 0; i < 5 && !todas.length; i++) {
    await new Promise((r) => setTimeout(r, 300));
    todas = await Speech.getAvailableVoicesAsync().catch(() => []);
  }
  return todas.map((v) => ({ id: v.identifier, nombre: v.name, idioma: v.language, mejorada: v.quality === 'Enhanced' }));
}

let reloj: ReturnType<typeof setInterval> | undefined;
export function decir({ texto, voz, ritmo, tono, alSonar, alAvanzar, alTerminar, alFallar }: Orden) {
  const fin = (f: () => void) => () => { clearInterval(reloj); f(); };
  void Speech.stop().then(() => Speech.speak(texto, {
    language: 'es-MX', voice: voz, rate: ritmo, pitch: tono,
    onStart: () => {
      alSonar();
      // El teléfono no dice cuánto falta: se estima a unas 14 letras por segundo.
      const inicio = Date.now(), dura = (texto.length / (14 * ritmo)) * 1000;
      clearInterval(reloj);
      reloj = setInterval(() => alAvanzar(Math.min(0.98, (Date.now() - inicio) / dura)), 100);
    },
    onDone: fin(alTerminar), onStopped: fin(alTerminar), onError: fin(alFallar),
  }));
}

export const parar = () => { clearInterval(reloj); void Speech.stop(); };
export const prepararVoz = (_id?: string, _descargar?: boolean) => {};
export const adelantar = (_o: Pick<Orden, 'texto' | 'voz' | 'ritmo' | 'tono'>) => {};
export const alCargar = (_f: (v: number | null, modelo: string) => void) => () => {};
