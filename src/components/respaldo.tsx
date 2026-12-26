import { Download, RotateCcw } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { elegirArchivo, guardarArchivo, HAY_ARCHIVOS } from '@/lib/archivo';
import { crearCopia, leerCopia, type Copia } from '@/lib/copia';
import { useEstado } from '@/lib/estado';
import { iso } from '@/lib/fechas';
import { C } from '@/lib/tema';
import { Boton, e, T } from './ui';

const contar = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

/** Copia de seguridad. En la bienvenida (`soloRestaurar`) permite empezar desde una copia. */
export function Respaldo({ soloRestaurar }: { soloRestaurar?: boolean }) {
  const { estado, cambiar } = useEstado();
  const [copia, setCopia] = useState<Copia | null>(null);
  const [nota, setNota] = useState('');
  if (!HAY_ARCHIVOS) return null;

  const guardar = async () => {
    setNota('');
    if (await guardarArchivo(`nimbo-${iso(new Date())}.json`, crearCopia(estado))) setNota('Copia creada. Guárdala en un lugar seguro.');
  };
  const elegir = async () => {
    setNota('');
    const t = await elegirArchivo();
    if (t === null) return;
    const c = leerCopia(t);
    setCopia(c);
    if (!c) setNota('Ese archivo no es una copia de Nimbo.');
  };
  const restaurar = () => {
    if (!copia) return;
    cambiar({ ...copia, listo: true, ...(estado.listo ? {} : { avisos: false, vistoHasta: Date.now() }) });
    setCopia(null);
    setNota('Copia restaurada.');
  };

  return (
    <View style={soloRestaurar ? { gap: 8 } : [e.tarjeta, { gap: 10 }]}>
      {!soloRestaurar && !copia && (
        <>
          <T s={15} c={C.gris}>Guarda en un archivo tu nombre, tus temas, tu voz y tus fechas.</T>
          <Boton texto="Guardar copia" icono={Download} onPress={() => void guardar()} />
        </>
      )}
      {!copia && <Boton texto="Restaurar una copia" icono={RotateCcw} fondo={soloRestaurar ? 'transparent' : C.fondo} color={C.tinta} onPress={() => void elegir()} />}
      {copia && (
        <>
          <T s={16}>{copia.nombre ? `Copia de ${copia.nombre}: ` : 'Esta copia tiene '}{contar(copia.temas.length, 'tema', 'temas')} y {contar(copia.eventos.length, 'fecha', 'fechas')}.{estado.listo ? ' Reemplazará lo que tienes ahora.' : ''}</T>
          <Boton texto={estado.listo ? 'Reemplazar y restaurar' : 'Empezar con esta copia'} onPress={restaurar} />
          <Boton texto="Cancelar" fondo={C.fondo} color={C.tinta} onPress={() => setCopia(null)} />
        </>
      )}
      {!!nota && <T s={15} accessibilityLiveRegion="polite">{nota}</T>}
    </View>
  );
}
