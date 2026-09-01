# 실시간 정리 레일 — 후보·근거 표시와 원장 수렴

> 구현된 판이다. Note 화면 오른쪽 레일이 회의 중 생성된 맥락 후보를 사건 카드로
> 보여주고, 근거 전사로 점프하며, 연결이 끊기거나 전달 순서가 바뀌어도 server의
> 최신 원장으로 수렴한다.

- 이슈: [APP-454](https://linear.app/minswon/issue/APP-454) — 실시간·후처리 후보 변경 내역 표시
- 프로젝트: [PRO-33 회의 중 맥락 연결](../../prd.md)
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음 — `contracts/specs/openapi3-server.yml`의
  `GET /v1/notes/{noteId}/context-candidates` · 같은 경로의 `{candidateId}/revisions`,
  `contracts/specs/asyncapi-web-server.yml`의 `context.candidate.changed` ·
  `context.classification.batch.applied`를 **소비**만 한다
- 근거 계약·ADR: 위 두 계약 (APP-459가 확정) · [APP-452 spec](../APP-452/spec.md)
- 읽은 문서: docs `origin/main @ 308125e`

## 문제

server와 heymoa-ai가 후보와 revision을 만들어도 web에 표시 표면이 없어 사용자가
결과를 확인할 수 없었다. WS 전달은 best-effort라(전달 보장 없음, 구독 상한·권한
재검사 시 오류 프레임 없이 구독만 해제 — asyncapi의 delivery 노트가 정본)
이벤트만 쌓는 화면은 새로고침·재연결·회의 종료 뒤에 비고, 중복·역순 전달과
revision 누락도 화면 오류로 이어진다.

탐색 브랜치(`feature/app-454-realtime-context-rail`)로 디자인과 계약 왕복을 먼저
검증했고, 그 사이 dev에 들어간 에이전트 챗(APP-489)·화자 지정(APP-493)과 겹치지
않게 dev 기준으로 재작성해 병합했다.

## 설계

heymoa-web의 실시간 4계층 규칙(`harness` rule `architecture`)을 그대로 쓴다.
새 채널은 만들지 않고 기존 노트 토픽 WS에 이벤트 두 종을 얹었다.

| 계층 | 파일 | 아는 것 |
|---|---|---|
| transport | `lib/notes/note-topic-client.ts` (기존) | 연결·프레이밍만 |
| protocol | `lib/notes/context-candidates/contract.ts` | 계약의 zod. 생성 타입과 방향성 가드로 드리프트를 tsc가 잡는다 |
| reducer | `lib/notes/context-candidates/reducer.ts` | 순수 함수. 이벤트·스냅샷 → 화면 상태 |
| provider | `components/notes/note-realtime-provider.tsx` | lifecycle 소유, Query 캐시와 수렴 |

수렴 규칙 — **REST 스냅샷이 정본이되 자기보다 새 것을 되돌리지 않는다.**

- WS 이벤트는 화면을 즉시 갱신하고, batch 적용·회의 종료·재연결 catch-up에서
  `invalidateQueries`로 스냅샷 재조회를 걸어 server에 수렴한다.
- 초기 조회가 도는 동안 이벤트가 먼저 닿으면 그 응답은 낡은 시점이다. reducer의
  `snapshot` 분기가 후보는 revision 큰 쪽을, 범위는 스냅샷에 없는 `runKey`를
  보존하며 병합한다.
- 재연결 catch-up은 전사만 비운다(`transcript-reset`). 원장까지 비우면 그 직후
  재조회가 실패했을 때(TanStack 캐시가 남아 `isLoadingError`가 거짓) 다시 채울
  경로가 없다.
- revision이 이어지지 않으면 `needsRefetch`를 sticky로 세우고 스냅샷 도착으로만
  푼다. 토픽이 조용히 해제되는 계약 경로는 종료 전 저주기 안전 폴링이 복구망이다
  (`note-realtime-provider.tsx`의 `CONTEXT_SAFETY_POLL_MS`, 노트 조회의 안전
  폴링과 같은 무늬).
- provider 상태는 `noteId`를 주어로 담고 렌더에서 대조한다 — effect 초기화만
  믿으면 노트 전환 첫 커밋에 이전 노트의 카드·partial이 한 프레임 그려진다.

표시 — design.pen 신판(`L4PpR` 레일 · `owfEJ` 카드 · `ywpDW` 묶음)이 형태의 정본이다.

- 전체 뷰: 오른쪽 레일에 「실시간 정리 / 내 에이전트」 탭
  (`components/notes/note-agent-rail.tsx`). 기록 중 기본은 실시간 정리, 종료 후
  기본은 내 에이전트이고 사용자가 고른 탭은 phase가 바뀌어도 지킨다. 개인 챗은
  탭을 골랐을 때만 셸 패널을 포털로 받는다.
- 사이드 뷰: 레일 자리가 없어 같은 `ContextRail`이 노트 탭으로 내려온다.
  URL 정규화(`normalizeNoteViewQuery`)가 `tab=context`를 사이드 뷰에서만 받는다.
- 사건 카드(`context-candidate-card.tsx`): 제목을 눌러 근거를 펼치고, 근거 행을
  눌러 `segmentId`로 전사의 그 발화로 간다 — `startedAtMs`는 세션별 오프셋이라
  좌표로 쓰지 않는다.
- 분류 커버리지(`lib/notes/context-candidates/timeline.ts`): 적용 범위 사이의
  공백·포화를 전사 축에 얹는다. 종료된 전사(아카이브)는 양끝 공백까지 계산하되,
  범위가 0개면 만들지 않는다 — 분류가 아예 안 돈 회의와 구분할 수 없다.
- 종료된 회의의 레일은 진행형 문구(「계속 쌓입니다」·「실시간 동기화 정상」)를
  걷는다. 처리 내역·상태 문구는 내부 용어(배치·REST·revision)를 쓰지 않는다.
- 첫 스냅샷이 서기 전에는 사건 수를 말하지 않는다 — 조회 중·실패의 0은 잰 값이
  아니다.

목 — 시나리오를 전용 노트로 가둔다(`lib/mocks/context-candidates.ts`). 데모 원장,
후보 조회가 실패하는 노트, server가 실제로 낸 합성 원장
(`lib/notes/context-candidates/__fixtures__/synthetic-ledger-snapshot.json`),
커버리지 행 교체 노트가 각각 있고, 그 외 노트는 빈 원장·없는 노트는 404다.
revision 이력 endpoint는 최신 head만이 아니라 데모 피드의 지난 판까지 오름차순
전체를 낸다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 스냅샷 도착 시 상태 전면 교체 | 초기 조회와 WS 이벤트의 경합에서 방금 온 후보가 사라지고 다음 이벤트까지 화면이 과거로 남는다. 탐색 브랜치가 이 방식이었고 교차 리뷰에서 잡혔다 |
| protocol을 `z.strictObject`로 | 배포 순서가 web을 마지막에 둬서 server가 필드를 먼저 실으면 레일이 통째로 빈다. `z.object`로 모르는 필드를 무시하고, 엄격함은 생성 타입 방향성 가드가 맡는다 (`contract.ts` 머리 주석) |
| 생성 훅 대신 수동 어댑터 계층 | draft 계약 시절의 임시 구조. 계약 확정 후 orval 생성 훅 + `select`로 걷었다 (`lib/notes/context-candidates/ADAPTER.md`) |
| 탐색 브랜치를 그대로 병합 | dev의 APP-489·493과 챗 계약 적응이 충돌하고, 통합 스택·홈랩 실행 계층 등 이슈 밖 변경이 섞여 있었다. dev에서 새 브랜치로 재작성했다 |
| 레일에서 공유 챗 탭 유지 | 공유 챗 자체가 APP-489에서 제거됐다. 남은 두 탭(실시간 정리·내 에이전트)으로 재구성했다 |

## 범위 밖

- **실시간·후처리 차이(추가·수정·유지) 표시** — 후처리 producer가 폐기되며
  `revisionSource`가 `LIVE` 하나로 굳었다(APP-458 합의, `contract.ts`의
  `revisionSourceSchema` 주석). 표시할 두 번째 원천이 없다. 후처리가 부활하면
  값 추가로 넓힌다.
- design.pen G5의 체크박스·담당자·기한·확정 버튼 — 계약에 없는 조작이다. 묶음
  구조와 활자만 썼다.
- 기각(reject) 표면 — v1 범위 밖임을 `lib/notes/context-candidates/scope.test.ts`가
  파일 스캔으로 고정한다.
- 실서버 통합 검증(PRO-33 compose 스택) — 탐색 브랜치의 integration e2e가 참조로
  남아 있고 이번 병합에는 싣지 않았다.

## 실패와 되돌리기

- 후보 조회 실패: 초기 실패는 인라인 재시도로 그린다. 재조회 실패는 그려진 카드를
  유지한다(`isLoadingError`로만 가른다). 실패를 빈 상태로 접지 않는다 — 0건을
  사실로 믿게 된다.
- 분석·후보 경로가 죽어도 전사와 회의 종료는 계속된다 —
  `e2e/context-candidates.spec.ts`가 실패 주입 노트로 고정한다.
- revision 누락: sticky `needsRefetch` → 스냅샷 재조회. 재조회가 실패한 채 batch가
  멎으면 다음 candidate 이벤트가 같은 경로를 다시 연다. 그마저 없으면 안전 폴링이
  마지막 그물이다.
- 파싱 실패는 이벤트 단위로 버려지고 원장은 다음 스냅샷으로 수렴한다. 되돌릴
  데이터는 없다 — web은 읽기 전용 소비자다.

## 열린 질문

- [ ] 없습니다. 탐색 단계의 계약 질문(runKey 형식, occurredAt 정밀도)은 확정
      계약(`RunKey` TSID · `UtcMillisTimestamp`)으로 닫혔고 parser가 그대로 좁힌다.

## 성공 기준

- [x] 회의 중 새 후보가 새로 고침 없이 나타나고 같은 후보가 두 번 서지 않는다
      (`note-realtime-provider.test.tsx`)
- [x] 근거를 눌러 전사의 그 발화로 간다 (`e2e/context-candidates.spec.ts`)
- [x] 재연결·중복·역순 전달 뒤 server 최신 상태와 일치한다 (`reducer.test.ts`의
      snapshot 병합·역순 흡수, catch-up 테스트)
- [x] 분석 실패가 전사 확인과 회의 종료를 막지 않는다 (위 e2e)
- [x] 키보드·스크린리더로 후보·근거·범위를 확인한다 (`context-rail.test.tsx`의
      WAI-ARIA 검사, `note-agent-rail.tsx`의 roving tabIndex)
- [x] server가 실제로 낸 원장이 화면에 그대로 선다 (`synthetic-ledger-rail.spec.ts`)
