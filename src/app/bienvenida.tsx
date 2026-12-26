import { ArrowLeft } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useMargen } from '@/lib/margen';
import { Arte, Nimbo } from '@/components/arte';
import { ElegirHora, ElegirTemas, ElegirVoz } from '@/components/preferencias';
import { Instalar } from '@/components/instalar';
import { Respaldo } from '@/components/respaldo';
import { Boton, e, Redondo, T } from '@/components/ui';
import { COMO_AVISA, HAY_AVISOS, pedirPermiso } from '@/lib/avisos';
import { useEstado } from '@/lib/estado';
import { C } from '@/lib/tema';
import { callar } from '@/lib/voz';

const PASOS = [
  { titulo: '¿Qué te gusta?', texto: 'Cada día Nimbo elige al azar algo que pasó en esta fecha, solo de los temas que marques.' },
  { titulo: 'Elige su voz', texto: 'Toca una para escucharla. Con ella te leerá cada aviso.' },
  { titulo: '¿A qué hora?', texto: COMO_AVISA },
];

export default function Bienvenida() {
  const { estado, cambiar } = useEstado();
  const [paso, setPaso] = useState(-1);
  const [alto, setAlto] = useState(0);
  const m = useMargen();
  // En pantallas bajas los círculos taparían el logo: se muestra solo.
  const amplia = alto > 470;

  if (paso < 0) return (
    <View style={{ flex: 1, backgroundColor: C.sol }}>
      <View onLayout={(ev) => setAlto(ev.nativeEvent.layout.height)} style={[x.portada, { paddingTop: m.top + (amplia ? 24 : 0) }]}>
        {amplia && (
          <>
            <View style={[x.mancha, { backgroundColor: C.rojo, width: 170, height: 170, top: '9%', left: -34 }]} />
            <View style={[x.mancha, { backgroundColor: C.lima, width: 170, height: 170, top: '7%', right: -40 }]} />
            <View style={[x.mancha, { backgroundColor: C.bosque, width: 150, height: 150, bottom: 0, right: 12 }]} />
            <View style={[x.mancha, { backgroundColor: C.rosa, width: 140, height: 140, bottom: '3%', left: 6 }]} />
            <View style={{ position: 'absolute', top: '13.5%', left: '7%' }}><Arte tema="musica" s={92} /></View>
            <View style={{ position: 'absolute', top: '11%', right: '9%' }}><Arte tema="series" s={78} /></View>
            <View style={{ position: 'absolute', bottom: '6%', right: '10%' }}><Arte tema="deportes" s={76} /></View>
            <View style={{ position: 'absolute', bottom: '7%', left: '9%' }}><Arte tema="peliculas" s={82} /></View>
          </>
        )}
        {alto > 0 && <Nimbo s={Math.min(270, (alto - m.top) * 0.8)} />}
      </View>
      <View style={[x.hoja, { paddingBottom: m.bottom + 18 }]}>
        <T s={64} p="s" accessibilityRole="header">Nimbo</T>
        <T s={19} c={C.gris} style={{ marginBottom: 14 }}>El calendario que te cuenta, en voz alta, qué pasó un día como hoy.</T>
        <Instalar />
        <Boton texto="Empezar" onPress={() => setPaso(0)} />
        <Respaldo soloRestaurar />
      </View>
    </View>
  );

  const terminar = async () => {
    callar();
    const permiso = await pedirPermiso().catch(() => false);
    cambiar({ avisos: permiso, listo: true, vistoHasta: Date.now() });
  };
  const seguir = () => { callar(); if (paso === 2) void terminar(); else setPaso(paso + 1); };
  const faltaTema = paso === 0 && !estado.temas.length;

  return (
    <View style={{ flex: 1, backgroundColor: C.fondo }}>
      <ScrollView key={paso} contentContainerStyle={[e.columna, { paddingTop: m.top + 14, paddingBottom: 32 }]} showsVerticalScrollIndicator={false}>
        <View style={x.barra}>
          <Redondo icono={ArrowLeft} etiqueta="Atrás" onPress={() => { callar(); setPaso(paso - 1); }} />
          <View accessibilityLabel={`Paso ${paso + 1} de 3`} style={{ flexDirection: 'row', gap: 6 }}>
            {PASOS.map((_, i) => <View key={i} style={{ width: i === paso ? 28 : 10, height: 10, borderRadius: 5, backgroundColor: i <= paso ? C.tinta : C.linea }} />)}
          </View>
        </View>
        <T s={44} p="m" accessibilityRole="header" style={{ marginTop: 26, marginBottom: 10 }}>{PASOS[paso].titulo}</T>
        <T s={17} c={C.gris} style={{ marginBottom: 24 }}>{PASOS[paso].texto}</T>
        {paso === 0 && <ElegirTemas />}
        {paso === 1 && <ElegirVoz />}
        {paso === 2 && <ElegirHora h={estado.hora} m={estado.minuto} alCambiar={(hora, minuto) => cambiar({ hora, minuto })} />}
      </ScrollView>
      <View style={[e.columna, { paddingBottom: m.bottom + 14, paddingTop: 10 }]}>
        <Boton texto={faltaTema ? 'Elige al menos un tema' : paso === 2 ? (HAY_AVISOS ? 'Activar avisos' : 'Terminar') : 'Continuar'} inactivo={faltaTema} onPress={seguir} />
      </View>
    </View>
  );
}

const x = StyleSheet.create({
  portada: { flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  mancha: { position: 'absolute', borderRadius: 200 },
  hoja: { backgroundColor: C.fondo, borderTopLeftRadius: 40, borderTopRightRadius: 40, padding: 26, gap: 8, width: '100%' },
  barra: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
