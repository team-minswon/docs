import { useEffect, useMemo, useState } from 'react';
import {
  Background, BackgroundVariant, Controls, ReactFlow, ReactFlowProvider,
  useReactFlow, type Edge, type Node,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { boundsOfPositionedDiagram, layoutDiagram } from '../../graphs/layout';
import { isNodeDiagram, type DiagramEdge } from '../../graphs/schema';
import type { DiagramView } from '../../graphs/view';
import { trace } from '../../graphs/traverse';
import DiagramNode from './DiagramNode';
import BoundaryNode from './nodes/BoundaryNode';
import RoutedEdge from './RoutedEdge';
import type { GraphRendererProps } from './types';
import styles from './styles.module.css';

const nodeTypes = { architecture: DiagramNode, boundary: BoundaryNode };
const edgeTypes = { routed: RoutedEdge };
type TopologyView = Exclude<DiagramView, 'information' | 'sequence'>;

function boundaryPalette(view: TopologyView, id: string) {
  if (view === 'deployment') {
    if (id === 'region') return ['#d86613', 'rgb(216 102 19 / 5%)'];
    if (id === 'vpc') return ['#477a9e', 'rgb(71 122 158 / 6%)'];
    if (id.startsWith('az-')) return ['#758692', 'rgb(117 134 146 / 7%)'];
    if (id.startsWith('public-')) return ['#2f82b7', 'rgb(47 130 183 / 8%)'];
    if (id.startsWith('app-')) return ['#3d8066', 'rgb(61 128 102 / 8%)'];
    if (id.startsWith('data-')) return ['#76548d', 'rgb(118 84 141 / 8%)'];
  }
  if (id.includes('frontend') || id.includes('client')) return ['#356f9c', 'rgb(53 111 156 / 7%)'];
  if (id === 'heymoa-owned' || id === 'heymoa-system') return ['#245b85', 'rgb(36 91 133 / 4%)'];
  if (id === 'external-apis' || id === 'external-area') return ['#6f7772', 'rgb(111 119 114 / 4%)'];
  if (id.includes('server')) return ['#39765f', 'rgb(57 118 95 / 7%)'];
  if (id.includes('ai') || id.includes('langgraph')) return ['#76548d', 'rgb(118 84 141 / 8%)'];
  if (id.includes('data') || id.includes('storage')) return ['#a0642d', 'rgb(160 100 45 / 7%)'];
  if (id.includes('ops')) return ['#b35423', 'rgb(179 84 35 / 6%)'];
  return ['#707b74', 'rgb(112 123 116 / 6%)'];
}

export function edgeLabelForState(
  diagramId: string,
  _selected: boolean,
  _highlighted: boolean,
  label?: string,
) {
  return diagramId.endsWith('.overview') ? undefined : label;
}

export function boundaryLabelSide(depth: number): 'start' | 'end' {
  return depth % 2 === 0 ? 'start' : 'end';
}

export function boundaryLabelOffset(depth: number): number {
  return depth >= 3 && depth % 2 === 1 ? 14 : 7;
}

export function overviewEdgeVisible(
  diagramId: string,
  selectedNodeId: string | null,
  tracedEdgeIds: ReadonlySet<string> | null,
  edge: DiagramEdge,
): boolean {
  if (!diagramId.endsWith('.overview')) return true;
  if (!selectedNodeId) return edge.overviewVisibility === 'primary';
  return tracedEdgeIds?.has(edge.id) ?? false;
}

function Flow({ diagram, state, onSelect, fitSignal, view }: GraphRendererProps & { view: TopologyView }) {
  if (!isNodeDiagram(diagram)) return null;
  const [positioned, setPositioned] = useState<Awaited<ReturnType<typeof layoutDiagram>>>({ nodes: [], edges: [], groups: [] });
  const flow = useReactFlow();
  const visibleKey = state.visibleLayers.join(',');

  useEffect(() => {
    let active = true;
    layoutDiagram(diagram, state.visibleLayers, view).then((result) => { if (active) setPositioned(result); });
    return () => { active = false; };
  }, [diagram, visibleKey, view]);

  useEffect(() => {
    if (!positioned.nodes.length) return;
    const selected = state.selectedNodeId
      ? positioned.nodes.find((node) => node.id === state.selectedNodeId)
      : null;
    if (selected) {
      requestAnimationFrame(() => flow.setCenter(
        selected.position.x + 95,
        selected.position.y + 38,
        { zoom: 1, duration: 360 },
      ));
      return;
    }
    const bounds = boundsOfPositionedDiagram(positioned);
    requestAnimationFrame(() => {
      void flow.fitBounds(bounds, { padding: diagram.id.endsWith('.overview') ? 0.05 : 0.14, duration: 360 }).then(() => {
        if (flow.getViewport().zoom > 1.15) void flow.zoomTo(1.15, { duration: 120 });
      });
    });
  }, [positioned, fitSignal, flow, state.selectedNodeId]);

  const traced = useMemo(
    () => state.selectedNodeId ? trace(diagram, state.selectedNodeId, state.scope) : null,
    [diagram, state.selectedNodeId, state.scope],
  );
  const groupNodes: Node[] = positioned.groups.sort((a, b) => a.depth - b.depth).map((group) => {
    const [borderColor, backgroundColor] = boundaryPalette(view, group.id);
    return {
      id: `group:${group.id}`,
      type: 'boundary',
      position: group.position,
      data: {
        label: group.label,
        labelSide: group.id.includes('provider') ? 'end' : boundaryLabelSide(group.depth),
        labelOffsetY: boundaryLabelOffset(group.depth),
      },
      selectable: false,
      draggable: false,
      connectable: false,
      className: styles.groupNode,
      style: { width: group.width, height: group.height, zIndex: group.depth, borderColor, backgroundColor },
    };
  });
  const outgoingCount = new Map<string, number>();
  const incomingCount = new Map<string, number>();
  for (const edge of positioned.edges) {
    outgoingCount.set(edge.source, (outgoingCount.get(edge.source) ?? 0) + 1);
    incomingCount.set(edge.target, (incomingCount.get(edge.target) ?? 0) + 1);
  }
  const leafNodes: Node[] = positioned.nodes.map((node) => ({
    id: node.id,
    type: 'architecture',
    position: node.position,
    data: {
      id: node.id,
      label: node.label,
      detail: node.detail,
      role: node.role,
      view,
      selected: state.selectedNodeId === node.id,
      dimmed: Boolean(traced && !traced.nodeIds.has(node.id)),
      branching: (outgoingCount.get(node.id) ?? 0) > 1,
      terminal: (outgoingCount.get(node.id) ?? 0) === 0 && (incomingCount.get(node.id) ?? 0) > 0,
      iconAnchored: view === 'deployment' && node.width === 44 && node.height === 70
        && node.role !== 'external' && node.role !== 'person',
      ports: positioned.edges.flatMap((edge) => [edge.sourcePortAssignment, edge.targetPortAssignment]
        .flatMap((port) => port?.nodeId === node.id ? [port] : [])),
    },
    draggable: false,
    selectable: true,
    zIndex: 20,
    style: { width: node.width, height: node.height },
  }));
  const nodes = [...groupNodes, ...leafNodes];
  const edges: Edge[] = positioned.edges
    .filter((edge) => overviewEdgeVisible(diagram.id, state.selectedNodeId, traced?.edgeIds ?? null, edge))
    .map((edge) => {
    const highlighted = !traced || traced.edgeIds.has(edge.id);
    return {
      id: edge.id, source: edge.source, target: edge.target,
      sourceHandle: edge.sourcePortAssignment?.handleId,
      targetHandle: edge.targetPortAssignment?.handleId,
      label: edgeLabelForState(diagram.id, Boolean(state.selectedNodeId), highlighted, edge.label),
      ariaLabel: `${edge.source}에서 ${edge.target}로`,
      type: edge.points?.length ? 'routed' : 'smoothstep', animated: false,
      data: edge.points?.length ? { points: edge.points, labelPosition: edge.labelPosition } : undefined,
      className: highlighted ? styles.edge : styles.edgeDimmed,
      markerEnd: { type: 'arrowclosed' as const },
      style: edge.dashed ? { strokeDasharray: '6 5' } : undefined,
    };
    });

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      edgeTypes={edgeTypes}
      onNodeClick={(_, node) => onSelect(node.id)}
      onPaneClick={() => onSelect(null)}
      nodesDraggable={false}
      nodesConnectable={false}
      elementsSelectable
      minZoom={0.08}
      maxZoom={2.8}
      zoomOnDoubleClick={false}
      preventScrolling={false}
      aria-label={`${diagram.title} 그래프`}
    >
      <Background variant={BackgroundVariant.Dots} gap={24} size={1} />
      <Controls
        className={styles.flowControls}
        position="bottom-right"
        showFitView={false}
        showInteractive={false}
      />
    </ReactFlow>
  );
}

export default function TopologyCanvas(props: GraphRendererProps & { view: TopologyView }) {
  return <ReactFlowProvider><Flow {...props} /></ReactFlowProvider>;
}
