import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import type { Reproductor } from './enlaces';
import { reprogramar } from './avisos';
import { calcularPlan, type Plan } from './plan';
import type { TemaId } from './tema';
import type { AjusteVoz } from './voz';

export type Evento = { id: string; titulo: string; fecha: number; creado: number; color: string; contador: boolean };
export type Estado = {
  listo: boolean;
  nombre: string;
  reproductor: Reproductor;
  temas: TemaId[];
  voz: AjusteVoz;
  hablar: boolean;
  avisos: boolean;
  hora: number;
  minuto: number;
  eventos: Evento[];
  plan: Plan;
  vistoHasta: number;
};

const INICIAL: Estado = {
  listo: false, nombre: '', reproductor: 'spotify', temas: [], voz: { ritmo: 1, tono: 1 }, hablar: true, avisos: true, hora: 9, minuto: 0, eventos: [], plan: {}, vistoHasta: 0,
};
const LLAVE = 'nimbo:estado';

type Contexto = { estado: Estado; cambiar: (c: Partial<Estado> | ((e: Estado) => Partial<Estado>)) => void };
const Ctx = createContext<Contexto | null>(null);

/** Cambios que obligan a rehacer los avisos programados. */
const AFECTAN: (keyof Estado)[] = ['listo', 'temas', 'voz', 'hablar', 'avisos', 'hora', 'minuto', 'eventos'];

export function ProveedorEstado({ children, alCargar }: { children: ReactNode; alCargar: () => void }) {
  const [estado, setEstado] = useState<Estado | null>(null);
  const espera = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const ultimo = useRef<Estado | null>(null);

  const planificar = useCallback(() => {
    const e = ultimo.current;
    if (!e?.listo) return;
    const plan = calcularPlan(e);
    const siguiente = { ...e, plan };
    ultimo.current = siguiente;
    setEstado(siguiente);
    AsyncStorage.setItem(LLAVE, JSON.stringify(siguiente)).catch(() => {});
    reprogramar(siguiente, plan).catch((err) => console.warn('No se pudieron programar los avisos', err));
  }, []);

  useEffect(() => {
    AsyncStorage.getItem(LLAVE)
      .then((t) => ({ ...INICIAL, ...(t ? JSON.parse(t) : {}) }) as Estado)
      .catch(() => INICIAL)
      .then((e) => {
        ultimo.current = e;
        setEstado(e);
        planificar();
        alCargar();
      });
    // Cada vez que la app vuelve al frente se renuevan los próximos 40 días.
    const s = AppState.addEventListener('change', (a) => a === 'active' && planificar());
    return () => s.remove();
  }, [alCargar, planificar]);

  const cambiar = useCallback<Contexto['cambiar']>((c) => {
    const previo = ultimo.current;
    if (!previo) return;
    const parcial = typeof c === 'function' ? c(previo) : c;
    const nuevo = { ...previo, ...parcial };
    ultimo.current = nuevo;
    setEstado(nuevo);
    AsyncStorage.setItem(LLAVE, JSON.stringify(nuevo)).catch(() => {});
    if (AFECTAN.some((k) => k in parcial)) {
      clearTimeout(espera.current);
      espera.current = setTimeout(planificar, 600);
    }
  }, [planificar]);

  const valor = useMemo(() => (estado ? { estado, cambiar } : null), [estado, cambiar]);
  return valor ? <Ctx.Provider value={valor}>{children}</Ctx.Provider> : null;
}

export function useEstado() {
  const c = useContext(Ctx);
  if (!c) throw new Error('Falta ProveedorEstado');
  return c;
}
