// Service worker de Nimbo. scripts/pwa.mjs rellena la versión y la lista de archivos al compilar.
const VERSION = '__VERSION__';
const ARCHIVOS = [/*__ARCHIVOS__*/];
const BASE = '/nimbo/';
const CACHE = 'nimbo-app-' + VERSION;
const AVISOS = 'nimbo-avisos';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      // Se guarda también la versión anterior: una pestaña ya abierta puede necesitar sus archivos.
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith('nimbo-app-') && k !== CACHE).slice(0, -1).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith(BASE)) return;
  if (e.request.mode === 'navigate') {
    // Primero la red, para recibir versiones nuevas; sin conexión, la copia guardada.
    e.respondWith(fetch(BASE, { cache: 'no-cache' }).then((r) => (r.ok ? r : Promise.reject())).catch(() => caches.open(CACHE).then((c) => c.match(BASE))));
    return;
  }
  e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)));
});

// ---------- Avisos ----------
const leer = async (k, vacio) => {
  const r = await (await caches.open(AVISOS)).match(BASE + k);
  return r ? r.json() : vacio;
};
const mostrar = (a) => self.registration.showNotification(a.titulo, {
  body: a.texto, tag: a.id, icon: BASE + 'icono-192.png', lang: 'es', data: a,
});

let cola = Promise.resolve();
const revisar = () => (cola = cola.catch(() => {}).then(async () => {
  if (Notification.permission !== 'granted') return;
  const ahora = Date.now();
  const vistos = await leer('__vistos', []);
  const tocan = (await leer('__avisos', [])).filter((a) => a.cuando <= ahora && a.cuando > ahora - 864e5 && !vistos.includes(a.id + a.cuando));
  if (!tocan.length) return;
  for (const a of tocan) await mostrar(a);
  await (await caches.open(AVISOS)).put(BASE + '__vistos', new Response(JSON.stringify([...vistos, ...tocan.map((a) => a.id + a.cuando)].slice(-100))));
}));

self.addEventListener('periodicsync', (e) => { if (e.tag === 'avisos') e.waitUntil(revisar()); });
self.addEventListener('message', (e) => {
  if (e.data?.tipo === 'revisar') e.waitUntil(revisar());
  if (e.data?.tipo === 'prueba') e.waitUntil(new Promise((r) => setTimeout(r, 8000)).then(() => mostrar(e.data.aviso)));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const a = e.notification.data;
  e.waitUntil((async () => {
    const [abierta] = await self.clients.matchAll({ type: 'window' });
    if (abierta) {
      await abierta.focus();
      abierta.postMessage({ tipo: 'abrir', aviso: a });
      return;
    }
    const { dato, evento } = a.datos;
    await self.clients.openWindow(dato ? `${BASE}dato?d=${encodeURIComponent(dato)}` : `${BASE}contador?id=${encodeURIComponent(evento)}`);
  })());
});
