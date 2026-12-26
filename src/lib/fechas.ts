export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const dos = (n: number) => String(n).padStart(2, '0');

export const iso = (d: Date) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
export const deIso = (s: string) => {
  const [a, m, d] = s.split('-').map(Number);
  return new Date(a, m - 1, d);
};
/** Hora de 12 horas: 21:05 → «9:05 p. m.». */
export const hora12 = (h: number) => h % 12 || 12;
export const hora = (h: number, m: number) => `${hora12(h)}:${dos(m)} ${h < 12 ? 'a. m.' : 'p. m.'}`;
export const sumarDias = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, d.getHours(), d.getMinutes());
export const diaLargo = (d: Date) => `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`;
export const mayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Celdas de un mes empezando en lunes; null = hueco. */
export function celdasDelMes(anio: number, mes: number): (Date | null)[] {
  const huecos = (new Date(anio, mes, 1).getDay() + 6) % 7;
  const total = new Date(anio, mes + 1, 0).getDate();
  const celdas: (Date | null)[] = Array(huecos).fill(null);
  for (let d = 1; d <= total; d++) celdas.push(new Date(anio, mes, d));
  while (celdas.length % 7) celdas.push(null);
  return celdas;
}
