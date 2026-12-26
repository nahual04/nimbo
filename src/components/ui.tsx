import * as Haptics from 'expo-haptics';
import { Square, Volume2, type LucideIcon } from 'lucide-react-native';
import { useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import { useMargen } from '@/lib/margen';
import { useEstado } from '@/lib/estado';
import { C } from '@/lib/tema';
import { callar, hablar, useFalloVoz, useHablando } from '@/lib/voz';

const PESOS = { r: 'Outfit_400Regular', m: 'Outfit_500Medium', s: 'Outfit_600SemiBold' } as const;

export function T({ s = 16, p = 'r', c = C.tinta, style, ...resto }: TextProps & { s?: number; p?: keyof typeof PESOS; c?: string; style?: StyleProp<TextStyle> }) {
  const alto = s >= 28 ? 1.06 : s >= 20 ? 1.2 : 1.4;
  return (
    <Text
      maxFontSizeMultiplier={s >= 28 ? 1.2 : 1.5}
      {...resto}
      style={[{ fontFamily: PESOS[p], fontSize: s, lineHeight: Math.round(s * alto), letterSpacing: s >= 28 ? -s * 0.025 : 0, color: c }, style]}
    />
  );
}

export const toque = () => { if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {}); };

export function Tocable({ children, style, onPress, ...a11y }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress: () => void } & Omit<React.ComponentProps<typeof Pressable>, 'style' | 'children' | 'onPress'>) {
  return (
    <Pressable accessibilityRole="button" onPress={() => { toque(); onPress(); }} {...a11y} style={({ pressed }) => [style, pressed && { opacity: 0.75, transform: [{ scale: 0.98 }] }]}>
      {children}
    </Pressable>
  );
}

export function Redondo({ icono: Icono, etiqueta, onPress, fondo = C.papel, color = C.tinta, punto }: { icono: LucideIcon; etiqueta: string; onPress: () => void; fondo?: string; color?: string; punto?: boolean }) {
  return (
    <Tocable accessibilityLabel={etiqueta} onPress={onPress} style={[e.redondo, { backgroundColor: fondo }]}>
      <Icono size={21} color={color} strokeWidth={1.9} />
      {punto && <View style={e.punto} />}
    </Tocable>
  );
}

export function Boton({ texto, onPress, fondo = C.tinta, color = '#FFFFFF', icono: Icono, inactivo, style }: { texto: string; onPress: () => void; fondo?: string; color?: string; icono?: LucideIcon; inactivo?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <Tocable disabled={inactivo} accessibilityState={{ disabled: !!inactivo }} onPress={onPress} style={[e.boton, { backgroundColor: inactivo ? C.linea : fondo }, style]}>
      {Icono && <Icono size={20} color={inactivo ? C.gris : color} strokeWidth={2} />}
      <T s={17} p="m" c={inactivo ? C.gris : color}>{texto}</T>
    </Tocable>
  );
}

/** Botón que abre otra página o app. En la web es un enlace real: así el iPhone puede abrir la app de Spotify. */
export function BotonEnlace({ texto, url, icono: Icono, fondo = C.tinta, color = '#FFFFFF', style }: { texto: string; url: string; icono?: LucideIcon; fondo?: string; color?: string; style?: StyleProp<ViewStyle> }) {
  const web = Platform.OS === 'web' ? { href: url, hrefAttrs: { target: '_blank', rel: 'noopener' } } : null;
  return (
    <Tocable accessibilityRole="link" onPress={() => { if (!web) void Linking.openURL(url); }} {...web} style={[e.boton, { backgroundColor: fondo }, style]}>
      {Icono && <Icono size={20} color={color} strokeWidth={2} />}
      <T s={17} p="m" c={color} style={{ flexShrink: 1, textAlign: 'center' }}>{texto}</T>
    </Tocable>
  );
}

export function Pastilla({ texto, activa, onPress }: { texto: string; activa: boolean; onPress: () => void }) {
  return (
    <Tocable accessibilityState={{ selected: activa }} onPress={onPress} style={[e.pastilla, activa && { backgroundColor: C.tinta }]}>
      <T s={15} p="m" c={activa ? '#FFFFFF' : C.tinta}>{texto}</T>
    </Tocable>
  );
}

function Ondas({ color }: { color: string }) {
  const [v] = useState(() => new Animated.Value(0));
  const [quieto, setQuieto] = useState(false);
  useEffect(() => { AccessibilityInfo.isReduceMotionEnabled().then(setQuieto); }, []);
  useEffect(() => {
    if (quieto) return;
    const a = Animated.loop(Animated.sequence([
      Animated.timing(v, { toValue: 1, duration: 320, useNativeDriver: Platform.OS !== 'web' }),
      Animated.timing(v, { toValue: 0, duration: 320, useNativeDriver: Platform.OS !== 'web' }),
    ]));
    a.start();
    return () => a.stop();
  }, [v, quieto]);
  return (
    <View style={{ flexDirection: 'row', gap: 3, height: 18, alignItems: 'center' }}>
      {[[0.4, 1], [1, 0.45], [0.6, 0.95]].map((r, i) => (
        <Animated.View key={i} style={{ width: 3, height: 18, borderRadius: 2, backgroundColor: color, transform: [{ scaleY: v.interpolate({ inputRange: [0, 1], outputRange: r }) }] }} />
      ))}
    </View>
  );
}

/** Botón de escuchar; mientras suena se convierte en «Detener». */
export function Escuchar({ texto, compacto, fondo = C.tinta, color = '#FFFFFF' }: { texto: string; compacto?: boolean; fondo?: string; color?: string }) {
  const { estado } = useEstado();
  const sonando = useHablando() === texto;
  const fallo = useFalloVoz() === texto;
  const accion = () => { if (sonando) callar(); else hablar(texto, estado.voz); };
  if (compacto) return <Redondo icono={sonando ? Square : Volume2} etiqueta={sonando ? 'Detener' : 'Escuchar'} onPress={accion} fondo={fondo} color={color} />;
  return (
    <Tocable onPress={accion} style={[e.boton, { backgroundColor: fondo, paddingHorizontal: 22 }]}>
      {sonando ? <Ondas color={color} /> : <Volume2 size={20} color={color} strokeWidth={2} />}
      <T s={17} p="m" c={color}>{sonando ? 'Detener' : fallo ? 'Reintentar' : 'Escuchar'}</T>
    </Tocable>
  );
}

export function Pantalla({ children, pie = 130 }: { children: ReactNode; pie?: number }) {
  const m = useMargen();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.fondo }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled"
      contentContainerStyle={[e.columna, { paddingTop: m.top + 14, paddingBottom: m.bottom + pie }]}>
      {children}
    </ScrollView>
  );
}

export const e = StyleSheet.create({
  columna: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 18 },
  redondo: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  punto: { position: 'absolute', top: 11, right: 12, width: 9, height: 9, borderRadius: 5, backgroundColor: C.rojo, borderWidth: 1.5, borderColor: C.papel },
  boton: { minHeight: 54, borderRadius: 27, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  pastilla: { minHeight: 44, paddingHorizontal: 18, borderRadius: 22, backgroundColor: C.papel, alignItems: 'center', justifyContent: 'center' },
  tarjeta: { borderRadius: 30, padding: 20, backgroundColor: C.papel },
  fila: { flexDirection: 'row', alignItems: 'center' },
});
