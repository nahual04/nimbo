import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { celdasDelMes, diaLargo, iso, MESES, mayuscula } from '@/lib/fechas';
import { C, sobreColor } from '@/lib/tema';
import { Rayado } from './arte';
import { Redondo, T, Tocable } from './ui';

type Props = { elegido: string; alElegir: (iso: string) => void; marcas?: Record<string, string>; desdeHoy?: boolean; grande?: boolean; fondoFlechas?: string };

export function Mes({ elegido, alElegir, marcas = {}, desdeHoy, grande, fondoFlechas = C.papel }: Props) {
  const [visto, setVisto] = useState(() => { const [a, m] = elegido.split('-').map(Number); return { a, m: m - 1 }; });
  const [ancho, setAncho] = useState(0);
  const hoy = iso(new Date());
  const lado = Math.min(52, Math.floor(ancho / 7) - 4);
  const mover = (n: number) => setVisto(({ a, m }) => { const d = new Date(a, m + n, 1); return { a: d.getFullYear(), m: d.getMonth() }; });

  return (
    <View onLayout={(ev) => setAncho(ev.nativeEvent.layout.width)}>
      <View style={[x.cabeza, { marginBottom: grande ? 20 : 12 }]}>
        <T s={grande ? 40 : 22} p="m" accessibilityRole="header">
          {mayuscula(MESES[visto.m])}{grande ? '\n' : ' '}<T s={grande ? 40 : 22} p="m" c={C.gris}>{visto.a}</T>
        </T>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <Redondo icono={ChevronLeft} etiqueta="Mes anterior" fondo={fondoFlechas} onPress={() => mover(-1)} />
          <Redondo icono={ChevronRight} etiqueta="Mes siguiente" fondo={fondoFlechas} onPress={() => mover(1)} />
        </View>
      </View>
      <View style={x.rejilla}>
        {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => <View key={d} style={x.celda}><T s={13} p="m" c={C.gris}>{d}</T></View>)}
        {lado > 0 && celdasDelMes(visto.a, visto.m).map((d, i) => {
          if (!d) return <View key={i} style={[x.celda, { height: lado + 6 }]}><Rayado s={lado} /></View>;
          const k = iso(d);
          const marca = marcas[k];
          const activo = k === elegido;
          const inhabil = desdeHoy && k < hoy;
          const fondo = activo ? C.tinta : marca ?? 'transparent';
          return (
            <View key={i} style={[x.celda, { height: lado + 6 }]}>
              <Tocable
                disabled={inhabil}
                accessibilityLabel={diaLargo(d) + (k === hoy ? ', hoy' : '') + (marca ? ', con fecha guardada' : '')}
                accessibilityState={{ selected: activo, disabled: inhabil }}
                onPress={() => alElegir(k)}
                style={[x.dia, { width: lado, height: lado, borderRadius: lado / 2, backgroundColor: fondo }, k === hoy && !activo && { borderWidth: 2, borderColor: C.tinta }]}>
                <T s={17} p={k === hoy || activo ? 's' : 'm'} c={inhabil ? '#A8A196' : activo ? '#FFF' : marca ? sobreColor(marca) : C.tinta}>{d.getDate()}</T>
                {activo && marca && <View style={[x.marca, { backgroundColor: marca }]} />}
              </Tocable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const x = StyleSheet.create({
  cabeza: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rejilla: { flexDirection: 'row', flexWrap: 'wrap' },
  celda: { width: `${100 / 7}%`, minHeight: 28, alignItems: 'center', justifyContent: 'center' },
  dia: { alignItems: 'center', justifyContent: 'center' },
  marca: { position: 'absolute', bottom: 6, width: 6, height: 6, borderRadius: 3 },
});
