import type { ArchitectureDiagram, GraphViewState, TraceScope } from './schema';
import { isNodeDiagram } from './schema';

const SCOPES = new Set<TraceScope>(['neighbors', 'upstream', 'downstream', 'both']);

export function parseGraphState(search: string, diagram: ArchitectureDiagram): GraphViewState {
  const params = new URLSearchParams(search);
  const selectable = new Set(isNodeDiagram(diagram) ? diagram.nodes.map((node) => node.id) : diagram.actors.map((actor) => actor.id));
  const selected = params.get('node');
  const rawScope = params.get('scope') as TraceScope | null;
  const allowedLayers = new Set(diagram.layers.map((layer) => layer.id));
  const requestedLayers = (params.get('layers') ?? '').split(',').filter(Boolean);
  return {
    selectedNodeId: selected && selectable.has(selected) ? selected : null,
    scope: rawScope && SCOPES.has(rawScope) ? rawScope : 'neighbors',
    visibleLayers: requestedLayers.length ? requestedLayers.filter((id) => allowedLayers.has(id)) : [...allowedLayers],
  };
}

export function serializeGraphState(diagramId: string, state: GraphViewState): string {
  const params = new URLSearchParams();
  params.set('g', diagramId);
  if (state.selectedNodeId) params.set('node', state.selectedNodeId);
  params.set('scope', state.scope);
  if (state.visibleLayers.length) params.set('layers', [...state.visibleLayers].sort().join(','));
  return params.toString();
}

