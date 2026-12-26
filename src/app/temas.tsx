import { router } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { View } from 'react-native';
import { ElegirTemas } from '@/components/preferencias';
import { e, Pantalla, Redondo, T } from '@/components/ui';
import { useEstado } from '@/lib/estado';
import { C, TEMA_IDS } from '@/lib/tema';

export default function Temas() {
  const { estado } = useEstado();
  return (
    <Pantalla pie={30}>
      <View style={e.fila}><Redondo icono={ArrowLeft} etiqueta="Atrás" onPress={() => (router.canGoBack() ? router.back() : router.replace('/ajustes'))} /></View>
      <T s={44} p="m" accessibilityRole="header" style={{ marginTop: 20, marginBottom: 10 }}>Tus temas</T>
      <T s={17} c={C.gris} style={{ marginBottom: 22 }}>{estado.temas.length} de {TEMA_IDS.length} elegidos. Los datos de cada día salen solo de estos.</T>
      <ElegirTemas minimo={1} />
    </Pantalla>
  );
}
