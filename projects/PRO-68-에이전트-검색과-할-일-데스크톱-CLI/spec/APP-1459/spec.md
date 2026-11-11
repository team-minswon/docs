# ai 가 회의록에만 남은 결정·할 일을 승인 판으로 따라잡고, 회의 승인마다 사건을 받는다

- 이슈: [APP-1459](https://linear.app/minswon/issue/APP-1459) — 부모 [APP-1368](https://linear.app/minswon/issue/APP-1368), 후속 [APP-1462](https://linear.app/minswon/issue/APP-1462)(ai 색인) · [APP-1463](https://linear.app/minswon/issue/APP-1463)(MCP 검색)
- 프로젝트: [PRO-68 에이전트 검색과 할 일 관리, 데스크톱 CLI](../../prd.md)
- 영향받는 서비스: heymoa-server · heymoa-ai(받는 쪽은 APP-1462)
- 계약 변경: `contracts/specs/openapi3-server.yml` 에 `GET /internal/v1/projects/{projectId}/meeting-records/changes` 추가(server 생성물). [`contracts/server-ai.md`](../../../../contracts/server-ai.md) §7 큐 메시지 표에 `MEETING_REVIEW_APPROVED` 추가. heymoa-web 사본은 `/internal/**` 를 빼므로 web 계약은 그대로다
- 근거 문서: [APP-1460 spec](../APP-1460/spec.md)(회의록 항목을 외부 에이전트에 보이는 결정) · [APP-1269 spec](../../../PRO-48-명제-관계-온톨로지-재정립/spec/APP-1269/spec.md)(회의록 포함과 프로젝트 반영 분리)
- 읽은 문서: docs `origin/main @ a8601f3` · heymoa-server `pro-68/에이전트-검색과-할-일-데스크톱-CLI @ 07cf529a`

## 무엇이 문제인가

### 회의록에만 남은 결정·할 일은 ai 색인에 없다

검토에서 결정(`DECISION`)과 할 일(`ACTION_ITEM`)은 회의록 포함(`included`)과 프로젝트 반영(`projectSelected`)을 따로 고른다(APP-1269). 프로젝트 반영의 기본값은 꺼짐이다. 승인하면 `isProjectIncluded()` 가 참인 항목만 프로젝트 지식이 된다.

ai 의 지식 색인은 server 의 `GET /internal/v1/projects/{id}/knowledge/changes` 를 승인 판(`approvalVersion`)으로 따라잡는다. 이 변경분은 영속 모듈의 `projectIncluded()` 조건(`ProjectApprovalPredicate.kt`)으로 걸러진다. 그래서 회의록에만 남긴 결정·할 일은 ai 가 모르고, 검색에도 안 잡힌다. APP-1460 이 이 항목을 MCP `get_meeting_record` 로 보이게 했지만 검색(APP-1463)은 여전히 못 찾는다.

### ai 는 승인을 모른다

server 가 아웃박스로 ai 에 보내는 사건은 `MEETING_ANALYSIS_REQUESTED` · `NOTE_DELETION_RECONNECTION_REQUESTED` · `PROJECT_ANALYSIS_REQUESTED` · `NOTE_DELETED` · `PROJECT_DELETED` · `CHAT_DELETED` 뿐이다([server-ai.md](../../../../contracts/server-ai.md) §7). 회의 승인 사건은 없다. 이 문제는 회의록 축만이 아니라 지금 있는 지식 축에도 있다 — 추가안 조사 때(10/27) ai 는 회의 분석이 돌 때(`ProjectCandidateService.collect_targets`)만 지식 색인을 따라잡았다. 그래서 승인과 다음 회의 분석 사이에는 검색이 낡은 판을 읽는다. ai 코드는 이번 spec 에서 다시 열어 보지 않았다.

### 승인 전에 쌓인 회의는 사건을 받은 적이 없다

사건을 새로 내기 시작해도 배포 전에 승인된 회의는 사건이 없다. 그 회의들의 회의록 전용 항목은 누군가 한 번 따라잡기를 일으켜야 색인에 들어간다.

### 지금 코드

| 무엇 | 어디 | 사실 |
|---|---|---|
| 지식 변경분 | `GetProjectKnowledgeChangesService` · `ProjectKnowledgeController.changes` | `REPEATABLE_READ` · `REQUIRES_NEW` 읽기. `ReadProjectKnowledgeHandler.requireProject` 가 멤버 확인과 판 고정(커서의 판과 프로젝트 판이 다르면 충돌)을 한다. 커서는 `판:마지막 항목 ID`(`ProjectKnowledgeChangeCursorCodec`), `limit` 1~500 기본 100 |
| 회의 승인 | `ApproveMeetingReviewHandler` | 프로젝트 → 회의 → 검토본 잠금 아래 한 `REPEATABLE_READ` 트랜잭션. 같은 요청의 재생(`readBasis.replay`)은 저장한 결과를 돌려주고 일찍 끝난다 |
| 승인 기록 | `MeetingApproval` | `projectId` · `noteId`(노트가 지워지면 비어 있음) · `approvedBy` · `approvalVersion`. 한 번 넣으면 바뀌지 않는다 |
| 프로젝트 판 | `Project.approvalVersion` | 회의 승인뿐 아니라 할 일 만들기·고치기도 올린다 |
| 아웃박스 | `outbox_events` · `OutboxEvent.of` | 업무 행과 같은 트랜잭션에 쓴다. 페이로드는 식별자만, 2KB 상한. 발행기는 `eventType` 마다 `OutboxDispatcher` 하나(`NoteDeletedDispatcher` 가 `Destination.AI` 로 보낸다) |
| ai 큐 | §7 | Standard 큐라 중복 수신이 정상이다. 처리기가 없는 `eventType` 은 WARN 후 지운다(DLQ 로 가지 않는다) |
| 승인 뒤 검토본 | `MeetingReview` | 승인 뒤 바뀌지 않는다. 회의록 전용 항목은 노트 삭제로만 사라진다 |

## 이렇게 만든다

```mermaid
sequenceDiagram
    participant W as 멤버(web)
    participant S as heymoa-server
    participant O as outbox_events
    participant Q as SQS heymoa-ai
    participant A as heymoa-ai (APP-1462)
    W->>S: 회의 최종 검토 확정
    S->>S: 승인 트랜잭션 (지식 노드·할 일·승인 기록)
    S->>O: MEETING_REVIEW_APPROVED (같은 트랜잭션)
    O-->>Q: 발행기 (커밋 뒤)
    Q-->>A: 사건
    A->>S: GET .../knowledge/changes?since=지식 축 판
    A->>S: GET .../meeting-records/changes?since=회의록 축 판
    Note over A: 축마다 판을 따로 두고 판 비교로 멱등
```

### 1. 회의록 항목 변경분 경로

`GET /internal/v1/projects/{projectId}/meeting-records/changes?workspaceId=&requestedBy=&since=&cursor=&limit=`

- **모양은 지식 변경분과 같다.** 같은 매개변수와 검증(`since` 0 이상, `limit` 1~500 기본 100, 커서 형식 `판:항목 ID`)이고, 같은 트랜잭션 성격(`REPEATABLE_READ`, `REQUIRES_NEW`)으로 읽는다. 권한과 판 고정은 `ReadProjectKnowledgeHandler.requireProject` 를 그대로 쓴다 — `requestedBy` 가 그 워크스페이스 멤버가 아니거나 프로젝트가 그 워크스페이스에 없으면 지식 변경분과 같은 오류이고, 커서의 판과 지금 프로젝트 판이 다르면 충돌(처음부터 다시)이다. ai 쪽 어댑터가 두 경로를 같은 코드로 다룰 수 있게 하려는 것이다.
- **대상은 회의록 전용 항목이다.** 승인된 검토본(승인 기록이 그 프로젝트의 것)의 항목 가운데 `included=true`, 종류가 `DECISION`·`ACTION_ITEM`, `projectSelected=false` 인 것. 조건은 `ProjectApprovalPredicate.kt` 의 `projectIncluded()` 옆에 `recordOnly()` 로 둔다. 프로젝트에 반영된 항목은 이미 지식 축에 있어 두 축이 겹치지 않는다.
- **「변경」은 승인 한 번뿐이다.** 검토본은 승인 뒤 바뀌지 않으므로 `since` 는 승인 기록의 `approvalVersion` 과 비교한다(`approval_version > since`). 노트가 지워진 승인(`noteId` 없음)의 항목은 검토본과 함께 사라져 나오지 않는다.
- **순서와 커서.** 항목 ID 오름차순이고, 다음 쪽 커서는 첫 쪽이 본 프로젝트 판과 마지막 항목 ID 다. 그 사이 프로젝트 판이 오르면(다른 회의 승인이든 할 일 변경이든) 충돌이다 — 지식 축과 같은 규칙이다.
- **응답.** `{approvalVersion, items[], hasMore, nextCursor}`. 마지막 쪽의 `approvalVersion` 이 다음 따라잡기의 `since` 다(지식 축과 같다). 항목은 `{itemId, revision, noteId, approvalVersion, kind, content, assignee, due, evidence[]}` 이다.
  - `approvalVersion` 은 그 항목을 승인한 판이다. ai 가 축의 판을 올릴 때 쓴다.
  - `assignee` 는 담당을 받는 종류(`ACTION_ITEM`)에만 있고 `{type, id, name}` 이다. 이름은 화면 검토 응답과 같은 풀이(`AssigneeHandler`)다. 한 사람으로 풀리지 않은 회의 라벨은 `{type: SPEAKER_LABEL, label}` 이다.
  - `evidence` 는 인용 발화 ID 목록이다. 원문은 싣지 않는다 — 색인은 항목 내용으로 하고, 근거 원문은 ai 가 이미 갖고 있는 전사 색인이 갖는다.
- **`ended` 는 없다.** 회의록 전용 항목이 사라지는 길은 노트 삭제뿐이고, ai 는 기존 `NOTE_DELETED` 로 그 노트의 행을 지운다(APP-1462).
- **자리.** 서비스 `GetMeetingRecordChangesService`(project `application`), 조회는 `ProjectKnowledgeQueryDao` 에 메서드 하나(구현은 영속 모듈), 컨트롤러는 `ProjectKnowledgeController` 에 메서드 하나, 응답 DTO 와 커서는 지식 변경분 옆이다. 계약은 DocsTest 하나로 생성한다.

### 2. 회의 승인 사건

- `ProjectAnalysisOutboxEvent` 에 `MEETING_REVIEW_APPROVED` 를 더한다. 이 enum 의 KDoc 이 「project 가 아웃박스로 내보내는 이벤트」라 자리가 맞다.
- **`ApproveMeetingReviewHandler` 의 승인 트랜잭션 안에서** 승인 기록을 남긴 뒤 아웃박스에 쓴다. 승인이 롤백되면 사건도 없다. 같은 요청의 재생은 일찍 끝나므로 사건을 두 번 쓰지 않는다.
- `aggregateId` 는 `projectId`, `groupKey` 는 없다(Standard 큐). 페이로드는 `{projectId, workspaceId, noteId, approvalVersion, approvedBy, approvedAt}` 이다. 식별자와 판·시각뿐이다. `approvedBy` 는 ai 가 변경분 경로를 부를 때 `requestedBy` 로 쓴다.
- 발행기는 `MeetingReviewApprovedDispatcher` 하나로 `NoteDeletedDispatcher` 와 같은 모양이다 — `Destination.AI`(ai `heymoa-ai` 큐)로 보낸다.
- **이 사건은 두 축을 다 깨운다.** ai(APP-1462)는 받으면 회의록 축과 지식 축을 둘 다 따라잡는다. 지식 축이 회의 분석 때만 따라잡던 문제도 이것으로 풀린다.

### 3. 이미 승인된 회의 채우기 — Flyway 마이그레이션

배포 전에 승인된 회의는 사건이 없다. **Flyway 마이그레이션 하나가 프로젝트마다 `MEETING_REVIEW_APPROVED` 행을 한 번 넣는다**(사용자 결정, 10/27). server 배포에 실려 자동으로 돈다. 선례는 `V20261022_0846__notification_backfill.sql` 이다.

- **대상.** 노트가 남아 있는 승인 기록이 하나라도 있는 프로젝트마다 행 하나. 그 프로젝트에서 판이 가장 높은 그런 승인 기록으로 `noteId`·`approvalVersion`·`approvedAt` 을 채운다. ai 는 판 비교로 따라잡으므로 `since=0` 부터 두 축을 처음 읽으며 그 프로젝트의 지난 승인이 한 번에 채워진다.
- **`approvedBy` 는 지금도 그 워크스페이스 멤버인 사람이어야 한다.** ai 가 이 값을 `requestedBy` 로 쓰는데 변경분 경로가 멤버를 확인하기 때문이다. 그 승인자가 아직 멤버면 그 사람, 아니면 그 워크스페이스에서 가장 먼저 들어온 ADMIN 이다. 둘 다 없으면 그 프로젝트는 건너뛴다(멤버 없는 워크스페이스).
- **페이로드는 실시간 사건과 같은 키다.** ai 처리기가 둘을 가르지 않는다.
- 마이그레이션은 기존 행을 바꾸지 않고 아웃박스 행을 더하기만 한다. 되돌릴 일이 생기면 그 이벤트 종류의 미발행 행을 지운다. 이미 나간 사건은 ai 가 처리했을 것이고 ai 색인은 server 원본에서 다시 만들 수 있는 사본이다. SQL 주석에 이것을 적는다(rule `data-migration`).
- **배포 순서의 전제: ai APP-1462 가 먼저 나가 있어야 한다.** 처리기가 없으면 ai 는 이 사건을 지우고 넘어가 채우기가 조용히 사라진다. 이 이슈는 `pro-68` 프로젝트 브랜치에 모이고, `pro-68` → `dev` 병합은 APP-1462 를 기다리는 APP-1463 뒤라서 이 순서가 자연히 지켜진다. 병합 PR 의 점검 항목으로 「ai `heymoa-ai` 에 `MEETING_REVIEW_APPROVED` 처리기가 배포됐다」를 둔다.

### 4. 계약

- 내부 경로는 server DocsTest 로 `openapi3-server.yml` 에 들어간다. web 사본은 `/internal/**` 를 빼므로, web 사본에서 지울 internal 참조 목록(`contracts/README.md` §3)에 새 경로와 그 경로만 쓰는 스키마를 더한다.
- `server-ai.md` §7 표에 `MEETING_REVIEW_APPROVED` 줄을 더한다(큐 `ai` → `heymoa-ai`, `aggregateId` = `projectId`, 페이로드, ai 가 하는 일). 같은 문서의 pull 경로 목록에 새 변경분 경로를 더한다.
- 미러는 `pro-68` → `dev` 병합 직전에 같은 흐름에서 올린다(사용자 결정). ai(APP-1462)는 그 전에 이 spec 의 모양을 보고 만든다.

## 무엇을 포기했나

| 대안 | 왜 안 골랐나 |
|---|---|
| 검색에서 회의록 항목을 빼고 「목록으로 읽으라」고 안내한다 | 검색으로 못 찾는 사실이 생긴다. D1-a 에서 버렸다 |
| ai 색인을 늘리지 않고 server 가 명제 검색 결과를 검토 항목으로 바꿔 준다(A안) | 사람이 추가한 항목은 명제가 없어 못 찾고, 사람이 고친 문구로는 검색이 안 된다. D1-a 에서 버렸다 |
| 지식 변경분 경로 하나에 회의록 항목을 섞고 `inProject` 로 가른다 | 지식 축의 `ended`·판 의미가 회의록 축과 다르다. 섞으면 ai 의 지식 색인이 회의록 전용 항목을 현재 프로젝트 지식으로 다룰 위험이 생긴다. 축을 나누면 ai 가 축마다 판을 따로 둬 한쪽 실패가 다른 쪽 판을 틀리게 하지 않는다 |
| 사건 없이 ai 가 주기적으로 변경분을 당긴다 | 프로젝트 수만큼 호출이 계속 돈다. 승인은 드문 사건이라 사건으로 깨우는 편이 싸고 빠르다 |
| 사건을 노트 단위(`aggregateId` = `noteId`)로 내고 ai 가 그 노트 항목만 읽는다 | 경로가 노트 단위로 하나 더 생긴다. 프로젝트 판으로 따라잡으면 지식 축과 같은 규칙 하나로 끝나고, 놓친 사건도 다음 사건이 메운다 |
| 채우기를 운영 DB 에 사람이 SQL 로 직접 넣는다 | 순서를 사람이 고를 수 있지만 운영 쓰기를 손으로 해야 한다. 배포에 실리는 마이그레이션으로 정했다(사용자 결정) |
| 채우기를 `/internal` 경로로 한 번 부른다 | 한 번 쓰고 버릴 경로에 코드·인증·시험이 는다 |
| 채우기의 `approvedBy` 를 승인 기록 그대로 쓴다 | 그 사람이 떠났으면 ai 의 변경분 호출이 멤버 확인에서 거절돼 그 프로젝트 채우기가 DLQ 로 간다 |

## 범위 밖

- ai 색인 테이블·따라잡기·처리기·검색 경로 — [APP-1462](https://linear.app/minswon/issue/APP-1462)
- MCP 검색 도구 — [APP-1463](https://linear.app/minswon/issue/APP-1463)
- 승인 취소·재승인 — 지원하지 않는다(`ApproveMeetingReviewHandler`). 생기면 사건과 `ended` 를 다시 본다
- 인앱 챗봇 검색이 회의록 축을 쓰는 것 — 챗봇은 검토본 읽기 도구로 이미 닿는다. 「같은 질문에 같은 답」을 위해 나중에 붙일 수 있다
- 검토 전 항목의 색인 — 항목은 승인된 것만 낸다(APP-1460 D1-b 와 같은 선)

## 어떻게 실패하나

| 실패 | 감지 | 영향 | 되돌리기 |
|---|---|---|---|
| server 가 ai 처리기보다 먼저 나간다 | ai WARN 「처리기 없는 eventType」 로그. server 아웃박스 행은 PUBLISHED 라 server 쪽으로는 보이지 않는다 | 실시간 사건과 채우기가 조용히 사라진다. 다음 승인 사건이 그 프로젝트를 메운다 | 같은 채우기 INSERT 를 운영에서 한 번 더 돌린다(ai 는 판 비교로 멱등). `pro-68` → `dev` 병합 점검 항목이 이것을 막는다 |
| 사건의 `approvedBy` 가 처리 시점에 멤버가 아니다(승인 직후 탈퇴 등) | ai 의 변경분 호출 거절 → 재시도 뒤 DLQ | 그 사건 하나의 따라잡기가 빠진다 | 같은 프로젝트의 다음 승인 사건이 `since` 부터 다시 읽어 메운다. 드문 경우라 수용한다 |
| 승인이 몰려 변경분 호출이 는다 | server 내부 경로 요청 수·소요 ms | 사건마다 두 축을 쪽 단위로 부른다. 이미 따라잡은 판이면 빈 응답으로 바로 끝난다 | 아직 재지 않았다. 부담이 보이면 ai 가 프로젝트별로 사건을 모아 처리한다(APP-1462) |
| 따라잡는 사이 할 일 변경이 프로젝트 판을 올린다 | 변경분 응답의 충돌(처음부터 다시) | 그 회차가 처음부터 다시 읽는다 | 지식 축과 같은 동작이라 따로 막지 않는다 |
| 마이그레이션이 운영에서 실패한다(잠금 대기 등) | Flyway 실패로 기동 실패 | 배포가 멈춘다 | `lock_timeout` 을 두고, 아웃박스에 INSERT 만 하므로 다시 돌리면 된다 |

못 되돌리는 지점은 없다. 사건과 채우기는 아웃박스 행을 더할 뿐이고, ai 색인은 server 원본에서 다시 만들 수 있는 사본이다.

## 열린 질문

- 없습니다. 채우기 방식은 Flyway 로 정했다(사용자, 10/27). 승인 몰림의 부하는 배포 뒤 내부 경로 지표로 본다.

## 다 됐다고 판단하는 기준

- [ ] 승인 1건(프로젝트에 반영한 결정 1 · 반영 안 한 결정 1 · 회의록에서 뺀 결정 1)의 회의록 변경분에 반영 안 한 결정 1건만 있고, 지식 변경분에는 반영한 결정만 있다
- [ ] `since` 를 그 승인의 판으로 주면 회의록 변경분이 비고, 그보다 낮게 주면 그 항목이 나온다
- [ ] 커서로 이어 읽는 사이 할 일을 고쳐 프로젝트 판이 오르면 충돌로 거절된다
- [ ] 다른 워크스페이스 멤버의 `requestedBy` 나 다른 워크스페이스의 프로젝트로 부르면 지식 변경분과 같은 오류다
- [ ] 같은 승인으로 아웃박스에 `MEETING_REVIEW_APPROVED` 1건이 쌓이고, 같은 요청을 재생하면 늘지 않으며, 승인이 롤백되면 사건도 없다
- [ ] 채우기 마이그레이션 뒤 승인 기록이 있는 프로젝트마다 사건 1건이 있고, 그 `approvedBy` 가 지금 그 워크스페이스 멤버다
- [ ] `./gradlew spotlessCheck build` 통과. `./gradlew clean openapi3` 경로 수가 하나 는다

---

<!--
규약
- 날짜를 쓰지 않는다. git이 안다.
- 상태·담당·진행률을 쓰지 않는다. Linear이 정본이다.
- 계약 스키마를 베끼지 않고 가리킨다. docs/contracts/ 가 정본이다.
- 구현 코드 블록을 쓰지 않는다. 그건 plan과 코드의 몫이다.
- 이 파일은 docs 레포의 projects/PRO-N-<이름>/spec/APP-nnn/spec.md 에 저장한다.
-->

---

## Linear 원문 보존 (2026-11-11)

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1459/회의록-항목-변경분-내부-경로와-회의-승인-사건)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 제품 결과

ai 가 프로젝트별 「회의록에만 남은 결정·할 일」을 승인 판 기준으로 따라잡을 수 있다. 회의 최종 검토가 끝날 때마다 ai 가 사건을 받아 곧바로 색인을 갱신한다. 지금 있는 승인 지식 색인도 같은 사건으로 따라잡는다.

## 왜 필요한가

ai 지식 색인은 `GET /internal/v1/projects/{id}/knowledge/changes` 를 따라잡는데, 이 변경분은 `projectIncluded()` 로 걸러져 회의록 전용 항목이 빠진다(<issue id="297c197c-2d6c-4a88-96e4-6a211e989dff" label="APP-1269" href="https://linear.app/minswon/issue/APP-1269/결정사항할-일의-명시적-승인-기반-프로젝트-승계-계약" /> 뒤로 「프로젝트에 추가」 스위치는 기본 꺼짐). 또 ai 는 승인 사건을 받지 않아 회의 분석이 돌 때만 지식 색인을 따라잡는다. 그래서 MCP 검색이 낡은 색인을 읽을 수 있다.

## 하는 것

- [ ] `GET /internal/v1/projects/{projectId}/meeting-records/changes?workspaceId&requestedBy&since&cursor&limit`: `knowledge/changes` 와 같은 판 고정·커서·충돌 규칙. 대상은 승인된 검토본의 `included=true` · `DECISION`/`ACTION_ITEM` · `projectSelected=false` 항목(`ProjectApprovalPredicate.kt` 에 `recordOnly()` 조건). 응답은 `approvalVersion`·`items(itemId, revision, noteId, kind, content, assignee, due, evidence)`·`nextCursor`
- [ ] `ProjectAnalysisOutboxEvent.MEETING_REVIEW_APPROVED` 를 더하고 `ApproveMeetingReviewHandler` 승인 트랜잭션에서 outbox 에 쓴다. 페이로드 `projectId`·`workspaceId`·`noteId`·`approvalVersion`·`approvedBy`. 발행기는 `Destination.AI`(`NoteDeletedDispatcher` 와 같은 모양)
- [ ] 배포 전 승인 회의를 채우는 운영 스크립트: 프로젝트마다 최신 승인 판으로 사건을 한 번 넣는다
- [ ] 경로와 사건을 docs `contracts/` 에 반영한다

## 안 하는 것

* ai 색인·검색 — <issue id="401b1a0c-e0f1-4add-b34c-5b3e8d15c42c" label="APP-1462" href="https://linear.app/minswon/issue/APP-1462/회의록-항목-색인-축-승인-사건-따라잡기-검색-경로" />
* MCP 검색 도구 — <issue id="fa7ae219-3061-4ae4-8162-2c1d2a8f2a80" label="APP-1463" href="https://linear.app/minswon/issue/APP-1463/mcp-검색-도구-전사-명제-안건-지식-회의록-항목" />
* 노트 삭제 신호: ai 가 기존 `NOTE_DELETED` 로 지운다. 이 경로에 `ended` 를 두지 않는다(승인 뒤 검토본은 잠겨 노트 삭제로만 사라진다)

## 완료 기준

- [ ] 승인 1건(프로젝트에 추가한 결정 1 · 추가하지 않은 결정 1)의 변경분 응답에 추가하지 않은 결정 1건만 있다
- [ ] 같은 승인으로 outbox 에 `MEETING_REVIEW_APPROVED` 1건이 쌓이고, 승인이 롤백되면 사건도 없다
- [ ] 다른 워크스페이스의 `requestedBy` 로 부르면 거절된다
- [ ] `./gradlew spotlessCheck build` 통과. 계약이 바뀌면 `./gradlew clean openapi3` 뒤 계약 미러 커밋 SHA 를 남긴다

## 의존 관계

* 선행: 없음
* 후속: <issue id="401b1a0c-e0f1-4add-b34c-5b3e8d15c42c" label="APP-1462" href="https://linear.app/minswon/issue/APP-1462/회의록-항목-색인-축-승인-사건-따라잡기-검색-경로" />

## 관련 문서

* PRD: docs `projects/PRO-68-에이전트-검색과-할-일-데스크톱-CLI/prd.md`
* 회의록·프로젝트 반영 분리: docs `projects/PRO-48-명제-관계-온톨로지-재정립/spec/APP-1269/spec.md`

## 위험과 열린 질문

* ai 에 처리기가 없어도 모르는 사건은 지워질 뿐이라(ai `SqsConsumer`) 이 이슈가 ai 이슈보다 먼저 배포돼도 깨지지 않는다. 그 사이 승인은 채우기 스크립트로 메운다.
```

### Linear 댓글 원문

#### 댓글 9e3e678b-dbfa-4187-8e00-96b03127920d

```json
{
  "id": "9e3e678b-dbfa-4187-8e00-96b03127920d",
  "attachments": [],
  "createdAt": "2026-10-27T07:56:47.929Z",
  "updatedAt": "2026-10-27T07:56:47.891Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

```markdown
⑤ 완료 — PR: https://github.com/team-minswon/heymoa-server/pull/541 (프로젝트 브랜치 `pro-68/에이전트-검색과-할-일-데스크톱-CLI` 에 squash, `50eb4b78`)

**된 것**
- `GET /internal/v1/projects/{projectId}/meeting-records/changes` 가 승인 판 `since` 뒤에 승인된 회의록 전용 결정·할 일을 담당·기한·인용 발화 ID 와 함께 돌려줍니다. 매개변수·판 고정·커서·충돌은 지식 변경분과 같고, 프로젝트에 반영된 항목과 겹치지 않음을 시험으로 확인했습니다
- 회의 승인 트랜잭션 안에서 `MEETING_REVIEW_APPROVED` 를 아웃박스에 쓰고 `heymoa-ai` 큐로 보냅니다. 승인 1건에 사건 1건, 같은 요청 재생에 늘지 않음, 승인 롤백 시 사건 없음을 시험으로 확인했습니다
- 채우기 마이그레이션 `V20261027_1634__meeting_review_approved_backfill.sql` 이 프로젝트마다 사건 1건을 넣습니다. 임시 시험으로 데이터를 넣어 최신 판·떠난 승인자 대체(ADMIN)·건너뛰기를 확인했습니다(시험은 남기지 않았습니다)
- 검증: `./gradlew spotlessCheck build` 통과(시험 4,182개), CI `Build and format` 통과, `clean openapi3` 경로 158 → 159. 로컬 Codex 리뷰 지적 없음

**안 된 것**
- 아직 `dev`·운영에 나가지 않았습니다. `pro-68` → `dev` 때 나갑니다
- **배포 전제:** ai APP-1462 의 `MEETING_REVIEW_APPROVED` 처리기가 먼저 배포돼 있어야 합니다. 없으면 ai 가 사건을 지워 채우기가 사라집니다(그때는 마이그레이션 INSERT 를 운영에서 한 번 더 돌립니다)
- docs 계약 미러(`openapi3-server.yml` 새 경로, `server-ai.md` §7 큐 사건)는 `pro-68` → `dev` 병합 직전에 올립니다
- 승인이 몰릴 때 내부 경로 부하는 재지 않았습니다
- GitHub Codex 봇 리뷰는 「Repository could not be found」로 두 번 실패해 로컬 Codex 로 대신했습니다

**설계와 달라진 것**
- 없습니다. 시험용 `Fixtures.review` 에 승인 판 인자를 더한 것은 plan 수준의 차이입니다
```

#### 댓글 238f3345-ae91-4c69-8bbe-f58f9c43ef7f

```json
{
  "id": "238f3345-ae91-4c69-8bbe-f58f9c43ef7f",
  "attachments": [],
  "createdAt": "2026-10-27T07:27:44.887Z",
  "updatedAt": "2026-10-27T07:27:44.857Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

```markdown
① 착수 — 브랜치 `feature/app-1459-meeting-record-changes` (← `pro-68/에이전트-검색과-할-일-데스크톱-CLI` `07cf529a`)

plan: heymoa-server `docs/issues/APP-1459-meeting-record-changes/plan.md` (spec docs `de9fd25` 기준)

- 먼저 회의록 항목 변경분 경로를 지식 변경분 옆에 같은 규칙으로 만듭니다
- 그다음 승인 트랜잭션에 `MEETING_REVIEW_APPROVED` 아웃박스 쓰기와 `heymoa-ai` 발행기를 더합니다
- 마지막에 이미 승인된 회의를 채우는 Flyway 마이그레이션을 두고 `./gradlew spotlessCheck build` 를 통째로 돌립니다
```

#### 댓글 9839aa13-0bdd-42e3-9588-78a85e65cb5f

```json
{
  "id": "9839aa13-0bdd-42e3-9588-78a85e65cb5f",
  "attachments": [],
  "createdAt": "2026-10-27T07:25:03.936Z",
  "updatedAt": "2026-10-27T07:25:03.894Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

```markdown
② 설계 확정 — spec PR: https://github.com/team-minswon/docs/pull/302
spec: docs `projects/PRO-68-에이전트-검색과-할-일-데스크톱-CLI/spec/APP-1459/spec.md`

**정한 것**
- `GET /internal/v1/projects/{projectId}/meeting-records/changes` 는 지식 변경분과 같은 매개변수·판 고정·커서·충돌 규칙입니다. 대상은 승인된 검토본의 `included` · `DECISION`/`ACTION_ITEM` · `projectSelected=false` 항목이고, 항목마다 승인한 판을 싣습니다
- `MEETING_REVIEW_APPROVED` 를 승인 트랜잭션 안에서 아웃박스에 쓰고 `heymoa-ai` 큐로 보냅니다(`aggregateId` = `projectId`). ai 는 이 사건으로 회의록 축과 지식 축을 둘 다 따라잡습니다
- 이미 승인된 회의는 Flyway 마이그레이션이 프로젝트마다 사건 1건을 넣어 채웁니다. 사건의 `approvedBy` 는 지금도 멤버인 사람(최신 승인자, 떠났으면 가장 먼저 들어온 ADMIN)입니다
- 배포 전제: ai APP-1462 처리기가 먼저 나가 있어야 합니다. `pro-68` → `dev` 병합 점검 항목으로 둡니다

**일부러 안 한 것**
- ai 색인·검색(APP-1462), MCP 검색 도구(APP-1463)
- `ended` 신호 — 회의록 전용 항목은 노트 삭제로만 사라지고 ai 는 `NOTE_DELETED` 로 지웁니다
- 계약 미러는 `pro-68` → `dev` 병합 직전에 합니다

spec PR 이 main 에 병합된 뒤 plan 으로 이어 갑니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1459",
  "uuid": "8a3853dd-ba29-4560-adbe-1abe9011f9f6",
  "title": "회의록 항목 변경분 내부 경로와 회의 승인 사건",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1459/회의록-항목-변경분-내부-경로와-회의-승인-사건",
  "gitBranchName": "feature/app-1459-회의록-항목-변경분-내부-경로와-회의",
  "createdAt": "2026-10-27T05:46:34.993Z",
  "updatedAt": "2026-10-27T19:34:06.370Z",
  "archivedAt": null,
  "completedAt": "2026-10-27T07:25:52.829Z",
  "startedAt": "2026-10-27T07:24:51.609Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-server"
  ],
  "attachments": [
    {
      "id": "209d6543-c5c4-4599-a9ab-932619405644",
      "title": "[APP-1459·1460·1461·1462·1463] PRO-68 에이전트 검색·할 일 쓰기 계약 미러 (server·ai)",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/310"
    },
    {
      "id": "d3a364c4-c852-4700-ad5e-bf777dc10197",
      "title": "[APP-1459] 회의록 항목 변경분 내부 경로와 회의 승인 사건",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/541"
    },
    {
      "id": "a5feb316-b382-4d98-aae3-830454e8ab52",
      "title": "[APP-1459] 회의록 항목 변경분 내부 경로와 회의 승인 사건 설계",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/302"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-27T05:46:34.993Z",
      "endedAt": "2026-10-27T07:24:51.618Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-27T07:24:51.618Z",
      "endedAt": "2026-10-27T07:25:52.829Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-27T07:25:52.829Z",
      "endedAt": "2026-10-27T07:26:17.378Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-27T07:26:17.378Z",
      "endedAt": "2026-10-27T07:56:23.860Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-27T07:56:23.860Z",
      "endedAt": null
    }
  ],
  "createdBy": "한지원",
  "createdById": "9fc83db1-4485-4e07-8473-a56682c5e20e",
  "assignee": "한지원",
  "assigneeId": "9fc83db1-4485-4e07-8473-a56682c5e20e",
  "project": "[PRO-68] 에이전트 검색과 할 일 관리",
  "projectId": "7dfed331-6859-4de2-8345-4b5082d67f42",
  "parentId": "APP-1368",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "06b3aa48-7203-4d2b-8bcc-a165d490a987",
  "relations": {
    "blocks": [
      {
        "id": "APP-1462",
        "title": "회의록 항목 색인 축 — 승인 사건 따라잡기 · 검색 경로"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1463",
        "title": "MCP 검색 도구 — 전사 · 명제 · 안건 · 지식 · 회의록 항목"
      },
      {
        "id": "APP-1269",
        "title": "결정사항·할 일의 명시적 승인 기반 프로젝트 승계 계약"
      },
      {
        "id": "APP-1460",
        "title": "MCP 읽기 도구 확장 — 회의록 항목 · 회의 상세 · 회의 간 연결 · 회의 요약 · 안건 · 할 일 조건"
      }
    ],
    "duplicateOf": null
  }
}
```
