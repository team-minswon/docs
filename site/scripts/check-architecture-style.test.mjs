import { describe, expect, it } from 'vitest';
import { findOverviewIssues, findStyleIssues } from './check-architecture-style.mjs';

describe('아키텍처 현재 문서 문체 검사', () => {
  it.each([
    ['> **사용자는 무엇을 하는가?**', 'rhetorical-heading'],
    ['| 그림이 말하는 것 | 무엇 |', 'personified-diagram'],
    ['이 문서가 순서를 진다.', 'personified-document'],
    ['**10초 안에 읽혀야 하는 것**', 'reading-time-copy'],
    ['## 무엇이 어디에 있나?', 'question-heading'],
    ['⚠️ 반드시 확인한다.', 'warning-symbol'],
    ['**핵심은 세 가지다.**', 'stock-emphasis'],
    ['## 미팅 매니저 — 지는 것이 없다', 'generated-idiom'],
    ['이 그림에서 읽어야 하는 것 넷.', 'generated-idiom'],
    ['이 문서는 실행 구조를 설명한다.', 'meta-document-intro'],
    ['앞부분에서 이 문서에서는 화면을 다룬다.', 'meta-document-intro'],
    ['현재 구조는 세 애플리케이션으로 나뉜다.', 'stock-current-structure'],
    ['처리 순서는 다음과 같다.', 'stock-next-list'],
  ])('%s를 %s 문제로 찾는다', (markdown, code) => {
    expect(findStyleIssues(markdown).map((issue) => issue.code)).toContain(code);
  });

  it('기술 용어 AI와 설명형 문장은 허용한다', () => {
    expect(findStyleIssues('AI 서비스는 내부 API를 호출한다.')).toEqual([]);
  });

  it('AA·SA·CA 첫 그래프와 기존 상세 그래프를 함께 검사한다', () => {
    expect(findOverviewIssues('application-architecture', [
      '<ArchitectureGraph id="aa.overview" />',
      ...Array.from({ length: 4 }, (_, index) => `<ArchitectureGraph id="aa.0${index + 1}" />`),
    ].join('\n'))).toEqual([]);
    expect(findOverviewIssues('system-architecture', '<ArchitectureGraph id="sa.01" />')).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: 'overview-first' }),
      expect.objectContaining({ code: 'missing-detail-graph' }),
    ]));
    expect(findOverviewIssues('cloud-architecture', [
      '<ArchitectureGraph id="ca.overview" />',
      ...Array.from({ length: 8 }, (_, index) => `<ArchitectureGraph id="ca.0${index + 1}" />`),
    ].join('\n'))).toEqual([]);
  });
});
