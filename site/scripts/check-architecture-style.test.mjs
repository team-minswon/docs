import { describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findOverviewIssues, findStyleIssues } from './check-architecture-style.mjs';

/**
 * 규칙마다 **짝**으로 본다 — 잡아야 하는 문장 하나, 잡으면 안 되는 비슷한 문장 하나.
 *
 * 위반 예시만 두면 정규식을 여기 다시 옮겨 적은 것에 지나지 않아, 규칙이 넓어져
 * 멀쩡한 문장까지 잡기 시작해도 테스트는 계속 초록이다. 오탐 쪽이 진짜 검사다.
 */
const CASES = [
  ['rhetorical-heading', '> **사용자는 무엇을 하는가?**', '> **사용자 여정**은 다섯 단계다.'],
  ['personified-diagram', '| 그림이 말하는 것 | 무엇 |', '그림이 두 장 있다.'],
  ['personified-document', '이 문서가 순서를 진다.', '검색이 느려진다.'],
  ['reading-time-copy', '**10초 안에 읽혀야 하는 것**', '10초면 다 읽는다.'],
  ['question-heading', '## 무엇이 어디에 있나?', '## 무엇이 어디에 있나'],
  ['warning-symbol', '⚠️ 반드시 확인한다.', '주의해서 확인한다.'],
  ['stock-emphasis', '**핵심은 세 가지다.**', '핵심은 세 가지다.'],
  ['generated-idiom', '## 미팅 매니저 — 지는 것이 없다', '잃는 것이 없다.'],
  ['meta-document-intro', '이 문서는 실행 구조를 설명한다.', '이 문서와 저 문서를 나란히 둔다.'],
  ['stock-current-structure', '현재 구조는 세 애플리케이션으로 나뉜다.', '현재 구조를 셋으로 나눈다.'],
  ['stock-next-list', '처리 순서는 다음과 같다.', '처리 순서는 아래 표에 있다.'],
];

const codes = (markdown) => findStyleIssues(markdown).map((issue) => issue.code);

describe('아키텍처 현재 문서 문체 검사', () => {
  it.each(CASES)('%s — 위반은 잡고 비슷한 정상 문장은 넘긴다', (code, bad, good) => {
    expect(codes(bad)).toContain(code);
    expect(codes(good)).not.toContain(code);
  });

  it('규칙 하나가 다른 규칙의 예시까지 잡지는 않는다', () => {
    // 위반 문장이 자기 규칙 **하나만** 울려야 어느 규칙이 왜 걸렸는지 읽을 수 있다.
    for (const [code, bad] of CASES) expect(codes(bad)).toEqual([code]);
  });

  it('실제 현재 문서 여섯은 깨끗하다', async () => {
    // 규칙만 시험하면 검사가 실제 문서를 한 번도 안 본 채로 초록일 수 있다.
    const repo = path.dirname(path.dirname(path.dirname(fileURLToPath(import.meta.url))));
    const dirs = [
      'architecture/information-architecture',
      'architecture/application-architecture',
      'architecture/system-architecture',
      'architecture/cloud-architecture',
      'flows/meeting-lifecycle',
      'flows/ai-agent',
    ];
    for (const dir of dirs) {
      const markdown = await readFile(path.join(repo, dir, 'README.md'), 'utf8');
      expect({ dir, issues: findStyleIssues(markdown) }).toEqual({ dir, issues: [] });
      expect({ dir, issues: findOverviewIssues(path.basename(dir), markdown) })
        .toEqual({ dir, issues: [] });
    }
  });
});

describe('전체 구성 그림이 먼저 온다', () => {
  const d = (...ids) => ids.map((id) => `<Diagram id="${id}" />`).join('\n');
  const only = (name, markdown) => findOverviewIssues(name, markdown).map((i) => i.code);

  it('상세 그림이 순서대로 있으면 통과한다', () => {
    expect(only('system-architecture', d('sa-overview', 'sa-realtime', 'sa-postmeeting'))).toEqual([]);
  });

  it('상세 그림 순서가 뒤바뀌면 잡는다', () => {
    // 존재만 보던 시절에는 이게 통과했다 — 주석이 약속한 "결론부터"가 깨진 채로.
    expect(only('system-architecture', d('sa-overview', 'sa-postmeeting', 'sa-realtime')))
      .toEqual(['detail-order']);
  });

  it('전체 구성 그림이 없거나 뒤에 있으면 잡는다', () => {
    expect(only('system-architecture', d('sa-realtime', 'sa-overview', 'sa-postmeeting')))
      .toEqual(['overview-first']);
    expect(only('information-architecture', '그림 없는 문서')).toEqual(['overview-first']);
  });

  it('id 가 첫 속성이 아니어도 읽는다', () => {
    // `<Diagram caption="…" id="…" />` 를 못 읽던 시절에는 그림이 통째로 안 보였다.
    expect(only('cloud-architecture', '<Diagram caption="현재 구성" id="ca-current" />')).toEqual([]);
  });

  it('규칙이 없는 문서는 판정하지 않는다', () => {
    expect(only('meeting-lifecycle', '그림 없는 문서')).toEqual([]);
  });
});
