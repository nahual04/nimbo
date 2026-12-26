import { router } from 'expo-router';
import { BellRing, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { Switch, TextInput, View } from 'react-native';
import { ElegirHora, ElegirVoz } from '@/components/preferencias';
import { Arte } from '@/components/arte';
import { Respaldo } from '@/components/respaldo';
import { Boton, e, Pantalla, Pastilla, T, Tocable } from '@/components/ui';
import { HAY_ARCHIVOS } from '@/lib/archivo';
import { REPRODUCTOR_IDS, REPRODUCTORES } from '@/lib/enlaces';
import { Instalar } from '@/components/instalar';
import { abrirAjustes, avisoDePrueba, HABLA_CERRADA, HAY_AVISOS, LEGIBLE_AVISO, pedirPermiso, SIN_AVISOS } from '@/lib/avisos';
import { datoDelDia } from '@/lib/datos';
import { useEstado } from '@/lib/estado';
import { iso } from '@/lib/fechas';
import { C, TEMAS } from '@/lib/tema';

export default function Ajustes() {
  const { estado, cambiar } = useEstado();
  const [nota, setNota] = useState('');

  const activar = async (v: boolean) => {
    if (v && !HAY_AVISOS) return setNota(SIN_AVISOS);
    if (v && !(await pedirPermiso())) {
      setNota('Los avisos están bloqueados. Actívalos en los ajustes del teléfono.');
      abrirAjustes();
      return;
    }
    setNota('');
    cambiar({ avisos: v });
  };
  const probar = async () => {
    const dato = datoDelDia(iso(new Date()), estado.temas, Math.floor(Math.random() * 30));
    if (!HAY_AVISOS) return setNota(SIN_AVISOS);
    if (!(await pedirPermiso())) return setNota('Los avisos están bloqueados. Actívalos en los ajustes del teléfono.');
    if (!dato) return;
    await avisoDePrueba(estado, dato);
    setNota('Llegará en 8 segundos. Cierra la app o bloquea la pantalla para verlo.');
  };
  const titulo = (t: string) => <T s={24} p="m" accessibilityRole="header" style={{ marginTop: 34, marginBottom: 14 }}>{t}</T>;
  const interruptor = (t: string, sub: string, v: boolean, f: (v: boolean) => void) => (
    <View style={[e.fila, { gap: 14, paddingVertical: 8 }]}>
      <View style={{ flex: 1 }}><T s={18} p="m">{t}</T><T s={14} c={C.gris}>{sub}</T></View>
      <Switch accessibilityLabel={t} value={v} onValueChange={f} trackColor={{ true: C.violeta, false: C.linea }} thumbColor="#FFF" {...{ activeThumbColor: '#FFF' }} />
    </View>
  );

  return (
    <Pantalla>
      <T s={48} p="m" accessibilityRole="header" style={{ marginBottom: 20 }}>Ajustes</T>
      <Instalar />
      <T s={17} p="m" style={{ marginBottom: 8 }}>Tu nombre</T>
      <TextInput value={estado.nombre} onChangeText={(nombre) => cambiar({ nombre })} onBlur={() => cambiar((s) => ({ nombre: s.nombre.trim() }))} placeholder="¿Cómo te llamas?" placeholderTextColor="#7A746B"
        maxLength={30} accessibilityLabel="Tu nombre" autoComplete="given-name" returnKeyType="done" selectionColor={C.violeta}
        style={{ backgroundColor: C.papel, borderRadius: 26, minHeight: 60, paddingHorizontal: 22, marginBottom: 14, fontFamily: 'Outfit_500Medium', fontSize: 20, color: C.tinta }} />
      <View style={[e.tarjeta, { gap: 6 }]}>
        {interruptor('Aviso diario', LEGIBLE_AVISO, estado.avisos, activar)}
        {interruptor('Leer en voz alta', HABLA_CERRADA ? 'También con la app cerrada' : 'Con la app abierta o al tocar el aviso', estado.hablar, (hablar) => cambiar({ hablar }))}
        <Boton texto="Enviar aviso de prueba" icono={BellRing} onPress={probar} style={{ marginTop: 10 }} />
        {!!nota && <T s={15} accessibilityLiveRegion="polite" style={{ marginTop: 6 }}>{nota}</T>}
      </View>
      {titulo('Hora del aviso')}
      <ElegirHora h={estado.hora} m={estado.minuto} alCambiar={(hora, minuto) => cambiar({ hora, minuto })} />
      {titulo('Tus temas')}
      <Tocable accessibilityLabel={`Tus temas: ${estado.temas.map((t) => TEMAS[t].nombre).join(', ')}`} onPress={() => router.push('/temas')} style={[e.tarjeta, e.fila, { gap: 14 }]}>
        <View style={{ flex: 1, gap: 12 }}>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {estado.temas.slice(0, 5).map((t) => <View key={t} style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: TEMAS[t].color, alignItems: 'center', justifyContent: 'center' }}><Arte tema={t} s={26} /></View>)}
          </View>
          <T s={16} numberOfLines={2}>{estado.temas.map((t) => TEMAS[t].nombre).join(', ')}</T>
        </View>
        <ChevronRight size={24} color={C.tinta} />
      </Tocable>
      {titulo('Voz')}
      <ElegirVoz />
      {titulo('Abrir canciones en')}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {REPRODUCTOR_IDS.map((r) => <Pastilla key={r} texto={REPRODUCTORES[r].nombre} activa={estado.reproductor === r} onPress={() => cambiar({ reproductor: r })} />)}
      </View>
      {HAY_ARCHIVOS && titulo('Copia de seguridad')}
      <Respaldo />
      {titulo('De dónde salen los datos')}
      <T s={15} c={C.gris}>Wikidata (CC0) y Wikipedia en español (CC BY-SA 4.0). Nimbo guarda una copia de los 366 días en tu teléfono para funcionar sin internet.</T>
    </Pantalla>
  );
}
