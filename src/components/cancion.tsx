import { Play } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { enlaceDirecto, type Dato } from '@/lib/datos';
import { enlaceCancion, REPRODUCTORES } from '@/lib/enlaces';
import { useEstado } from '@/lib/estado';
import { C } from '@/lib/tema';
import { BotonEnlace } from './ui';

/** Abre la canción en la app elegida en Ajustes: directo a ella si se conoce el enlace; si no, a la búsqueda. */
export function BotonCancion({ dato, style }: { dato: Dato; style?: StyleProp<ViewStyle> }) {
  const { estado: { reproductor } } = useEstado();
  const clave = [reproductor, dato.tema, dato.tipo, dato.wiki].join('|');
  const [directo, setDirecto] = useState({ clave: '', url: '' });
  useEffect(() => {
    let sigue = true;
    enlaceDirecto(dato, reproductor).then((u) => sigue && setDirecto({ clave, url: u ?? '' })).catch(() => {});
    return () => { sigue = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `clave` identifica al dato
  }, [clave]);
  const url = (directo.clave === clave && directo.url) || enlaceCancion(dato, reproductor);
  return <BotonEnlace texto={`Abrir en ${REPRODUCTORES[reproductor].nombre}`} icono={Play} url={url} fondo={C.papel} color={C.tinta} style={style} />;
}
