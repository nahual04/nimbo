import { router } from 'expo-router';
import { ArrowUpRight, Bell, Shuffle } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Anillo, Arte } from '@/components/arte';
import { e, Escuchar, Pantalla, Redondo, T, Tocable } from '@/components/ui';
import { restante, useAhora } from '@/lib/contador';
import { claveDia, datoDelDia, datosDe, frase, tituloCorto, type Dato } from '@/lib/datos';
import { useEstado } from '@/lib/estado';
import { diaLargo, iso, mayuscula } from '@/lib/fechas';
import { sobreColor, TEMAS } from '@/lib/tema';

export const abrirDato = (d: Dato) => router.push({ pathname: '/dato', params: { d: JSON.stringify(d) } });

export default function Hoy() {
  const { estado } = useEstado();
  const ahora = useAhora(30000);
  const hoy = iso(ahora);
  const [vuelta, setVuelta] = useState(0);
  const dato = vuelta ? datoDelDia(hoy, estado.temas, vuelta) : estado.plan[hoy] ?? datoDelDia(hoy, estado.temas);
  const otros = useMemo(
    () => estado.temas.filter((t) => t !== dato?.tema).map((t) => datosDe(claveDia(hoy), t)[0]).filter(Boolean),
    [estado.temas, dato?.tema, hoy],
  );
  const proximo = estado.eventos.filter((x) => x.fecha > ahora.getTime()).sort((a, b) => a.fecha - b.fecha)[0];
  const hayNuevos = Object.keys(estado.plan).some((k) => {
    const [a, m, d] = k.split('-').map(Number);
    const t = new Date(a, m - 1, d, estado.hora, estado.minuto).getTime();
    return t <= ahora.getTime() && t > estado.vistoHasta;
  });

  return (
    <Pantalla>
      <View style={x.cabeza}>
        <T s={17} p="m">{mayuscula(diaLargo(ahora))}</T>
        <Redondo icono={Bell} etiqueta={hayNuevos ? 'Avisos recientes, hay nuevos' : 'Avisos recientes'} punto={hayNuevos} onPress={() => router.push('/recientes')} />
      </View>
      <T s={48} p="m" accessibilityRole="header" style={{ marginTop: 10, marginBottom: 20 }}>Un día{'\n'}como hoy</T>

      {dato && <Destacado dato={dato} alCambiar={() => setVuelta(vuelta + 1)} />}

      {proximo && (
        <Tocable onPress={() => router.push({ pathname: '/contador', params: { id: proximo.id } })} style={[e.tarjeta, e.fila, { gap: 16, marginTop: 12, padding: 16 }]}>
          <Anillo s={58} grosor={11} resta={restante(proximo, ahora.getTime()).fraccion} />
          <View style={{ flex: 1 }}>
            <T s={18} p="m" numberOfLines={1}>{proximo.titulo}</T>
            <T s={15}>{restante(proximo, ahora.getTime()).corto}</T>
          </View>
          <ArrowUpRight size={22} color="#17161A" />
        </Tocable>
      )}

      {otros.length > 0 && (
        <>
          <T s={24} p="m" accessibilityRole="header" style={{ marginTop: 32, marginBottom: 14 }}>También en tus temas</T>
          <View>
            {otros.map((d, i) => <Apilada key={d.tema} dato={d} primera={i === 0} ultima={i === otros.length - 1} />)}
          </View>
        </>
      )}
    </Pantalla>
  );
}

function Destacado({ dato, alCambiar }: { dato: Dato; alCambiar: () => void }) {
  const t = TEMAS[dato.tema];
  return (
    <View style={[x.destacado, { backgroundColor: t.color }]}>
      <View style={x.arte}><Arte tema={dato.tema} s={118} /></View>
      <T s={17} p="m" c={t.sobre}>{t.nombre}</T>
      <T s={72} p="s" c={t.sobre} style={{ marginTop: 34 }}>{dato.anio}</T>
      <T s={21} p="m" c={t.sobre} accessibilityLiveRegion="polite" style={{ marginTop: 6, marginBottom: 20 }}>{frase(dato)}</T>
      <View style={[e.fila, { gap: 8 }]}>
        <Escuchar texto={frase(dato)} />
        <Redondo icono={Shuffle} etiqueta="Otro dato al azar" onPress={alCambiar} />
        <Redondo icono={ArrowUpRight} etiqueta="Saber más" onPress={() => abrirDato(dato)} />
      </View>
    </View>
  );
}

function Apilada({ dato, primera, ultima }: { dato: Dato; primera: boolean; ultima: boolean }) {
  const t = TEMAS[dato.tema];
  return (
    <Tocable accessibilityLabel={`${t.nombre}. ${frase(dato)}`} onPress={() => abrirDato(dato)}
      style={[x.apilada, { backgroundColor: t.color, marginTop: primera ? 0 : -30, paddingBottom: ultima ? 18 : 46 }]}>
      <View style={[x.miniArte, { backgroundColor: sobreColor(t.color) === '#FFFFFF' ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.45)' }]}><Arte tema={dato.tema} s={34} /></View>
      <View style={{ flex: 1 }}>
        <T s={14} c={t.sobre}>{t.nombre}, {dato.anio}</T>
        <T s={19} p="m" c={t.sobre} numberOfLines={2}>{tituloCorto(dato)}</T>
      </View>
      <View style={x.flecha}><ArrowUpRight size={20} color="#17161A" /></View>
    </Tocable>
  );
}

const x = StyleSheet.create({
  cabeza: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  destacado: { borderRadius: 34, padding: 22, overflow: 'hidden' },
  arte: { position: 'absolute', right: 18, top: 18 },
  apilada: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 32, padding: 18 },
  miniArte: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  flecha: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFFDF8', alignItems: 'center', justifyContent: 'center' },
});
