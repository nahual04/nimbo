import { datoDelDia, frase, type Dato } from './datos';
import type { Estado } from './estado';
import { iso, sumarDias } from './fechas';
import { TEMAS } from './tema';

const DIAS_PROGRAMADOS = 40; // iOS admite 64 avisos pendientes por app; el resto queda para fechas límite
const MAX_EVENTOS = 20;

export type Plan = Record<string, Dato>;
export type Aviso = { id: string; titulo: string; texto: string; cuando: Date; datos: Record<string, string> };

/** Plan de efemérides: conserva lo ya avisado (últimos 14 días) y calcula lo que viene. */
export function calcularPlan(e: Estado, ahora = new Date()): Plan {
  const plan: Plan = {};
  const limite = iso(sumarDias(ahora, -14));
  const horaDe = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), e.hora, e.minuto);
  for (const [dia, dato] of Object.entries(e.plan)) if (dia >= limite && dia < iso(ahora)) plan[dia] = dato;
  for (let i = 0; i < DIAS_PROGRAMADOS; i++) {
    const d = sumarDias(ahora, i);
    const k = iso(d);
    const yaSalio = i === 0 && horaDe(d) <= ahora && e.plan[k];
    const dato = yaSalio ? e.plan[k] : datoDelDia(k, e.temas);
    if (dato) plan[k] = dato;
  }
  return plan;
}

export function avisosPendientes(e: Estado, plan: Plan): Aviso[] {
  const ahora = Date.now();
  const lista: Aviso[] = [];
  if (e.avisos) {
    for (const [dia, dato] of Object.entries(plan)) {
      const [a, m, d] = dia.split('-').map(Number);
      const cuando = new Date(a, m - 1, d, e.hora, e.minuto);
      lista.push({ id: `dato-${dia}`, titulo: `${TEMAS[dato.tema].nombre} · Un día como hoy`, texto: frase(dato), cuando, datos: { dato: JSON.stringify(dato) } });
    }
  }
  const proximos = [...e.eventos].filter((x) => x.fecha > ahora).sort((x, y) => x.fecha - y.fecha);
  const deEventos: Aviso[] = proximos.flatMap((x) => [
    { id: `evento-${x.id}-1`, titulo: 'Falta un día', texto: `Mañana es la fecha de «${x.titulo}».`, cuando: new Date(x.fecha - 864e5), datos: { evento: x.id } },
    { id: `evento-${x.id}-0`, titulo: 'Llegó la hora', texto: `Es el momento de «${x.titulo}».`, cuando: new Date(x.fecha), datos: { evento: x.id } },
  ]);
  const futuro = (x: Aviso) => x.cuando.getTime() > ahora + 5000;
  return [...lista.filter(futuro), ...deEventos.filter(futuro).slice(0, MAX_EVENTOS)];
}
