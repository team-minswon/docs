import { boundsOfPositionedDiagram, type DiagramBounds, type PositionedDiagram, type PositionedEdge, type PositionedNode } from './layout';
import type { InformationTreeIndex } from './information-tree';
import type { NodeRole } from './schema';
import { assignEdgePorts, type Point } from './edge-ports';

interface Size { width: number; height: number }
interface LocalNode extends PositionedNode {}

const CHILD_GAP = 14;
const LEVEL_GAP = 64;
const BRANCH_GAP = 40;
const TRUNK_GAP = 22;

export function informationNodeSize(role: NodeRole, label?: string): Size {
  if (label === 'Heymoa') return { width: 190, height: 52 };
  if (role === 'page') return { width: 164, height: 44 };
  if (role === 'component') return { width: 156, height: 36 };
  if (role === 'function') return { width: 144, height: 30 };
  return { width: 156, height: 40 };
}

/** 노드와 엣지 꺾임점을 모두 감싸는 범위. 루트가 맨 위에 있으므로 따로 중심을 맞추지 않는다. */
export function informationBounds(diagram: PositionedDiagram): DiagramBounds {
  const nodeBounds = boundsOfPositionedDiagram(diagram);
  const edgePoints = diagram.edges.flatMap((edge) => edge.points ?? []);
  if (!edgePoints.length) return nodeBounds;
  const x = Math.min(nodeBounds.x, ...edgePoints.map((point) => point.x));
  const y = Math.min(nodeBounds.y, ...edgePoints.map((point) => point.y));
  const right = Math.max(nodeBounds.x + nodeBounds.width, ...edgePoints.map((point) => point.x));
  const bottom = Math.max(nodeBounds.y + nodeBounds.height, ...edgePoints.map((point) => point.y));
  return { x, y, width: right - x, height: bottom - y };
}

/** 이만큼 큰 가지는 따로 떼어 한 덩어리로 둔다. */
const CONTAINER_MIN_NODES = 4;
/** 덩어리를 몇 단으로 접을지. 세로가 이 값을 넘으면 다음 단으로 넘긴다. */
const STACK_HEIGHT = 1500;

/**
 * IA 는 트리다 — 노드마다 부모가 하나뿐이고 순환이 없다.
 * 그래서 **깊이로 x 를, 첫 자식과 같은 높이로 y 를** 정하면 선이 교차하지 않는다.
 * 역할(page·component·function)은 색만 정하고 배치에는 관여하지 않는다.
 *
 * 다만 한 줄기로 펴면 세로로 3,000px 을 넘어 한눈에 안 들어온다.
 * 그래서 **큰 가지를 덩어리로 떼어 좌우로 접는다** — 덩어리 안은 그대로 트리다.
 */
export function layoutInformationTree(
  index: InformationTreeIndex,
  visibleIds: ReadonlySet<string>,
): PositionedDiagram {
  const visibleNodes = index.nodes.filter((node) => visibleIds.has(node.id));
  if (!visibleNodes.length) return { nodes: [], edges: [], groups: [] };

  const sizeOf = (node: { role: NodeRole; label?: string }) => informationNodeSize(node.role, node.label);
  const childrenOf = (nodeId: string) => (index.childrenById.get(nodeId) ?? []).filter((id) => visibleIds.has(id));
  const roots = visibleNodes
    .filter((node) => {
      const parentId = index.parentById.get(node.id);
      return !parentId || !visibleIds.has(parentId);
    })
    .map((node) => node.id);

  const subtreeSize = (nodeId: string): number => 1 + childrenOf(nodeId)
    .reduce((total, childId) => total + subtreeSize(childId), 0);

  // 덩어리로 뗄 가지 — 루트의 손자 중 큰 것.
  const containerRoots = roots
    .flatMap((rootId) => childrenOf(rootId))
    .flatMap((childId) => childrenOf(childId))
    .filter((nodeId) => subtreeSize(nodeId) >= CONTAINER_MIN_NODES);

  /** 한 갈래를 트리로 배치한다. 좌표는 (0,0) 기준이고 옮기는 것은 바깥이 한다. */
  const layoutBranch = (branchRoots: readonly string[], stopAt: ReadonlySet<string>) => {
    const included: string[] = [];
    const depthById = new Map<string, number>();
    const walk = (nodeId: string, depth: number, seen: Set<string>) => {
      if (seen.has(nodeId)) return;
      included.push(nodeId);
      depthById.set(nodeId, depth);
      for (const childId of childrenOf(nodeId)) {
        if (stopAt.has(childId)) continue;
        walk(childId, depth + 1, new Set(seen).add(nodeId));
      }
    };
    for (const rootId of branchRoots) walk(rootId, 0, new Set());
    if (!included.length) return { nodes: [], width: 0, height: 0 };

    const maxDepth = Math.max(...depthById.values());
    const widestAt = (depth: number) => Math.max(0, ...included
      .filter((nodeId) => depthById.get(nodeId) === depth)
      .map((nodeId) => sizeOf(index.nodeById.get(nodeId)!).width));
    const columnX = [0];
    for (let depth = 1; depth <= maxDepth; depth += 1) {
      columnX[depth] = columnX[depth - 1] + widestAt(depth - 1) + LEVEL_GAP;
    }

    const topById = new Map<string, number>();
    let cursor = 0;
    const place = (nodeId: string, seen: Set<string>): number => {
      const node = index.nodeById.get(nodeId)!;
      const height = sizeOf(node).height;
      const children = seen.has(nodeId) ? [] : childrenOf(nodeId).filter((id) => !stopAt.has(id));
      if (!children.length) {
        topById.set(nodeId, cursor);
        cursor += height + CHILD_GAP;
        return cursor - CHILD_GAP - height / 2;
      }
      const nextSeen = new Set(seen).add(nodeId);
      // 부모는 자식 구간의 한가운데가 아니라 **첫 자식과 같은 높이**에 둔다.
      const centers = children.map((childId) => place(childId, nextSeen));
      topById.set(nodeId, centers[0] - height / 2);
      return centers[0];
    };
    for (const rootId of branchRoots) {
      place(rootId, new Set());
      cursor += BRANCH_GAP;
    }

    const nodes = included.map((nodeId) => {
      const node = index.nodeById.get(nodeId)!;
      return {
        ...node,
        position: { x: columnX[depthById.get(nodeId)!], y: topById.get(nodeId)! },
        ...sizeOf(node),
      };
    });
    const width = Math.max(...nodes.map((node) => node.position.x + node.width));
    const height = Math.max(...nodes.map((node) => node.position.y + node.height));
    return { nodes, width, height };
  };

  const containerSet = new Set(containerRoots);
  const spine = layoutBranch(roots, containerSet);
  const containers = containerRoots.map((rootId) => ({ rootId, ...layoutBranch([rootId], new Set<string>()) }));

  // 덩어리를 단으로 채운다. 한 단이 STACK_HEIGHT 를 넘으면 오른쪽 다음 단으로.
  let stackX = spine.width + LEVEL_GAP * 2;
  let stackY = 0;
  let stackWidth = 0;
  const placed = containers.map((container) => {
    if (stackY > 0 && stackY + container.height > STACK_HEIGHT) {
      stackX += stackWidth + LEVEL_GAP * 2;
      stackY = 0;
      stackWidth = 0;
    }
    const offset = { x: stackX, y: stackY };
    stackY += container.height + BRANCH_GAP * 2;
    stackWidth = Math.max(stackWidth, container.width);
    return { ...container, offset };
  });

  const positioned = [
    ...spine.nodes,
    ...placed.flatMap((container) => container.nodes.map((node) => ({
      ...node,
      position: { x: node.position.x + container.offset.x, y: node.position.y + container.offset.y },
    }))),
  ];

  return {
    nodes: positioned,
    edges: index.edges.filter((edge) => visibleIds.has(edge.source) && visibleIds.has(edge.target)),
    groups: [],
  };
}

/**
 * 트리라서 부모는 왼쪽, 자식은 오른쪽에만 온다.
 *
 * **꺾이는 x 를 부모마다 하나로 고정한다.** 엣지마다 중간점을 따로 잡으면
 * 같은 부모에서 나온 선이 제각각 꺾여 빗살처럼 보인다. 줄기를 하나로 묶으면
 * 부모에서 한 번 내려와 자식마다 가로로 갈라지는 트리 모양이 된다.
 */
export function routeInformationEdges(diagram: PositionedDiagram): PositionedEdge[] {
  const nodeById = new Map(diagram.nodes.map((node) => [node.id, node]));
  // 덩어리로 떼어 낸 가지로 가는 선은 그림을 가로지른다. 노드를 뚫지 않도록
  // 맨 위 빈 줄로 올려 보낸다 — 몇 개뿐이라 줄기처럼 읽힌다.
  const topLane = Math.min(...diagram.nodes.map((node) => node.position.y)) - 34;
  const detourEdges = diagram.edges.filter((edge) => {
    const source = nodeById.get(edge.source);
    const target = nodeById.get(edge.target);
    return source && target && target.position.x - (source.position.x + source.width) > LEVEL_GAP * 3;
  });
  const detourLane = new Map(detourEdges.map((edge, index) => [edge.id, topLane - index * 14]));
  const sideHints = new Map(diagram.edges.map((edge) => [edge.id, {
    source: 'right' as const,
    target: 'left' as const,
  }]));
  const assignments = assignEdgePorts(diagram.nodes, diagram.edges, { sideHints });

  return diagram.edges.map((edge) => {
    const source = nodeById.get(edge.source);
    const target = nodeById.get(edge.target);
    const assignment = assignments.get(edge.id);
    if (!source || !target || !assignment) return edge;

    // 한 부모에서 나가는 선은 **한 점에서** 출발한다. 포트를 변마다 흩어 놓으면
    // 짧은 가로 토막이 빗살처럼 늘어서 선이 겹쳐 보인다.
    const start = { x: source.position.x + source.width, y: source.position.y + source.height / 2 };
    const end = { x: target.position.x, y: target.position.y + target.height / 2 };
    const lane = detourLane.get(edge.id);
    const turn = source.position.x + source.width + TRUNK_GAP;
    const entry = target.position.x - TRUNK_GAP;
    const points: Point[] = lane !== undefined
      ? [start, { x: turn, y: start.y }, { x: turn, y: lane }, { x: entry, y: lane }, { x: entry, y: end.y }, end]
      : start.y === end.y
        ? [start, end]
        : [start, { x: turn, y: start.y }, { x: turn, y: end.y }, end];

    return {
      ...edge,
      points,
      sourcePortAssignment: { ...assignment.source, side: 'right', offset: 0.5, point: start, stub: start },
      targetPortAssignment: { ...assignment.target, side: 'left', offset: 0.5, point: end, stub: end },
    };
  });
}
