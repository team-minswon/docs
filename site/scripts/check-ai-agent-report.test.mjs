import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const report = readFileSync(new URL('../../flows/ai-agent/README.md', import.meta.url), 'utf8');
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
    ]);
  });

  it('전체 구조는 draw.io 를, handoff 상세는 mermaid 를 한 번씩 쓴다', () => {
    // 전체 구조는 배치가 곧 내용이라 draw.io 에 남기고, 세로 한 줄로 흐르는
    // handoff 는 md 안의 mermaid 로 그린다.
    const ids = [...report.matchAll(/<Diagram id="([^"]+)"/g)].map((match) => match[1]);
    expect(ids).toEqual(['agent-overview']);
    expect(report.match(/```mermaid/g)).toHaveLength(1);
    expect(report).toContain('{provider} · Provider subgraph');
  });

  it('결론과 미확인을 보고서에서 구분한다', () => {
    expect(report).toContain('## 요약 및 결론');
    expect(report).toContain('## 한계와 확인사항');
    expect(report).toContain('운영 배포 commit');
    expect(report).toContain('미확인');
  });
});
