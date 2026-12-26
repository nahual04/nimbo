import type { Orden, VozSistema } from './motor';

// Safari en iPhone solo deja hablar a una página dentro del propio toque: aquí no puede haber
// ningún `await` entre el toque y speak(). Por eso no se usa expo-speech, que espera la lista de voces.
const motor = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
export const EN_IPHONE_WEB = typeof navigator !== 'undefined' && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

const espanol = (v: SpeechSynthesisVoice) => /^es([-_]|$)/i.test(v.lang);

export async function listarVoces(): Promise<VozSistema[]> {
  if (!motor) return [];
  // La lista tarda un momento en cargar, y en iPhone el evento que lo avisa no siempre llega.
  for (let i = 0; i < 12 && !motor.getVoices().length; i++) await new Promise((r) => setTimeout(r, 250));
  return motor.getVoices().map((v) => ({ id: v.voiceURI, nombre: v.name, idioma: v.lang, mejorada: /premium|enhanced|mejorada|natural/i.test(v.voiceURI + v.name) }));
}

/** Pide al iPhone que trate la lectura como música y no como un timbre, para que el modo silencio no la calle. */
function sesion(tipo: 'playback' | 'auto') {
  const s = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
  try { if (s) s.type = tipo; } catch { /* navegador sin esta función */ }
}

// Segundo seguro contra el modo silencio: un audio mudo en bucle mantiene la sesión como reproducción.
let mudo: HTMLAudioElement | null = null;
function sonarMudo() {
  if (!EN_IPHONE_WEB) return;
  if (!mudo) {
    const n = 4000;
    const b = new Uint8Array(44 + n).fill(128);
    const v = new DataView(b.buffer);
    const t = (i: number, s: string) => [...s].forEach((c, k) => { b[i + k] = c.charCodeAt(0); });
    t(0, 'RIFF'); v.setUint32(4, 36 + n, true); t(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); t(36, 'data'); v.setUint32(40, n, true);
    mudo = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' })));
    mudo.loop = true;
  }
  mudo.play().catch(() => {});
}

let turno = 0;
let enCurso: SpeechSynthesisUtterance | null = null; // sin esta referencia Safari puede descartar la frase a medias
let vigia: ReturnType<typeof setTimeout> | undefined;

export function decir({ texto, voz, ritmo, tono, alTerminar, alFallar }: Orden) {
  if (!motor) return alFallar();
  const mio = ++turno;
  clearTimeout(vigia);
  // Cancelar sin nada sonando hace que iOS se trague la frase siguiente.
  if (motor.speaking || motor.pending) motor.cancel();
  if (motor.paused) motor.resume();
  sesion('playback');
  sonarMudo();

  const frase = new SpeechSynthesisUtterance(texto);
  const voces = motor.getVoices();
  // Si la voz guardada ya no existe se usa otra en español, nunca la primera del sistema.
  const elegida = voces.find((v) => v.voiceURI === voz) ?? voces.find((v) => v.lang.replace('_', '-') === 'es-MX') ?? voces.find(espanol);
  if (elegida) frase.voice = elegida;
  frase.lang = elegida?.lang.replace('_', '-') ?? 'es-MX';
  frase.rate = ritmo;
  frase.pitch = tono;
  frase.volume = 1;
  const cerrar = (f: () => void) => () => {
    if (mio !== turno) return;
    clearTimeout(vigia);
    enCurso = null;
    mudo?.pause();
    sesion('auto');
    f();
  };
  frase.onstart = () => { if (mio === turno) clearTimeout(vigia); };
  frase.onend = cerrar(alTerminar);
  frase.onerror = (ev) => cerrar(ev.error === 'canceled' || ev.error === 'interrupted' ? alTerminar : alFallar)();
  enCurso = frase;
  motor.speak(enCurso);
  // Cuando iOS rechaza la voz no avisa: si no arranca, se informa en vez de quedarse en «Detener».
  vigia = setTimeout(() => { if (mio === turno && !motor.speaking) cerrar(alFallar)(); }, 4000);
}

export function parar() {
  turno++;
  clearTimeout(vigia);
  enCurso = null;
  mudo?.pause();
  if (motor && (motor.speaking || motor.pending)) motor.cancel();
  sesion('auto');
}
