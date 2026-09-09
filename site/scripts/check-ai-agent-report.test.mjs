import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * 이 보고서가 지켜야 하는 **판정 가능한 불변식**만 본다.
 *
 * 절 제목을 통째로 못박으면 완성된 문서를 스냅샷으로 굳힌 것이라, 절을 정당하게
 * 하나 추가하는 것만으로 빨간불이 되고 정작 문서가 결론을 잃어도 알 수 없다.
 * 여기서는 "결론이 먼저 오고 한계가 마지막에 온다"처럼 깨지면 보고서가 못 쓰게 되는
 * 성질만 단언한다.
 */
const report = readFileSync(new URL('../../flows/ai-agent/README.md', import.meta.url), 'utf8');
const sections = [...report.matchAll(/^## (.+)$/gm)].map((match) => match[1].trim());
const rows = [...report.matchAll(/^\|(.+)\|$/gm)].map((match) => match[1]);

describe('AI 실행 구조 기술 검토 보고서', () => {
  it('결론으로 시작하고 한계로 끝난다', () => {
    expect(sections.at(0)).toMatch(/결론/);
    expect(sections.at(-1)).toMatch(/한계/);
  });

  it('판정 기준을 본문 앞쪽에서 밝힌다', () => {
    const at = sections.findIndex((s) => s.includes('판정 기준'));
    expect(at).toBeGreaterThan(0);
    expect(at).toBeLessThan(sections.length / 2);
  });

  it('절 제목이 겹치지 않는다', () => {
    // 겹치면 문서 안 링크(#앵커)가 어느 절로 갈지 정해지지 않는다.
    expect(new Set(sections).size).toBe(sections.length);
  });

  it('미확인을 산문이 아니라 표의 칸으로 남긴다', () => {
    // 본문 어딘가에 "미확인" 이라는 글자가 있는 것과, 무엇이 왜 미확인인지 줄로
    // 세워 둔 것은 다르다. 뒤엣것만 나중에 지울 수 있다.
    const unverified = rows.filter((row) => row.split('|')[0].includes('미확인'));
    expect(unverified.length).toBeGreaterThan(0);
    // 미확인 줄은 "무엇" 만 적고 끝내지 않는다 — 그래서 뭐가 곤란한지가 같이 있어야 한다.
    for (const row of unverified) {
      expect(row.split('|').filter((cell) => cell.trim()).length).toBeGreaterThanOrEqual(2);
    }
  });

  it('전체 구조는 draw.io 를, handoff 상세는 mermaid 를 한 번씩 쓴다', () => {
    // 전체 구조는 배치가 곧 내용이라 draw.io 에 남기고, 세로 한 줄로 흐르는
    // handoff 는 md 안의 mermaid 로 그린다.
    const ids = [...report.matchAll(/<Diagram\b[^>]*?\bid=["']([^"']+)["']/g)].map((m) => m[1]);
    expect(ids).toEqual(['agent-overview']);
    expect(report.match(/```mermaid/g)).toHaveLength(1);
  });
});
