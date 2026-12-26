import * as Notifications from 'expo-notifications';
import { requireOptionalNativeModule } from 'expo';
import { Linking, Platform } from 'react-native';
import { frase, type Dato } from './datos';
import type { Estado } from './estado';
import { avisosPendientes, type Aviso, type Plan } from './plan';
import { TEMAS } from './tema';
import { vozReal } from './voz';

// En la web se usa avisos.web.ts.
export const HAY_AVISOS = true;
export const SIN_AVISOS = '';
export const COMO_AVISA = 'Recibirás un aviso al día, también sin internet y con la app cerrada.';
export const LEGIBLE_AVISO = 'Un dato al día de tus temas';
export const abrirAjustes = () => void Linking.openSettings();

type ModuloVoz = {
  grabar(archivo: string, texto: string, voz: string | null, ritmo: number, tono: number): Promise<boolean>;
  limpiar(conservar: string[]): Promise<void>;
};
const NimboVoz = Platform.OS === 'ios' ? requireOptionalNativeModule<ModuloVoz>('NimboVoz') : null;
/** true si el aviso puede hablar por sí solo con la app cerrada (iPhone con la app compilada). */
export const HABLA_CERRADA = !!NimboVoz;


export async function pedirPermiso(): Promise<boolean> {
  // En Android el canal debe existir antes de pedir permiso.
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('nimbo', { name: 'Un día como hoy', importance: Notifications.AndroidImportance.HIGH });
  }
  const previo = await Notifications.getPermissionsAsync();
  if (previo.granted) return true;
  return (await Notifications.requestPermissionsAsync()).granted;
}

function huella(s: string) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

const programar = (a: Aviso, sonido: string | boolean) =>
  Notifications.scheduleNotificationAsync({
    identifier: a.id,
    content: { title: a.titulo, body: a.texto, sound: sonido, data: { ...a.datos, frase: a.texto } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: a.cuando, channelId: 'nimbo' },
  });

let turno = 0;
let cola: Promise<void> = Promise.resolve();

/** Reprograma todo. Si llega otra llamada mientras trabaja, la anterior se abandona. */
export function reprogramar(e: Estado, plan: Plan): Promise<void> {
  const mio = ++turno;
  cola = cola.catch(() => {}).then(async () => {
    if (mio !== turno) return;
    await Notifications.cancelAllScheduledNotificationsAsync();
    const avisos = avisosPendientes(e, plan);
    // Primero con sonido normal: aunque la app se cierre a mitad, ningún aviso se pierde.
    for (const a of avisos) await programar(a, true);
    if (!NimboVoz || !e.hablar) return;
    const usados: string[] = [];
    for (const a of avisos) {
      if (mio !== turno) return;
      const archivo = `nimbo-${huella([a.texto, e.voz.id, e.voz.ritmo, e.voz.tono].join('|'))}.caf`;
      const listo = await NimboVoz.grabar(archivo, a.texto.replace(/[«»]/g, ''), vozReal(e.voz).id ?? null, e.voz.ritmo, vozReal(e.voz).tono).catch(() => false);
      if (!listo || mio !== turno) continue;
      usados.push(archivo);
      if (a.cuando.getTime() > Date.now() + 5000) await programar(a, archivo);
    }
    if (mio === turno) await NimboVoz.limpiar(usados);
  });
  return cola;
}

export async function avisoDePrueba(e: Estado, dato: Dato) {
  const texto = frase(dato);
  let sonido: string | boolean = true;
  if (NimboVoz && e.hablar) {
    const archivo = `nimbo-${huella([texto, e.voz.id, e.voz.ritmo, e.voz.tono].join('|'))}.caf`;
    if (await NimboVoz.grabar(archivo, texto.replace(/[«»]/g, ''), vozReal(e.voz).id ?? null, e.voz.ritmo, vozReal(e.voz).tono).catch(() => false)) sonido = archivo;
  }
  await Notifications.scheduleNotificationAsync({
    content: { title: `${TEMAS[dato.tema].nombre} · Un día como hoy`, body: texto, sound: sonido, data: { dato: JSON.stringify(dato), frase: texto } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 8, channelId: 'nimbo' },
  });
}

/** Conecta los avisos con la app: los lee en voz alta y abre la pantalla correcta al tocarlos. */
export function escucharAvisos(leer: (frase: string) => boolean, abrir: (datos: Record<string, string>) => void) {
  Notifications.setNotificationHandler({
    handleNotification: async (n) => {
      // Con la app abierta la lee Nimbo; el sonido se apaga para que no suenen dos voces.
      const leyendo = leer(String(n.request.content.data?.frase ?? n.request.content.body ?? ''));
      return { shouldShowBanner: true, shouldShowList: true, shouldPlaySound: !leyendo, shouldSetBadge: false };
    },
  });
  const atender = (r: Notifications.NotificationResponse) => {
    const datos = (r.notification.request.content.data ?? {}) as Record<string, string>;
    abrir(datos);
    if (datos.frase) leer(datos.frase);
  };
  const inicial = Notifications.getLastNotificationResponse();
  if (inicial) {
    Notifications.clearLastNotificationResponse();
    atender(inicial);
  }
  const s = Notifications.addNotificationResponseReceivedListener((r) => {
    Notifications.clearLastNotificationResponse();
    atender(r);
  });
  return () => s.remove();
}
