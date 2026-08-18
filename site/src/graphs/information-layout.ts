import { boundsOfPositionedDiagram, type DiagramBounds, type PositionedDiagram, type PositionedEdge, type PositionedNode } from './layout';
import type { InformationTreeIndex } from './information-tree';
import type { NodeRole } from './schema';
import { assignEdgePorts } from './edge-ports';

interface Size { width: number; height: number }
interface LocalNode extends PositionedNode {}

const CHILD_GAP = 16;
const COLUMN_GAP = 28;
const LEVEL_GAP = 52;
const COLUMN_HEIGHT = 900;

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
  let levelX = 0;
  for (const depth of [...levels.keys()].sort((left, right) => left - right)) {
    const columns: Array<{ width: number; height: number; nodes: typeof visibleNodes }> = [];
    const levelNodes = [...(levels.get(depth) ?? [])].sort((left, right) => {
      const leftParent = positions.get(index.parentById.get(left.id) ?? '');
      const rightParent = positions.get(index.parentById.get(right.id) ?? '');
      const leftY = leftParent ? leftParent.position.y + leftParent.height / 2 : 0;
      const rightY = rightParent ? rightParent.position.y + rightParent.height / 2 : 0;
      return leftY - rightY;
    });
    for (const node of levelNodes) {
      const size = informationNodeSize(node.role, node.label);
      let column = columns.at(-1);
      const nextHeight = column ? column.height + CHILD_GAP + size.height : size.height;
      if (!column || (nextHeight > COLUMN_HEIGHT && column.nodes.length)) {
        column = { width: 0, height: 0, nodes: [] };
        columns.push(column);
      }
      column.nodes.push(node);
      column.width = Math.max(column.width, size.width);
      column.height += (column.nodes.length > 1 ? CHILD_GAP : 0) + size.height;
    }

    let columnX = levelX;
    for (const column of columns) {
      let nodeY = -column.height / 2;
      for (const node of column.nodes) {
        const size = informationNodeSize(node.role, node.label);
        positions.set(node.id, { ...node, position: { x: columnX, y: nodeY }, ...size });
        nodeY += size.height + CHILD_GAP;
      }
      columnX += column.width + COLUMN_GAP;
    }
    levelX = columnX - COLUMN_GAP + LEVEL_GAP;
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
  const routed = diagram.edges.map((edge) => {
    const source = nodeById.get(edge.source);
    const target = nodeById.get(edge.target);
    if (!source || !target) return edge;
    const start = { x: source.position.x + source.width, y: source.position.y + source.height / 2 };
    const end = { x: target.position.x, y: target.position.y + target.height / 2 };
    const middleX = start.x + (end.x - start.x) / 2;
    const direct = [start, { x: middleX, y: start.y }, { x: middleX, y: end.y }, end];
    const otherNodes = diagram.nodes.filter((node) => node.id !== edge.source && node.id !== edge.target);
    const blocked = direct.slice(1).some((point, index) => otherNodes.some((node) => segmentHitsNode(direct[index], point, node)));
    if (!blocked) return { ...edge, points: direct };
    const laneY = (start.y + end.y) / 2 < 0 ? topLane : bottomLane;
    return {
      ...edge,
      points: [
        start,
        { x: start.x + 18, y: start.y },
        { x: start.x + 18, y: laneY },
        { x: end.x - 18, y: laneY },
        { x: end.x - 18, y: end.y },
        end,
      ],
    };
  });
  const sideHints = new Map(routed.flatMap((edge) => {
    const source = nodeById.get(edge.source);
    const target = nodeById.get(edge.target);
    if (!source || !target) return [];
    const goesLeft = target.position.x + target.width / 2 < source.position.x + source.width / 2;
    return [[edge.id, {
      source: goesLeft ? 'left' as const : 'right' as const,
      target: goesLeft ? 'right' as const : 'left' as const,
    }] as const];
  }));
  const assignments = assignEdgePorts(diagram.nodes, routed, { sideHints });
  return routed.map((edge) => {
    const assignment = assignments.get(edge.id);
    if (!assignment || !edge.points?.length) return edge;
    const points = edge.points.map((point) => ({ ...point }));
    points[0] = assignment.source.point;
    points[points.length - 1] = assignment.target.point;
    if (points[1]) points[1].y = assignment.source.point.y;
    if (points.length > 1) points[points.length - 2].y = assignment.target.point.y;
    const otherNodes = diagram.nodes.filter((node) => node.id !== edge.source && node.id !== edge.target);
    const shiftedCrossesNode = points.slice(1).some((point, index) => otherNodes.some((node) => (
      segmentHitsNode(points[index], point, node)
    )));
    if (shiftedCrossesNode) {
      const direction = assignment.target.point.x >= assignment.source.point.x ? 1 : -1;
      const laneY = (assignment.source.point.y + assignment.target.point.y) / 2 < 0 ? topLane : bottomLane;
      const detour = [
        assignment.source.point,
        { x: assignment.source.point.x + direction * 18, y: assignment.source.point.y },
        { x: assignment.source.point.x + direction * 18, y: laneY },
        { x: assignment.target.point.x - direction * 18, y: laneY },
        { x: assignment.target.point.x - direction * 18, y: assignment.target.point.y },
        assignment.target.point,
      ];
      return {
        ...edge,
        points: detour,
        sourcePortAssignment: assignment.source,
        targetPortAssignment: assignment.target,
      };
    }
    return {
      ...edge,
      points,
      sourcePortAssignment: assignment.source,
      targetPortAssignment: assignment.target,
    };
  });
}
