import { router } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { useEffect } from 'react';
import { View } from 'react-native';
import { Arte } from '@/components/arte';
import { e, Escuchar, Pantalla, Redondo, T, Tocable } from '@/components/ui';
import { frase } from '@/lib/datos';
import { useEstado } from '@/lib/estado';
import { deIso, diaLargo, iso, mayuscula } from '@/lib/fechas';
import { C, TEMAS } from '@/lib/tema';
import { abrirDato } from './(tabs)/index';

/** Lo avisado en las últimas dos semanas: aquí se recupera lo que llegó con el teléfono apagado. */
export default function Recientes() {
  const { estado, cambiar } = useEstado();
  useEffect(() => { cambiar({ vistoHasta: Date.now() }); }, [cambiar]);
  const ahora = new Date();
  const pasados = Object.entries(estado.plan)
    .filter(([k]) => { const d = deIso(k); d.setHours(estado.hora, estado.minuto); return d <= ahora; })
    .sort((a, b) => b[0].localeCompare(a[0]));
  return (
    <Pantalla pie={30}>
      <View style={e.fila}><Redondo icono={ArrowLeft} etiqueta="Atrás" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} /></View>
      <T s={44} p="m" accessibilityRole="header" style={{ marginTop: 20, marginBottom: 10 }}>Avisos recientes</T>
      <T s={17} c={C.gris} style={{ marginBottom: 22 }}>¿Tenías el teléfono apagado? Aquí está todo lo de las últimas dos semanas.</T>
      {!pasados.length && <View style={e.tarjeta}><T s={18}>Todavía no hay avisos. El primero llegará a la hora que elegiste.</T></View>}
      {pasados.map(([k, d]) => {
        const t = TEMAS[d.tema];
        return (
          <View key={k} style={{ backgroundColor: t.color, borderRadius: 30, padding: 18, marginBottom: 8 }}>
            <View style={[e.fila, { gap: 12, marginBottom: 10 }]}>
              <Arte tema={d.tema} s={36} />
              <T s={15} c={t.sobre} style={{ flex: 1 }}>{k === iso(ahora) ? 'Hoy' : mayuscula(diaLargo(deIso(k)))}</T>
              <Escuchar compacto fondo={C.papel} color={C.tinta} texto={frase(d, k === iso(ahora))} />
            </View>
            <Tocable onPress={() => abrirDato(d)}><T s={18} p="m" c={t.sobre}>{frase(d, k === iso(ahora))}</T></Tocable>
          </View>
        );
      })}
    </Pantalla>
  );
}
