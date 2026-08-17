import type { DiagramEdge, DiagramNode } from './schema';

export interface InformationTreeIndex {
  nodes: readonly DiagramNode[];
  edges: readonly DiagramEdge[];
  nodeById: ReadonlyMap<string, DiagramNode>;
  childrenById: ReadonlyMap<string, readonly string[]>;
  parentById: ReadonlyMap<string, string>;
  roots: readonly string[];
}

export interface VisibleInformationGraph {
  nodes: DiagramNode[];
  edges: DiagramEdge[];
}

export function indexInformationTree(
  nodes: readonly DiagramNode[],
  edges: readonly DiagramEdge[],
): InformationTreeIndex {
  const nodeById = new Map(nodes.map((node) => [node.id, node]));
  const childrenById = new Map(nodes.map((node) => [node.id, [] as string[]]));
  const parentById = new Map<string, string>();
  const targets = new Set<string>();

  for (const edge of edges) {
    if (!nodeById.has(edge.source) || !nodeById.has(edge.target)) continue;
    childrenById.get(edge.source)!.push(edge.target);
    if (!parentById.has(edge.target)) parentById.set(edge.target, edge.source);
    targets.add(edge.target);
  }

  return {
    nodes,
    edges,
    nodeById,
    childrenById,
    parentById,
    roots: nodes.filter((node) => !targets.has(node.id)).map((node) => node.id),
  };
}

export function defaultExpandedNodeIds(_index: InformationTreeIndex): Set<string> {
  return new Set();
}

export function informationBranchParentIds(
  index: InformationTreeIndex,
  nodeId: string,
): Set<string> {
  const result = new Set<string>();
  const visited = new Set<string>();
  const pending = [nodeId];
  while (pending.length) {
    const current = pending.pop()!;
    if (visited.has(current)) continue;
    visited.add(current);
    const children = index.childrenById.get(current) ?? [];
    if (children.length) result.add(current);
    pending.push(...children);
  }
  return result;
}

export function informationAncestorIds(
  index: InformationTreeIndex,
  nodeId: string,
): Set<string> {
  const result = new Set<string>();
  const visited = new Set<string>();
  let current = index.parentById.get(nodeId);
  while (current && !visited.has(current)) {
    result.add(current);
    visited.add(current);
    current = index.parentById.get(current);
  }
  return result;
}

export function visibleInformationGraph(
  index: InformationTreeIndex,
  expandedIds: ReadonlySet<string>,
): VisibleInformationGraph {
  const visibleIds = new Set<string>();
  const pending = [...index.roots];

  while (pending.length) {
    const nodeId = pending.shift()!;
    if (visibleIds.has(nodeId)) continue;
    visibleIds.add(nodeId);
    const parent = index.nodeById.get(nodeId);
    const atRoot = index.roots.includes(nodeId);
    for (const childId of index.childrenById.get(nodeId) ?? []) {
      const child = index.nodeById.get(childId);
      const expanded = expandedIds.has(nodeId);
      const structuralOverview = child?.role !== 'function'
        && (atRoot || parent?.role === 'page' || child?.role === 'page');
      if (expanded || structuralOverview) pending.push(childId);
    }
  }

  return {
    nodes: index.nodes.filter((node) => visibleIds.has(node.id)),
    edges: index.edges.filter((edge) => visibleIds.has(edge.source) && visibleIds.has(edge.target)),
  };
}

export function hiddenDescendantCount(
  index: InformationTreeIndex,
  nodeId: string,
  visibleIds: ReadonlySet<string>,
): number {
  let count = 0;
  const visited = new Set<string>();
  const pending = [...(index.childrenById.get(nodeId) ?? [])];

  while (pending.length) {
    const descendantId = pending.pop()!;
    if (visited.has(descendantId)) continue;
    visited.add(descendantId);
    if (!visibleIds.has(descendantId)) count += 1;
    pending.push(...(index.childrenById.get(descendantId) ?? []));
  }

  return count;
}
