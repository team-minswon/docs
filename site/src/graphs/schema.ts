export type DiagramDirection = 'RIGHT' | 'DOWN';
export type NodeRole = 'person' | 'web' | 'edge' | 'service' | 'ai' | 'data' | 'queue' | 'external' | 'state' | 'page' | 'component' | 'function' | 'unknown';
export type TraceScope = 'neighbors' | 'upstream' | 'downstream' | 'both';
export type BoundaryKind = 'application' | 'component' | 'lane' | 'region' | 'vpc' | 'az' | 'subnet';
export type PortSide = 'left' | 'right' | 'top' | 'bottom';
export type PortDirection = 'in' | 'out' | 'both';
export type DiagramEdgeKind = 'request' | 'stream' | 'data' | 'event' | 'dependency' | 'transition';
export type OverviewLane = 'inbound' | 'async' | 'data' | 'outbound' | 'control';

export interface DiagramLayer { id: string; label: string }
export interface DiagramBoundary {
  id: string; label: string; kind?: BoundaryKind; parent?: string; order?: number;
}
export type DiagramGroup = DiagramBoundary;
export interface DiagramPort { id: string; side: PortSide; direction: PortDirection }
export interface DiagramNode {
  id: string; label: string; role: NodeRole; detail?: string; layer?: string;
  group?: string; boundary?: string; boundaryMount?: PortSide; ports?: DiagramPort[];
}
export interface DiagramEdge {
  id: string; source: string; target: string; label?: string; dashed?: boolean; bidirectional?: boolean;
  sourcePort?: string; targetPort?: string; kind?: DiagramEdgeKind;
  overviewVisibility?: 'primary' | 'secondary';
  overviewLane?: OverviewLane;
}
export interface DiagramBase {
  id: string; title: string; description: string; direction: DiagramDirection;
}
export interface TopologyDiagram extends DiagramBase {
  kind: 'topology'; layers: DiagramLayer[]; groups: DiagramGroup[];
  nodes: DiagramNode[]; edges: DiagramEdge[];
}
export interface StateDiagram extends Omit<TopologyDiagram, 'kind'> { kind: 'state' }
export interface SequenceActor { id: string; label: string; role: NodeRole }
export interface SequenceMessage { type: 'message'; id: string; source: string; target: string; label: string; dashed?: boolean }
export interface SequenceSection { type: 'section'; id: string; label: string; variant: 'alt' | 'else' | 'loop' | 'note' | 'critical' | 'end' }
export type SequenceStep = SequenceMessage | SequenceSection;
export interface SequenceDiagram extends DiagramBase {
  kind: 'sequence'; actors: SequenceActor[]; steps: SequenceStep[]; layers: DiagramLayer[];
}
export type ArchitectureDiagram = TopologyDiagram | StateDiagram | SequenceDiagram;
export interface GraphIssue { code: string; message: string }
export interface GraphViewState {
  selectedNodeId: string | null; scope: TraceScope; visibleLayers: string[];
}

export function isNodeDiagram(diagram: ArchitectureDiagram): diagram is TopologyDiagram | StateDiagram {
  return diagram.kind === 'topology' || diagram.kind === 'state';
}
