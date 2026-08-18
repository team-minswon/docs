import { boundsOfPositionedDiagram, type DiagramBounds, type PositionedDiagram, type PositionedEdge, type PositionedNode } from './layout';
import type { InformationTreeIndex } from './information-tree';
import type { NodeRole } from './schema';
import { assignEdgePorts, type Point } from './edge-ports';

interface Size { width: number; height: number }
interface LocalNode extends PositionedNode {}

const CHILD_GAP = 16;
const COLUMN_GAP = 44;
const LEVEL_GAP = 52;
const COLUMN_HEIGHT = 900;
const ROLE_GAP = 72;
const OWNER_GAP = 34;

export function informationNodeSize(role: NodeRole, label?: string): Size {
  if (label === 'Heymoa') return { width: 190, height: 52 };
  if (role === 'page') return { width: 164, height: 44 };
  if (role === 'component') return { width: 156, height: 36 };
  if (role === 'function') return { width: 144, height: 30 };
  return { width: 156, height: 40 };
}

export function centeredInformationBounds(
  diagram: PositionedDiagram,
  rootId: string,
): DiagramBounds {
  const nodeBounds = boundsOfPositionedDiagram(diagram);
  const edgePoints = diagram.edges.flatMap((edge) => edge.points ?? []);
  const bounds = edgePoints.length ? {
    x: Math.min(nodeBounds.x, ...edgePoints.map(({ x }) => x)),
    y: Math.min(nodeBounds.y, ...edgePoints.map(({ y }) => y)),
    width: 0,
    height: 0,
  } : nodeBounds;
  if (edgePoints.length) {
    const right = Math.max(nodeBounds.x + nodeBounds.width, ...edgePoints.map(({ x }) => x));
    const bottom = Math.max(nodeBounds.y + nodeBounds.height, ...edgePoints.map(({ y }) => y));
    bounds.width = right - bounds.x;
    bounds.height = bottom - bounds.y;
  }
  const root = diagram.nodes.find((node) => node.id === rootId);
  if (!root) return bounds;
  const centerX = root.position.x + root.width / 2;
  const centerY = root.position.y + root.height / 2;
  const verticalRadius = Math.max(centerY - bounds.y, bounds.y + bounds.height - centerY);
  return {
    x: bounds.x,
    y: centerY - verticalRadius,
    width: bounds.width,
    height: verticalRadius * 2,
  };
}

export function layoutInformationTree(
  index: InformationTreeIndex,
  visibleIds: ReadonlySet<string>,
): PositionedDiagram {
  const visibleNodes = index.nodes.filter((node) => visibleIds.has(node.id));
  if (!visibleNodes.length) return { nodes: [], edges: [], groups: [] };

  const depthById = new Map<string, number>();
  const depthOf = (nodeId: string, visiting = new Set<string>()): number => {
    const known = depthById.get(nodeId);
    if (known !== undefined) return known;
    const parentId = index.parentById.get(nodeId);
    if (!parentId || visiting.has(nodeId)) return 0;
    const depth = depthOf(parentId, new Set(visiting).add(nodeId)) + 1;
    depthById.set(nodeId, depth);
    return depth;
  };
  const levels = new Map<number, typeof visibleNodes>();
  for (const node of visibleNodes) {
    const depth = depthOf(node.id);
    levels.set(depth, [...(levels.get(depth) ?? []), node]);
  }

  const positions = new Map<string, LocalNode>();
  const roleOrder: NodeRole[] = ['page', 'component', 'function', 'unknown'];
  let levelX = 0;
  for (const depth of [...levels.keys()].sort((left, right) => left - right)) {
    const levelNodes = levels.get(depth) ?? [];
    const roles = roleOrder.filter((role) => levelNodes.some((node) => node.role === role));
    let roleX = levelX;
    for (const role of roles) {
      const roleNodes = levelNodes.filter((node) => node.role === role).sort((left, right) => {
        const leftParent = positions.get(index.parentById.get(left.id) ?? '');
        const rightParent = positions.get(index.parentById.get(right.id) ?? '');
        const leftY = leftParent ? leftParent.position.y + leftParent.height / 2 : 0;
        const rightY = rightParent ? rightParent.position.y + rightParent.height / 2 : 0;
        return leftY - rightY;
      });
      const ownerGroups = roleNodes.reduce<typeof roleNodes[]>((groups, node) => {
        const parentId = index.parentById.get(node.id) ?? '';
        const last = groups.at(-1);
        if (last && (index.parentById.get(last[0].id) ?? '') === parentId) last.push(node);
        else groups.push([node]);
        return groups;
      }, []);
      const columns: Array<{ width: number; height: number; nodes: typeof roleNodes }> = [];
      for (const siblings of ownerGroups) {
        const groupHeight = siblings.reduce((sum, node) => sum + informationNodeSize(node.role, node.label).height, 0)
          + Math.max(0, siblings.length - 1) * CHILD_GAP;
        let column = columns.at(-1);
        const nextHeight = column ? column.height + OWNER_GAP + groupHeight : groupHeight;
        if (!column || (nextHeight > COLUMN_HEIGHT && column.nodes.length)) {
          column = { width: 0, height: 0, nodes: [] };
          columns.push(column);
        }
        for (const node of siblings) {
          const size = informationNodeSize(node.role, node.label);
          const parentChanged = column.nodes.length > 0
            && index.parentById.get(column.nodes.at(-1)!.id) !== index.parentById.get(node.id);
          column.nodes.push(node);
          column.width = Math.max(column.width, size.width);
          column.height += (parentChanged ? OWNER_GAP : column.nodes.length > 1 ? CHILD_GAP : 0) + size.height;
        }
      }
      for (const column of columns) {
        let nodeY = -column.height / 2;
        let previousParent: string | undefined;
        for (const node of column.nodes) {
          const parentId = index.parentById.get(node.id);
          if (previousParent !== undefined && parentId !== previousParent) nodeY += OWNER_GAP;
          const size = informationNodeSize(node.role, node.label);
          positions.set(node.id, { ...node, position: { x: roleX, y: nodeY }, ...size });
          nodeY += size.height + CHILD_GAP;
          previousParent = parentId;
        }
        roleX += column.width + COLUMN_GAP;
      }
      roleX += ROLE_GAP - COLUMN_GAP;
    }
    levelX = roleX - ROLE_GAP + LEVEL_GAP;
  }

  return {
    nodes: visibleNodes.map((node) => positions.get(node.id)!),
    edges: index.edges.filter((edge) => visibleIds.has(edge.source) && visibleIds.has(edge.target)),
    groups: [],
  };
}

function segmentHitsNode(
  from: { x: number; y: number },
  to: { x: number; y: number },
  node: PositionedNode,
) {
  const left = node.position.x + 3;
  const right = node.position.x + node.width - 3;
  const top = node.position.y + 3;
  const bottom = node.position.y + node.height - 3;
  if (from.x === to.x) return from.x > left && from.x < right && Math.max(from.y, to.y) > top && Math.min(from.y, to.y) < bottom;
  if (from.y === to.y) return from.y > top && from.y < bottom && Math.max(from.x, to.x) > left && Math.min(from.x, to.x) < right;
  return false;
}

export function routeInformationEdges(diagram: PositionedDiagram): PositionedEdge[] {
  const nodeById = new Map(diagram.nodes.map((node) => [node.id, node]));
  const topLane = Math.min(...diagram.nodes.map((node) => node.position.y)) - 28;
  const bottomLane = Math.max(...diagram.nodes.map((node) => node.position.y + node.height)) + 28;
  const sideHints = new Map(diagram.edges.map((edge) => [edge.id, {
    source: 'right' as const,
    target: 'left' as const,
  }]));
  const assignments = assignEdgePorts(diagram.nodes, diagram.edges, { sideHints });
  const routed: PositionedEdge[] = [];
  const segmentOverlap = (from: Point, to: Point, candidate: PositionedEdge) => candidate.points?.slice(1)
    .reduce((total, point, index) => {
      const existingFrom = candidate.points![index];
      if (from.y === to.y && existingFrom.y === point.y && from.y === existingFrom.y) {
        return total + Math.max(0, Math.min(Math.max(from.x, to.x), Math.max(existingFrom.x, point.x))
          - Math.max(Math.min(from.x, to.x), Math.min(existingFrom.x, point.x)));
      }
      if (from.x === to.x && existingFrom.x === point.x && from.x === existingFrom.x) {
        return total + Math.max(0, Math.min(Math.max(from.y, to.y), Math.max(existingFrom.y, point.y))
          - Math.max(Math.min(from.y, to.y), Math.min(existingFrom.y, point.y)));
      }
      return total;
    }, 0) ?? 0;
  const routeScore = (points: Point[], sourceId: string, targetId: string) => {
    const otherNodes = diagram.nodes.filter((node) => node.id !== sourceId && node.id !== targetId);
    const crossings = points.slice(1).reduce((count, point, index) => count + otherNodes
      .filter((node) => segmentHitsNode(points[index], point, node)).length, 0);
    const overlap = points.slice(1).reduce((total, point, index) => total + routed
      .reduce((sum, edge) => sum + segmentOverlap(points[index], point, edge), 0), 0);
    const distance = points.slice(1).reduce((sum, point, index) => (
      sum + Math.abs(point.x - points[index].x) + Math.abs(point.y - points[index].y)
    ), 0);
    return [crossings, overlap, points.length, distance];
  };
  const compare = (left: number[], right: number[]) => {
    for (let index = 0; index < left.length; index += 1) {
      if (left[index] !== right[index]) return left[index] - right[index];
    }
    return 0;
  };

  diagram.edges.forEach((edge, edgeIndex) => {
    const source = nodeById.get(edge.source);
    const target = nodeById.get(edge.target);
    const assignment = assignments.get(edge.id);
    if (!source || !target || !assignment) {
      routed.push(edge);
      return;
    }
    const start = assignment.source.point;
    const end = assignment.target.point;
    const direction = end.x >= start.x ? 1 : -1;
    const low = Math.min(start.x, end.x) + 18;
    const high = Math.max(start.x, end.x) - 18;
    const busXs = new Set<number>([
      start.x + direction * 18,
      end.x - direction * 18,
      (start.x + end.x) / 2,
    ]);
    for (let x = low; x <= high; x += 16) busXs.add(x);
    const localCandidates = [...busXs]
      .filter((x) => direction > 0 ? x > start.x && x < end.x : x < start.x && x > end.x)
      .map((x) => [start, { x, y: start.y }, { x, y: end.y }, end]);
    const laneOffset = 8 * (edgeIndex % 8);
    const detourCandidates = [topLane - laneOffset, bottomLane + laneOffset].map((laneY) => [
      start,
      { x: start.x + direction * 18, y: start.y },
      { x: start.x + direction * 18, y: laneY },
      { x: end.x - direction * 18, y: laneY },
      { x: end.x - direction * 18, y: end.y },
      end,
    ]);
    const points = [...localCandidates, ...detourCandidates]
      .sort((left, right) => compare(
        routeScore(left, edge.source, edge.target),
        routeScore(right, edge.source, edge.target),
      ))[0] ?? [start, end];
    routed.push({
      ...edge,
      points,
      sourcePortAssignment: assignment.source,
      targetPortAssignment: assignment.target,
    });
  });
  return routed;
}
