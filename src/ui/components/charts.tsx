import { useState } from 'preact/hooks';

const W = 320, H = 170, PAD = { l: 36, r: 12, t: 30, b: 22 };

function niceRange(min: number, max: number): [number, number] {
  if (min === max) { const d = Math.max(1, Math.abs(min) * 0.1); return [min - d, max + d]; }
  const pad = (max - min) * 0.15;
  return [min - pad, max + pad];
}

interface LineProps {
  points: { x: number; y: number }[];
  invert?: boolean;
  yLabel: string;
  formatY: (v: number) => string;
  formatX: (t: number) => string;
}

/** Une seule série : ligne 2 px, points ≥ 8 px, grille discrète, sélection au toucher. */
export function LineChart({ points, invert = false, yLabel, formatY, formatX }: LineProps) {
  const [sel, setSel] = useState<number>(points.length - 1);
  if (!points.length) return null;
  const xs = points.map((p) => p.x), ys = points.map((p) => p.y);
  const [x0, x1] = xs[0] === xs[xs.length - 1] ? [xs[0] - 1, xs[0] + 1] : [xs[0], xs[xs.length - 1]];
  const [y0, y1] = niceRange(Math.min(...ys), Math.max(...ys));
  const px = (x: number) => PAD.l + ((x - x0) / (x1 - x0)) * (W - PAD.l - PAD.r);
  const py = (y: number) => {
    const t = (y - y0) / (y1 - y0);
    return PAD.t + (invert ? t : 1 - t) * (H - PAD.t - PAD.b);
  };
  const ticks = [y0 + (y1 - y0) * 0.1, (y0 + y1) / 2, y1 - (y1 - y0) * 0.1];
  const coords = points.map((p) => [px(p.x), py(p.y)] as const);
  const line = coords.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const cur = points[Math.min(sel, points.length - 1)];
  const [cx, cy] = coords[Math.min(sel, points.length - 1)];

  return (
    <figure class="chart">
      <figcaption class="chart-readout">
        <strong>{formatY(cur.y)}</strong> <span class="muted small">{formatX(cur.x)}</span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${yLabel} au fil des séances`}>
        {ticks.map((t) => (
          <g key={t}>
            <line class="grid" x1={PAD.l} x2={W - PAD.r} y1={py(t)} y2={py(t)} />
            <text class="axis" x={PAD.l - 6} y={py(t) + 4} text-anchor="end">{formatY(t)}</text>
          </g>
        ))}
        <text class="axis" x={PAD.l} y={H - 4}>{formatX(points[0].x)}</text>
        {points.length > 1 && <text class="axis" x={W - PAD.r} y={H - 4} text-anchor="end">{formatX(points[points.length - 1].x)}</text>}
        <line class="crosshair" x1={cx} x2={cx} y1={PAD.t - 6} y2={H - PAD.b} />
        {points.length > 1 && <path class="line" d={line} />}
        {coords.map(([x, y], i) => (
          <g key={i} onClick={() => setSel(i)}>
            <circle class="hit" cx={x} cy={y} r={16} />
            <circle data-testid="point" class={i === sel ? 'dot on' : 'dot'} cx={x} cy={y} r={i === sel ? 5.5 : 4} />
          </g>
        ))}
      </svg>
    </figure>
  );
}

/** Séances par fenêtre de 7 jours ; la plus récente à droite. */
export function WeekBars({ counts }: { counts: number[] }) {
  const [sel, setSel] = useState<number>(counts.length - 1);
  const h = 90, top = 16, bw = (W - 8) / counts.length;
  const max = Math.max(1, ...counts);
  const label = (i: number) => {
    const k = counts.length - 1 - i;
    return k === 0 ? '7 derniers jours' : `il y a ${k} sem.`;
  };
  return (
    <figure class="chart">
      <figcaption class="chart-readout">
        <strong>{counts[sel]} séance{counts[sel] > 1 ? 's' : ''}</strong> <span class="muted small">{label(sel)}</span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${h + top + 4}`} role="img" aria-label="Séances par semaine">
        <line class="grid" x1={0} x2={W} y1={top + h} y2={top + h} />
        {counts.map((c, i) => {
          const bh = c ? Math.max(4, (c / max) * h) : 0;
          const x = 4 + i * bw + 2, w = bw - 4, y = top + h - bh;
          return (
            <g key={i} onClick={() => setSel(i)}>
              <rect class="hit" x={x - 2} y={top} width={bw} height={h} />
              {bh > 0 && <path class={i === sel ? 'bar on' : 'bar'} d={`M${x},${top + h} V${y + 4} Q${x},${y} ${x + 4},${y} H${x + w - 4} Q${x + w},${y} ${x + w},${y + 4} V${top + h} Z`} />}
            </g>
          );
        })}
      </svg>
    </figure>
  );
}
