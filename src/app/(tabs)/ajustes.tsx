import { BellRing } from 'lucide-react-native';
import { useState } from 'react';
import { Switch, View } from 'react-native';
import { ElegirHora, ElegirTemas, ElegirVoz } from '@/components/preferencias';
import { Boton, e, Pantalla, T } from '@/components/ui';
import { Instalar } from '@/components/instalar';
import { abrirAjustes, avisoDePrueba, HABLA_CERRADA, HAY_AVISOS, LEGIBLE_AVISO, pedirPermiso, SIN_AVISOS } from '@/lib/avisos';
import { datoDelDia } from '@/lib/datos';
import { useEstado } from '@/lib/estado';
import { iso } from '@/lib/fechas';
import { C } from '@/lib/tema';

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
      <View style={[e.tarjeta, { gap: 6 }]}>
        {interruptor('Aviso diario', LEGIBLE_AVISO, estado.avisos, activar)}
        {interruptor('Leer en voz alta', HABLA_CERRADA ? 'También con la app cerrada' : 'Con la app abierta o al tocar el aviso', estado.hablar, (hablar) => cambiar({ hablar }))}
        <Boton texto="Enviar aviso de prueba" icono={BellRing} onPress={probar} style={{ marginTop: 10 }} />
        {!!nota && <T s={15} accessibilityLiveRegion="polite" style={{ marginTop: 6 }}>{nota}</T>}
      </View>
      {titulo('Hora del aviso')}
      <ElegirHora h={estado.hora} m={estado.minuto} alCambiar={(hora, minuto) => cambiar({ hora, minuto })} />
      {titulo('Tus temas')}
      <ElegirTemas minimo={1} />
      {titulo('Voz')}
      <ElegirVoz />
      {titulo('De dónde salen los datos')}
      <T s={15} c={C.gris}>Wikidata (CC0) y Wikipedia en español (CC BY-SA 4.0). Nimbo guarda una copia de los 366 días en tu teléfono para funcionar sin internet.</T>
    </Pantalla>
  );
}
