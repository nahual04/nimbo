import { router, useLocalSearchParams } from 'expo-router';
import { Check, Trash2, X } from 'lucide-react-native';
import { useState } from 'react';
import { Switch, TextInput, View } from 'react-native';
import { Mes } from '@/components/mes';
import { ElegirHora } from '@/components/preferencias';
import { Boton, e, Pantalla, Redondo, T, Tocable } from '@/components/ui';
import { useEstado, type Evento } from '@/lib/estado';
import { deIso, iso, sumarDias } from '@/lib/fechas';
import { C, COLORES_EVENTO, sobreColor } from '@/lib/tema';

const NOMBRES = ['Violeta', 'Amarillo', 'Rojo', 'Lima', 'Rosa', 'Verde'];

export default function Nueva() {
  const { estado, cambiar } = useEstado();
  const p = useLocalSearchParams<{ id?: string; fecha?: string }>();
  const previo = estado.eventos.find((x) => x.id === p.id);
  const hoy = iso(new Date());
  const [titulo, setTitulo] = useState(previo?.titulo ?? '');
  const [dia, setDia] = useState(previo ? iso(new Date(previo.fecha)) : p.fecha && p.fecha > hoy ? p.fecha : iso(sumarDias(new Date(), 7)));
  const [h, setH] = useState(previo ? new Date(previo.fecha).getHours() : 9);
  const [m, setM] = useState(previo ? new Date(previo.fecha).getMinutes() : 0);
  const [color, setColor] = useState(previo?.color ?? COLORES_EVENTO[estado.eventos.length % COLORES_EVENTO.length]);
  const [contador, setContador] = useState(previo?.contador ?? true);
  const [borrar, setBorrar] = useState(false);
  const [error, setError] = useState('');
  const cerrar = () => (router.canGoBack() ? router.back() : router.replace('/calendario'));

  const guardar = () => {
    const f = deIso(dia);
    f.setHours(h, m, 0, 0);
    const fecha = f.getTime();
    if (!titulo.trim()) return setError('Escribe un nombre para la fecha.');
    if (fecha <= Date.now() && fecha !== previo?.fecha) return setError('Esa hora ya pasó. Elige una posterior.');
    // Si cambia la fecha, la cuenta atrás vuelve a empezar desde ahora.
    const creado = previo && previo.fecha === fecha ? previo.creado : Date.now();
    const ev: Evento = { id: previo?.id ?? Date.now().toString(36), titulo: titulo.trim(), fecha, creado, color, contador };
    cambiar((s) => ({ eventos: [...s.eventos.filter((x) => x.id !== ev.id), ev] }));
    cerrar();
  };
  const eliminar = () => {
    if (!borrar) return setBorrar(true);
    cambiar((s) => ({ eventos: s.eventos.filter((x) => x.id !== previo?.id) }));
    cerrar();
  };

  return (
    <Pantalla pie={30}>
      <View style={[e.fila, { justifyContent: 'space-between', marginBottom: 20 }]}>
        <T s={32} p="m" accessibilityRole="header">{previo ? 'Editar fecha' : 'Nueva fecha'}</T>
        <Redondo icono={X} etiqueta="Cerrar" onPress={cerrar} />
      </View>
      <TextInput value={titulo} onChangeText={(t) => { setTitulo(t); setError(''); }} placeholder="Entregar el proyecto" placeholderTextColor="#7A746B" maxLength={60} accessibilityLabel="Nombre de la fecha"
        returnKeyType="done" selectionColor={C.violeta}
        style={{ backgroundColor: C.papel, borderRadius: 26, minHeight: 64, paddingHorizontal: 22, fontFamily: 'Outfit_500Medium', fontSize: 20, color: C.tinta }} />
      <View style={[e.tarjeta, { marginTop: 10 }]}><Mes elegido={dia} alElegir={(d) => { setDia(d); setError(''); }} desdeHoy fondoFlechas={C.fondo} /></View>
      <View style={{ marginTop: 10 }}><ElegirHora h={h} m={m} alCambiar={(a, b) => { setH(a); setM(b); setError(''); }} /></View>
      <View style={[e.tarjeta, { marginTop: 10, gap: 18 }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {COLORES_EVENTO.map((c, i) => (
            <Tocable key={c} accessibilityRole="radio" accessibilityLabel={NOMBRES[i]} accessibilityState={{ checked: c === color }} onPress={() => setColor(c)}
              style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c, alignItems: 'center', justifyContent: 'center' }}>
              {c === color && <Check size={22} color={sobreColor(c)} strokeWidth={3} />}
            </Tocable>
          ))}
        </View>
        <View style={[e.fila, { gap: 14 }]}>
          <View style={{ flex: 1 }}><T s={18} p="m">Mostrar cuenta atrás</T><T s={14} c={C.gris}>Aparece como gráfica en Contador</T></View>
          <Switch accessibilityLabel="Mostrar cuenta atrás" value={contador} onValueChange={setContador} trackColor={{ true: C.violeta, false: C.linea }} thumbColor="#FFF" {...{ activeThumbColor: '#FFF' }} />
        </View>
      </View>
      {!!error && <T s={16} p="m" c={C.rojo} accessibilityLiveRegion="assertive" style={{ marginTop: 14 }}>{error}</T>}
      <Boton texto="Guardar" onPress={guardar} style={{ marginTop: 16 }} />
      {previo && <Boton texto={borrar ? 'Toca otra vez para eliminar' : 'Eliminar'} icono={Trash2} fondo={borrar ? C.rojo : 'transparent'} color={borrar ? '#FFF' : C.rojo} onPress={eliminar} style={{ marginTop: 8 }} />}
    </Pantalla>
  );
}
