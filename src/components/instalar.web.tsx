import { Download, Share } from 'lucide-react-native';
import { useSyncExternalStore } from 'react';
import { View } from 'react-native';
import { C } from '@/lib/tema';
import { Boton, T } from './ui';

type Oferta = Event & { prompt(): Promise<void> };
let oferta: Oferta | null = null;
const oyentes = new Set<() => void>();
const poner = (o: Oferta | null) => { oferta = o; oyentes.forEach((f) => f()); };
window.addEventListener('beforeinstallprompt', (ev) => { ev.preventDefault(); poner(ev as Oferta); });
window.addEventListener('appinstalled', () => poner(null));

const instalada = window.matchMedia('(display-mode: standalone)').matches;
// Safari en iPhone no ofrece instalar por código; `standalone` solo existe ahí.
const enSafariMovil = 'standalone' in navigator && navigator.maxTouchPoints > 0;

export function Instalar() {
  const o = useSyncExternalStore((f) => { oyentes.add(f); return () => oyentes.delete(f); }, () => oferta);
  if (instalada) return null;
  if (o) return <Boton texto="Instalar Nimbo" icono={Download} fondo={C.sol} color={C.tinta} style={{ marginBottom: 10 }} onPress={() => { void o.prompt(); poner(null); }} />;
  if (!enSafariMovil) return null;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: C.sol, borderRadius: 26, padding: 16, marginBottom: 10 }}>
      <Share size={24} color={C.tinta} />
      <T s={16} style={{ flex: 1 }}>Para instalarla, toca Compartir y luego «Añadir a pantalla de inicio».</T>
    </View>
  );
}
