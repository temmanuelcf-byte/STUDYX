/** Courbe SVG légère (aucune bibliothèque de graphiques lourde au démarrage). */
export function Sparkline({
  points,
  width = 260,
  height = 56,
  tone = 'var(--primary)',
  showArea = true,
  label,
}: {
  points: number[];
  width?: number;
  height?: number;
  tone?: string;
  showArea?: boolean;
  label?: string;
}) {
  if (points.length < 2) {
    return (
      <div className="flex h-[56px] items-center text-[11.5px] text-ink-3">
        Pas encore assez de points pour tracer une courbe.
      </div>
    );
  }
  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = Math.max(1, max - min);
  const stepX = width / (points.length - 1);
  const coords = points.map((p, i) => {
    const x = i * stepX;
    const y = height - ((p - min) / range) * (height - 6) - 3;
    return [x, y] as const;
  });
  const path = coords.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const area = `${path} L${width},${height} L0,${height} Z`;

  return (
    <svg
      width="100%"
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={label ?? 'Courbe de progression'}
    >
      {showArea && <path d={area} fill={tone} opacity="0.08" />}
      <path d={path} fill="none" stroke={tone} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      {coords.length <= 40 &&
        coords.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i === coords.length - 1 ? 2.6 : 1.4} fill={tone} />
        ))}
    </svg>
  );
}

export function Bars({
  values,
  labels,
  tone = 'var(--primary)',
  height = 80,
}: {
  values: number[];
  labels?: string[];
  tone?: string;
  height?: number;
}) {
  if (!values.length) return <p className="text-[11.5px] text-ink-3">Aucune donnée.</p>;
  const max = Math.max(...values, 1);
  return (
    <div className="flex items-end gap-1" style={{ height }}>
      {values.map((v, i) => (
        <div key={i} className="group flex flex-1 flex-col items-center justify-end gap-1">
          <div
            className="w-full rounded-t-[3px] transition-all"
            style={{ height: `${Math.max(2, (v / max) * (height - 14))}px`, background: tone, opacity: 0.75 }}
            title={`${labels?.[i] ?? i} : ${v}`}
          />
          {labels && <span className="truncate text-[9px] text-ink-3">{labels[i]}</span>}
        </div>
      ))}
    </div>
  );
}
