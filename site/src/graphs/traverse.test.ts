import { describe, expect, it } from 'vitest';
import type { TopologyDiagram } from './schema';
import { trace } from './traverse';

const diagram: TopologyDiagram = {
  id: 'test.trace', kind: 'topology', title: '탐색', description: '탐색', direction: 'RIGHT',
  layers: [], groups: [],
  nodes: ['a', 'b', 'c', 'd'].map((id) => ({ id, label: id, role: 'service' as const })),
  edges: [
    { id: 'a-b', source: 'a', target: 'b' },
    { id: 'b-c', source: 'b', target: 'c' },
    { id: 'c-a', source: 'c', target: 'a' },
    { id: 'd-b', source: 'd', target: 'b' },
  ],
};

describe('trace', () => {
  it('직접 이웃만 찾는다', () => {
    expect([...trace(diagram, 'b', 'neighbors').nodeIds].sort()).toEqual(['a', 'b', 'c', 'd']);
  });

  it('순환해도 downstream 노드를 한 번씩만 찾는다', () => {
    expect([...trace(diagram, 'b', 'downstream').nodeIds].sort()).toEqual(['a', 'b', 'c']);
  });

  it('upstream 노드를 역방향으로 찾는다', () => {
    expect([...trace(diagram, 'b', 'upstream').nodeIds].sort()).toEqual(['a', 'b', 'c', 'd']);
  });

  it('없는 노드는 빈 결과를 반환한다', () => {
    expect(trace(diagram, 'ghost', 'neighbors').nodeIds.size).toBe(0);
  });
});
