import { useEffect, useMemo, useRef } from 'react';
import {
  Background,
  BackgroundVariant,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Edge,
  type Node,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  centeredInformationBounds,
  layoutInformationTree,
  routeInformationEdges,
} from '../../graphs/information-layout';
import {
  indexInformationTree,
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
  const visibleIds = useMemo(
    () => new Set(filteredDiagram.nodes.map((node) => node.id)),
    [filteredDiagram.nodes],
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
    const rootId = index.roots.find((id) => index.nodeById.get(id)?.label === 'Heymoa')
      ?? index.roots[0]
      ?? positioned.nodes[0].id;
    const bounds = centeredInformationBounds({ ...positioned, edges: routedEdges }, rootId);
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
  const nodes: Node<InformationFlowNodeData, 'information'>[] = positioned.nodes.map((node) => {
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
        expandable: false,
        expanded: true,
        hiddenCount: 0,
        descendantCount: 0,
        onToggle: () => undefined,
      },
      draggable: false,
      selectable: true,
      zIndex: 2,
    };
  });
  const nodeById = new Map(positioned.nodes.map((node) => [node.id, node]));
  const edges: Edge[] = routedEdges.map((edge) => {
    const source = nodeById.get(edge.source)!;
    const target = nodeById.get(edge.target)!;
    const goesLeft = target.position.x + target.width / 2 < source.position.x + source.width / 2;
    return {
      id: edge.id,
      source: edge.source,
      target: edge.target,
      ariaLabel: `${edge.source}에서 ${edge.target}로`,
      sourceHandle: goesLeft ? 'source-left' : 'source-right',
      targetHandle: goesLeft ? 'target-right' : 'target-left',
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
