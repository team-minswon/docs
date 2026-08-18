import ELK from 'elkjs/lib/elk.bundled.js';
import type { DiagramEdge, DiagramNode, StateDiagram, TopologyDiagram } from './schema';
import type { DiagramView } from './presentation';
import { compactOverviewLayout, routeOverviewEdges } from './overview-layout';
import type { ResolvedPort } from './edge-ports';
import { assignEdgePorts } from './edge-ports';
import type { PortSide } from './schema';

export interface PositionedNode extends DiagramNode {
  position: { x: number; y: number };
  width: number;
  height: number;
}
export interface PositionedEdge extends DiagramEdge {
  points?: Array<{ x: number; y: number }>;
  labelPosition?: { x: number; y: number };
  sourcePortAssignment?: ResolvedPort;
  targetPortAssignment?: ResolvedPort;
}
export interface PositionedGroup { id: string; label: string; position: { x: number; y: number }; width: number; height: number; depth: number }
export interface PositionedDiagram { nodes: PositionedNode[]; edges: PositionedEdge[]; groups: PositionedGroup[] }
export interface DiagramBounds { x: number; y: number; width: number; height: number }

interface ElkLayoutNode {
  id: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  children?: ElkLayoutNode[];
  layoutOptions?: Record<string, string>;
  edges?: Array<{
    id: string;
    container?: string;
    sections?: Array<{
      startPoint: { x: number; y: number };
      bendPoints?: Array<{ x: number; y: number }>;
      endPoint: { x: number; y: number };
    }>;
    labels?: Array<{ x?: number; y?: number; width?: number; height?: number }>;
  }>;
}

function elkEdge(edge: DiagramEdge, compact = false) {
  return {
    id: edge.id,
    sources: [edge.source],
    targets: [edge.target],
    labels: edge.label ? [{
      id: `label:${edge.id}`,
      text: edge.label,
      width: compact
        ? Math.min(168, Math.max(38, [...edge.label].length * 6 + 12))
        : Math.min(260, Math.max(44, [...edge.label].length * 8 + 16)),
      height: 20,
    }] : undefined,
  };
}

function routedEdges(
  edges: readonly DiagramEdge[],
  layoutEdges?: ElkLayoutNode['edges'],
  containerOffsets = new Map<string, { x: number; y: number }>(),
): PositionedEdge[] {
  const layoutById = new Map((layoutEdges ?? []).map((edge) => {
    const section = edge.sections?.[0];
    const offset = containerOffsets.get(edge.container ?? '') ?? { x: 0, y: 0 };
    const label = edge.labels?.[0];
    return [edge.id, {
      points: section ? [section.startPoint, ...(section.bendPoints ?? []), section.endPoint]
        .map((point) => ({ x: point.x + offset.x, y: point.y + offset.y })) : undefined,
      labelPosition: label ? {
        x: (label.x ?? 0) + (label.width ?? 0) / 2 + offset.x,
        y: (label.y ?? 0) + (label.height ?? 0) / 2 + offset.y,
      } : undefined,
    }];
  }));
  return edges.map((edge) => ({ ...edge, ...layoutById.get(edge.id) }));
}

function attachPortsToExistingRoutes(
  nodes: readonly PositionedNode[],
  edges: readonly PositionedEdge[],
): PositionedEdge[] {
  const nodeById = new Map(nodes.map((node) => [node.id, node]));
  const sideAt = (node: PositionedNode, point: { x: number; y: number }): PortSide => {
    const distances: Array<[PortSide, number]> = [
      ['left', Math.abs(point.x - node.position.x)],
      ['right', Math.abs(point.x - node.position.x - node.width)],
      ['top', Math.abs(point.y - node.position.y)],
      ['bottom', Math.abs(point.y - node.position.y - node.height)],
    ];
    return distances.sort((left, right) => left[1] - right[1])[0][0];
  };
  const sideHints = new Map(edges.flatMap((edge) => {
    const source = nodeById.get(edge.source);
    const target = nodeById.get(edge.target);
    const start = edge.points?.[0];
    const end = edge.points?.at(-1);
    return source && target && start && end ? [[edge.id, {
      source: sideAt(source, start), target: sideAt(target, end),
    }] as const] : [];
  }));
  const assignments = assignEdgePorts(nodes, edges, { sideHints });
  return edges.map((edge) => {
    const assignment = assignments.get(edge.id);
    if (!assignment) return edge;
    if (!edge.points?.length) return {
      ...edge,
      sourcePortAssignment: assignment.source,
      targetPortAssignment: assignment.target,
    };
    const points = edge.points.map((point) => ({ ...point }));
    points[0] = assignment.source.point;
    points[points.length - 1] = assignment.target.point;
    if (points[1]) {
      if (assignment.source.side === 'left' || assignment.source.side === 'right') points[1].y = assignment.source.point.y;
      else points[1].x = assignment.source.point.x;
    }
    if (points.length > 1) {
      const penultimate = points[points.length - 2];
      if (assignment.target.side === 'left' || assignment.target.side === 'right') penultimate.y = assignment.target.point.y;
      else penultimate.x = assignment.target.point.x;
    }
    return {
      ...edge,
      points,
      sourcePortAssignment: assignment.source,
      targetPortAssignment: assignment.target,
    };
  });
}

function routeStateEdges(nodes: readonly PositionedNode[], edges: readonly DiagramEdge[]): PositionedEdge[] {
  const nodeById = new Map(nodes.map((node) => [node.id, node]));
  const bottomLane = Math.max(...nodes.map((node) => node.position.y + node.height)) + 34;
  let detour = 0;
  return edges.map((edge) => {
    const source = nodeById.get(edge.source);
    const target = nodeById.get(edge.target);
    if (!source || !target) return edge;
    const start = { x: source.position.x + source.width, y: source.position.y + source.height / 2 };
    const end = { x: target.position.x, y: target.position.y + target.height / 2 };
    if (end.x > start.x) {
      const middleX = (start.x + end.x) / 2;
      const direct = [start, { x: middleX, y: start.y }, { x: middleX, y: end.y }, end];
      const blocked = nodes.some((node) => {
        if (node.id === edge.source || node.id === edge.target) return false;
        const left = node.position.x + 3;
        const right = node.position.x + node.width - 3;
        const top = node.position.y + 3;
        const bottom = node.position.y + node.height - 3;
        return direct.slice(1).some((point, index) => {
          const from = direct[index];
          if (from.x === point.x) return from.x > left && from.x < right && Math.max(from.y, point.y) > top && Math.min(from.y, point.y) < bottom;
          return from.y > top && from.y < bottom && Math.max(from.x, point.x) > left && Math.min(from.x, point.x) < right;
        });
      });
      if (!blocked) return { ...edge, points: direct };
    }
    const laneY = bottomLane + detour * 12;
    detour += 1;
    return { ...edge, points: [
      start,
      { x: start.x + 16, y: start.y },
      { x: start.x + 16, y: laneY },
      { x: end.x - 16, y: laneY },
      { x: end.x - 16, y: end.y },
      end,
    ] };
  });
}

const elk = new ELK();
type LayoutView = Exclude<DiagramView, 'information' | 'sequence'>;

const PROFILES: Readonly<Record<LayoutView, {
  width: number;
  height: number;
  nodeSpacing: number;
  layerSpacing: number;
  forceRight?: boolean;
}>> = {
  application: { width: 230, height: 88, nodeSpacing: 26, layerSpacing: 52 },
  runtime: { width: 216, height: 72, nodeSpacing: 22, layerSpacing: 48, forceRight: true },
  deployment: { width: 190, height: 68, nodeSpacing: 22, layerSpacing: 46, forceRight: true },
  flow: { width: 196, height: 62, nodeSpacing: 20, layerSpacing: 48, forceRight: true },
  state: { width: 154, height: 44, nodeSpacing: 18, layerSpacing: 48, forceRight: true },
};

export function boundsOfPositionedDiagram(diagram: PositionedDiagram): DiagramBounds {
  const rectangles = [
    ...diagram.nodes.map((node) => ({ x: node.position.x, y: node.position.y, width: node.width, height: node.height })),
    ...diagram.groups.map((group) => ({ x: group.position.x, y: group.position.y, width: group.width, height: group.height })),
  ];
  if (!rectangles.length) return { x: 0, y: 0, width: 1, height: 1 };
  const left = Math.min(...rectangles.map((rect) => rect.x));
  const top = Math.min(...rectangles.map((rect) => rect.y));
  const right = Math.max(...rectangles.map((rect) => rect.x + rect.width));
  const bottom = Math.max(...rectangles.map((rect) => rect.y + rect.height));
  return { x: left, y: top, width: right - left, height: bottom - top };
}

export function findEntryNodeId(nodes: readonly DiagramNode[], edges: readonly DiagramEdge[]): string | null {
  const targets = new Set(edges.map((edge) => edge.target));
  return nodes.find((node) => !targets.has(node.id))?.id ?? nodes[0]?.id ?? null;
}

export async function layoutDiagram(
  diagram: TopologyDiagram | StateDiagram,
  visibleLayers: readonly string[],
  view: LayoutView = 'application',
): Promise<PositionedDiagram> {
  const profile = PROFILES[view];
  const overview = diagram.id.endsWith('.overview');
  const allowed = new Set(visibleLayers);
  const nodes = diagram.nodes.filter((node) => !node.layer || !diagram.layers.length || allowed.has(node.layer));
  const ids = new Set(nodes.map((node) => node.id));
  const edges = diagram.edges.filter((edge) => ids.has(edge.source) && ids.has(edge.target));
  if (!nodes.length) return { nodes: [], edges: [], groups: [] };

  const wrapLongLifecycle = (positionedNodes: PositionedNode[]): PositionedNode[] => {
    if (view !== 'state' || diagram.id !== 'meeting.01' || positionedNodes.length < 10) return positionedNodes;
    const stepX = profile.width + profile.layerSpacing;
    const stepY = profile.height + 92;
    return positionedNodes.map((node, index) => ({
      ...node,
      position: index < 5
        ? { x: index * stepX, y: 0 }
        : { x: (9 - index) * stepX, y: stepY },
    }));
  };

  const withGroups = (positionedNodes: PositionedNode[]): PositionedDiagram => {
    const groupById = new Map(diagram.groups.map((group) => [group.id, group]));
    const directGroup = (node: PositionedNode) => node.boundary ?? node.group;
    const belongsTo = (node: PositionedNode, groupId: string) => {
      let current = directGroup(node);
      while (current) {
        if (current === groupId) return true;
        current = groupById.get(current)?.parent;
      }
      return false;
    };
    const depthOf = (groupId: string) => {
      let depth = 0;
      let current = groupById.get(groupId)?.parent;
      while (current) { depth += 1; current = groupById.get(current)?.parent; }
      return depth;
    };
    const groupBounds = (candidates: readonly PositionedNode[]) => diagram.groups.flatMap((group) => {
      const members = candidates.filter((node) => belongsTo(node, group.id)
        && !(node.boundaryMount && directGroup(node) === group.id));
      if (!members.length) return [];
      const left = Math.min(...members.map((node) => node.position.x));
      const top = Math.min(...members.map((node) => node.position.y));
      const right = Math.max(...members.map((node) => node.position.x + node.width));
      const bottom = Math.max(...members.map((node) => node.position.y + node.height));
      const depth = depthOf(group.id);
      const caProviderIsland = diagram.id === 'ca.overview' && group.id.includes('provider');
      const pad = diagram.id === 'ca.overview' && group.id === 'region'
        ? 104
        : diagram.id === 'ca.overview' && group.id === 'vpc'
        ? 78
        : diagram.id === 'ca.overview' && group.id.startsWith('az-')
          ? 38
        : caProviderIsland
          ? 24
          : Math.max(18, 52 - depth * 14);
      const labelRail = diagram.groups.some((candidate) => candidate.parent === group.id) ? 18 : 0;
      return [{
        id: group.id,
        label: group.label,
        position: { x: left - pad, y: top - pad - 22 - labelRail },
        width: right - left + pad * 2,
        height: bottom - top + pad * 2 + 22 + labelRail,
        depth,
      }];
    });
    const initialGroups = groupBounds(positionedNodes);
    const initialGroupById = new Map(initialGroups.map((group) => [group.id, group]));
    const mountedNodes = positionedNodes.map((node) => {
      if (!node.boundaryMount) return node;
      const group = initialGroupById.get(directGroup(node) ?? '');
      if (!group) return node;
      const position = node.boundaryMount === 'left' ? { x: group.position.x - node.width / 2, y: node.position.y }
        : node.boundaryMount === 'right' ? { x: group.position.x + group.width - node.width / 2, y: node.position.y }
          : node.boundaryMount === 'top' ? { x: node.position.x, y: group.position.y - node.height / 2 }
            : { x: node.position.x, y: group.position.y + group.height - node.height / 2 };
      return { ...node, position };
    });
    return { nodes: mountedNodes, edges, groups: groupBounds(mountedNodes) };
  };

  const compact = compactOverviewLayout(diagram, nodes, edges);
  if (compact) {
    const grouped = withGroups(compact.nodes);
    return { ...grouped, edges: routeOverviewEdges(grouped.nodes, edges, grouped.groups) };
  }

  if (view === 'state' && diagram.id === 'agent.03') {
    const positions: Readonly<Record<string, { x: number; y: number }>> = {
      start: { x: 0, y: 120 },
      prep: { x: 190, y: 120 },
      model: { x: 420, y: 120 },
      approval: { x: 650, y: 20 },
      tools: { x: 870, y: 20 },
      stop: { x: 1090, y: 20 },
      finish: { x: 650, y: 220 },
      collect: { x: 1260, y: 120 },
      end: { x: 1460, y: 120 },
    };
    const positionedNodes = nodes.map((node, index) => ({
      ...node,
      position: positions[node.id] ?? { x: index * (profile.width + profile.layerSpacing), y: 120 },
      width: profile.width,
      height: profile.height,
    }));
    const positioned = withGroups(positionedNodes);
    return { ...positioned, edges: attachPortsToExistingRoutes(positionedNodes, routeStateEdges(positionedNodes, edges)) };
  }

  try {
    if (diagram.groups.length) {
      const groupById = new Map(diagram.groups.map((group) => [group.id, group]));
      const directGroup = (node: DiagramNode) => node.boundary ?? node.group;
      const hasVisibleMember = (groupId: string) => nodes.some((node) => {
        let current = directGroup(node);
        while (current) {
          if (current === groupId) return true;
          current = groupById.get(current)?.parent;
        }
        return false;
      });
      const includedGroups = diagram.groups.filter((group) => hasVisibleMember(group.id));
      const includedIds = new Set(includedGroups.map((group) => group.id));
      const boundaryNodeId = (id: string) => `boundary:${id}`;
      const boundaryDirection = (groupId: string) => {
        if (diagram.id !== 'ca.overview') return 'RIGHT';
        if (groupId === 'az-a' || groupId === 'az-b') return 'DOWN';
        return 'RIGHT';
      };
      const buildBoundary = (groupId: string): ElkLayoutNode => ({
        id: boundaryNodeId(groupId),
        layoutOptions: {
          'elk.algorithm': 'layered',
          'elk.direction': boundaryDirection(groupId),
          'elk.padding': '[top=36,left=18,bottom=18,right=18]',
          'elk.spacing.nodeNode': String(profile.nodeSpacing),
          'elk.layered.spacing.nodeNodeBetweenLayers': String(profile.layerSpacing),
        },
        children: [
          ...includedGroups.filter((group) => group.parent === groupId).map((group) => buildBoundary(group.id)),
          ...nodes.filter((node) => directGroup(node) === groupId).map((node) => ({
            id: node.id, width: profile.width, height: profile.height,
          })),
        ],
      });
      const result = await elk.layout({
        id: diagram.id,
        layoutOptions: {
          'elk.algorithm': 'layered',
          'elk.direction': profile.forceRight ? 'RIGHT' : diagram.direction,
          'elk.hierarchyHandling': 'INCLUDE_CHILDREN',
          'elk.spacing.nodeNode': String(profile.nodeSpacing),
          'elk.layered.spacing.nodeNodeBetweenLayers': String(profile.layerSpacing),
          'elk.layered.crossingMinimization.strategy': 'LAYER_SWEEP',
        },
        children: [
          ...includedGroups.filter((group) => !group.parent || !includedIds.has(group.parent)).map((group) => buildBoundary(group.id)),
          ...nodes.filter((node) => !directGroup(node) || !includedIds.has(directGroup(node)!)).map((node) => ({
            id: node.id, width: profile.width, height: profile.height,
          })),
        ],
        edges: edges.map((edge) => elkEdge(edge, overview)),
      } as unknown as Parameters<typeof elk.layout>[0]);
      const positionedById = new Map<string, PositionedNode>();
      const groups: PositionedGroup[] = [];
      const containerOffsets = new Map<string, { x: number; y: number }>([['', { x: 0, y: 0 }], [diagram.id, { x: 0, y: 0 }]]);
      const walk = (children: ElkLayoutNode[] | undefined, offsetX: number, offsetY: number, depth: number) => {
        for (const child of children ?? []) {
          const x = offsetX + (child.x ?? 0);
          const y = offsetY + (child.y ?? 0);
          if (child.id.startsWith('boundary:')) {
            const id = child.id.slice('boundary:'.length);
            const group = groupById.get(id)!;
            containerOffsets.set(child.id, { x, y });
            groups.push({ id, label: group.label, position: { x, y }, width: child.width ?? 1, height: child.height ?? 1, depth });
            walk(child.children, x, y, depth + 1);
          } else {
            const node = nodes.find((candidate) => candidate.id === child.id);
            if (node) positionedById.set(node.id, {
              ...node, position: { x, y }, width: child.width ?? profile.width, height: child.height ?? profile.height,
            });
          }
        }
      };
      walk(result.children, 0, 0, 0);
      if (positionedById.size === nodes.length) {
        const positionedNodes = nodes.map((node) => positionedById.get(node.id)!);
        return { nodes: positionedNodes, edges: attachPortsToExistingRoutes(positionedNodes, routedEdges(edges, result.edges, containerOffsets)), groups };
      }
    }
    const result = await elk.layout({
      id: diagram.id,
      layoutOptions: {
        'elk.algorithm': 'layered',
        'elk.direction': profile.forceRight ? 'RIGHT' : diagram.direction,
        'elk.spacing.nodeNode': String(profile.nodeSpacing),
        'elk.layered.spacing.nodeNodeBetweenLayers': String(profile.layerSpacing),
        'elk.layered.crossingMinimization.strategy': 'LAYER_SWEEP',
      },
      children: nodes.map((node) => ({ id: node.id, width: profile.width, height: profile.height })),
      edges: edges.map((edge) => elkEdge(edge, overview)),
    });
    const positions = new Map((result.children ?? []).map((node) => [node.id, { x: node.x ?? 0, y: node.y ?? 0 }]));
    const positioned = withGroups(wrapLongLifecycle(nodes.map((node) => ({
      ...node,
      position: positions.get(node.id) ?? { x: 0, y: 0 },
      width: profile.width,
      height: profile.height,
    }))));
    return {
      ...positioned,
      edges: attachPortsToExistingRoutes(positioned.nodes, diagram.id === 'meeting.01'
        ? routeStateEdges(positioned.nodes, edges)
        : routedEdges(edges, result.edges)),
    };
  } catch {
    return withGroups(wrapLongLifecycle(nodes.map((node, index) => ({
      ...node,
      position: profile.forceRight || diagram.direction === 'RIGHT' ? { x: index * (profile.width + profile.layerSpacing), y: 0 } : { x: 0, y: index * (profile.height + profile.layerSpacing) },
      width: profile.width,
      height: profile.height,
      }))));
  }
}
