import type { SceneProps } from './UniverseScene';
import { nodeColor, nodeSize } from './visual';

export default function GraphDiagram({ nodes, edges, points, selected, select, center, distance, showLinks }: SceneProps) {
  const height = distance * 1.08;
  const width = height * 1.22;
  return <svg className="sx-explore-diagram" aria-label="Graphe en deux dimensions" role="group"
    viewBox={`${center[0] - width/2} ${-center[1] - height/2} ${width} ${height}`}>
    <g aria-hidden="true">
      {edges.map(edge => {
        const first = points.get(edge.from);
        const second = points.get(edge.to);
        const active = edge.from === selected || edge.to === selected;
        if (!first || !second || (!showLinks && !active)) return null;
        return <line key={edge.id} x1={first[0]} y1={-first[1]} x2={second[0]} y2={-second[1]}
          stroke={active ? '#32c4e0' : '#74719b'} strokeOpacity={active ? .9 : .4} strokeWidth={active ? .22 : .1} />;
      })}
      {nodes.map(node => {
        const point = points.get(node.id);
        if (!point) return null;
        const active = selected === node.id;
        return <g key={node.id} onClick={() => select(node.id)} className="brain-diagram-node" data-node={node.id}>
          <title>{node.title}</title>
          <circle cx={point[0]} cy={-point[1]} r={nodeSize(node) * (active ? 1.5 : 1)}
            fill={active ? '#32c4e0' : nodeColor(node)} />
          {(active || node.kind === 'subject') && <text x={point[0] + 1.8} y={-point[1] + .55} fontSize={active ? 2.4 : 2}
            fill="#edf3eb" paintOrder="stroke" stroke="#151321" strokeWidth=".55">{node.title}</text>}
        </g>;
      })}
    </g>
  </svg>;
}
