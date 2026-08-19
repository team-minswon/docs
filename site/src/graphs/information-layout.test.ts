import { describe, expect, it } from 'vitest';
import { getDiagram } from './catalog';
import {
  defaultExpandedNodeIds,
  indexInformationTree,
  visibleInformationGraph,
} from './information-tree';
import { informationBounds, informationNodeSize, layoutInformationTree, routeInformationEdges } from './information-layout';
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

  it('Heymoa를 왼쪽 맨 위에 두고 모든 연결을 왼쪽에서 오른쪽으로 보낸다', () => {
    const index = indexInformationTree(nodes, edges);
    const visible = visibleInformationGraph(index, defaultExpandedNodeIds(index));
    const result = layoutInformationTree(index, new Set(visible.nodes.map((node) => node.id)));
    const root = result.nodes.find((node) => node.id === 'root')!;

    expect(root.position.x).toBe(0);
    expect(root.position.y).toBe(Math.min(...result.nodes.map((node) => node.position.y)));
    expect(result.nodes.filter((node) => node.id !== root.id).every((node) => node.position.x > root.position.x)).toBe(true);
    const nodeById = new Map(result.nodes.map((node) => [node.id, node]));
    expect(result.edges.every((edge) => (
      nodeById.get(edge.target)!.position.x > nodeById.get(edge.source)!.position.x
    ))).toBe(true);
    const bounds = informationBounds(result);
    expect(bounds.x).toBe(0);
    expect(bounds.y).toBe(root.position.y);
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

  it('실제 IA를 큰 덩어리로 접어 가로가 세로보다 길게 배치한다', () => {
    const diagram = getDiagram('ia.01');
    expect(diagram && isNodeDiagram(diagram)).toBe(true);
    if (!diagram || !isNodeDiagram(diagram)) return;
    const index = indexInformationTree(diagram.nodes, diagram.edges);
    const result = layoutInformationTree(index, new Set(diagram.nodes.map((node) => node.id)));
    const nodeById = new Map(result.nodes.map((node) => [node.id, node]));

    expect(result.nodes).toHaveLength(diagram.nodes.length);
    expect(result.groups).toEqual([]);
    expect(result.nodes.every((node) => node.boundary === undefined)).toBe(true);

    // 부모는 언제나 왼쪽에 온다
    expect(result.edges.every((edge) => (
      nodeById.get(edge.target)!.position.x > nodeById.get(edge.source)!.position.x
    ))).toBe(true);

    // 한 줄기로 펴면 세로 3,000px 을 넘는다. 덩어리로 접어 가로가 더 길어야 한다.
    const width = Math.max(...result.nodes.map((node) => node.position.x + node.width));
    const height = Math.max(...result.nodes.map((node) => node.position.y + node.height));
    expect(height).toBeLessThan(2200);
    expect(width / height).toBeGreaterThan(1);

    for (let a = 0; a < result.nodes.length; a += 1) {
      for (let b = a + 1; b < result.nodes.length; b += 1) {
        expect(overlaps(result.nodes[a], result.nodes[b]), `${result.nodes[a].id} overlaps ${result.nodes[b].id}`).toBe(false);
      }
    }

    const routed = routeInformationEdges(result);
    for (const edge of routed) {
      expect((edge.points?.length ?? 0) >= 2).toBe(true);
      expect(edge.points?.slice(1).every((point, index) => {
        const from = edge.points![index];
        return from.x === point.x || from.y === point.y;
      }), `${edge.id} has a diagonal segment`).toBe(true);
      expect(edge.points?.slice(1).every((point, index) => {
        const from = edge.points![index];
        return from.y !== point.y || point.x >= from.x;
      }), `${edge.id} routes right-to-left`).toBe(true);
      const crossings = result.nodes.filter((node) => node.id !== edge.source && node.id !== edge.target
        && edgeCrossesNode(edge.points ?? [], node));
      expect(crossings.map((node) => node.id), `${edge.id} crosses nodes`).toEqual([]);
    }
  });
});
