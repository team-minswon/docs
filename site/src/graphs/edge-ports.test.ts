import { describe, expect, it } from 'vitest';
import { assignEdgePorts, directionChanges, hasUTurn, simplifyOrthogonalPoints } from './edge-ports';
import type { PositionedNode } from './layout';

const nodes: PositionedNode[] = [
  { id: 'hub', label: 'Hub', role: 'service', position: { x: 0, y: 40 }, width: 100, height: 80 },
  { id: 'upper', label: 'Upper', role: 'external', position: { x: 240, y: 0 }, width: 100, height: 50 },
  { id: 'lower', label: 'Lower', role: 'external', position: { x: 240, y: 130 }, width: 100, height: 50 },
];

describe('assignEdgePorts', () => {
  it('같은 면의 연결점을 상대 노드 순서대로 분리한다', () => {
    const assigned = assignEdgePorts(nodes, [
      { id: 'upper-edge', source: 'hub', target: 'upper' },
      { id: 'lower-edge', source: 'hub', target: 'lower' },
    ]);
    const upper = assigned.get('upper-edge')!.source;
    const lower = assigned.get('lower-edge')!.source;
    expect(upper.side).toBe('right');
    expect(lower.side).toBe('right');
    expect(upper.point.y).toBeLessThan(lower.point.y);
    expect(lower.point.y - upper.point.y).toBeGreaterThanOrEqual(6);
    expect(upper.stub.x).toBeGreaterThan(upper.point.x);
  });
});

describe('orthogonal geometry helpers', () => {
  it('중복·일직선 점을 제거하고 굴절을 센다', () => {
    const points = simplifyOrthogonalPoints([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 10 }]);
    expect(points).toEqual([{ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 10 }]);
    expect(directionChanges(points)).toBe(1);
  });

  it('같은 축으로 되돌아가는 경로를 찾는다', () => {
    expect(hasUTurn([{ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 10 }, { x: 5, y: 10 }])).toBe(true);
  });
});
