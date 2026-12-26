import { TabList, Tabs, TabSlot, TabTrigger, type TabTriggerSlotProps } from 'expo-router/ui';
import { CalendarDays, Hourglass, SlidersHorizontal, Sun, type LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { useMargen } from '@/lib/margen';
import { T } from '@/components/ui';
import { C } from '@/lib/tema';

export default function Pestanas() {
  const m = useMargen();
  return (
    <Tabs>
      {/* Sin esto la pestaña crece con su contenido y en la web no hay nada que desplazar */}
      <TabSlot style={{ flex: 1 }} />
      <TabList style={[x.barra, { bottom: Math.max(m.bottom, 14) }]}>
        <TabTrigger name="hoy" href="/" asChild><Pestana icono={Sun} texto="Hoy" /></TabTrigger>
        <TabTrigger name="calendario" href="/calendario" asChild><Pestana icono={CalendarDays} texto="Calendario" /></TabTrigger>
        <TabTrigger name="contador" href="/contador" asChild><Pestana icono={Hourglass} texto="Contador" /></TabTrigger>
        <TabTrigger name="ajustes" href="/ajustes" asChild><Pestana icono={SlidersHorizontal} texto="Ajustes" /></TabTrigger>
      </TabList>
    </Tabs>
  );
}

function Pestana({ icono: Icono, texto, isFocused, ref: _ref, ...resto }: Partial<TabTriggerSlotProps> & { icono: LucideIcon; texto: string }) {
  return (
    <Pressable {...resto} accessibilityRole="tab" accessibilityLabel={texto} accessibilityState={{ selected: !!isFocused }} style={[x.pestana, isFocused && x.activa]}>
      <View style={[x.circulo, isFocused && { backgroundColor: C.tinta }]}><Icono size={21} color={isFocused ? '#FFF' : C.tinta} strokeWidth={1.9} /></View>
      {isFocused && <T s={15} p="m" style={{ paddingRight: 18 }}>{texto}</T>}
    </Pressable>
  );
}

const x = StyleSheet.create({
  barra: { position: 'absolute', alignSelf: 'center', flexDirection: 'row', justifyContent: 'center', gap: 4, padding: 6, borderRadius: 34, backgroundColor: C.papel, boxShadow: '0 6px 24px rgba(23,22,26,0.16)' },
  pestana: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 28 },
  activa: { backgroundColor: C.fondo },
  circulo: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
});
