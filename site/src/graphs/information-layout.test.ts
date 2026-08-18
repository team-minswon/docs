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
];
const edges: DiagramEdge[] = [
  { id: 'root-a', source: 'root', target: 'hub-a' },
  { id: 'root-b', source: 'root', target: 'hub-b' },
  { id: 'a-left-a', source: 'hub-a', target: 'left-a' },
  { id: 'a-left-b', source: 'hub-a', target: 'left-b' },
  { id: 'b-right-a', source: 'hub-b', target: 'right-a' },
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

describe('information layout', () => {
  it('페이지·컴포넌트·기능 순서로 셀 높이를 줄인다', () => {
    expect(informationNodeSize('page').height).toBeGreaterThan(informationNodeSize('component').height);
    expect(informationNodeSize('component').height).toBeGreaterThan(informationNodeSize('function').height);
  });

  it('Heymoa를 최좌단의 세로 중앙에 두고 모든 가지를 오른쪽으로 보낸다', () => {
    const index = indexInformationTree(nodes, edges);
    const visible = visibleInformationGraph(index, defaultExpandedNodeIds(index));
    const result = layoutInformationTree(index, new Set(visible.nodes.map((node) => node.id)));
    const root = result.nodes.find((node) => node.id === 'root')!;

    expect(root.position.x).toBe(0);
    expect(root.position.y + root.height / 2).toBe(0);
    expect(result.nodes.filter((node) => node.id !== root.id).every((node) => node.position.x > root.position.x)).toBe(true);
    const nodeById = new Map(result.nodes.map((node) => [node.id, node]));
    expect(result.edges.every((edge) => nodeById.get(edge.target)!.position.x > nodeById.get(edge.source)!.position.x)).toBe(true);
    const bounds = centeredInformationBounds(result, 'root');
    expect(bounds.x).toBe(0);
    expect(bounds.y + bounds.height / 2).toBe(0);
  });

  it('실제 IA 전체 노드를 16:9에 가까운 다행·다열로 배치한다', () => {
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
    expect(right - left).toBeLessThanOrEqual(1900);
    expect(bottom - top).toBeLessThanOrEqual(1000);
    expect((right - left) / (bottom - top)).toBeGreaterThanOrEqual(1.35);
    expect((right - left) / (bottom - top)).toBeLessThanOrEqual(2.2);
    for (let a = 0; a < result.nodes.length; a += 1) {
      for (let b = a + 1; b < result.nodes.length; b += 1) {
        expect(overlaps(result.nodes[a], result.nodes[b]), `${result.nodes[a].id} overlaps ${result.nodes[b].id}`).toBe(false);
      }
    }
    expect(routeInformationEdges(result).every((edge) => (edge.points?.length ?? 0) >= 2)).toBe(true);
    const routed = routeInformationEdges(result);
    const routedBounds = centeredInformationBounds({ ...result, edges: routed }, 'root');
    expect(routed.flatMap((edge) => edge.points ?? []).every((point) => (
      point.x >= routedBounds.x
      && point.x <= routedBounds.x + routedBounds.width
      && point.y >= routedBounds.y
      && point.y <= routedBounds.y + routedBounds.height
    ))).toBe(true);
  });
});
