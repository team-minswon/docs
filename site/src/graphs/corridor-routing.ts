import type { PositionedEdge } from './layout';
import type { DiagramEdge } from './schema';

export type Point = { x: number; y: number };
export type RouteObstacle = { id: string; position: Point; width: number; height: number };
export type RoutedCandidate = { points: Point[]; nodeCrossings: number; labelCrossings: number; length: number; bendPriority?: boolean };

type Segment = { from: Point; to: Point };
type SegmentReference = { edgeIndex: number; segmentIndex: number; segment: Segment };

function segments(points: readonly Point[]): Segment[] {
  return points.slice(1).map((to, index) => ({ from: points[index], to }));
}

function segmentLength({ from, to }: Segment) {
  return Math.abs(to.x - from.x) + Math.abs(to.y - from.y);
}

function isHorizontal(segment: Segment) {
  return segment.from.y === segment.to.y;
}

function isOrthogonalRoute(edge: PositionedEdge) {
  return segments(edge.points ?? []).every((segment) => (
    segment.from.x === segment.to.x || segment.from.y === segment.to.y
  ));
}

function overlaps(a: Segment, b: Segment) {
  if (isHorizontal(a) !== isHorizontal(b)) return 0;
  const [aStart, aEnd] = isHorizontal(a)
    ? [Math.min(a.from.x, a.to.x), Math.max(a.from.x, a.to.x)]
    : [Math.min(a.from.y, a.to.y), Math.max(a.from.y, a.to.y)];
  const [bStart, bEnd] = isHorizontal(b)
    ? [Math.min(b.from.x, b.to.x), Math.max(b.from.x, b.to.x)]
    : [Math.min(b.from.y, b.to.y), Math.max(b.from.y, b.to.y)];
  return Math.max(0, Math.min(aEnd, bEnd) - Math.max(aStart, bStart));
}

function perpendicularCrossings(points: readonly Point[], routed: readonly PositionedEdge[]) {
  return segments(points).reduce((count, candidate) => count + routed.reduce((crossings, edge) => (
    crossings + segments(edge.points ?? []).filter((existing) => {
      if (isHorizontal(candidate) === isHorizontal(existing)) return false;
      const horizontal = isHorizontal(candidate) ? candidate : existing;
      const vertical = isHorizontal(candidate) ? existing : candidate;
      return vertical.from.x > Math.min(horizontal.from.x, horizontal.to.x)
        && vertical.from.x < Math.max(horizontal.from.x, horizontal.to.x)
        && horizontal.from.y > Math.min(vertical.from.y, vertical.to.y)
        && horizontal.from.y < Math.max(vertical.from.y, vertical.to.y);
    }).length
  ), 0), 0);
}

function routeScore(candidate: RoutedCandidate, routed: readonly PositionedEdge[]) {
  const candidateSegments = segments(candidate.points);
  const existingSegments = routed.flatMap((edge) => segments(edge.points ?? []));
  const coincidentSegments = candidateSegments.reduce((count, segment) => count + existingSegments.filter((existing) => (
    isHorizontal(segment) === isHorizontal(existing)
      && (isHorizontal(segment) ? segment.from.y === existing.from.y : segment.from.x === existing.from.x)
      && overlaps(segment, existing) > 0
  )).length, 0);
  const parallelSegments = candidateSegments.reduce((count, segment) => count + existingSegments.filter((existing) => (
    isHorizontal(segment) === isHorizontal(existing)
      && Math.abs((isHorizontal(segment) ? segment.from.y : segment.from.x)
        - (isHorizontal(existing) ? existing.from.y : existing.from.x)) <= 14
      && overlaps(segment, existing) >= 48
  )).length, 0);
  return [
    candidate.nodeCrossings,
    candidate.labelCrossings,
    maxBends({ id: '', source: '', target: '', points: candidate.points }),
    perpendicularCrossings(candidate.points, routed),
    coincidentSegments,
    -parallelSegments,
    candidate.length,
  ];
}

function compareScore(left: readonly number[], right: readonly number[]) {
  for (let index = 0; index < left.length; index += 1) {
    if (left[index] !== right[index]) return left[index] - right[index];
  }
  return 0;
}

function labelPosition(points: readonly Point[]) {
  const longest = segments(points).sort((left, right) => segmentLength(right) - segmentLength(left))[0];
  return longest ? {
    x: (longest.from.x + longest.to.x) / 2,
    y: (longest.from.y + longest.to.y) / 2,
  } : undefined;
}

function sharesSegment(left: Segment, right: Segment) {
  if (isHorizontal(left) !== isHorizontal(right)) return false;
  const offset = isHorizontal(left)
    ? Math.abs(left.from.y - right.from.y)
    : Math.abs(left.from.x - right.from.x);
  return offset <= 14 && overlaps(left, right) >= 20;
}

function corridorCoordinate(segment: Segment) {
  return isHorizontal(segment) ? segment.from.y : segment.from.x;
}

function corridorClusters(edges: readonly PositionedEdge[]): SegmentReference[][] {
  const references = edges.flatMap((edge, edgeIndex) => {
    const edgeSegments = segments(edge.points ?? []);
    return edgeSegments.flatMap((segment, segmentIndex) => (
      edgeSegments.length > 3 && (segmentIndex === 0 || segmentIndex === edgeSegments.length - 1)
        ? []
        : [{ edgeIndex, segmentIndex, segment }]
    ));
  });
  const pending = new Set(references.map((_reference, index) => index));
  const clusters: SegmentReference[][] = [];
  while (pending.size) {
    const first = pending.values().next().value!;
    const cluster = [references[first]];
    pending.delete(first);
    for (let cursor = 0; cursor < cluster.length; cursor += 1) {
      for (const candidate of [...pending]) {
        if (sharesSegment(cluster[cursor].segment, references[candidate].segment)) {
          cluster.push(references[candidate]);
          pending.delete(candidate);
        }
      }
    }
    if (cluster.length > 1) clusters.push(cluster);
  }
  return clusters;
}

function shiftSegments(edge: PositionedEdge, offsets: ReadonlyMap<number, number>): PositionedEdge {
  if (!edge.points || !offsets.size) return edge;
  const original = edge.points;
  const adjusted = original.map((point) => ({ ...point }));
  const originalSegments = segments(original);
  for (const [segmentIndex, offset] of offsets) {
    if (!offset) continue;
    const segment = originalSegments[segmentIndex];
    if (!segment) continue;
    if (isHorizontal(segment)) {
      if (segmentIndex > 0) adjusted[segmentIndex].y = original[segmentIndex].y + offset;
      if (segmentIndex + 1 < original.length - 1) adjusted[segmentIndex + 1].y = original[segmentIndex + 1].y + offset;
    } else {
      if (segmentIndex > 0) adjusted[segmentIndex].x = original[segmentIndex].x + offset;
      if (segmentIndex + 1 < original.length - 1) adjusted[segmentIndex + 1].x = original[segmentIndex + 1].x + offset;
    }
  }
  const points: Point[] = [];
  const push = (point: Point) => {
    const previous = points.at(-1);
    if (!previous || previous.x !== point.x || previous.y !== point.y) points.push(point);
  };
  originalSegments.forEach((segment, segmentIndex) => {
    const offset = offsets.get(segmentIndex) ?? 0;
    const start = segmentIndex === 0 ? original[0] : adjusted[segmentIndex];
    const end = segmentIndex === originalSegments.length - 1 ? original.at(-1)! : adjusted[segmentIndex + 1];
    if (!offset) {
      push(start);
      push(end);
      return;
    }
    const horizontal = isHorizontal(segment);
    const direction = horizontal ? Math.sign(segment.to.x - segment.from.x) : Math.sign(segment.to.y - segment.from.y);
    const stub = Math.min(10, segmentLength(segment) / 3);
    const along = (point: Point, distance: number) => horizontal
      ? { x: point.x + distance, y: point.y }
      : { x: point.x, y: point.y + distance };
    const shifted = (point: Point) => horizontal
      ? { x: point.x, y: point.y + offset }
      : { x: point.x + offset, y: point.y };
    if (segmentIndex === 0 && segmentIndex === originalSegments.length - 1) {
      push(start);
      push(along(start, direction * stub));
      push(shifted(along(start, direction * stub)));
      push(shifted(along(end, -direction * stub)));
      push(along(end, -direction * stub));
      push(end);
    } else if (segmentIndex === 0) {
      push(start);
      push(along(start, direction * stub));
      push(shifted(along(start, direction * stub)));
      push(end);
    } else if (segmentIndex === originalSegments.length - 1) {
      push(start);
      push(shifted(along(end, -direction * stub)));
      push(along(end, -direction * stub));
      push(end);
    } else {
      push(start);
      push(end);
    }
  });
  return { ...edge, points, labelPosition: edge.labelPosition ?? labelPosition(points) };
}

function crossesObstacle(edge: PositionedEdge, obstacle: RouteObstacle) {
  return segments(edge.points ?? []).some(({ from, to }) => {
    const left = obstacle.position.x;
    const right = obstacle.position.x + obstacle.width;
    const top = obstacle.position.y;
    const bottom = obstacle.position.y + obstacle.height;
    if (from.x === to.x) return from.x > left && from.x < right
      && Math.max(from.y, to.y) > top && Math.min(from.y, to.y) < bottom;
    return from.y > top && from.y < bottom
      && Math.max(from.x, to.x) > left && Math.min(from.x, to.x) < right;
  });
}

function coincidentSegmentCount(edge: PositionedEdge, others: readonly PositionedEdge[], minimumOverlap = 20) {
  return segments(edge.points ?? []).reduce((count, segment) => count + others.reduce((sum, other) => (
    sum + segments(other.points ?? []).filter((candidate) => (
      isHorizontal(segment) === isHorizontal(candidate)
        && (isHorizontal(segment) ? segment.from.y === candidate.from.y : segment.from.x === candidate.from.x)
        && overlaps(segment, candidate) >= minimumOverlap
    )).length
  ), 0), 0);
}

export function maxBends(edge: PositionedEdge): number {
  const directions = segments(edge.points ?? []).filter((segment) => segmentLength(segment) > 0)
    .map((segment) => isHorizontal(segment) ? 'horizontal' : 'vertical');
  return directions.slice(1).filter((direction, index) => direction !== directions[index]).length;
}

export function countCoincidentSegments(edges: readonly PositionedEdge[]): number {
  return edges.flatMap((edge, index) => edges.slice(index + 1).flatMap((other) => (
    segments(edge.points ?? []).flatMap((segment) => segments(other.points ?? []).filter((candidate) => (
      isHorizontal(segment) === isHorizontal(candidate)
        && (isHorizontal(segment) ? segment.from.y === candidate.from.y : segment.from.x === candidate.from.x)
        && overlaps(segment, candidate) >= 48
    )))
  ))).length;
}

export function parallelizeExistingRoutes(
  edges: readonly PositionedEdge[],
  obstacles: readonly RouteObstacle[],
  trackGap = 8,
): PositionedEdge[] {
  const routes: PositionedEdge[] = edges.map((edge) => ({ ...edge, points: edge.points?.map((point) => ({ ...point })) }));
  const offsets = new Map<number, Map<number, number>>();
  for (const cluster of corridorClusters(routes)) {
    const center = cluster.reduce((sum, reference) => sum + corridorCoordinate(reference.segment), 0) / cluster.length;
    cluster.forEach((reference, trackIndex) => {
      const edgeOffsets = offsets.get(reference.edgeIndex) ?? new Map<number, number>();
      edgeOffsets.set(reference.segmentIndex, center + (trackIndex - (cluster.length - 1) / 2) * trackGap
        - corridorCoordinate(reference.segment));
      offsets.set(reference.edgeIndex, edgeOffsets);
    });
  }
  for (const [edgeIndex, edgeOffsets] of offsets) {
    const shifted = shiftSegments(routes[edgeIndex], edgeOffsets);
    if (!isOrthogonalRoute(shifted)) continue;
    if (routes[edgeIndex].overviewVisibility && maxBends(routes[edgeIndex]) <= 3 && maxBends(shifted) > 3) continue;
    if (!obstacles.some((obstacle) => crossesObstacle(shifted, obstacle))) routes[edgeIndex] = shifted;
  }
  return separateCoincidentRoutes(routes, obstacles);
}

export function separateCoincidentRoutes(
  edges: readonly PositionedEdge[],
  obstacles: readonly RouteObstacle[],
): PositionedEdge[] {
  const routes: PositionedEdge[] = edges.map((edge) => ({ ...edge, points: edge.points?.map((point) => ({ ...point })) }));
  for (let edgeIndex = 0; edgeIndex < routes.length; edgeIndex += 1) {
    const previous = routes.slice(0, edgeIndex);
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const current = routes[edgeIndex];
      if ((current.points?.length ?? 0) <= 3) break;
      const currentCount = coincidentSegmentCount(current, previous);
      if (!currentCount) break;
      const references = segments(current.points ?? []).map((segment, segmentIndex) => ({ segment, segmentIndex }));
      const overlapping = references.find(({ segment }) => previous.some((other) => segments(other.points ?? []).some((candidate) => (
        isHorizontal(segment) === isHorizontal(candidate)
          && (isHorizontal(segment) ? segment.from.y === candidate.from.y : segment.from.x === candidate.from.x)
          && overlaps(segment, candidate) >= 20
      ))));
      if (!overlapping) break;
      const candidates = [4, -4, 8, -8, 12, -12, 16, -16, 20, -20, 24, -24]
        .map((offset) => shiftSegments(current, new Map([[overlapping.segmentIndex, offset]])))
        .filter((candidate) => isOrthogonalRoute(candidate)
          && maxBends(candidate) <= Math.max(4, maxBends(current))
          && !obstacles.some((obstacle) => crossesObstacle(candidate, obstacle)))
        .map((candidate) => ({ candidate, count: coincidentSegmentCount(candidate, previous) }))
        .filter(({ count }) => count < currentCount)
        .sort((left, right) => left.count - right.count || maxBends(left.candidate) - maxBends(right.candidate));
      if (!candidates.length) break;
      routes[edgeIndex] = candidates[0].candidate;
    }
  }
  return routes;
}

export function selectParallelRoutes(
  edges: readonly DiagramEdge[],
  candidatesFor: (edge: DiagramEdge) => readonly RoutedCandidate[],
  trackGap = 8,
  obstacles: readonly RouteObstacle[] = [],
): PositionedEdge[] {
  const ordered = [...edges].sort((left, right) => {
    const visibility = (left.overviewVisibility === 'primary' ? 0 : 1) - (right.overviewVisibility === 'primary' ? 0 : 1);
    if (visibility) return visibility;
    const leftPoints = candidatesFor(left)[0]?.points;
    const rightPoints = candidatesFor(right)[0]?.points;
    const sourceY = (leftPoints?.[0]?.y ?? 0) - (rightPoints?.[0]?.y ?? 0);
    if (sourceY) return sourceY;
    const targetY = (leftPoints?.at(-1)?.y ?? 0) - (rightPoints?.at(-1)?.y ?? 0);
    return targetY || left.id.localeCompare(right.id);
  });
  const routed: PositionedEdge[] = [];
  for (const edge of ordered) {
    const candidate = [...candidatesFor(edge)].sort((left, right) => (
      compareScore(routeScore(left, routed), routeScore(right, routed))
    ))[0];
    if (candidate) routed.push({ ...edge, points: candidate.points.map((point) => ({ ...point })), labelPosition: labelPosition(candidate.points) });
    else routed.push({ ...edge });
  }
  return parallelizeExistingRoutes(routed, obstacles, trackGap);
}
