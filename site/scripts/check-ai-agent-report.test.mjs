import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const report = readFileSync(new URL('../../architecture/ai-agent/README.md', import.meta.url), 'utf8');
const headings = [...report.matchAll(/^## (.+)$/gm)].map((match) => match[1]);

describe('AI 실행 구조 기술 검토 보고서', () => {
  it('기술 검토 순서로 절을 배치한다', () => {
    expect(headings).toEqual([
      '요약 및 결론',
      '조사 범위와 판정 기준',
      '현행 구조',
      '핵심 아키텍처 판단',
      '채팅 요청 처리',
      '상태·승인·안정성 통제',
      '회의 후 분석',
      '한계와 확인사항',
      '구현 근거',
    ]);
  });

  it('전체도와 상세도 7개를 한 번씩 참조한다', () => {
    const ids = [...report.matchAll(/<ArchitectureGraph id="([^"]+)" \/>/g)].map((match) => match[1]);
    expect(ids).toEqual([
      'agent.overview',
      ...Array.from({ length: 7 }, (_, index) => `agent.0${index + 1}`),
    ]);
  });

  it('결론과 미확인을 보고서에서 구분한다', () => {
    expect(report).toContain('## 요약 및 결론');
    expect(report).toContain('## 한계와 확인사항');
    expect(report).toContain('운영 배포 commit');
    expect(report).toContain('미확인');
  });
});
