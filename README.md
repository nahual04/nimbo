# Nimbo

Calendario que cada día te cuenta, en voz alta, qué pasó un día como hoy en los temas que te gustan.

## Abrirla en tu teléfono

1. Instala **Expo Go** (App Store o Google Play).
2. En esta carpeta: `npm start`
3. Escanea el código QR con la cámara (iPhone) o con Expo Go (Android). Teléfono y computadora deben estar en la misma red wifi.

## Versión web instalable (PWA)

https://nahual04.github.io/nimbo/

- **iPhone**: ábrela en Safari, Compartir, «Añadir a pantalla de inicio».
- **Android**: ábrela en Chrome y toca «Instalar Nimbo».

Funciona sin conexión. Cada cambio en la rama `main` se publica solo (`.github/workflows/pages.yml`). En local: `npm run web`; para compilar, `npm run build`.

La copia de seguridad (Ajustes) es un archivo `.json` con el nombre, los temas, la voz y las fechas; se puede restaurar desde Ajustes o desde la pantalla de bienvenida.

La voz en iPhone solo suena dentro de un toque: por eso `src/lib/motor.web.ts` no tiene esperas antes de hablar.

Avisos en la web: con Nimbo abierta, a su hora; con la app instalada en Chrome para Android, también cerrada y a una hora aproximada. En iPhone, con la app cerrada, haría falta un servidor de notificaciones push.

## Qué hace la voz en cada caso

| | App abierta | Al tocar el aviso | App cerrada |
|---|---|---|---|
| iPhone, app compilada | Sí | Sí | Sí, el aviso suena con la voz elegida (`modules/nimbo-voz`) |
| iPhone con Expo Go | Sí | Sí | Sonido normal |
| Android | Sí | Sí | Sonido normal |

Para compilar: `npx eas-cli@latest build` (en la nube, pide cuenta de Expo) o `npx expo run:ios` con Xcode.

## Datos

- `src/data/temas.json`: Wikidata (CC0). Se regenera con `npm run datos`.
- `src/data/wikipedia.json`: Wikipedia en español (CC BY-SA 4.0). `npm run datos:historia`.
- En vivo: lanzamientos extra de Wikidata y resúmenes de Wikipedia. No hace falta ninguna clave.

## Estructura

- `src/app`: pantallas. `src/components`: interfaz. `src/lib`: datos, avisos, voz y estado.
