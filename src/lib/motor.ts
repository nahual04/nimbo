import * as Speech from 'expo-speech';

// Motor de voz en iOS y Android. En la web se usa motor.web.ts.
export type VozSistema = { id: string; nombre: string; idioma: string; mejorada: boolean };
export type Orden = { texto: string; voz?: string; ritmo: number; tono: number; alTerminar: () => void; alFallar: () => void };

export const EN_IPHONE_WEB = false;

export async function listarVoces(): Promise<VozSistema[]> {
  let todas = await Speech.getAvailableVoicesAsync().catch(() => []);
  for (let i = 0; i < 5 && !todas.length; i++) {
    await new Promise((r) => setTimeout(r, 300));
    todas = await Speech.getAvailableVoicesAsync().catch(() => []);
  }
  return todas.map((v) => ({ id: v.identifier, nombre: v.name, idioma: v.language, mejorada: v.quality === 'Enhanced' }));
}

export function decir({ texto, voz, ritmo, tono, alTerminar, alFallar }: Orden) {
  void Speech.stop().then(() => Speech.speak(texto, { language: 'es-MX', voice: voz, rate: ritmo, pitch: tono, onDone: alTerminar, onStopped: alTerminar, onError: alFallar }));
}

export const parar = () => void Speech.stop();
