import { useId, useRef, useState } from "react";

export type Series = {
  name: string;
  color: string;
  data: number[];
  dashed?: boolean;
  width?: number;
  opacity?: number;
  area?: boolean;
  /** exclure de la légende et de l'infobulle */
  quiet?: boolean;
};

function niceStep(raw: number) {
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  const f = raw / pow;
  const nf = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
  return nf * pow;
}

function niceDomain(lo: number, hi: number, count = 5) {
  if (hi === lo) hi = lo + 1;
  const step = niceStep((hi - lo) / count);
  const start = Math.floor(lo / step) * step;
  const end = Math.ceil(hi / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= end + step / 2; v += step) ticks.push(Math.round(v * 1e6) / 1e6);
  return { start, end, ticks };
}

export function LineChart({
  series,
  labels,
  yFormat,
  xTitle,
  height = 300,
  hover = true,
  yMin,
  yMax,
  tooltipTitle,
}: {
  series: Series[];
  labels: (string | number)[];
  yFormat: (n: number) => string;
  xTitle?: string;
  height?: number;
  hover?: boolean;
  yMin?: number;
  yMax?: number;
  tooltipTitle?: (label: string | number) => string;
}) {
  const W = 640;
  const H = height;
  const m = { l: 62, r: 14, t: 14, b: xTitle ? 46 : 32 };
  const iw = W - m.l - m.r;
  const ih = H - m.t - m.b;
  const n = labels.length;
  const all = series.flatMap((s) => s.data);
  const dom = niceDomain(yMin ?? Math.min(0, ...all), yMax ?? Math.max(...all));
  const x = (i: number) => m.l + (n <= 1 ? 0 : (i / (n - 1)) * iw);
  const y = (v: number) => m.t + ih - ((v - dom.start) / (dom.end - dom.start)) * ih;
  const ref = useRef<HTMLDivElement>(null);
  const [idx, setIdx] = useState<number | null>(null);
  const clipId = "clip" + useId().replace(/:/g, "");

  const tickCount = Math.min(n, 7);
  const xTicks = Array.from(new Set(Array.from({ length: tickCount }, (_, k) => Math.round((k * (n - 1)) / Math.max(tickCount - 1, 1)))));

  const onMove = (e: React.PointerEvent) => {
    if (!hover || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const i = Math.round(((px - m.l) / iw) * (n - 1));
    setIdx(Math.max(0, Math.min(n - 1, i)));
  };

  const visible = series.filter((s) => !s.quiet);
  const xPct = idx === null ? 0 : (x(idx) / W) * 100;

  return (
    <div>
      <div
        ref={ref}
        className="relative w-full touch-pan-y select-none"
        onPointerMove={onMove}
        onPointerLeave={() => setIdx(null)}
      >
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img">
          {dom.ticks.map((t) => (
            <g key={t}>
              <line x1={m.l} x2={W - m.r} y1={y(t)} y2={y(t)} stroke="#e2e8f0" strokeWidth={1} />
              <text x={m.l - 8} y={y(t) + 4} textAnchor="end" fontSize={11} fill="#64748b">
                {yFormat(t)}
              </text>
            </g>
          ))}
          {xTicks.map((i) => (
            <text key={i} x={x(i)} y={H - m.b + 16} textAnchor="middle" fontSize={11} fill="#64748b">
              {labels[i]}
            </text>
          ))}
          {xTitle && (
            <text x={m.l + iw / 2} y={H - 6} textAnchor="middle" fontSize={11} fill="#94a3b8">
              {xTitle}
            </text>
          )}
          <defs>
            <clipPath id={clipId}>
              <rect x={m.l} y={m.t} width={iw} height={ih} />
            </clipPath>
          </defs>
          {series.map((s, si) => {
            const d = s.data.map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
            return (
              <g key={si + s.name + s.color} clipPath={`url(#${clipId})`}>
                {s.area && (
                  <path
                    d={`${d} L${x(n - 1)},${y(dom.start)} L${x(0)},${y(dom.start)} Z`}
                    fill={s.color}
                    opacity={0.1}
                  />
                )}
                <path
                  d={d}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={s.width ?? 2.5}
                  strokeDasharray={s.dashed ? "6 5" : undefined}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  opacity={s.opacity ?? 1}
                />
              </g>
            );
          })}
          {idx !== null && (
            <g>
              <line x1={x(idx)} x2={x(idx)} y1={m.t} y2={m.t + ih} stroke="#94a3b8" strokeDasharray="3 3" />
              {visible.map((s) => (
                <circle key={s.name} cx={x(idx)} cy={Math.max(m.t, Math.min(m.t + ih, y(s.data[idx])))} r={4.5} fill="white" stroke={s.color} strokeWidth={2.5} />
              ))}
            </g>
          )}
        </svg>
        {idx !== null && (
          <div
            className="pointer-events-none absolute top-2 z-10 min-w-36 rounded-lg border border-slate-200 bg-white/95 p-2.5 text-xs shadow-lg backdrop-blur"
            style={{
              left: `${xPct}%`,
              transform: xPct > 55 ? "translateX(calc(-100% - 10px))" : "translateX(10px)",
            }}
          >
            <p className="mb-1 font-semibold text-slate-800">
              {tooltipTitle ? tooltipTitle(labels[idx]) : labels[idx]}
            </p>
            {visible.map((s) => (
              <p key={s.name} className="flex items-center justify-between gap-3 text-slate-600">
                <span className="flex items-center gap-1.5">
                  <span className="inline-block h-2 w-2 rounded-full" style={{ background: s.color }} />
                  {s.name}
                </span>
                <span className="font-semibold tabular-nums text-slate-900">{yFormat(s.data[idx])}</span>
              </p>
            ))}
          </div>
        )}
      </div>
      {visible.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
          {visible.map((s) => (
            <li key={s.name} className="flex items-center gap-1.5">
              <span
                className="inline-block h-0.5 w-5 rounded"
                style={{
                  background: s.dashed
                    ? `repeating-linear-gradient(90deg, ${s.color} 0 4px, transparent 4px 7px)`
                    : s.color,
                  height: 3,
                }}
              />
              {s.name}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ColumnChart({
  items,
  format,
  height = 260,
  labelEvery = 1,
}: {
  items: { label: string; value: number; color: string }[];
  format: (n: number) => string;
  height?: number;
  labelEvery?: number;
}) {
  const W = 640;
  const H = height;
  const m = { l: 44, r: 8, t: 16, b: 28 };
  const iw = W - m.l - m.r;
  const ih = H - m.t - m.b;
  const dom = niceDomain(0, Math.max(...items.map((i) => i.value)));
  const bw = iw / items.length;
  const [hov, setHov] = useState<number | null>(null);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img">
      {dom.ticks.map((t) => {
        const yy = m.t + ih - (t / dom.end) * ih;
        return (
          <g key={t}>
            <line x1={m.l} x2={W - m.r} y1={yy} y2={yy} stroke="#e2e8f0" />
            <text x={m.l - 6} y={yy + 4} textAnchor="end" fontSize={11} fill="#64748b">
              {format(t)}
            </text>
          </g>
        );
      })}
      {items.map((it, i) => {
        const h = (it.value / dom.end) * ih;
        const xx = m.l + i * bw + bw * 0.14;
        return (
          <g key={it.label} onPointerEnter={() => setHov(i)} onPointerLeave={() => setHov(null)}>
            <rect x={m.l + i * bw} y={m.t} width={bw} height={ih} fill="transparent" />
            <rect
              x={xx}
              y={m.t + ih - h}
              width={bw * 0.72}
              height={Math.max(h, 1)}
              rx={3}
              fill={it.color}
              opacity={hov === null || hov === i ? 1 : 0.55}
            />
            {i % labelEvery === 0 && (
              <text x={m.l + i * bw + bw / 2} y={H - 9} textAnchor="middle" fontSize={10.5} fill="#64748b">
                {it.label}
              </text>
            )}
            {hov === i && (
              <text
                x={m.l + i * bw + bw / 2}
                y={m.t + ih - h - 6}
                textAnchor="middle"
                fontSize={12}
                fontWeight={700}
                fill="#0f172a"
              >
                {format(it.value)}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export function HBar({
  label,
  value,
  max,
  color,
  display,
  sub,
}: {
  label: string;
  value: number;
  max: number;
  color: string;
  display: string;
  sub?: string;
}) {
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium text-slate-700">{label}</span>
        <span className="font-bold tabular-nums text-slate-900">{display}</span>
      </div>
      <div className="h-3 overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${Math.max(1, Math.min(100, (value / max) * 100))}%`, background: color }}
        />
      </div>
      {sub && <p className="mt-0.5 text-xs text-slate-500">{sub}</p>}
    </div>
  );
}

export function Donut({
  parts,
  center,
  size = 190,
}: {
  parts: { label: string; value: number; color: string }[];
  center?: { top: string; bottom?: string };
  size?: number;
}) {
  const total = parts.reduce((s, p) => s + Math.max(p.value, 0), 0) || 1;
  const r = 70;
  const c = 2 * Math.PI * r;
  let acc = 0;
  return (
    <svg viewBox="0 0 200 200" width={size} height={size} role="img" className="shrink-0">
      <circle cx={100} cy={100} r={r} fill="none" stroke="#f1f5f9" strokeWidth={26} />
      {parts.map((p) => {
        const len = (Math.max(p.value, 0) / total) * c;
        const el = (
          <circle
            key={p.label}
            cx={100}
            cy={100}
            r={r}
            fill="none"
            stroke={p.color}
            strokeWidth={26}
            strokeDasharray={`${len} ${c - len}`}
            strokeDashoffset={-acc}
            transform="rotate(-90 100 100)"
            style={{ transition: "all .4s" }}
          />
        );
        acc += len;
        return el;
      })}
      {center && (
        <>
          <text x={100} y={center.bottom ? 98 : 106} textAnchor="middle" fontSize={22} fontWeight={800} fill="#0f172a">
            {center.top}
          </text>
          {center.bottom && (
            <text x={100} y={118} textAnchor="middle" fontSize={11} fill="#64748b">
              {center.bottom}
            </text>
          )}
        </>
      )}
    </svg>
  );
}
