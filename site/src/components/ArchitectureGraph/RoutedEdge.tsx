import { BaseEdge, type Edge, type EdgeProps } from '@xyflow/react';

type RoutedEdgeData = {
  points: Array<{ x: number; y: number }>;
  labelPosition?: { x: number; y: number };
};
type RoutedFlowEdge = Edge<RoutedEdgeData, 'routed'>;

function middleOf(points: RoutedEdgeData['points']) {
  const segments = points.slice(1).map((point, index) => ({
    from: points[index], to: point,
    length: Math.hypot(point.x - points[index].x, point.y - points[index].y),
  }));
  const target = segments.reduce((sum, segment) => sum + segment.length, 0) / 2;
  let walked = 0;
  for (const segment of segments) {
    if (walked + segment.length >= target) {
      const ratio = segment.length ? (target - walked) / segment.length : 0;
      return {
        x: segment.from.x + (segment.to.x - segment.from.x) * ratio,
        y: segment.from.y + (segment.to.y - segment.from.y) * ratio,
      };
    }
    walked += segment.length;
  }
  return points.at(-1) ?? { x: 0, y: 0 };
}

export default function RoutedEdge({ data, label, markerEnd, style }: EdgeProps<RoutedFlowEdge>) {
  const points = data?.points ?? [];
  if (points.length < 2) return null;
  const path = points.map((point, index) => `${index ? 'L' : 'M'} ${point.x} ${point.y}`).join(' ');
  const labelPosition = data?.labelPosition ?? middleOf(points);
  return (
    <BaseEdge
      path={path}
      label={label}
      labelX={labelPosition.x}
      labelY={labelPosition.y}
      markerEnd={markerEnd}
      style={style}
    />
  );
}
