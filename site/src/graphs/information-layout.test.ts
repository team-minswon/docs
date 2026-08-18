import { describe, expect, it } from 'vitest';
import { getDiagram } from './catalog';
import {
  defaultExpandedNodeIds,
  indexInformationTree,
  visibleInformationGraph,
} from './information-tree';
import { centeredInformationBounds, informationNodeSize, layoutInformationTree, routeInformationEdges } from './information-layout';
import { isNodeDiagram, type DiagramEdge, type DiagramNode } from './schema';

const nodes: DiagramNode[] = [
  { id: 'root', label: 'Heymoa', role: 'unknown' },
  { id: 'hub-a', label: '랜딩', role: 'page' },
  { id: 'hub-b', label: '초대', role: 'page' },
  { id: 'left-a', label: '워크스페이스', role: 'page' },
  { id: 'left-b', label: '프로젝트', role: 'page' },
  { id: 'right-a', label: '초대 수락', role: 'component' },
  { id: 'action-a', label: '초대 확정', role: 'function' },
];
const edges: DiagramEdge[] = [
  { id: 'root-a', source: 'root', target: 'hub-a' },
  { id: 'root-b', source: 'root', target: 'hub-b' },
  { id: 'a-left-a', source: 'hub-a', target: 'left-a' },
  { id: 'a-left-b', source: 'hub-a', target: 'left-b' },
  { id: 'b-right-a', source: 'hub-b', target: 'right-a' },
  { id: 'right-action-a', source: 'right-a', target: 'action-a' },
];

function overlaps(
  a: { position: { x: number; y: number }; width: number; height: number },
  b: { position: { x: number; y: number }; width: number; height: number },
) {
  return a.position.x < b.position.x + b.width
    && a.position.x + a.width > b.position.x
    && a.position.y < b.position.y + b.height
    && a.position.y + a.height > b.position.y;
}

function edgeCrossesNode(
  points: readonly { x: number; y: number }[],
  node: { position: { x: number; y: number }; width: number; height: number },
) {
  const left = node.position.x + 3;
  const right = node.position.x + node.width - 3;
  const top = node.position.y + 3;
  const bottom = node.position.y + node.height - 3;
  return points.slice(1).some((point, index) => {
    const from = points[index];
    if (from.x === point.x) return from.x > left && from.x < right && Math.max(from.y, point.y) > top && Math.min(from.y, point.y) < bottom;
    if (from.y === point.y) return from.y > top && from.y < bottom && Math.max(from.x, point.x) > left && Math.min(from.x, point.x) < right;
    return false;
  });
}

describe('information layout', () => {
  it('페이지·컴포넌트·기능 순서로 셀 높이를 줄인다', () => {
    expect(informationNodeSize('page').height).toBeGreaterThan(informationNodeSize('component').height);
    expect(informationNodeSize('component').height).toBeGreaterThan(informationNodeSize('function').height);
  });

  it('Heymoa를 최좌단에 두고 모든 연결을 왼쪽에서 오른쪽으로 보낸다', () => {
    const index = indexInformationTree(nodes, edges);
    const visible = visibleInformationGraph(index, defaultExpandedNodeIds(index));
    const result = layoutInformationTree(index, new Set(visible.nodes.map((node) => node.id)));
    const root = result.nodes.find((node) => node.id === 'root')!;

    expect(root.position.x).toBe(0);
    expect(root.position.y + root.height / 2).toBe(0);
    expect(result.nodes.filter((node) => node.id !== root.id).every((node) => node.position.x > root.position.x)).toBe(true);
    const nodeById = new Map(result.nodes.map((node) => [node.id, node]));
    expect(result.edges.every((edge) => (
      nodeById.get(edge.target)!.position.x > nodeById.get(edge.source)!.position.x
    ))).toBe(true);
    const bounds = centeredInformationBounds(result, 'root');
    expect(bounds.x).toBe(0);
    expect(bounds.y + bounds.height / 2).toBe(0);
  });

  it('area 없이 페이지와 컴포넌트를 다른 열에 두고 기능을 컴포넌트 오른쪽에 잇는다', () => {
    const index = indexInformationTree(nodes, edges);
    const result = layoutInformationTree(index, new Set(nodes.map((node) => node.id)));
    const page = result.nodes.find((node) => node.id === 'hub-b')!;
    const component = result.nodes.find((node) => node.id === 'right-a')!;
    const action = result.nodes.find((node) => node.id === 'action-a')!;

    expect(result.groups).toEqual([]);
    expect(page.boundary).toBeUndefined();
    expect(component.boundary).toBeUndefined();
    expect(component.position.x).toBeGreaterThan(page.position.x);
    expect(action.position.x).toBeGreaterThan(component.position.x);
  });

  it('실제 IA를 역할이 섞이지 않는 단방향 열로 배치한다', () => {
    const diagram = getDiagram('ia.01');
    expect(diagram && isNodeDiagram(diagram)).toBe(true);
    if (!diagram || !isNodeDiagram(diagram)) return;
    const index = indexInformationTree(diagram.nodes, diagram.edges);
    const result = layoutInformationTree(index, new Set(diagram.nodes.map((node) => node.id)));
    const left = Math.min(...result.nodes.map((node) => node.position.x));
    const right = Math.max(...result.nodes.map((node) => node.position.x + node.width));
    const top = Math.min(...result.nodes.map((node) => node.position.y));
    const bottom = Math.max(...result.nodes.map((node) => node.position.y + node.height));

    expect(result.nodes).toHaveLength(diagram.nodes.length);
    expect(result.groups).toEqual([]);
    expect(result.nodes.every((node) => node.boundary === undefined)).toBe(true);
    const pageXs = new Set(result.nodes.filter((node) => node.role === 'page').map((node) => node.position.x));
    const componentXs = new Set(result.nodes.filter((node) => node.role === 'component').map((node) => node.position.x));
    expect([...pageXs].some((x) => componentXs.has(x))).toBe(false);
    const nodeById = new Map(result.nodes.map((node) => [node.id, node]));
    expect(result.edges.every((edge) => (
      nodeById.get(edge.target)!.position.x > nodeById.get(edge.source)!.position.x
    ))).toBe(true);
    expect(right - left).toBeLessThanOrEqual(4500);
    expect(bottom - top).toBeLessThanOrEqual(1600);
    expect((right - left) / (bottom - top)).toBeGreaterThanOrEqual(1.35);
    expect((right - left) / (bottom - top)).toBeLessThanOrEqual(4.5);
    for (let a = 0; a < result.nodes.length; a += 1) {
      for (let b = a + 1; b < result.nodes.length; b += 1) {
        expect(overlaps(result.nodes[a], result.nodes[b]), `${result.nodes[a].id} overlaps ${result.nodes[b].id}`).toBe(false);
      }
    }
    expect(routeInformationEdges(result).every((edge) => (edge.points?.length ?? 0) >= 2)).toBe(true);
    const routed = routeInformationEdges(result);
    for (const edge of routed) {
      expect(edge.points?.slice(1).every((point, index) => {
        const from = edge.points![index];
        return from.x === point.x || from.y === point.y;
      }), `${edge.id} has a diagonal segment: ${JSON.stringify(edge.points)}`).toBe(true);
      expect(edge.points?.slice(1).every((point, index) => {
        const from = edge.points![index];
        return from.y !== point.y || point.x >= from.x;
      }), `${edge.id} routes right-to-left`).toBe(true);
      const crossings = result.nodes.filter((node) => node.id !== edge.source && node.id !== edge.target
        && edgeCrossesNode(edge.points ?? [], node));
      expect(crossings.map((node) => node.id), `${edge.id} crosses nodes`).toEqual([]);
    }
    const routedBounds = centeredInformationBounds({ ...result, edges: routed }, 'root');
    expect(routed.flatMap((edge) => edge.points ?? []).every((point) => (
      point.x >= routedBounds.x
      && point.x <= routedBounds.x + routedBounds.width
      && point.y >= routedBounds.y
      && point.y <= routedBounds.y + routedBounds.height
    ))).toBe(true);
  });
});
