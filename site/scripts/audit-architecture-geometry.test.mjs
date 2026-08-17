import { describe, expect, it } from 'vitest';
import {
  AUDIT_ROUTES,
  FOCUS_AUDIT_IDS,
  pathHitsRect,
  pointTouchesRectangleBorder,
  rectanglesOverlap,
  rectangleTouchesBorder,
} from './audit-architecture-geometry.mjs';

describe('architecture geometry audit', () => {
  it('AA·SA·CA·AI 전체 구성도를 캡처 대상에 포함한다', () => {
    expect(AUDIT_ROUTES['/architecture/application-architecture/'][0]).toBe('aa.overview');
    expect(AUDIT_ROUTES['/architecture/system-architecture/'][0]).toBe('sa.overview');
    expect(AUDIT_ROUTES['/architecture/cloud-architecture/'][0]).toBe('ca.overview');
    expect(AUDIT_ROUTES['/architecture/ai-agent/'][0]).toBe('agent.overview');
    expect(Object.values(AUDIT_ROUTES).flat()).toHaveLength(34);
    expect([...FOCUS_AUDIT_IDS]).toEqual(['aa.overview', 'sa.overview', 'ca.overview', 'agent.overview']);
  });

  it('화살표 끝점이 노드 테두리에 실제로 닿는지 구분한다', () => {
    const node = { left: 20, top: 20, right: 80, bottom: 60 };
    expect(pointTouchesRectangleBorder({ x: 20, y: 40 }, node)).toBe(true);
    expect(pointTouchesRectangleBorder({ x: 50, y: 40 }, node)).toBe(false);
    expect(pointTouchesRectangleBorder({ x: 5, y: 40 }, node)).toBe(false);
  });

  it('맞닿지 않은 사각형과 실제로 겹친 사각형을 구분한다', () => {
    expect(rectanglesOverlap(
      { left: 0, top: 0, right: 10, bottom: 10 },
      { left: 11, top: 0, right: 20, bottom: 10 },
    )).toBe(false);
    expect(rectanglesOverlap(
      { left: 0, top: 0, right: 10, bottom: 10 },
      { left: 9, top: 0, right: 20, bottom: 10 },
    )).toBe(true);
  });

  it('경로 표본이 사각형 내부를 지나는지 찾는다', () => {
    expect(pathHitsRect(
      [{ x: 0, y: 5 }, { x: 10, y: 5 }, { x: 20, y: 5 }],
      { left: 8, top: 0, right: 12, bottom: 10 },
    )).toBe(true);
    expect(pathHitsRect(
      [{ x: 0, y: 20 }, { x: 20, y: 20 }],
      { left: 8, top: 0, right: 12, bottom: 10 },
    )).toBe(false);
  });

  it('영역 제목이 다른 영역의 테두리에 닿는지 구분한다', () => {
    const boundary = { left: 0, top: 0, right: 100, bottom: 100 };
    expect(rectangleTouchesBorder({ left: 20, top: -1, right: 50, bottom: 8 }, boundary)).toBe(true);
    expect(rectangleTouchesBorder({ left: 20, top: 20, right: 50, bottom: 40 }, boundary)).toBe(false);
  });
});
