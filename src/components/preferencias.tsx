import { Check, Minus, Play, Plus, Square } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useEstado } from '@/lib/estado';
import { hora } from '@/lib/fechas';
import { C, TEMA_IDS, TEMAS } from '@/lib/tema';
import { callar, hablar, RITMOS, TONOS, useHablando, vocesEnEspanol, type AjusteVoz, type Voz } from '@/lib/voz';
import { Arte } from './arte';
import { Pastilla, Redondo, T, Tocable } from './ui';

export function ElegirTemas({ minimo = 0 }: { minimo?: number }) {
  const { estado, cambiar } = useEstado();
  return (
    <View style={x.temas}>
      {TEMA_IDS.map((id) => {
        const t = TEMAS[id];
        const activo = estado.temas.includes(id);
        const fijo = activo && estado.temas.length <= minimo;
        return (
          <Tocable key={id} accessibilityRole="checkbox" accessibilityState={{ checked: activo, disabled: fijo }} accessibilityLabel={t.nombre} disabled={fijo}
            onPress={() => cambiar((e) => ({ temas: activo ? e.temas.filter((y) => y !== id) : [...e.temas, id] }))}
            style={[x.tema, { backgroundColor: activo ? t.color : C.papel }]}>
            <View style={x.arriba}>
              <Arte tema={id} s={62} />
              <View style={[x.marca, activo && { backgroundColor: C.tinta, borderColor: C.tinta }]}>{activo && <Check size={16} color="#FFF" strokeWidth={3} />}</View>
            </View>
            <T s={20} p="m" c={activo ? t.sobre : C.tinta}>{t.nombre}</T>
          </Tocable>
        );
      })}
    </View>
  );
}

const MUESTRA = 'Hola, soy Nimbo. Un día como hoy, en 2001, se lanzó la canción In the End, de Linkin Park.';

export function ElegirVoz() {
  const { estado, cambiar } = useEstado();
  const [voces, setVoces] = useState<Voz[] | null>(null);
  const [todas, setTodas] = useState(false);
  const sonando = useHablando() === MUESTRA;
  useEffect(() => {
    vocesEnEspanol().then((v) => {
      setVoces(v);
      // Lo que se ve marcado es lo que se usa: la primera voz queda guardada si aún no hay ninguna.
      cambiar((e) => (e.voz.id || !v[0] ? {} : { voz: { ...e.voz, id: v[0].id } }));
    });
    return callar;
  }, [cambiar]);

  const probar = (c: Partial<AjusteVoz>) => {
    const voz = { ...estado.voz, ...c };
    cambiar({ voz });
    void hablar(MUESTRA, voz);
  };
  const elegida = estado.voz.id ?? voces?.[0]?.id;
  const visibles = voces?.filter((v, i) => todas || i < 6 || v.id === elegida) ?? [];

  return (
    <View style={{ gap: 22 }}>
      <View style={x.lista}>
        {voces === null && <T c={C.gris} style={{ padding: 18 }}>Buscando las voces de tu teléfono…</T>}
        {voces?.length === 0 && <T c={C.gris} style={{ padding: 18 }}>Tu teléfono no tiene voces en español instaladas. Usaremos la predeterminada; puedes añadir más en los ajustes de voz del sistema.</T>}
        {visibles.map((v, i) => {
          const activa = v.id === elegida;
          return (
            <Tocable key={v.id} accessibilityRole="radio" accessibilityState={{ checked: activa }} accessibilityLabel={`${v.nombre}, ${v.region}`}
              onPress={() => (activa && sonando ? callar() : probar({ id: v.id }))}
              style={[x.voz, i > 0 && !activa && visibles[i - 1].id !== elegida && x.borde, activa && { backgroundColor: C.sol, borderRadius: 24 }]}>
              <View style={[x.play, { backgroundColor: activa ? C.tinta : C.fondo }]}>
                {activa && sonando ? <Square size={15} color="#FFF" fill="#FFF" /> : <Play size={16} color={activa ? '#FFF' : C.tinta} fill={activa ? '#FFF' : C.tinta} />}
              </View>
              <View style={{ flex: 1 }}>
                <T s={18} p="m">{v.nombre}</T>
                <T s={14} c={activa ? C.tinta : C.gris}>{v.region}{v.mejorada ? ' · Alta calidad' : ''}</T>
              </View>
              {activa && <Check size={20} color={C.tinta} strokeWidth={2.4} />}
            </Tocable>
          );
        })}
      </View>
      {!!voces && voces.length > visibles.length && <Pastilla texto={`Ver las ${voces.length} voces`} activa={false} onPress={() => setTodas(true)} />}
      {([['Tono', TONOS, 'tono'], ['Ritmo', RITMOS, 'ritmo']] as const).map(([titulo, ops, campo]) => (
        <View key={campo} style={{ gap: 10 }}>
          <T s={17} p="m">{titulo}</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {ops.map((o) => <Pastilla key={o.n} texto={o.n} activa={estado.voz[campo] === o.v} onPress={() => probar({ [campo]: o.v })} />)}
          </View>
        </View>
      ))}
    </View>
  );
}

export function ElegirHora({ h, m, alCambiar }: { h: number; m: number; alCambiar: (h: number, m: number) => void }) {
  const rueda = (etiqueta: string, valor: string, menos: () => void, mas: () => void) => (
    <View style={x.rueda}>
      <Redondo icono={Plus} etiqueta={`Más ${etiqueta}`} fondo={C.fondo} onPress={mas} />
      <T s={60} p="m" accessibilityLabel={`${valor} ${etiqueta}`} style={{ fontVariant: ['tabular-nums'] }}>{valor}</T>
      <Redondo icono={Minus} etiqueta={`Menos ${etiqueta}`} fondo={C.fondo} onPress={menos} />
    </View>
  );
  const [hh, mm] = hora(h, m).split(':');
  return (
    <View style={x.hora}>
      {rueda('horas', hh, () => alCambiar((h + 23) % 24, m), () => alCambiar((h + 1) % 24, m))}
      <T s={52} p="m" c={C.gris}>:</T>
      {rueda('minutos', mm, () => alCambiar(h, (m + 55) % 60), () => alCambiar(h, (m + 5) % 60))}
    </View>
  );
}

const x = StyleSheet.create({
  temas: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tema: { flexGrow: 1, flexBasis: '46%', borderRadius: 28, padding: 16, gap: 14 },
  arriba: { flexDirection: 'row', justifyContent: 'space-between' },
  marca: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: C.linea, alignItems: 'center', justifyContent: 'center' },
  lista: { backgroundColor: C.papel, borderRadius: 30, padding: 6 },
  voz: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12, paddingRight: 18 },
  borde: { borderTopWidth: 1, borderTopColor: C.linea },
  play: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  hora: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 18, backgroundColor: C.papel, borderRadius: 30, paddingVertical: 20 },
  rueda: { alignItems: 'center', gap: 6, minWidth: 92 },
});
