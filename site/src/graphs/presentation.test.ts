import { describe, expect, it } from 'vitest';
import { getAllDiagrams } from './catalog';
import { diagramPresentations, presentationFor } from './presentation';

describe('diagramPresentations', () => {
  it('현재 카탈로그 34개를 누락이나 임의 기본값 없이 명시한다', () => {
    const catalogIds = getAllDiagrams().map((diagram) => diagram.id).sort();
    const presentationIds = Object.keys(diagramPresentations).sort();

    expect(catalogIds).toHaveLength(34);
    expect(presentationIds).toEqual(catalogIds);
    expect(Object.values(diagramPresentations).every((item) => (
      item.view.length > 0
      && item.variant.length > 0
      && item.capabilities.length > 0
    ))).toBe(true);
  });

  it.each([
    ['ia.01', 'information', 'central-tree'],
    ['ia.02', 'flow', 'navigation'],
    ['aa.overview', 'application', 'overview'],
    ['aa.01', 'application', 'landscape'],
    ['aa.04', 'application', 'dependency'],
    ['sa.overview', 'runtime', 'overview'],
    ['sa.01', 'runtime', 'topology'],
    ['sa.03', 'runtime', 'data-flow'],
    ['ca.overview', 'deployment', 'overview'],
    ['ca.01', 'deployment', 'nested'],
    ['ca.04', 'flow', 'pipeline'],
    ['ca.05', 'flow', 'incident'],
    ['meeting.01', 'state', 'lifecycle'],
    ['meeting.02', 'sequence', 'interaction'],
    ['meeting.03', 'flow', 'decision'],
    ['agent.overview', 'state', 'full-runtime'],
    ['agent.02', 'state', 'conditional-routing'],
    ['agent.06', 'state', 'parallel-analysis'],
  ] as const)('%s의 표현 방식을 의미로 선택한다', (id, view, variant) => {
    expect(presentationFor(id)).toMatchObject({ view, variant });
  });

  it('등록되지 않은 ID를 조용히 topology로 처리하지 않는다', () => {
    expect(() => presentationFor('other.01')).toThrow(/프레젠테이션 명세/);
  });

  it('IA는 접기 기능 없이 진행 방향만 설명한다', () => {
    expect(presentationFor('ia.01').capabilities).toEqual(['flow-direction']);
  });
});
