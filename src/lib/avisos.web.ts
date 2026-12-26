import { frase, type Dato } from './datos';
import type { Estado } from './estado';
import { avisosPendientes, type Plan } from './plan';
import { TEMAS } from './tema';

// Un navegador no puede programar avisos por sí mismo. Nimbo deja la lista preparada para el
// service worker (public/sw.js), que los muestra cuando el sistema lo despierta (Chrome en Android,
// con la app instalada), y además usa un temporizador mientras está abierta.
const LISTA = '/nimbo/__avisos';
type Periodico = { periodicSync?: { register(n: string, o: { minInterval: number }): Promise<void> } };

const enNavegador = typeof window !== 'undefined';
export const HAY_AVISOS = enNavegador && 'Notification' in window && 'serviceWorker' in navigator && !__DEV__;
const DESPIERTA = enNavegador && 'ServiceWorkerRegistration' in window && 'periodicSync' in ServiceWorkerRegistration.prototype;
export const HABLA_CERRADA = false;
export const SIN_AVISOS = 'Este navegador no admite avisos. En iPhone, añade antes Nimbo a la pantalla de inicio.';
export const LEGIBLE_AVISO = DESPIERTA ? 'Con la app instalada, a una hora aproximada' : 'Mientras Nimbo esté abierta';
export const COMO_AVISA = DESPIERTA
  ? 'Recibirás un dato al día. Con la app cerrada llega solo si la instalas, y la hora es aproximada.'
  : 'Verás el dato del día a esta hora mientras Nimbo esté abierta. Los que te pierdas quedan en Avisos recientes.';
export const abrirAjustes = () => {};

const registro = () => navigator.serviceWorker.ready;

async function despertador() {
  if (!DESPIERTA) return;
  // Falla si la app no está instalada: entonces solo quedan los avisos con la app abierta.
  await (await registro() as unknown as Periodico).periodicSync?.register('avisos', { minInterval: 3600e3 }).catch(() => {});
}

export async function pedirPermiso(): Promise<boolean> {
  if (!HAY_AVISOS) return false;
  const p = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
  if (p !== 'granted') return false;
  void despertador();
  return true;
}

let reloj: ReturnType<typeof setTimeout> | undefined;
let leerAviso: (f: string) => boolean = () => false;

export async function reprogramar(e: Estado, plan: Plan): Promise<void> {
  if (!HAY_AVISOS) return;
  clearTimeout(reloj);
  const lista = avisosPendientes(e, plan)
    .map((a) => ({ id: a.id, titulo: a.titulo, texto: a.texto, cuando: a.cuando.getTime(), datos: a.datos }))
    .sort((a, b) => a.cuando - b.cuando);
  const caja = await caches.open('nimbo-avisos');
  // Se conservan los que ya vencieron y el service worker aún no ha mostrado.
  const previa: typeof lista = await caja.match(LISTA).then((r) => r?.json()).catch(() => null) ?? [];
  const vencidos = e.avisos ? previa.filter((a) => a.cuando <= Date.now() && a.cuando > Date.now() - 864e5) : [];
  await caja.put(LISTA, new Response(JSON.stringify([...vencidos, ...lista])));
  void despertador();
  const revisar = async () => { (await registro()).active?.postMessage({ tipo: 'revisar' }); };
  void revisar();
  const siguiente = lista[0];
  // setTimeout no admite más de ~24 días; al volver a la app se recalcula de todos modos.
  if (siguiente) reloj = setTimeout(() => { leerAviso(siguiente.texto); void revisar().then(() => reprogramar(e, plan)); }, Math.min(siguiente.cuando - Date.now() + 500, 2e9));
}

export async function avisoDePrueba(_e: Estado, dato: Dato) {
  const texto = frase(dato);
  (await registro()).active?.postMessage({ tipo: 'prueba', aviso: { id: 'prueba', titulo: `${TEMAS[dato.tema].nombre} · Un día como hoy`, texto, datos: { dato: JSON.stringify(dato) } } });
}

export function escucharAvisos(leer: (frase: string) => boolean, abrir: (datos: Record<string, string>) => void) {
  if (!HAY_AVISOS) return () => {};
  leerAviso = leer;
  const oir = (m: MessageEvent) => {
    if (m.data?.tipo !== 'abrir') return;
    abrir(m.data.aviso.datos);
    leer(m.data.aviso.texto);
  };
  navigator.serviceWorker.addEventListener('message', oir);
  return () => navigator.serviceWorker.removeEventListener('message', oir);
}
