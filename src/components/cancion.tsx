import { ExternalLink, Play, Square } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { enlaceDirecto, type Dato } from '@/lib/datos';
import { enlaceCancion, REPRODUCTORES } from '@/lib/enlaces';
import { useEstado } from '@/lib/estado';
import { buscarPista, HAY_REPRODUCTOR, pararPista, tocarPista, useReproduccion, type Pista } from '@/lib/musica';
import { C } from '@/lib/tema';
import { AnilloAvance, BotonEnlace, T, Tocable } from './ui';

/** Reproduce la canción aquí mismo al tocarla y enlaza con la app elegida en Ajustes para oírla completa. */
export function BotonCancion({ dato, style }: { dato: Dato; style?: StyleProp<ViewStyle> }) {
  const { estado: { reproductor } } = useEstado();
  const cual = [dato.tema, dato.tipo, dato.titulo, dato.extra].join('|');
  const clave = [reproductor, cual, dato.wiki].join('|');
  const [directo, setDirecto] = useState({ clave: '', url: '' });
  const [hallada, setHallada] = useState<{ cual: string; pista: Pista | null } | null>(null);
  const suena = useReproduccion();
  useEffect(() => {
    let sigue = true;
    enlaceDirecto(dato, reproductor).then((u) => sigue && setDirecto({ clave, url: u ?? '' })).catch(() => {});
    return () => { sigue = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `clave` identifica al dato
  }, [clave]);
  useEffect(() => {
    if (!HAY_REPRODUCTOR) return;
    let sigue = true;
    // Se busca antes de tocar para que suene al instante; la espera evita consultas al pasar datos deprisa.
    const t = setTimeout(() => buscarPista(dato).then((pista) => sigue && setHallada({ cual, pista })).catch(() => {}), 350);
    return () => { sigue = false; clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `cual` identifica al dato
  }, [cual]);
  // Al salir de la pantalla la canción no se queda sonando.
  useEffect(() => () => pararPista(), [cual]);

  const pista = hallada?.cual === cual ? hallada.pista : undefined;
  const mia = suena.clave === cual;
  const nombre = REPRODUCTORES[reproductor].nombre;
  const url = (reproductor === 'apple' && dato.tipo === 'cancion' && pista?.enlace) || (directo.clave === clave && directo.url) || enlaceCancion(dato, reproductor);
  const enlace = <BotonEnlace texto={HAY_REPRODUCTOR && pista !== null ? `Completa en ${nombre}` : `Abrir en ${nombre}`} icono={ExternalLink} url={url} fondo={C.papel} color={C.tinta} />;
  // Sin fragmento disponible queda solo el enlace.
  if (!HAY_REPRODUCTOR || pista === null) return <View style={style}>{enlace}</View>;

  const detalle = suena.fallida === cual ? 'No se pudo reproducir. Toca para reintentar' : mia && suena.fase === 'espera' ? 'Cargando…' : pista ? `${pista.titulo}, ${pista.artista}. Fragmento de 30 s` : 'Fragmento de 30 segundos';
  return (
    <View style={[{ gap: 8 }, style]}>
      <Tocable accessibilityLabel={mia ? 'Detener canción' : 'Reproducir canción'} onPress={() => (mia ? pararPista() : tocarPista(cual, buscarPista(dato)))} style={x.caja}>
        <View style={x.boton}>
          {mia ? <Square size={17} color="#FFF" fill="#FFF" /> : <Play size={19} color="#FFF" fill="#FFF" />}
          {mia && <AnilloAvance s={52} color={C.sol} avance={suena.avance} esperando={suena.fase === 'espera'} />}
        </View>
        <View style={{ flex: 1 }}>
          <T s={17} p="m">{mia ? 'Sonando' : 'Reproducir canción'}</T>
          <T s={14} c={C.gris} numberOfLines={2}>{detalle}</T>
        </View>
      </Tocable>
      {enlace}
    </View>
  );
}

const x = StyleSheet.create({
  caja: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: C.papel, borderRadius: 34, padding: 8, paddingRight: 18, minHeight: 68 },
  boton: { width: 52, height: 52, borderRadius: 26, backgroundColor: C.tinta, alignItems: 'center', justifyContent: 'center' },
});
