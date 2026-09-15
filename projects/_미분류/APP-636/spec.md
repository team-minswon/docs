# 스크립트 화면의 실시간 정리 안내 행을 없앤다

> 스크립트(전사) 화면의 발화 사이에 끼어들던 「이 구간은 실시간 정리에 들어오지 않았습니다」 안내 행을 없앤다. 사용자가 할 수 있는 일이 없는 내부 상태이고, 스크립트는 전사 그 자체라 안내가 끼어들 자리가 아니다.

- 이슈: [APP-636](https://linear.app/minswon/issue/APP-636) — [APP-631](https://linear.app/minswon/issue/APP-631)이 「이 구간에 항목이 더 있을 수 있어요」 행을 먼저 없앴다(web `cd764c2`)
- 프로젝트: 없음 (`_미분류`). 행은 [PRO-33](../../PRO-33-실시간-회의-맥락-분류/prd.md) [APP-452 spec](../../PRO-33-실시간-회의-맥락-분류/spec/APP-452/spec.md) 이 만들었다
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음. 서버 `runs[]` 의 `fromSequence`·`toSequence`·`rawDeltaSaturated`·`semanticUnitSaturated`·`applyStatus` 는 그대로 받는다
- 근거 계약·ADR: 없음
- 읽은 문서: docs `origin/main @ 060d15e`, [APP-635 spec](../APP-635/spec.md)

## 문제

실시간 분류의 반영 실행 구간 목록(`runs`)에서 앞 구간 끝과 다음 구간 시작 사이가 비면, 그리고 종료된 회의에서는 첫 구간 앞·마지막 구간 뒤가 비면, 스크립트 화면이 그 자리에 안내 상자를 그린다.

| 회의 중 | 종료 뒤 |
|---|---|
| 「이 구간은 아직 정리되지 않았습니다 / 스크립트는 계속 기록됩니다」 | 「이 구간은 실시간 정리에 들어오지 않았습니다 / 이 구간의 내용은 스크립트에서 그대로 확인할 수 있습니다」 |

비는 이유는 둘이다. 모델 출력이 전부 버려진 실행(`REJECTED_OUTPUT`, 목록에 안 실린다)과 lane 차단([APP-635](../APP-635/spec.md)). 어느 쪽이든 사용자가 화면에서 할 수 있는 일은 없고, 종료 분석은 전사 전체를 읽으므로 그 구간이 요약에서 빠지는 것도 아니다. 노트 `0RMCME3Z1D0ZZ` 에서는 1:19–1:44 와 8:19–회의 끝 두 상자가 발화 사이에 서 있다.

## 설계

행과 그것을 만드는 코드를 지운다. 스크립트 화면은 전사 행과 전사 공백 행(소리가 없던 구간, `TranscriptGapRow`)만 그린다.

| 지우는 것 | 어디 |
|---|---|
| `withCoverageRows`·`findEdgeGaps`·`ContextTimelineRow`·`MergedTranscriptRow`·`TranscriptEdges` | `lib/notes/proposals/timeline.ts` (파일 삭제) |
| `ContextCoverageGapRow` | `components/notes/proposal-coverage-row.tsx` (파일 삭제) |
| `findCoverageGaps`·`CoverageGap` | `lib/notes/proposals/reducer.ts` |
| 커버리지 행 합성과 그 키(`coverageKey`) | `components/notes/transcript-view.tsx`·`components/notes/note-archive.tsx` |
| 위를 검사하던 테스트 | `timeline.test.ts` 삭제, `reducer.test.ts`·`synthetic-ledger-snapshot.test.ts` 의 구멍 케이스 |

reducer 의 `runs` 상태와 정렬(`sortRanges`)은 명제 레일의 「지금까지 N건」 표시가 쓰므로 남긴다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 행은 두고 문구만 순화 | 어떤 문구든 사용자에게 할 일이 없다. 전사 사이에 시스템 상태를 끼워 넣는 것 자체가 문제다 |
| 회의 중에는 두고 종료 뒤에만 없앰 | 회의 중 「아직 정리되지 않았습니다」도 같은 성격이다. lane 이 막히면 회의 내내 서 있는다 |
| 표시만 끄고 코드는 남김 | 쓰지 않는 코드가 다음 사람을 속인다 |

## 범위 밖

- 실시간 정리 상태를 따로 보여 주는 자리(운영 화면). 필요하면 별도 이슈.
- 서버 `runs` 계약.
