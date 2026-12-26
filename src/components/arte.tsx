import type { ReactElement } from 'react';
import Svg, { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';
import { C, type TemaId } from '@/lib/tema';

const K = C.tinta;
const P = C.papel;

const DIBUJOS: Record<TemaId, ReactElement> = {
  musica: (
    <G>
      <Circle cx={56} cy={64} r={50} fill={K} />
      <Circle cx={56} cy={64} r={40} fill="none" stroke="#45424C" strokeWidth={1.5} />
      <Circle cx={56} cy={64} r={31} fill="none" stroke="#45424C" strokeWidth={1.5} />
      <Circle cx={56} cy={64} r={19} fill={C.sol} />
      <Circle cx={56} cy={64} r={4} fill={K} />
      <Path d="M106 14v44l-24 26" fill="none" stroke={P} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx={106} cy={14} r={9} fill={P} />
    </G>
  ),
  peliculas: (
    <G>
      <Rect x={10} y={48} width={100} height={64} rx={10} fill={K} />
      <G transform="rotate(-13 12 44)">
        <Rect x={10} y={24} width={100} height={20} rx={6} fill={P} />
        <Path d="M24 24h14l-10 20H14zM52 24h14l-10 20H42zM80 24h14l-10 20H70z" fill={K} />
      </G>
      <Path d="M50 66v28l24-14z" fill={C.sol} stroke={C.sol} strokeWidth={5} strokeLinejoin="round" />
    </G>
  ),
  series: (
    <G>
      <Path d="M40 8l20 24L84 10" fill="none" stroke={K} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
      <Rect x={8} y={30} width={104} height={76} rx={20} fill={K} />
      <Rect x={18} y={40} width={66} height={56} rx={13} fill={C.rosa} />
      <Circle cx={39} cy={62} r={4.5} fill={K} /><Circle cx={63} cy={62} r={4.5} fill={K} />
      <Path d="M40 74q11 11 22 0" fill="none" stroke={K} strokeWidth={5} strokeLinecap="round" />
      <Circle cx={98} cy={54} r={6} fill={C.sol} /><Circle cx={98} cy={74} r={6} fill={P} />
    </G>
  ),
  deportes: (
    <G>
      <Circle cx={60} cy={60} r={51} fill={C.rojo} />
      <Path d="M60 9v102M9 60h102" stroke={K} strokeWidth={5} />
      <Path d="M24 24q30 36 0 72M96 24q-30 36 0 72" fill="none" stroke={K} strokeWidth={5} />
      <Circle cx={60} cy={60} r={51} fill="none" stroke={K} strokeWidth={5} />
    </G>
  ),
  videojuegos: (
    <G>
      <Path d="M34 34h52c18 0 26 16 28 38 1.5 18-6 26-15 26-10 0-13-14-23-14H44c-10 0-13 14-23 14-9 0-16.5-8-15-26 2-22 10-38 28-38z" fill={K} />
      <Path d="M38 48v20M28 58h20" stroke={P} strokeWidth={8} strokeLinecap="round" />
      <Circle cx={82} cy={50} r={6} fill={C.sol} /><Circle cx={94} cy={62} r={6} fill={C.rojo} />
      <Path d="M60 34V16q0-6 8-6h14" fill="none" stroke={K} strokeWidth={5} strokeLinecap="round" />
    </G>
  ),
  historia: (
    <G>
      <Path d="M60 8l52 30H8z" fill={C.sol} stroke={C.sol} strokeWidth={5} strokeLinejoin="round" />
      <Circle cx={60} cy={27} r={6} fill={K} />
      <Rect x={18} y={46} width={16} height={48} rx={4} fill={C.lima} /><Rect x={52} y={46} width={16} height={48} rx={4} fill={C.lima} /><Rect x={86} y={46} width={16} height={48} rx={4} fill={C.lima} />
      <Rect x={8} y={98} width={104} height={14} rx={5} fill={K} />
    </G>
  ),
};

export const Arte = ({ tema, s = 120 }: { tema: TemaId; s?: number }) => (
  <Svg width={s} height={s} viewBox="0 0 120 120">{DIBUJOS[tema]}</Svg>
);

/** Nimbo: una nube con su aureola. */
export const Nimbo = ({ s = 200 }: { s?: number }) => (
  <Svg width={s} height={s * 0.86} viewBox="0 0 200 172">
    <Ellipse cx={104} cy={24} rx={46} ry={14} fill="none" stroke={C.sol} strokeWidth={11} />
    <G fill={C.papel}>
      <Circle cx={54} cy={112} r={42} /><Circle cx={104} cy={86} r={50} /><Circle cx={152} cy={116} r={38} /><Rect x={54} y={104} width={98} height={50} />
    </G>
    <Circle cx={88} cy={98} r={6.5} fill={K} /><Circle cx={124} cy={98} r={6.5} fill={K} />
    <Path d="M94 114q12 15 24 0z" fill={K} stroke={K} strokeWidth={4} strokeLinejoin="round" />
    <Circle cx={74} cy={112} r={7} fill={C.rosa} /><Circle cx={138} cy={112} r={7} fill={C.rosa} />
  </Svg>
);

/** Círculo rayado: marca los huecos del calendario. */
export function Rayado({ s, color = C.linea }: { s: number; color?: string }) {
  const r = s / 2;
  const lineas = [];
  for (let k = -r + 4; k < r; k += 6) {
    const h = Math.sqrt(r * r - k * k);
    const n = Math.SQRT1_2;
    lineas.push(<Line key={k} x1={r + (k + h) * n} y1={r + (k - h) * n} x2={r + (k - h) * n} y2={r + (k + h) * n} stroke={color} strokeWidth={1.6} />);
  }
  return <Svg width={s} height={s}>{lineas}</Svg>;
}

/** Gráfica circular de cuenta atrás: sólido = lo que queda, rayado = lo que ya pasó. */
export function Anillo({ s, grosor, resta, color = K }: { s: number; grosor: number; resta: number; color?: string }) {
  const r = (s - grosor) / 2;
  const c = s / 2;
  const f = Math.min(1, Math.max(0, resta));
  const punto = (g: number, radio: number) => {
    const a = ((g - 90) * Math.PI) / 180;
    return [c + radio * Math.cos(a), c + radio * Math.sin(a)];
  };
  // El tramo restante termina arriba (360°) y se va consumiendo desde el inicio, como un reloj.
  const gastado = (1 - f) * 360;
  const paso = s > 120 ? 4 : 12;
  const rayas = [];
  for (let g = 0; g < gastado; g += paso) {
    const [x1, y1] = punto(g, r - grosor / 2);
    const [x2, y2] = punto(g + paso * 1.6, r + grosor / 2);
    rayas.push(<Line key={g} x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={s > 120 ? 1.8 : 1.3} />);
  }
  const [ix, iy] = punto(gastado, r);
  const [fx, fy] = punto(359.99, r);
  return (
    <Svg width={s} height={s}>
      {rayas}
      {f >= 0.999 ? <Circle cx={c} cy={c} r={r} fill="none" stroke={color} strokeWidth={grosor} />
        : f > 0.002 && <Path d={`M${ix} ${iy}A${r} ${r} 0 ${f > 0.5 ? 1 : 0} 1 ${fx} ${fy}`} fill="none" stroke={color} strokeWidth={grosor} strokeLinecap="round" />}
    </Svg>
  );
}
