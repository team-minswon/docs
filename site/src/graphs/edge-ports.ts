import type { PositionedNode } from './layout';
import type { DiagramEdge, PortSide } from './schema';

export type Point = { x: number; y: number };

export interface ResolvedPort {
  handleId: string;
  nodeId: string;
  edgeId: string;
  endpoint: 'source' | 'target';
  side: PortSide;
  offset: number;
  point: Point;
  stub: Point;
}

export interface EdgePortAssignment {
  source: ResolvedPort;
  target: ResolvedPort;
}

type PendingPort = Omit<ResolvedPort, 'offset' | 'point' | 'stub'> & {
  node: PositionedNode;
  remote: PositionedNode;
};

function center(node: PositionedNode): Point {
  return { x: node.position.x + node.width / 2, y: node.position.y + node.height / 2 };
}

function connectionBounds(node: PositionedNode) {
  const awsIcon = node.width === 44 && node.height === 70 && node.role !== 'external' && node.role !== 'person';
  return {
    x: node.position.x,
    y: node.position.y,
    width: node.width,
    height: awsIcon ? 44 : node.height,
  };
}

function preferredSides(node: PositionedNode, remote: PositionedNode): PortSide[] {
  const from = center(node);
  const to = center(remote);
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const horizontal: PortSide = dx >= 0 ? 'right' : 'left';
  const vertical: PortSide = dy >= 0 ? 'bottom' : 'top';
  return Math.abs(dx) >= Math.abs(dy)
    ? [horizontal, vertical, vertical === 'top' ? 'bottom' : 'top', horizontal === 'left' ? 'right' : 'left']
    : [vertical, horizontal, horizontal === 'left' ? 'right' : 'left', vertical === 'top' ? 'bottom' : 'top'];
}

function pointFor(node: PositionedNode, side: PortSide, offset: number): Point {
  const bounds = connectionBounds(node);
  if (side === 'left') return { x: bounds.x, y: bounds.y + bounds.height * offset };
  if (side === 'right') return { x: bounds.x + bounds.width, y: bounds.y + bounds.height * offset };
  if (side === 'top') return { x: bounds.x + bounds.width * offset, y: bounds.y };
  return { x: bounds.x + bounds.width * offset, y: bounds.y + bounds.height };
}

function stubFor(point: Point, side: PortSide, distance: number): Point {
  if (side === 'left') return { x: point.x - distance, y: point.y };
  if (side === 'right') return { x: point.x + distance, y: point.y };
  if (side === 'top') return { x: point.x, y: point.y - distance };
  return { x: point.x, y: point.y + distance };
}

function remoteCoordinate(port: PendingPort) {
  const remote = center(port.remote);
  return port.side === 'left' || port.side === 'right' ? remote.y : remote.x;
}

export function assignEdgePorts(
  nodes: readonly PositionedNode[],
  edges: readonly DiagramEdge[],
  options: {
    stubLength?: number;
    minSpacing?: number;
    sideHints?: ReadonlyMap<string, { source: PortSide; target: PortSide }>;
    fixedOffsets?: ReadonlyMap<string, number>;
  } = {},
): Map<string, EdgePortAssignment> {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const load = new Map<string, number>();
  const pending: PendingPort[] = [];
  const pickSide = (node: PositionedNode, remote: PositionedNode) => {
    const sides = preferredSides(node, remote);
    const bestLoad = Math.min(...sides.map((side) => load.get(`${node.id}:${side}`) ?? 0));
    const side = sides.find((candidate, index) => index < 2 && (load.get(`${node.id}:${candidate}`) ?? 0) <= bestLoad + 1)
      ?? sides.find((candidate) => (load.get(`${node.id}:${candidate}`) ?? 0) === bestLoad)
      ?? sides[0];
    load.set(`${node.id}:${side}`, (load.get(`${node.id}:${side}`) ?? 0) + 1);
    return side;
  };

  for (const edge of edges) {
    const source = byId.get(edge.source);
    const target = byId.get(edge.target);
    if (!source || !target) continue;
    const hint = options.sideHints?.get(edge.id);
    const sourceSide = hint?.source ?? (edge.sourcePort
      ? source.ports?.find((port) => port.id === edge.sourcePort)?.side ?? pickSide(source, target)
      : pickSide(source, target));
    const targetSide = hint?.target ?? (edge.targetPort
      ? target.ports?.find((port) => port.id === edge.targetPort)?.side ?? pickSide(target, source)
      : pickSide(target, source));
    pending.push({ handleId: `${edge.id}:source`, nodeId: source.id, edgeId: edge.id, endpoint: 'source', side: sourceSide, node: source, remote: target });
    pending.push({ handleId: `${edge.id}:target`, nodeId: target.id, edgeId: edge.id, endpoint: 'target', side: targetSide, node: target, remote: source });
  }

  const resolved = new Map<string, ResolvedPort>();
  const groups = new Map<string, PendingPort[]>();
  for (const port of pending) {
    const key = `${port.nodeId}:${port.side}`;
    groups.set(key, [...(groups.get(key) ?? []), port]);
  }
  for (const ports of groups.values()) {
    ports.sort((left, right) => remoteCoordinate(left) - remoteCoordinate(right) || left.edgeId.localeCompare(right.edgeId));
    const bounds = connectionBounds(ports[0].node);
    const sideLength = ports[0].side === 'left' || ports[0].side === 'right' ? bounds.height : bounds.width;
    const minFraction = Math.min(0.3, (options.minSpacing ?? 6) / Math.max(1, sideLength));
    const span = Math.max(minFraction * Math.max(0, ports.length - 1), 0.6);
    const fixed = ports.flatMap((port) => {
      const offset = options.fixedOffsets?.get(`${port.edgeId}:${port.endpoint}`);
      return offset === undefined ? [] : [offset];
    });
    const candidateCount = Math.max(7, ports.length * 3);
    const freeOffsets = Array.from({ length: candidateCount }, (_value, index) => (
      0.2 + 0.6 * index / Math.max(1, candidateCount - 1)
    )).filter((offset) => fixed.every((reserved) => Math.abs(offset - reserved) * sideLength >= (options.minSpacing ?? 6)));
    const freePorts = ports.filter((port) => options.fixedOffsets?.get(`${port.edgeId}:${port.endpoint}`) === undefined);
    const selectedFreeOffsets = freePorts.length <= 1 ? [freeOffsets[Math.floor(freeOffsets.length / 2)] ?? 0.5]
      : freePorts.map((_port, index) => freeOffsets[Math.round(index * (freeOffsets.length - 1) / (freePorts.length - 1))] ?? 0.5);
    let freeIndex = 0;
    ports.forEach((port, index) => {
      const offset = options.fixedOffsets?.get(`${port.edgeId}:${port.endpoint}`)
        ?? selectedFreeOffsets[freeIndex++]
        ?? (ports.length === 1 ? 0.5 : 0.5 - span / 2 + span * index / (ports.length - 1));
      const point = pointFor(port.node, port.side, offset);
      resolved.set(`${port.edgeId}:${port.endpoint}`, {
        handleId: port.handleId,
        nodeId: port.nodeId,
        edgeId: port.edgeId,
        endpoint: port.endpoint,
        side: port.side,
        offset,
        point,
        stub: stubFor(point, port.side, options.stubLength ?? 14),
      });
    });
  }

  return new Map(edges.flatMap((edge) => {
    const source = resolved.get(`${edge.id}:source`);
    const target = resolved.get(`${edge.id}:target`);
    return source && target ? [[edge.id, { source, target }] as const] : [];
  }));
}

export function simplifyOrthogonalPoints(points: readonly Point[]): Point[] {
  const unique = points.filter((point, index) => index === 0 || point.x !== points[index - 1].x || point.y !== points[index - 1].y);
  return unique.filter((point, index) => {
    if (index === 0 || index === unique.length - 1) return true;
    const previous = unique[index - 1];
    const next = unique[index + 1];
    return !((previous.x === point.x && point.x === next.x) || (previous.y === point.y && point.y === next.y));
  });
}

function orthogonalizeEndpointTransitions(points: readonly Point[]): Point[] {
  const repaired: Point[] = [];
  points.forEach((point, index) => {
    const from = repaired.at(-1);
    if (from && from.x !== point.x && from.y !== point.y) {
      const elbow = index >= points.length - 2
        ? { x: point.x, y: from.y }
        : { x: from.x, y: point.y };
      repaired.push(elbow);
    }
    repaired.push(point);
  });
  return simplifyOrthogonalPoints(repaired);
}

function keepRoutedShape(points: readonly Point[]): Point[] {
  const simplified = simplifyOrthogonalPoints(points);
  if (simplified.length !== 2) return simplified;
  const [start, end] = simplified;
  return [start, { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 }, end];
}

export function attachEdgePorts(
  route: readonly Point[],
  assignment: EdgePortAssignment,
): Point[] {
  if (route.length <= 4) {
    const start = assignment.source.point;
    const end = assignment.target.point;
    const sourceHorizontal = assignment.source.side === 'left' || assignment.source.side === 'right';
    const targetHorizontal = assignment.target.side === 'left' || assignment.target.side === 'right';
    if (sourceHorizontal && targetHorizontal) {
      const vertical = route.slice(1).map((point, index) => ({ from: route[index], to: point }))
        .filter(({ from, to }) => from.x === to.x)
        .sort((left, right) => Math.abs(right.to.y - right.from.y) - Math.abs(left.to.y - left.from.y))[0];
      const trunkX = vertical?.from.x ?? (start.x + end.x) / 2;
      return keepRoutedShape([start, { x: trunkX, y: start.y }, { x: trunkX, y: end.y }, end]);
    }
    if (!sourceHorizontal && !targetHorizontal) {
      const horizontal = route.slice(1).map((point, index) => ({ from: route[index], to: point }))
        .filter(({ from, to }) => from.y === to.y)
        .sort((left, right) => Math.abs(right.to.x - right.from.x) - Math.abs(left.to.x - left.from.x))[0];
      const trunkY = horizontal?.from.y ?? (start.y + end.y) / 2;
      return keepRoutedShape([start, { x: start.x, y: trunkY }, { x: end.x, y: trunkY }, end]);
    }
    const elbow = sourceHorizontal ? { x: end.x, y: start.y } : { x: start.x, y: end.y };
    return keepRoutedShape([start, elbow, end]);
  }
  const points = route.length > 2
    ? route.map((point) => ({ ...point }))
    : [assignment.source.point, assignment.source.stub, assignment.target.stub, assignment.target.point];
  points[0] = assignment.source.point;
  points[points.length - 1] = assignment.target.point;
  if (points[1]) {
    if (assignment.source.side === 'left' || assignment.source.side === 'right') points[1].y = assignment.source.point.y;
    else points[1].x = assignment.source.point.x;
  }
  if (points.length > 1) {
    const penultimate = points[points.length - 2];
    if (assignment.target.side === 'left' || assignment.target.side === 'right') penultimate.y = assignment.target.point.y;
    else penultimate.x = assignment.target.point.x;
  }
  return orthogonalizeEndpointTransitions(points);
}

export function directionChanges(points: readonly Point[]): number {
  const simple = simplifyOrthogonalPoints(points);
  const directions = simple.slice(1).map((point, index) => point.x === simple[index].x ? 'vertical' : 'horizontal');
  return directions.slice(1).filter((direction, index) => direction !== directions[index]).length;
}

export function hasUTurn(points: readonly Point[]): boolean {
  const simple = simplifyOrthogonalPoints(points);
  const directions = simple.slice(1).map((point, index) => ({
    axis: point.x === simple[index].x ? 'vertical' : 'horizontal',
    sign: point.x === simple[index].x ? Math.sign(point.y - simple[index].y) : Math.sign(point.x - simple[index].x),
  }));
  return directions.slice(2).some((direction, index) => {
    const twoBack = directions[index];
    return direction.axis === twoBack.axis && direction.sign === -twoBack.sign;
  });
}
