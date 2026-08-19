import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Edge,
  type Node,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  informationBounds,
  layoutInformationTree,
  routeInformationEdges,
} from '../../graphs/information-layout';
import {
  hiddenDescendantCount,
  indexInformationTree,
  visibleInformationGraph,
} from '../../graphs/information-tree';
import { isNodeDiagram } from '../../graphs/schema';
import { trace } from '../../graphs/traverse';
import InformationFlowNode, { type InformationFlowNodeData } from './InformationFlowNode';
import RoutedEdge from './RoutedEdge';
import type { GraphRendererProps } from './types';
import styles from './styles.module.css';

const nodeTypes = { information: InformationFlowNode };
const edgeTypes = { routed: RoutedEdge };

function Flow({
  diagram,
  state,
  onSelect,
  fitSignal,
}: GraphRendererProps) {
  if (!isNodeDiagram(diagram)) return null;
  const visibleLayerKey = state.visibleLayers.join(',');
  const filteredDiagram = useMemo(() => {
    const allowed = new Set(state.visibleLayers);
    const nodes = diagram.nodes.filter((node) => !node.layer || !diagram.layers.length || allowed.has(node.layer));
    const nodeIds = new Set(nodes.map((node) => node.id));
    return {
      nodes,
      edges: diagram.edges.filter((edge) => nodeIds.has(edge.source) && nodeIds.has(edge.target)),
    };
  }, [diagram, visibleLayerKey]);
  const index = useMemo(
    () => indexInformationTree(filteredDiagram.nodes, filteredDiagram.edges),
    [filteredDiagram],
  );
  // 기본은 전부 펼친 상태다. 노드의 − 단추로 가지마다 접는다.
  const [expandedIds, setExpandedIds] = useState<ReadonlySet<string>>(() => new Set<string>());
  useEffect(() => setExpandedIds(new Set(index.nodes.map((node) => node.id))), [index]);
  const toggle = useCallback((nodeId: string) => setExpandedIds((current) => {
    const next = new Set(current);
    if (!next.delete(nodeId)) next.add(nodeId);
    return next;
  }), []);
  const visibleIds = useMemo(
    () => new Set(visibleInformationGraph(index, expandedIds).nodes.map((node) => node.id)),
    [index, expandedIds],
  );
  const positioned = useMemo(
    () => layoutInformationTree(index, visibleIds),
    [index, visibleIds],
  );
  const routedEdges = useMemo(() => routeInformationEdges(positioned), [positioned]);
  const flow = useReactFlow();
  const fitted = useRef(false);
  const previousFitSignal = useRef(fitSignal);

  useEffect(() => {
    if (!positioned.nodes.length) return;
    const selected = state.selectedNodeId
      ? positioned.nodes.find((node) => node.id === state.selectedNodeId)
      : null;
    if (selected) {
      requestAnimationFrame(() => flow.setCenter(
        selected.position.x + selected.width / 2,
        selected.position.y + selected.height / 2,
        { zoom: 1.15, duration: 320 },
      ));
      return;
    }
    if (fitted.current && previousFitSignal.current === fitSignal) return;
    fitted.current = true;
    previousFitSignal.current = fitSignal;
    const bounds = informationBounds({ ...positioned, edges: routedEdges });
    requestAnimationFrame(() => {
      void flow.fitBounds(bounds, { padding: 0.08, duration: 320 }).then(() => {
        if (flow.getViewport().zoom > 1.15) void flow.zoomTo(1.15, { duration: 120 });
      });
    });
  }, [fitSignal, flow, index, positioned, routedEdges, state.selectedNodeId]);

  const traced = useMemo(
    () => state.selectedNodeId ? trace(diagram, state.selectedNodeId, state.scope) : null,
    [diagram, state.scope, state.selectedNodeId],
  );
  const leafNodes: Node<InformationFlowNodeData, 'information'>[] = positioned.nodes.map((node) => {
    return {
      id: node.id,
      type: 'information',
      position: node.position,
      width: node.width,
      height: node.height,
      style: { width: node.width, height: node.height },
      data: {
        id: node.id,
        label: node.label,
        detail: node.detail,
        role: node.role,
        selected: state.selectedNodeId === node.id,
        dimmed: Boolean(traced && !traced.nodeIds.has(node.id)),
        expandable: (index.childrenById.get(node.id) ?? []).length > 0,
        expanded: !hiddenDescendantCount(index, node.id, visibleIds),
        hiddenCount: hiddenDescendantCount(index, node.id, visibleIds),
        descendantCount: (index.childrenById.get(node.id) ?? []).length,
        onToggle: toggle,
        ports: routedEdges.flatMap((edge) => [edge.sourcePortAssignment, edge.targetPortAssignment]
          .flatMap((port) => port?.nodeId === node.id ? [port] : [])),
      },
      draggable: false,
      selectable: true,
      zIndex: 2,
    };
  });
  const nodes: Node[] = leafNodes;
  const edges: Edge[] = routedEdges.map((edge) => {
    return {
      id: edge.id,
      source: edge.source,
      target: edge.target,
      ariaLabel: `${edge.source}에서 ${edge.target}로`,
      sourceHandle: edge.sourcePortAssignment?.handleId,
      targetHandle: edge.targetPortAssignment?.handleId,
      type: 'routed',
      data: { points: edge.points },
      className: traced && !traced.edgeIds.has(edge.id) ? styles.edgeDimmed : styles.edge,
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

export default function InformationCanvas(props: GraphRendererProps) {
  return (
    <div className={`${styles.viewCanvas} ${styles.informationCanvas}`} data-architecture-view="information">
      <ReactFlowProvider><Flow {...props} /></ReactFlowProvider>
    </div>
  );
}
