import type { DiagramEdge, StateDiagram, TopologyDiagram, TraceScope } from './schema';

export function trace(diagram: TopologyDiagram | StateDiagram, nodeId: string, scope: TraceScope) {
  if (!diagram.nodes.some((node) => node.id === nodeId)) return { nodeIds: new Set<string>(), edgeIds: new Set<string>() };
  const nodeIds = new Set([nodeId]);
  const edgeIds = new Set<string>();
  const outgoing = new Map<string, DiagramEdge[]>();
  const incoming = new Map<string, DiagramEdge[]>();
  for (const edge of diagram.edges) {
    outgoing.set(edge.source, [...(outgoing.get(edge.source) ?? []), edge]);
    incoming.set(edge.target, [...(incoming.get(edge.target) ?? []), edge]);
    if (edge.bidirectional) {
      outgoing.set(edge.target, [...(outgoing.get(edge.target) ?? []), edge]);
      incoming.set(edge.source, [...(incoming.get(edge.source) ?? []), edge]);
    }
  }
  const nextEdges = (id: string, direction: 'upstream' | 'downstream' | 'both') =>
    direction === 'upstream' ? incoming.get(id) ?? []
      : direction === 'downstream' ? outgoing.get(id) ?? []
        : [...(incoming.get(id) ?? []), ...(outgoing.get(id) ?? [])];
  const other = (edge: DiagramEdge, id: string) => edge.source === id ? edge.target : edge.source;

  if (scope === 'neighbors') {
    for (const edge of nextEdges(nodeId, 'both')) { edgeIds.add(edge.id); nodeIds.add(other(edge, nodeId)); }
    return { nodeIds, edgeIds };
  }

  const direction = scope === 'both' ? 'both' : scope;
  const queue = [nodeId];
  while (queue.length) {
    const current = queue.shift()!;
    for (const edge of nextEdges(current, direction)) {
      edgeIds.add(edge.id);
      const candidate = other(edge, current);
      if (!nodeIds.has(candidate)) { nodeIds.add(candidate); queue.push(candidate); }
    }
  }
  return { nodeIds, edgeIds };
}

