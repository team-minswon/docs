# 계약 변경 제안

갱신: 2026-10-03.

> **현재 상태** — 기준: heymoa-ai `origin/dev` @ `7e88aa35`(2026-10-03). 턴 스트림 절만 `origin/feat/app-605/agent-lane` @ `9d6570bf`.
>
> | 약속 | 구현 | 관련 이슈 |
> |---|---|---|
> | 실시간 반영 요청에 관계 사건 싣기 | **폐기 — 관계 이력을 heymoa-ai DB에 두기로 해 server로 보낼 일이 없어졌다**(`docs/decisions/2026-10-01-relation-ledger-in-ai-db.md`) | APP-775 |
> | 관계 이력 조회 (server) | **다르게 들어감.** 별도 경로 `/internal/v1/notes/{noteId}/relation-events`로 server 시제품에만 있다. heymoa-ai 기본 설정은 이 경로를 부르지 않는다 | APP-606(Backlog) · APP-816(Backlog) |
> | 회의 뒤 `RELATIONS` 결과 | **그대로.** 최종 관계는 기존 callback 본문으로 간다. 실시간 원장을 이어받는 일은 heymoa-ai 안에서 끝난다 | APP-815 |
> | 턴 스트림 선택 필드(`parentToolCallId`·`found`·`channels`·`partial`·`stopReason`) | **아직 구현 안 됨.** 대신 `target`·`args`가 들어갔다 | APP-605 |
> | heymoa-ai의 `candidateLedger` 읽기 | **아직 구현 안 됨.** heymoa-ai 코드에 `candidateLedger`를 읽는 곳이 없다. 문답은 `proposals.search` 도구로 명제를 찾는다 | APP-764 |
> | 명제 설명·효과 필드 | 미확인 | APP-606 |

- 관련 정본: [`asyncapi-web-server.yml`](../../../contracts/specs/asyncapi-web-server.yml)(턴 스트림 이벤트, server↔ai 구간도 이 파일을 `$ref`), [`openapi3-server.yml`](../../../contracts/specs/openapi3-server.yml)(노트 컨텍스트, 실시간 적용), [`openapi3-ai.yml`](../../../contracts/specs/openapi3-ai.yml)(회의·프로젝트 분석), [`agent-chat-flow.md`](../../../contracts/agent-chat-flow.md)
- 발행자: `heymoa-ai`(스트림 이벤트, 분석 결과), `heymoa-server`(노트 컨텍스트, 분석 요청)
- 소비자: `heymoa-server`(스트림 통과·정산, 분석 결과 저장), `heymoa-web`(스트림 표시), `heymoa-ai`(노트 컨텍스트, 분석 요청)
- 턴 스트림 구조(Valkey Stream `heymoa:turn:{turnId}`, 종료 프레임, 재연결)는 PRO-44 [계약](../../PRO-44-AgentChat-기능-Redis-Streams-로-개선/docs/계약.md)이 정본이다. 여기서 바꾸지 않는다.

## 바뀌는 약속

web 도구·subagent·Guardrail의 새 사건과 중단 사유는 [AGENT(APP-605)](https://linear.app/minswon/issue/APP-605)에서 실험하고 SERVER·WEB 소비자와 계약을 확정한다.

| 방향 | 경로·이벤트 | 변경 | 호환성 | 상태 |
|---|---|---|---|---|
| ai → server → web | `tool_call_start` | 선택 필드 `parentToolCallId`(제안)를 더한다. 안쪽 조회가 속한 위임 호출의 `toolCallId`다. 위임 호출 자체도 카드로 내고 `tool`은 `agent.<provider>` 형식(제안)으로 둔다 | 호환. payload를 닫지 않고 web은 모르는 필드를 무시한다(`asyncapi-web-server.yml` 채팅 이벤트 머리 주석) | 아직 구현 안 됨. 실제로 더해진 선택 필드는 `target`(도구가 향하는 회의록)과 `args`(모델이 부른 인자)다(`presentation/schemas/events.py`의 `ToolCallStart`) |
| ai → server → web | `tool_call_result` | 선택 필드 `found`(읽은 건수), `channels`(결과를 올린 검색 레인), `partial`(상한에 잘림), `stopReason`(멈춘 사유)을 더한다. 이름은 모두 제안 | 호환 | 아직 구현 안 됨. 지금 필드는 `tool_call_id`·`status`·`summary`·`url` |
| ai → server → web | 새 이벤트 이름 | 기존 이벤트 확장과 비교해 필요성을 판정한다 | server 정산·종료·재연결과 web 호환 검증 후 채택 | 미확인 |
| server → ai | `GET /internal/v1/notes/{noteId}/context`의 `candidateLedger` | 계약 변경 없음. heymoa-ai가 읽기 시작한다 | 호환. 이미 선택 필드다 | 아직 구현 안 됨 |
| ai → server | 실시간 적용 `PUT /internal/v1/notes/{noteId}/transcript-analysis-runs/{runId}`의 명제 | 명제 설명 필드를 더한다. 이름·길이 상한 미확인 | server 선배포 필요 | 미확인 |
| ai → server | 같은 실시간 반영 요청의 관계 사건 | `ApplyTranscriptAnalysisRunRequest`에 관계 사건을 더한다 | — | **폐기 — 관계 이력이 heymoa-ai DB에 있다.** 아래 「관계 사건 경계」 참조 |
| ai ↔ server | 관계 사건 덧붙이기·읽기 | 처음 설계의 「관계 이력 조회」 | — | **다르게 들어감.** server 시제품 경로 `/internal/v1/notes/{noteId}/relation-events`. 정식 구현 APP-606(Backlog) |
| server → ai | `POST /internal/v1/meeting-analyses` 입력의 `MeetingProposalBody` | 명제 설명 필드를 더한다(이름 미확인). 사건·기억 집합 표현은 미확인 | ai 선배포 필요. `MeetingProposalBody`는 `additionalProperties: false`다 | 미확인 |
| ai → server | 회의·프로젝트 분석 결과의 `MeetingRelationBody`·`ProjectRelationBody` | 새 어휘는 새 `definitionVersion`으로 낸다. 관계 뜻과 상태 효과를 가르는 필드를 더한다(이름 미확인) | `kind`·`label`·`definitionVersion`은 열린 값이라 어휘 교체는 호환. 효과 필드는 server 선배포 필요 | 미확인 |
| ai → server | 분석 결과의 임의 후처리 값 | 정의에 따라 선택 필드로 싣는다 | server 선배포 필요 | 미확인 |

### 명제 원장의 모양

`InternalNoteContextResponse.data.candidateLedger`는 `AnalysisCandidateLedger`(`snapshotKey`, `candidates`)다. 계약 예시의 항목은 `candidateId`·`revision`·`kind`·`status`·`closeReason`·`content`·`evidenceLinks`·`createdSequence`·`lastEvidenceSequence`·`aiSemanticRevisionCount`를 싣는다. 항목 스키마의 정본은 `openapi3-server.yml`의 `AnalysisCandidateLedgerEntry`다. heymoa-ai가 읽게 되면 계약 어휘 `candidate`를 안쪽 어휘 `Proposal`로 바꾼다. 원장에는 크기 상한이 없으므로 렌더 예산은 heymoa-ai가 정한다.

## 정상·실패 순서

> **아직 구현 안 됨.** 아래는 처음 설계의 위임 카드 순서다. 실제 위임은 탐색 agent(`meetings`·`knowledge`)로 들어갔고 위임 카드의 부모·자식 필드는 없다.

```mermaid
sequenceDiagram
    autonumber
    participant W as heymoa-web
    participant S as heymoa-server
    participant V as Valkey<br/>heymoa:turn:{turnId}
    participant A as heymoa-ai

    A->>V: XADD message_start
    A->>V: XADD tool_call_start {toolCallId: h1, tool: agent.knowledge, args: {intent, task}}
    A->>V: XADD thinking_delta (하위 에이전트 계획 문장)
    A->>V: XADD tool_call_start {toolCallId: c1, parentToolCallId: h1, tool: transcripts.search}
    alt 조회 성공
        A->>V: XADD tool_call_result {toolCallId: c1, status: success, found: 3, channels: [VECTOR, TRIGRAM]}
    else 조회 실패
        A->>V: XADD tool_call_result {toolCallId: c1, status: error, summary}
    end
    alt 하위 에이전트 정상 종료
        A->>V: XADD tool_call_result {toolCallId: h1, status: success, found}
    else 단계 상한 · 연속 실패 · 같은 호출 반복
        A->>V: XADD tool_call_result {toolCallId: h1, status: success, partial: true, stopReason}
    end
    A->>V: XADD token … message_end {refs}
    S->>V: XRANGE
    S-->>W: SSE (data 변환 없음)
```

위임이 멈춰도 `status`는 `success`다. 읽은 만큼의 근거로 답을 이어 가기 때문이다. 위임 자체가 예외로 끝나면 `error`와 `turn_failed` 경로를 탄다.

### 관계 사건 경계

처음 설계는 「재확인 표시는 명제 정정과 같은 server 반영 요청에 싣고, 재판정 결과는 다음 반영 요청으로 보낸다」였다. **폐기 — 관계 이력이 heymoa-ai DB에 있어 server 반영 요청을 거치지 않는다.** 실제 순서는 아래와 같다. 사건 종류와 상태 규칙은 [state.md](state.md#관계-한-건의-생애주기)가 정본이다.

```mermaid
sequenceDiagram
    participant Speech as 발화
    participant H as heymoa-ai 분류 cycle
    participant S as heymoa-server
    participant R as heymoa-ai 관계 흐름
    participant DB as heymoa-ai DB<br/>relation_events
    participant M as heymoa-ai 회의 뒤 분석
    Speech->>H: 그 결정은 운영까지 넓히죠
    H->>S: 실시간 반영 요청 P1 정정
    S-->>H: 적용 결과
    H-->>R: 프로세스 안 신호 (적용 전 스냅숏 · 원장 변경)
    Note over R: 신호를 놓쳐도 5초 폴링이 잇는다
    R->>DB: 회의 임대 · 이력 읽기
    R->>DB: P1에 걸린 관계 FLAGGED 덧붙이기<br/>길이 다르면 충돌
    Note over R,DB: 재판정은 아직 구현 안 됨
    Note over S: server 와 web 은 회의 중 관계를 모른다
    M->>DB: 회의 끝 · 현재 상태 읽기
    M->>M: 표시된 관계를 빼고 다듬기
    M->>S: RELATIONS callback 본문
```

- `applyTranscriptAnalysisRun`은 `PUT /internal/v1/notes/{noteId}/transcript-analysis-runs/{runId}`이고, `getTranscriptAnalysisRun`은 같은 경로의 `GET`이다. 적용 결과가 불명하면 `GET`으로 회수한다. 이 요청에는 관계가 실리지 않는다.
- 원장 port는 `RelationLedger`(`application/interfaces/relations.py`)다. `load_events`로 읽고, `append_events(note_id, expected_length, events)`로 묶음을 전부 덧붙이거나 하나도 덧붙이지 않는다. 저장된 길이가 `expected_length`와 다르면 `RelationLedgerConflictError`다.
- 구현은 둘이다. 환경 변수 `RELATION_LEDGER`가 고른다(`src/heymoa/infrastructure/config/settings.py`).

| 값 | 구현 | 저장 위치 | 기본 |
|---|---|---|---|
| `database` | `PgRelationLedger` | heymoa-ai DB `relation_events` | **기본값** |
| `server` | `HttpRelationLedger`(`infrastructure/server/relation_ledger.py`) | `/internal/v1/notes/{noteId}/relation-events`. 409 응답을 충돌로 읽는다 | — |

- `server` 구현은 server 시제품(heymoa-server `test/pro-48-relation-events`의 `5031a4b0`)에만 맞춰져 있다. 정식 server API는 APP-606(Backlog)이고, 원장 이전·재생 스크립트는 APP-816(Backlog)이다. APP-737(server 원장에 맞춰 관계 켜기)은 보관(archived)됐다.
- 끝점 판 검증은 처음 설계처럼 server가 거절하는 방식이 아니다. 실시간 흐름이 스냅숏의 판으로 사건을 만들며, 판이 없는 명제로는 판정 묶음을 만들지 않는다(`stage.py`의 `RelationCycle`).
- `/topic/notes/{noteId}`는 `ProposalChanged`·`TranscriptAnalysisRunApplied`를 best-effort로 보낸다는 것이 2026-09-18 확인 내용이다. 관계 web 메시지는 PRO-50 예정 범위이고, 서버 원장 이전(APP-816)이 먼저다.

## 경계 조건

| 조건 | 규칙 | 상태 |
|---|---|---|
| 식별자 | `toolCallId`는 턴 안에서 유일하다. `parentToolCallId`는 같은 턴의 위임 호출을 가리키고, 부모 카드의 `tool_call_start`가 자식보다 먼저 스트림에 들어간다 | `parentToolCallId`는 아직 구현 안 됨 |
| 순서 | 자식 카드의 `tool_call_result`는 부모 카드의 결과보다 먼저 들어간다. Valkey Stream은 쓰기 순서를 지키므로 heymoa-ai가 쓰는 순서가 곧 표시 순서다 | 아직 구현 안 됨 |
| 짝 맞추기 | `ToolCards`는 시작을 낸 호출만 결과를 낸다. 승인으로 스트림이 갈리면 `expect_result`로 짝을 잇는다. 읽기 쪽에는 쓰기 도구가 없어 위임 도중 승인으로 갈리지 않는다 | 미확인 |
| 본문 금지 | 새 필드는 건수·레인 이름·사유 코드만 싣는다. 전사 본문·질의 원문·내부 식별자를 싣지 않는다. `summary`에서 UUID를 지우는 규칙(`tool_cards._UUID`)을 새 필드에도 적용한다 | 새 필드 아직 구현 안 됨 |
| `stopReason` 값 | 위임은 반복 중단·연속 실패·단계 상한, 관계 탐색은 `TraversalOutcome` 중 부분 결과 값(`DEPTH_LIMIT`·`ITEM_LIMIT`·`RELATION_LIMIT`·`READ_LIMIT`·`TIME_LIMIT`). 값 목록은 [state.md](state.md#관계-탐색-한-번)가 정한다 | 필드 아직 구현 안 됨 |
| server 정산 | server는 `tool_call_start`·`tool_call_result`로 TOOL 행을 만들고, 짝을 못 찾으면 도구 이름을 `unknown`으로 기록한다 | 2026-09-18 확인. 이후 미확인 |
| 명제 설명 | 사람이 고친 설명은 늦게 온 AI 설명이 덮지 않는다 | 미확인 |
| 관계 끝점 | 관계 사건은 판정 당시 두 끝점의 판을 함께 남긴다 | 들어감(`RelationEvent.source_revision`·`target_revision`) |
| 사람 판단 | 승인·기각 관계에 AI 재판정이나 발화 철회가 오면 상태를 바꾸지 않고 `DIFF_FOR_REVIEW`만 남긴다 | 규칙은 들어감. 사람 사건이 원장에 아직 안 들어온다 |
| 회의 뒤 경계 | 회의 뒤 `RELATIONS`는 `MeetingRelationsBody`로 온다. 실시간 관계는 heymoa-ai 안에서 이어받아 이 본문에 섞인다. 계약 변경은 없다 | 들어감(APP-815) |

## 배포 순서와 정본 반영

```mermaid
flowchart TD
    AGREE["필드 이름 합의<br/>asyncapi-web-server.yml"] --> KIND{"경계"}
    KIND -->|"턴 스트림 선택 필드"| AI1["heymoa-ai 발행<br/>web 은 모르는 필드 무시"] --> WEB["heymoa-web 해석"]
    KIND -->|"분석 요청 명제 설명<br/>server → ai"| AI2["heymoa-ai 수신 선배포"] --> SRV1["heymoa-server 전송"]
    KIND -->|"실시간 적용 · 분석 결과 필드<br/>ai → server"| SRV2["heymoa-server 수신 선배포"] --> AI3["heymoa-ai 전송"]
    KIND -->|"관계 원장 서버 이전<br/>APP-816"| SRV3["heymoa-server relation-events<br/>APP-606"] --> AI4["RELATION_LEDGER=server<br/>진행 중 회의 없을 때 전환"]
```

- **턴 스트림은 발행자 선배포다.** 필드가 선택이고 web이 모르는 필드를 무시하므로 heymoa-ai가 먼저 내도 기존 web이 깨지지 않는다. 되돌릴 때는 heymoa-ai가 필드를 내지 않으면 된다.
- **받는 쪽이 닫힌 스키마면 받는 쪽이 먼저다.** `openapi3-ai.yml`의 `MeetingProposalBody`는 `additionalProperties: false`라 heymoa-ai가 새 필드를 받게 된 뒤에 server가 보낸다. server가 받는 결과 본문이 모르는 필드를 거절하는지는 미확인이므로 server 수신을 먼저 배포한다.
- **어휘 교체는 버전으로 섞는다.** 새 `definitionVersion`의 관계와 옛 버전의 관계가 한 프로젝트에 함께 있어도 server는 둘 다 보존한다.
- **관계 원장 서버 이전은 server 수신부터다.** 처음 설계의 「관계 이력은 server 수신부터 연다」는 지금 원장 이전(APP-816)의 순서로 바뀌었다. 진행 중인 회의의 DB 원장 사건을 옮기지 않고 전환하면 이력 길이가 어긋나 그 회의의 덧붙이기가 계속 충돌한다. 그래서 진행 중인 회의가 없을 때 바꾸거나 옮기는 도구를 그때 만든다(`docs/decisions/2026-10-01-relation-ledger-in-ai-db.md` 「되돌리는 조건」).
- [ ] `asyncapi-web-server.yml`의 `ToolCallStart`·`ToolCallResult`에 선택 필드와 설명을 더한다. `target`·`args` 반영 여부는 미확인
- [ ] `openapi3-ai.yml`의 `MeetingProposalBody`, 관계 본문에 설명·효과 필드를 더한다. heymoa-ai가 소유한 수기 계약이다
- [ ] `openapi3-server.yml`은 server 빌드 생성물을 복사한다
- [ ] `agent-chat-flow.md`의 도구 호출 흐름에 탐색 agent 위임을 더한다
