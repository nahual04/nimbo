import { Outfit_400Regular } from '@expo-google-fonts/outfit/400Regular';
import { Outfit_500Medium } from '@expo-google-fonts/outfit/500Medium';
import { Outfit_600SemiBold } from '@expo-google-fonts/outfit/600SemiBold';
import { useFonts } from 'expo-font';
import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { escucharAvisos } from '@/lib/avisos';
import { ProveedorEstado, useEstado } from '@/lib/estado';
import { C } from '@/lib/tema';
import { hablar, preparar } from '@/lib/voz';

SplashScreen.preventAutoHideAsync();
if (Platform.OS === 'web' && !__DEV__ && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/nimbo/sw.js', { scope: '/nimbo/' }).catch((e) => console.warn('Sin modo sin conexión', e));
}

export default function Raiz() {
  const [fuentes, error] = useFonts({ Outfit_400Regular, Outfit_500Medium, Outfit_600SemiBold });
  const [cargado, setCargado] = useState(false);
  const alCargar = useCallback(() => setCargado(true), []);
  const lista = (fuentes || !!error) && cargado;
  useEffect(() => { if (lista) SplashScreen.hideAsync(); }, [lista]);
  return (
    <ProveedorEstado alCargar={alCargar}>
      <StatusBar style="dark" />
      {(fuentes || error) && <Navegacion />}
    </ProveedorEstado>
  );
}

function Navegacion() {
  const { estado } = useEstado();
  const actual = useRef(estado);
  useEffect(() => { actual.current = estado; }, [estado]);

  useEffect(() => {
    if (!estado.listo) return;
    return escucharAvisos(
      (frase) => {
        if (!actual.current.hablar || !frase) return false;
        hablar(frase, actual.current.voz);
        return true;
      },
      (d) => {
        if (d.dato) router.push({ pathname: '/dato', params: { d: d.dato } });
        else if (d.evento) router.push({ pathname: '/contador', params: { id: d.evento } });
      },
    );
  }, [estado.listo]);

  // Si la voz ya está descargada se abre de fondo, para que el primer toque responda rápido.
  useEffect(() => {
    if (!estado.listo) return;
    const t = setTimeout(() => preparar(actual.current.voz), 1200);
    return () => clearTimeout(t);
  }, [estado.listo]);

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.fondo } }}>
      <Stack.Protected guard={!estado.listo}>
        <Stack.Screen name="bienvenida" options={{ animation: 'fade' }} />
      </Stack.Protected>
      <Stack.Protected guard={estado.listo}>
        <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
        <Stack.Screen name="dato" options={{ presentation: 'modal' }} />
        <Stack.Screen name="nueva" options={{ presentation: 'modal' }} />
        <Stack.Screen name="recientes" />
        <Stack.Screen name="temas" />
      </Stack.Protected>
    </Stack>
  );
}
