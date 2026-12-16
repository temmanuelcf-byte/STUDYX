import { useId, useMemo } from 'react';
import type {
  AxesDiagram,
  ConceptMapDiagram,
  CycleDiagram,
  LayersDiagram,
  SessionDiagram,
  TableDiagram,
  TimelineDiagram,
  VectorPlaneDiagram,
} from '../../../sessions/types';

const PALETTE = {
  violet: '#792EF0',
  violetDeep: '#43129A',
  cyan: '#08B0D1',
  cyanLight: '#32C4E0',
  beige: '#DFCCB2',
  ink: '#15121D',
};

function polar(cx: number, cy: number, rx: number, ry: number, angle: number) {
  return { x: cx + rx * Math.cos(angle), y: cy + ry * Math.sin(angle) };
}

function ConceptMap({ diagram }: { diagram: ConceptMapDiagram }) {
  const arrowId = `sx-arrow-${useId().replace(/:/g, '')}`;
  const positions = useMemo(() => {
    const count = Math.max(1, diagram.nodes.length);
    const map = new Map<string, { x: number; y: number }>();
    diagram.nodes.forEach((node, index) => {
      const angle = -Math.PI / 2 + (index * 2 * Math.PI) / count;
      map.set(node.id, polar(260, 155, 185, 105, angle));
    });
    return map;
  }, [diagram.nodes]);

  return (
    <svg viewBox="0 0 520 310" className="w-full" role="img" aria-label={diagram.alt}>
      <defs>
        <marker id={arrowId} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill={PALETTE.cyan} />
        </marker>
      </defs>
      {diagram.edges.map((edge) => {
        const from = positions.get(edge.from);
        const to = positions.get(edge.to);
        if (!from || !to) return null;
        const midX = (from.x + to.x) / 2;
        const midY = (from.y + to.y) / 2;
        return (
          <g key={`${edge.from}-${edge.to}`}>
            <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke="rgba(8,176,209,0.45)" strokeWidth="1.4" markerEnd={`url(#${arrowId})`} />
            {edge.label && (
              <text x={midX} y={midY - 4} textAnchor="middle" fontSize="9" fill="var(--sx-muted, #5c5868)">
                {edge.label}
              </text>
            )}
          </g>
        );
      })}
      {diagram.nodes.map((node, index) => {
        const point = positions.get(node.id);
        if (!point) return null;
        const isCore = index === 0;
        return (
          <g key={node.id}>
            <circle
              cx={point.x}
              cy={point.y}
              r={isCore ? 31 : 28}
              fill={isCore ? PALETTE.violetDeep : '#fff'}
              stroke={isCore ? PALETTE.violet : PALETTE.cyan}
              strokeWidth="1.7"
            />
            <foreignObject x={point.x - 30} y={point.y - 26} width="60" height="52">
              <div
                // eslint-disable-next-line react/no-unknown-property
                style={{
                  display: 'flex',
                  height: '100%',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center',
                  fontSize: '8.5px',
                  lineHeight: 1.15,
                  fontWeight: 600,
                  color: isCore ? '#fff' : '#43129A',
                  padding: '2px',
                  overflow: 'hidden',
                }}
              >
                {node.label}
              </div>
            </foreignObject>
            {node.detail && (
              <text x={point.x} y={point.y + 41} textAnchor="middle" fontSize="8" fill="var(--sx-muted, #5c5868)">
                {node.detail.length > 30 ? `${node.detail.slice(0, 29)}…` : node.detail}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

function Timeline({ diagram }: { diagram: TimelineDiagram }) {
  return (
    <div className="sx-timeline">
      {diagram.events.map((event) => (
        <div className="sx-timeline-item" key={event.id}>
          <span className="sx-timeline-dot" aria-hidden="true" />
          <div>
            {event.date && <p className="text-[10.5px] font-semibold" style={{ color: 'var(--sx-cyan-600, #08B0D1)' }}>{event.date}</p>}
            <p className="text-[12px] font-semibold" style={{ color: 'var(--sx-ink, #15121D)' }}>{event.label}</p>
            {event.detail && <p className="text-[10.5px] leading-snug sx-muted">{event.detail}</p>}
          </div>
        </div>
      ))}
    </div>
  );
}

function Cycle({ diagram }: { diagram: CycleDiagram }) {
  return (
    <div className="sx-cycle">
      {diagram.steps.map((step) => (
        <div className="sx-cycle-step" key={step.id}>
          <strong style={{ color: 'var(--sx-ink, #15121D)' }}>{step.label}</strong>
          {step.detail && <span className="sx-muted"> — {step.detail}</span>}
        </div>
      ))}
    </div>
  );
}

function Layers({ diagram }: { diagram: LayersDiagram }) {
  return (
    <div>
      {diagram.layers.map((layer, index) => (
        <div className="sx-layer" key={layer.id} style={{ marginLeft: `${Math.min(index, 3) * 6}px` }}>
          <strong>{layer.label}</strong>
          {layer.detail && <span className="sx-muted"> — {layer.detail}</span>}
        </div>
      ))}
    </div>
  );
}

function Table({ diagram }: { diagram: TableDiagram }) {
  return (
    <div className="overflow-x-auto">
      <table className="sx-table">
        <thead>
          <tr>
            {diagram.headers.map((header) => (
              <th key={header} scope="col">{header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {diagram.rows.map((row, rowIndex) => (
            <tr key={`${diagram.id}-row-${rowIndex}`}>
              {row.map((cell, cellIndex) => (
                <td key={`${diagram.id}-cell-${rowIndex}-${cellIndex}`}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AxisFigure({ diagram }: { diagram: AxesDiagram }) {
  const width = 420;
  const height = 250;
  const pad = 28;
  const [xMin, xMax] = diagram.xRange;
  const [yMin, yMax] = diagram.yRange;
  const sx = (x: number) => pad + ((x - xMin) / Math.max(1, xMax - xMin)) * (width - 2 * pad);
  const sy = (y: number) => height - pad - ((y - yMin) / Math.max(1, yMax - yMin)) * (height - 2 * pad);
  const byId = new Map(diagram.points.map((point) => [point.id, point]));
  const zeroX = sx(0);
  const zeroY = sy(0);

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full" role="img" aria-label={diagram.alt}>
      {Array.from({ length: 7 }, (_, index) => {
        const x = pad + (index * (width - 2 * pad)) / 6;
        const y = pad + (index * (height - 2 * pad)) / 6;
        return (
          <g key={`grid-${index}`}>
            <line x1={x} y1={pad} x2={x} y2={height - pad} stroke="rgba(67,18,154,0.09)" />
            <line x1={pad} y1={y} x2={width - pad} y2={y} stroke="rgba(67,18,154,0.09)" />
          </g>
        );
      })}
      <line x1={pad} y1={zeroY} x2={width - pad} y2={zeroY} stroke={PALETTE.ink} strokeWidth="1.2" />
      <line x1={zeroX} y1={pad} x2={zeroX} y2={height - pad} stroke={PALETTE.ink} strokeWidth="1.2" />
      <text x={width - pad} y={zeroY - 5} fontSize="9" textAnchor="end" fill="var(--sx-muted, #5c5868)">{diagram.xLabel}</text>
      <text x={zeroX + 4} y={pad + 8} fontSize="9" fill="var(--sx-muted, #5c5868)">{diagram.yLabel}</text>
      {diagram.segments.map((segment) => {
        const from = byId.get(segment.from);
        const to = byId.get(segment.to);
        if (!from || !to) return null;
        return (
          <g key={segment.id}>
            <line
              x1={sx(from.x)} y1={sy(from.y)} x2={sx(to.x)} y2={sy(to.y)}
              stroke={PALETTE.cyan} strokeWidth="1.7" strokeDasharray={segment.dashed ? '4 3' : undefined}
            />
            {segment.label && (
              <text
                x={(sx(from.x) + sx(to.x)) / 2}
                y={(sy(from.y) + sy(to.y)) / 2 - 5}
                textAnchor="middle" fontSize="8.5" fill="var(--sx-muted, #5c5868)"
              >
                {segment.label}
              </text>
            )}
          </g>
        );
      })}
      {diagram.points.map((point) => (
        <g key={point.id}>
          <circle cx={sx(point.x)} cy={sy(point.y)} r="3.6" fill={PALETTE.violetDeep} stroke="#fff" strokeWidth="1.2" />
          <text x={sx(point.x) + 6} y={sy(point.y) - 5} fontSize="9" fontWeight="600" fill={PALETTE.violetDeep}>{point.label}</text>
        </g>
      ))}
    </svg>
  );
}

function VectorPlane({ diagram }: { diagram: VectorPlaneDiagram }) {
  const width = 420;
  const height = 300;
  const pad = 26;
  const extent = Math.max(...diagram.points.map((point) => Math.max(Math.abs(point.x), Math.abs(point.y))), 5) + 1;
  const sx = (x: number) => width / 2 + (x / extent) * (width / 2 - pad);
  const sy = (y: number) => height / 2 - (y / extent) * (height / 2 - pad);
  const byId = new Map(diagram.points.map((point) => [point.id, point]));
  const arrowId = useId().replace(/:/g, '');

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full" role="img" aria-label={diagram.alt}>
      <defs>
        <marker id={`sx-vector-${arrowId}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill={PALETTE.violet} />
        </marker>
      </defs>
      {Array.from({ length: 2 * extent + 1 }, (_, index) => {
        const value = index - extent;
        return (
          <g key={`vector-grid-${value}`}>
            <line x1={sx(value)} y1={pad} x2={sx(value)} y2={height - pad} stroke="rgba(67,18,154,0.09)" />
            <line x1={pad} y1={sy(value)} x2={width - pad} y2={sy(value)} stroke="rgba(67,18,154,0.09)" />
          </g>
        );
      })}
      <line x1={pad} y1={sy(0)} x2={width - pad} y2={sy(0)} stroke={PALETTE.ink} strokeWidth="1.2" />
      <line x1={sx(0)} y1={pad} x2={sx(0)} y2={height - pad} stroke={PALETTE.ink} strokeWidth="1.2" />
      {diagram.parallelogram && diagram.parallelogram.points.length >= 3 && (
        <polygon
          points={diagram.parallelogram.points.map((id) => {
            const point = byId.get(id);
            return point ? `${sx(point.x)},${sy(point.y)}` : '';
          }).join(' ')}
          fill="rgba(223,204,178,0.32)"
          stroke={PALETTE.beige}
          strokeWidth="1.3"
        />
      )}
      {diagram.vectors.map((vector) => {
        const from = byId.get(vector.from);
        const to = byId.get(vector.to);
        if (!from || !to) return null;
        return (
          <g key={vector.id}>
            <line
              x1={sx(from.x)} y1={sy(from.y)} x2={sx(to.x)} y2={sy(to.y)}
              stroke={vector.color === 'cyan' ? PALETTE.cyan : PALETTE.violet}
              strokeWidth="2.1"
              markerEnd={`url(#sx-vector-${arrowId})`}
            />
            <text
              x={(sx(from.x) + sx(to.x)) / 2 + 5}
              y={(sy(from.y) + sy(to.y)) / 2 - 5}
              fontSize="10" fontWeight="700" fill={PALETTE.violetDeep}
            >
              {vector.label}
            </text>
          </g>
        );
      })}
      {diagram.points.map((point) => (
        <g key={point.id}>
          <circle cx={sx(point.x)} cy={sy(point.y)} r="3.8" fill={PALETTE.cyan} stroke="#fff" strokeWidth="1.2" />
          <text x={sx(point.x) + 6} y={sy(point.y) - 6} fontSize="10" fontWeight="700" fill={PALETTE.ink}>{point.label}</text>
        </g>
      ))}
    </svg>
  );
}

export function SessionDiagram({ diagram }: { diagram: SessionDiagram }) {
  return (
    <figure className="sx-diagram">
      <div className="mb-1 text-[11.5px] font-bold" style={{ color: 'var(--sx-ink, #15121D)' }}>{diagram.title}</div>
      {diagram.kind === 'concept-map' && <ConceptMap diagram={diagram} />}
      {diagram.kind === 'timeline' && <Timeline diagram={diagram} />}
      {diagram.kind === 'cycle' && <Cycle diagram={diagram} />}
      {diagram.kind === 'layers' && <Layers diagram={diagram} />}
      {diagram.kind === 'table' && <Table diagram={diagram} />}
      {diagram.kind === 'axes' && <AxisFigure diagram={diagram} />}
      {diagram.kind === 'vector-plane' && <VectorPlane diagram={diagram} />}
      <figcaption>{diagram.caption}</figcaption>
    </figure>
  );
}
