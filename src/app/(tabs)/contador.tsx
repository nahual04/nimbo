import { router, useLocalSearchParams } from 'expo-router';
import { Pencil, Plus } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { Anillo } from '@/components/arte';
import { Boton, e, Pantalla, Redondo, T, Tocable } from '@/components/ui';
import { restante, useAhora } from '@/lib/contador';
import { useEstado } from '@/lib/estado';
import { diaLargo, hora } from '@/lib/fechas';
import { C, sobreColor } from '@/lib/tema';

const dos = (n: number) => String(n).padStart(2, '0');

export default function Contador() {
  const { estado } = useEstado();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const ahora = useAhora().getTime();
  // Primero lo que viene, luego lo ya vencido (lo más reciente antes).
  const lista = estado.eventos.filter((x) => x.contador).sort((a, b) => {
    const va = a.fecha <= ahora, vb = b.fecha <= ahora;
    return va !== vb ? Number(va) - Number(vb) : va ? b.fecha - a.fecha : a.fecha - b.fecha;
  });
  const ev = lista.find((x) => x.id === id) ?? lista[0];

  return (
    <Pantalla>
      <View style={x.cabeza}>
        <T s={48} p="m" accessibilityRole="header">Cuenta{'\n'}atrás {lista.length > 0 && <T s={48} p="m" c={C.gris}>({lista.length})</T>}</T>
        <Redondo icono={Plus} etiqueta="Nueva fecha límite" fondo={C.tinta} color="#FFF" onPress={() => router.push('/nueva')} />
      </View>
      {!ev ? (
        <View style={[x.principal, { backgroundColor: C.sol }]}>
          <View style={x.anillo}>
            <Anillo s={236} grosor={38} resta={0} />
            <View style={x.centro}><T s={56} p="s">0</T><T s={16}>pendientes</T></View>
          </View>
          <T s={19} style={{ textAlign: 'center', marginVertical: 20 }}>Añade una entrega, un viaje o un cumpleaños y mira cuánto falta.</T>
          <Boton texto="Añadir fecha límite" icono={Plus} onPress={() => router.push('/nueva')} style={{ alignSelf: 'stretch' }} />
        </View>
      ) : <Principal ev={ev} ahora={ahora} />}
      {lista.filter((y) => y !== ev).map((y) => {
        const r = restante(y, ahora);
        return (
          <Tocable key={y.id} onPress={() => router.setParams({ id: y.id })} style={[e.tarjeta, e.fila, { gap: 16, padding: 16, marginTop: 8 }]}>
            <Anillo s={58} grosor={11} resta={r.fraccion} />
            <View style={{ flex: 1 }}>
              <T s={18} p="m" numberOfLines={1}>{y.titulo}</T>
              <T s={15} c={C.gris}>{r.corto}</T>
            </View>
            <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: y.color }} />
          </Tocable>
        );
      })}
    </Pantalla>
  );
}

function Principal({ ev, ahora }: { ev: Parameters<typeof restante>[0]; ahora: number }) {
  const r = restante(ev, ahora);
  const c = sobreColor(ev.color);
  const f = new Date(ev.fecha);
  return (
    <View style={[x.principal, { backgroundColor: ev.color }]}>
      <View style={[e.fila, { alignSelf: 'stretch', alignItems: 'flex-start', gap: 12, marginBottom: 20 }]}>
        <View style={{ flex: 1 }}>
          <T s={24} p="m" c={c}>{ev.titulo}</T>
          <T s={16} c={c}>{diaLargo(f)}, {hora(f.getHours(), f.getMinutes())}</T>
        </View>
        <Redondo icono={Pencil} etiqueta="Editar" onPress={() => router.push({ pathname: '/nueva', params: { id: ev.id } })} />
      </View>
      <View style={x.anillo} accessible accessibilityLabel={r.corto}>
        <Anillo s={250} grosor={40} resta={r.fraccion} color={c} />
        <View style={x.centro}>
          {r.vencido ? <T s={34} p="s" c={c}>¡Ya!</T> : <><T s={r.grande > 999 ? 52 : 68} p="s" c={c}>{r.grande}</T><T s={17} c={c}>{r.unidad}</T></>}
        </View>
      </View>
      <View style={x.reloj}>
        <T s={18} p="m" style={{ fontVariant: ['tabular-nums'] }}>{r.vencido ? r.corto : `${r.dias} d  ${dos(r.horas)} h  ${dos(r.min)} min  ${dos(r.seg)} s`}</T>
      </View>
    </View>
  );
}

const x = StyleSheet.create({
  cabeza: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 },
  principal: { borderRadius: 34, padding: 22, alignItems: 'center' },
  anillo: { alignItems: 'center', justifyContent: 'center' },
  centro: { position: 'absolute', alignItems: 'center' },
  reloj: { marginTop: 22, backgroundColor: C.papel, borderRadius: 24, paddingHorizontal: 20, paddingVertical: 11 },
});
