import { useEffect, useState } from 'react';
import type { Evento } from './estado';

export function useAhora(cada = 1000) {
  const [ahora, setAhora] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setAhora(new Date()), cada);
    return () => clearInterval(t);
  }, [cada]);
  return ahora;
}

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

/** Lo que falta para un evento. La gráfica va de cuando se creó (1) a la fecha límite (0). */
export function restante(ev: Evento, ahora: number) {
  const ms = Math.max(0, ev.fecha - ahora);
  const s = Math.floor(ms / 1000);
  const dias = Math.floor(s / 86400);
  const horas = Math.floor((s % 86400) / 3600);
  const min = Math.floor((s % 3600) / 60);
  const [grande, unidad] = dias ? [dias, dias === 1 ? 'día' : 'días'] : horas ? [horas, horas === 1 ? 'hora' : 'horas'] : [min, min === 1 ? 'minuto' : 'minutos'];
  const pasados = Math.floor((ahora - ev.fecha) / 864e5);
  const corto = ms > 0
    ? (dias ? `Faltan ${plural(dias, 'día', 'días')}` : horas ? `Faltan ${plural(horas, 'hora', 'horas')} y ${min} min` : `Faltan ${plural(min, 'minuto', 'minutos')}`).replace(/^Faltan 1 (día|hora|minuto)$/, 'Falta 1 $1')
    : pasados < 1 ? 'La fecha llegó' : `Terminó hace ${plural(pasados, 'día', 'días')}`;
  return { vencido: ms <= 0, fraccion: ms / Math.max(1, ev.fecha - ev.creado), dias, horas, min, seg: s % 60, grande, unidad, corto };
}
