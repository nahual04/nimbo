import { Check, Minus, Play, Plus, Square } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useEstado } from '@/lib/estado';
import { dos, hora12 } from '@/lib/fechas';
import { C, TEMA_IDS, TEMAS } from '@/lib/tema';
import { callar, hablar, idVoz, preparar, RITMOS, tonoValido, TONOS, useAvance, useDescarga, useFalloVoz, useFase, vocesEnEspanol, type AjusteVoz, type Genero, type Voz } from '@/lib/voz';
import { MUESTRA } from '@/lib/voces';
import { Arte } from './arte';
import { AnilloAvance, Pastilla, Redondo, T, Tocable } from './ui';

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

const GENEROS: [Genero, string][] = [['mujer', 'Femeninas'], ['hombre', 'Masculinas'], ['otra', 'Otras']];

export function ElegirVoz() {
  const { estado, cambiar } = useEstado();
  const [voces, setVoces] = useState<Voz[] | null>(null);
  const [todas, setTodas] = useState(false);
  const [genero, setGenero] = useState<Genero | null>(null);
  const fase = useFase(MUESTRA);
  const avance = useAvance(MUESTRA);
  const sonando = fase !== null;
  const descarga = useDescarga(estado.voz.id);
  const fallo = useFalloVoz() === MUESTRA;
  useEffect(() => {
    vocesEnEspanol().then((v) => {
      setVoces(v);
      // Lo que se ve marcado es lo que se usa: si no hay voz guardada, o ya no existe, queda la primera.
      cambiar((e) => (!v[0] || v.some((y) => y.id === e.voz.id) ? {} : { voz: { ...e.voz, id: idVoz(e.voz.id) ?? v[0].id } }));
    });
    return callar;
  }, [cambiar]);

  const probar = (c: Partial<AjusteVoz>) => {
    const voz = { ...estado.voz, ...c };
    cambiar({ voz });
    hablar(MUESTRA, voz);
    preparar(voz, true); // mientras suena la muestra se descarga la voz
  };
  const elegida = estado.voz.id ?? voces?.[0]?.id;
  const pestana = genero ?? voces?.find((v) => v.id === elegida)?.genero ?? 'mujer';
  const delGenero = voces?.filter((v) => v.genero === pestana) ?? [];
  const visibles = delGenero.filter((v, i) => todas || i < 6 || v.id === elegida);

  return (
    <View style={{ gap: 22 }}>
      {!!voces?.length && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: -8 }}>
          {GENEROS.filter(([g]) => voces.some((v) => v.genero === g)).map(([g, n]) => <Pastilla key={g} texto={n} activa={g === pestana} onPress={() => { setGenero(g); setTodas(false); }} />)}
        </View>
      )}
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
                {activa && sonando && <AnilloAvance s={44} color={C.sol} avance={avance} esperando={fase === 'espera'} />}
                {activa && sonando ? <Square size={15} color="#FFF" fill="#FFF" /> : <Play size={16} color={activa ? '#FFF' : C.tinta} fill={activa ? '#FFF' : C.tinta} />}
              </View>
              <View style={{ flex: 1 }}>
                <T s={18} p="m">{v.nombre}</T>
                <T s={14} c={activa ? C.tinta : C.gris}>{activa && descarga !== null ? `Descargando ${descarga} %` : v.caracter ? `${v.caracter}, ${v.region}` : `${v.region}${v.mejorada ? ' · Alta calidad' : ''}`}</T>
              </View>
              {activa && <Check size={20} color={C.tinta} strokeWidth={2.4} />}
            </Tocable>
          );
        })}
      </View>
      {fallo && <T s={15} c={C.rojo} accessibilityLiveRegion="polite" style={{ marginTop: -8 }}>La voz no llegó a sonar. Revisa tu conexión y vuelve a tocarla.</T>}
      {!!voces?.[0]?.caracter && <T s={15} c={C.gris} style={{ marginTop: -8 }}>La voz que elijas se descarga una sola vez, unos 20 MB. Después funciona sin conexión.</T>}
      {delGenero.length > visibles.length && <Pastilla texto={`Ver las ${delGenero.length} voces`} activa={false} onPress={() => setTodas(true)} />}
      {([['Tono', TONOS, 'tono'], ['Ritmo', RITMOS, 'ritmo']] as const).map(([titulo, ops, campo]) => (
        <View key={campo} style={{ gap: 10 }}>
          <T s={17} p="m">{titulo}</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {ops.map((o) => <Pastilla key={o.n} texto={o.n} activa={(campo === 'tono' ? tonoValido(estado.voz.tono) : estado.voz.ritmo) === o.v} onPress={() => probar({ [campo]: o.v })} />)}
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
  // Subir o bajar la hora no cambia de mañana a tarde: eso se elige con a. m. y p. m.
  const tarde = h >= 12 ? 12 : 0;
  return (
    <View style={x.reloj}>
      {rueda('horas', String(hora12(h)), () => alCambiar(tarde + ((h + 11) % 12), m), () => alCambiar(tarde + ((h + 1) % 12), m))}
      <T s={48} p="m" c={C.gris}>:</T>
      {rueda('minutos', dos(m), () => alCambiar(h, (m + 55) % 60), () => alCambiar(h, (m + 5) % 60))}
      <View accessibilityRole="radiogroup" style={x.periodos}>
        {([['a. m.', 0], ['p. m.', 12]] as const).map(([n, base]) => (
          <Tocable key={n} accessibilityRole="radio" accessibilityLabel={n} accessibilityState={{ checked: tarde === base }} onPress={() => alCambiar(base + (h % 12), m)} style={[x.periodo, tarde === base && { backgroundColor: C.tinta }]}>
            <T s={18} p="m" c={tarde === base ? '#FFF' : C.tinta}>{n}</T>
          </Tocable>
        ))}
      </View>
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
  reloj: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: C.papel, borderRadius: 30, paddingVertical: 20, paddingHorizontal: 12 },
  periodos: { gap: 6, marginLeft: 6 },
  periodo: { minHeight: 48, minWidth: 76, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: C.fondo },
  rueda: { alignItems: 'center', gap: 6, minWidth: 78 },
});
