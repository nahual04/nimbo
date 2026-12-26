import { router, useLocalSearchParams } from 'expo-router';
import { BookOpen, Globe, Search, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, View } from 'react-native';
import { useMargen } from '@/lib/margen';
import { Arte } from '@/components/arte';
import { BotonCancion } from '@/components/cancion';
import { Boton, BotonEnlace, e, Escuchar, Redondo, T } from '@/components/ui';
import { claveDia, ficha, frase, type Dato, type Ficha } from '@/lib/datos';
import { buscarEnLaWeb, diaEnLaWeb, suena } from '@/lib/enlaces';
import { iso } from '@/lib/fechas';
import { C, TEMAS } from '@/lib/tema';

const leer = (d?: string): Dato | null => {
  try {
    const x = JSON.parse(d ?? '');
    return x && x.tema in TEMAS && typeof x.dia === 'string' ? x : null;
  } catch { return null; }
};

export default function DetalleDato() {
  const { d } = useLocalSearchParams<{ d?: string }>();
  const dato = leer(d);
  const m = useMargen();
  const [info, setInfo] = useState<Ficha | null | 'cargando' | 'fallo'>('cargando');
  const wiki = dato?.wiki ?? '';
  useEffect(() => {
    let sigue = true;
    ficha(wiki).then((f) => sigue && setInfo(f)).catch(() => sigue && setInfo('fallo'));
    return () => { sigue = false; };
  }, [wiki]);
  const cerrar = () => (router.canGoBack() ? router.back() : router.replace('/'));
  if (!dato) return <View style={{ flex: 1, padding: 30, paddingTop: m.top + 30, gap: 20 }}><T s={20}>No encontramos este dato.</T><Boton texto="Volver" onPress={cerrar} /></View>;

  const t = TEMAS[dato.tema];
  const texto = frase(dato, dato.dia === claveDia(iso(new Date())));
  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.color }} contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false}>
      <View style={[e.columna, { paddingTop: m.top + 14, paddingBottom: 30 }]}>
        <View style={[e.fila, { justifyContent: 'space-between' }]}>
          <T s={18} p="m" c={t.sobre}>{t.nombre}</T>
          <Redondo icono={X} etiqueta="Cerrar" onPress={cerrar} />
        </View>
        <View style={{ alignItems: 'center', marginVertical: 26 }}><Arte tema={dato.tema} s={170} /></View>
        <T s={92} p="s" c={t.sobre}>{dato.anio}</T>
        <T s={25} p="m" c={t.sobre} accessibilityRole="header" style={{ marginTop: 8, marginBottom: 22 }}>{texto}</T>
        <View style={{ alignSelf: 'flex-start' }}><Escuchar texto={texto} /></View>
      </View>
      <View style={{ flexGrow: 1, backgroundColor: C.fondo, borderTopLeftRadius: 36, borderTopRightRadius: 36 }}>
        <View style={[e.columna, { paddingVertical: 26, paddingBottom: m.bottom + 26, gap: 10 }]}>
          {suena(dato) && <BotonCancion dato={dato} style={{ marginBottom: 10 }} />}
          {info === 'cargando' && <ActivityIndicator color={C.tinta} style={{ marginVertical: 20 }} />}
          {info === 'fallo' && <T s={16} c={C.gris} style={{ marginBottom: 10 }}>No pudimos cargar el resumen. Revisa tu conexión e inténtalo de nuevo.</T>}
          {info !== null && typeof info === 'object' && (
            <>
              {info.imagen && <Image source={{ uri: info.imagen }} accessibilityIgnoresInvertColors style={{ width: '100%', height: 230, borderRadius: 26, backgroundColor: C.linea }} resizeMode="cover" />}
              <T s={17} style={{ marginVertical: 8 }}>{info.texto}</T>
              <BotonEnlace texto="Leer en Wikipedia" icono={BookOpen} url={info.url} />
            </>
          )}
          <BotonEnlace texto="Buscar en la web" icono={Search} url={buscarEnLaWeb(dato)} fondo={C.papel} color={C.tinta} />
          <BotonEnlace texto="Más de este día en la web" icono={Globe} url={diaEnLaWeb(dato.dia)} fondo={C.papel} color={C.tinta} />
        </View>
      </View>
    </ScrollView>
  );
}
