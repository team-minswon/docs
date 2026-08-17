import { describe, expect, it } from 'vitest';
import type { DiagramEdge, DiagramNode } from './schema';
import {
  defaultExpandedNodeIds,
  hiddenDescendantCount,
  indexInformationTree,
  visibleInformationGraph,
} from './information-tree';

const nodes: DiagramNode[] = [
  { id: 'root', label: 'Heymoa', role: 'unknown' },
  { id: 'landing', label: '랜딩페이지', role: 'page' },
  { id: 'workspace', label: '워크스페이스', role: 'page' },
  { id: 'sidebar', label: '사이드 바', role: 'component' },
  { id: 'switch', label: '워크스페이스 전환', role: 'function' },
  { id: 'create', label: '워크스페이스 생성', role: 'function' },
];

const edges: DiagramEdge[] = [
  { id: 'root-landing', source: 'root', target: 'landing' },
  { id: 'landing-workspace', source: 'landing', target: 'workspace' },
  { id: 'workspace-sidebar', source: 'workspace', target: 'sidebar' },
  { id: 'sidebar-switch', source: 'sidebar', target: 'switch' },
  { id: 'sidebar-create', source: 'sidebar', target: 'create' },
];

describe('information tree visibility', () => {
  it('기본 보기에서 루트와 페이지를 펼치고 컴포넌트 아래 기능은 접는다', () => {
    const index = indexInformationTree(nodes, edges);
    const expanded = defaultExpandedNodeIds(index);
    const visible = visibleInformationGraph(index, expanded);

    expect([...expanded]).toEqual([]);
    expect(visible.nodes.map((node) => node.id)).toEqual(['root', 'landing', 'workspace', 'sidebar']);
    expect(visible.edges.map((edge) => edge.id)).toEqual([
      'root-landing',
      'landing-workspace',
      'workspace-sidebar',
    ]);
    expect(hiddenDescendantCount(index, 'sidebar', new Set(visible.nodes.map((node) => node.id)))).toBe(2);
  });

  it('한 컴포넌트를 펼쳐도 다른 가지의 접힘 상태는 바꾸지 않는다', () => {
    const branchNodes: DiagramNode[] = [
      ...nodes,
      { id: 'settings', label: '설정', role: 'component' },
      { id: 'account', label: '계정 변경', role: 'function' },
    ];
    const branchEdges: DiagramEdge[] = [
      ...edges,
      { id: 'workspace-settings', source: 'workspace', target: 'settings' },
      { id: 'settings-account', source: 'settings', target: 'account' },
    ];
    const index = indexInformationTree(branchNodes, branchEdges);
    const expanded = defaultExpandedNodeIds(index);
    expanded.add('sidebar');
    const visible = visibleInformationGraph(index, expanded);

    expect(visible.nodes.map((node) => node.id)).toContain('switch');
    expect(visible.nodes.map((node) => node.id)).not.toContain('account');
    expect(hiddenDescendantCount(index, 'settings', new Set(visible.nodes.map((node) => node.id)))).toBe(1);
  });

  it('기본 보기에서는 컴포넌트 안의 하위 컴포넌트도 접는다', () => {
    const nestedNodes: DiagramNode[] = [
      ...nodes,
      { id: 'alerts', label: '받은 알림', role: 'component' },
      { id: 'invite-alert', label: '초대 알림', role: 'function' },
    ];
    const nestedEdges: DiagramEdge[] = [
      ...edges,
      { id: 'sidebar-alerts', source: 'sidebar', target: 'alerts' },
      { id: 'alerts-invite', source: 'alerts', target: 'invite-alert' },
    ];
    const index = indexInformationTree(nestedNodes, nestedEdges);
    const visible = visibleInformationGraph(index, defaultExpandedNodeIds(index));

    expect(visible.nodes.map((node) => node.id)).toContain('sidebar');
    expect(visible.nodes.map((node) => node.id)).not.toContain('alerts');
  });

  it('진입점이 둘인 IA도 두 가지를 모두 표시한다', () => {
    const forestNodes: DiagramNode[] = [
      { id: 'a', label: 'A', role: 'page' },
      { id: 'a1', label: 'A 기능', role: 'function' },
      { id: 'b', label: 'B', role: 'page' },
      { id: 'b1', label: 'B 기능', role: 'function' },
    ];
    const forestEdges: DiagramEdge[] = [
      { id: 'a-a1', source: 'a', target: 'a1' },
      { id: 'b-b1', source: 'b', target: 'b1' },
    ];
    const index = indexInformationTree(forestNodes, forestEdges);
    const visible = visibleInformationGraph(index, defaultExpandedNodeIds(index));

    expect(index.roots).toEqual(['a', 'b']);
    expect(visible.nodes.map((node) => node.id)).toEqual(['a', 'b']);
  });
});
