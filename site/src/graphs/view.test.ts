import { describe, expect, it } from 'vitest';
import { resolveDiagramView } from './view';

describe('resolveDiagramView', () => {
  it.each([
    ['ia.01', 'topology', 'information'],
    ['ia.02', 'topology', 'flow'],
    ['aa.04', 'topology', 'application'],
    ['sa.02', 'topology', 'runtime'],
    ['ca.08', 'topology', 'deployment'],
    ['meeting.01', 'state', 'state'],
    ['meeting.02', 'sequence', 'sequence'],
    ['meeting.03', 'topology', 'flow'],
  ] as const)('%s를 %s 관점으로 분류한다', (id, kind, expected) => {
    expect(resolveDiagramView(id, kind)).toBe(expected);
  });

  it('등록되지 않은 그래프를 추측하지 않는다', () => {
    expect(() => resolveDiagramView('other.01', 'topology')).toThrow(/프레젠테이션 명세/);
  });
});
