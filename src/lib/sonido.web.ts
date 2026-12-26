// Un único reproductor para la voz y las canciones: así nunca suenan a la vez.
// En iPhone una página solo puede sonar tras un toque, pero un <audio> que ya arrancó en un toque puede
// cambiar de archivo después. Por eso se arranca con un silencio y luego se le pone el sonido real.
let audio: HTMLAudioElement | null = null;
let silencio = '';
let dueno = 0;
let cortar: (() => void) | null = null;
let reloj: ReturnType<typeof setInterval> | undefined;

function mudo() {
  if (silencio) return silencio;
  const n = 8000;
  const b = new Uint8Array(44 + n).fill(128);
  const v = new DataView(b.buffer);
  const t = (i: number, s: string) => [...s].forEach((c, k) => { b[i + k] = c.charCodeAt(0); });
  t(0, 'RIFF'); v.setUint32(4, 36 + n, true); t(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); t(36, 'data'); v.setUint32(40, n, true);
  return (silencio = URL.createObjectURL(new Blob([b], { type: 'audio/wav' })));
}

/** Toma el reproductor dentro del toque. `alPerderlo` avisa si otro sonido lo ocupa. Devuelve el turno. */
export function tomar(alPerderlo: () => void) {
  const anterior = cortar;
  cortar = null;
  const mio = ++dueno;
  anterior?.();
  cortar = alPerderlo;
  clearInterval(reloj);
  audio ??= new Audio();
  audio.onended = audio.onerror = null;
  audio.loop = true;
  audio.src = mudo();
  audio.play().catch(() => {}); // sin toque previo falla aquí y el fallo real se informa en sonar()
  return mio;
}

export const vigente = (turno: number) => turno === dueno;

/** Suena una dirección con el turno tomado. Se cumple al acabar y se rechaza si no pudo sonar. */
export function sonar(turno: number, url: string, alSonar: () => void, alAvanzar: (v: number) => void) {
  return new Promise<void>((listo, fallo) => {
    const a = audio;
    if (!a || turno !== dueno) return listo();
    const fin = (f: () => void) => () => { if (turno !== dueno) return listo(); clearInterval(reloj); f(); };
    a.loop = false;
    a.onended = fin(listo);
    a.onerror = fin(() => fallo(new Error('audio')));
    a.src = url;
    a.play().then(() => {
      if (turno !== dueno) return;
      alSonar();
      clearInterval(reloj);
      reloj = setInterval(() => { if (a.duration > 0 && Number.isFinite(a.duration)) alAvanzar(Math.min(1, a.currentTime / a.duration)); }, 80);
    }).catch(fin(() => fallo(new Error('bloqueado'))));
  });
}

/** Suelta el reproductor. Con un turno, solo si sigue siendo suyo. */
export function soltar(turno = dueno) {
  if (turno !== dueno) return;
  dueno++;
  cortar = null;
  clearInterval(reloj);
  if (audio) { audio.onended = audio.onerror = null; audio.pause(); }
}
