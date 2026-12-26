import { router } from 'expo-router';
import { Globe, Plus } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Arte } from '@/components/arte';
import { Mes } from '@/components/mes';
import { BotonEnlace, e, Escuchar, Pantalla, Redondo, T, Tocable } from '@/components/ui';
import { autoria, claveDia, datosDe, enVivo, frase, tituloCorto, type Dato } from '@/lib/datos';
import { diaEnLaWeb } from '@/lib/enlaces';
import { useEstado } from '@/lib/estado';
import { deIso, diaLargo, hora, iso, mayuscula } from '@/lib/fechas';
import { C, TEMAS } from '@/lib/tema';
import { abrirDato } from './index';

type Vivo = { clave: string; datos: Dato[]; fallo: boolean };

export default function Calendario() {
  const { estado } = useEstado();
  const [dia, setDia] = useState(() => iso(new Date()));
  const [vivo, setVivo] = useState<Vivo | null>(null);
  const clave = claveDia(dia) + estado.temas.join();

  useEffect(() => {
    let sigue = true;
    // Pequeña espera: al pasear por los días no se lanza una consulta por cada toque.
    const t = setTimeout(() => {
      enVivo(claveDia(dia), estado.temas)
        .then((datos) => sigue && setVivo({ clave, datos, fallo: false }))
        .catch(() => sigue && setVivo({ clave, datos: [], fallo: true }));
    }, 500);
    return () => { sigue = false; clearTimeout(t); };
  }, [dia, clave, estado.temas]);

  const marcas = Object.fromEntries(estado.eventos.map((x) => [iso(new Date(x.fecha)), x.color]));
  const eventos = estado.eventos.filter((x) => iso(new Date(x.fecha)) === dia).sort((a, b) => a.fecha - b.fecha);
  const nuevos = vivo?.clave === clave ? vivo : null;
  const esHoy = dia === iso(new Date());

  return (
    <Pantalla>
      <Mes grande elegido={dia} alElegir={setDia} marcas={marcas} />

      <View style={x.titulo}>
        <T s={24} p="m" accessibilityRole="header" style={{ flex: 1 }}>{esHoy ? 'Hoy' : mayuscula(diaLargo(deIso(dia)))}</T>
        <Redondo icono={Plus} etiqueta="Añadir fecha" fondo={C.tinta} color="#FFF" onPress={() => router.push({ pathname: '/nueva', params: { fecha: dia } })} />
      </View>

      {eventos.map((ev) => (
        <Tocable key={ev.id} onPress={() => router.push({ pathname: '/nueva', params: { id: ev.id } })} style={[e.tarjeta, e.fila, x.evento]}>
          <View style={[x.color, { backgroundColor: ev.color }]} />
          <T s={18} p="m" style={{ flex: 1 }}>{ev.titulo}</T>
          <T s={16} c={C.gris}>{hora(new Date(ev.fecha).getHours(), new Date(ev.fecha).getMinutes())}</T>
        </Tocable>
      ))}

      {estado.temas.map((tema) => {
        const guardados = datosDe(claveDia(dia), tema);
        const titulos = new Set(guardados.map((d) => d.titulo.toLowerCase()));
        const lista = [...guardados.slice(0, 3), ...(nuevos?.datos.filter((d) => d.tema === tema && !titulos.has(d.titulo.toLowerCase())).slice(0, 2) ?? [])];
        if (!lista.length) return null;
        const t = TEMAS[tema];
        return (
          <View key={tema} style={[x.grupo, { backgroundColor: t.color }]}>
            <View style={[e.fila, { gap: 12, marginBottom: 6 }]}>
              <Arte tema={tema} s={34} />
              <T s={18} p="m" c={t.sobre} style={{ flex: 1 }}>{t.nombre}</T>
              <Escuchar compacto fondo={C.papel} color={C.tinta} texto={lista.slice(0, 3).map((d) => frase(d, esHoy)).join(' ')} />
            </View>
            {lista.map((d) => (
              <Tocable key={d.anio + d.titulo} accessibilityLabel={frase(d, false)} onPress={() => abrirDato(d)} style={x.fila}>
                <T s={16} p="s" c={t.sobre} style={{ width: 48 }}>{d.anio}</T>
                <T s={16} c={t.sobre} numberOfLines={2} style={{ flex: 1 }}>{tituloCorto(d)}{autoria(d) && `, ${autoria(d)}`}</T>
              </Tocable>
            ))}
          </View>
        );
      })}
      {nuevos?.fallo && <T s={14} c={C.gris} style={{ marginTop: 14 }}>Ahora mismo no hay conexión con Wikidata. Estás viendo los datos guardados en tu teléfono.</T>}
      <BotonEnlace texto="Más de este día en la web" icono={Globe} url={diaEnLaWeb(claveDia(dia))} fondo={C.papel} color={C.tinta} style={{ marginTop: 8 }} />
    </Pantalla>
  );
}

const x = StyleSheet.create({
  titulo: { flexDirection: 'row', alignItems: 'center', marginTop: 26, marginBottom: 14 },
  evento: { gap: 14, padding: 16, borderRadius: 24, marginBottom: 8 },
  color: { width: 18, height: 18, borderRadius: 9 },
  grupo: { borderRadius: 30, padding: 18, paddingBottom: 12, marginBottom: 8 },
  fila: { flexDirection: 'row', minHeight: 44, alignItems: 'center', paddingVertical: 6 },
});
