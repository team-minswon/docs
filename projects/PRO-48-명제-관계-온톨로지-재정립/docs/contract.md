# 계약 변경 제안

갱신: 2026-09-18. 상태: 비교·설계 제안. 실험 결과와 lane별 계약 검증 뒤 채택한다.

- 관련 정본: [`asyncapi-web-server.yml`](../../../contracts/specs/asyncapi-web-server.yml)(턴 스트림 이벤트, server↔ai 구간도 이 파일을 `$ref`), [`openapi3-server.yml`](../../../contracts/specs/openapi3-server.yml)(노트 컨텍스트, 실시간 적용), [`openapi3-ai.yml`](../../../contracts/specs/openapi3-ai.yml)(회의·프로젝트 분석), [`agent-chat-flow.md`](../../../contracts/agent-chat-flow.md)
- 발행자: `heymoa-ai`(스트림 이벤트, 분석 결과), `heymoa-server`(노트 컨텍스트, 분석 요청)
- 소비자: `heymoa-server`(스트림 통과·정산, 분석 결과 저장), `heymoa-web`(스트림 표시), `heymoa-ai`(노트 컨텍스트, 분석 요청)
- 턴 스트림 구조(Valkey Stream `heymoa:turn:{turnId}`, 종료 프레임, 재연결)는 PRO-44 [계약](../../PRO-44-AgentChat-기능-Redis-Streams-로-개선/docs/계약.md)이 정본이고 여기서 바꾸지 않는다

## 바뀌는 약속

아래 선택 필드는 기존 설계의 기준안이다. web 도구·subagent·Guardrail의 새 사건과 중단 사유는 [AGENT(APP-605)](https://linear.app/minswon/issue/APP-605)에서 실험하고 SERVER·WEB 소비자와 계약을 확정한다.

| 방향 | 경로·이벤트 | 변경 | 호환성 |
|---|---|---|---|
| ai → server → web | `tool_call_start` | 선택 필드 `parentToolCallId`(제안)를 더한다. 안쪽 조회가 속한 위임 호출의 `toolCallId`다. 위임 호출 자체도 카드로 내고 `tool`은 `agent.<provider>` 형식(제안)으로 둔다 | 호환. payload를 닫지 않고 web은 모르는 필드를 무시한다(`asyncapi-web-server.yml` 채팅 이벤트 머리 주석) |
| ai → server → web | `tool_call_result` | 선택 필드 `found`(읽은 건수), `channels`(결과를 올린 검색 레인), `partial`(상한에 잘림), `stopReason`(멈춘 사유)을 더한다. 이름은 모두 제안 | 호환. 같은 이유 |
| ai → server → web | 새 이벤트 이름 | 기존 이벤트 확장과 비교해 필요성을 판정한다. 이름·payload는 미확정 | server 정산·종료·재연결과 web 호환 검증 후 채택 |
| server → ai | `GET /internal/v1/notes/{noteId}/context`의 `candidateLedger` | 계약 변경 없음. heymoa-ai `NoteContextBody`가 읽기 시작한다 | 호환. 이미 선택 필드다 |
| ai → server | 실시간 적용 `PUT /internal/v1/notes/{noteId}/transcript-analysis-runs/{runId}`의 명제 | 명제 설명 필드를 더한다. 이름·길이 상한 미확인 | server 선배포 필요. 받는 쪽 스키마 확인 필요 |
| ai → server | 같은 실시간 반영 요청의 관계 사건 | **제안.** 현재 `ApplyTranscriptAnalysisRunRequest`의 `fromSequence`·`toSequence`·`deltas`·`drops`에 관계 사건을 더한다. 필드는 미확인 | server 수신 선배포. 명제 정정과 재확인 표시를 한 `runId`에서 원자적으로 보이게 한다 |
| server → ai·검토 소비자 | 관계 이력 조회 | **제안.** 사건 이력과 파생 현재 상태를 조회한다. 경로·메서드·필드는 미확인 | server 발행 뒤 소비자 전환 |
| server → ai | `POST /internal/v1/meeting-analyses` 입력의 `MeetingProposalBody` | 명제 설명 필드를 더한다(이름 미확인). 사건·기억 집합을 어떻게 표현할지 미확인 | ai 선배포 필요. `MeetingProposalBody`는 `additionalProperties: false`다 |
| ai → server | 회의·프로젝트 분석 결과의 `MeetingRelationBody`·`ProjectRelationBody` | 새 어휘는 새 `definitionVersion`으로 낸다. 관계 뜻과 상태 효과를 가르는 필드를 더한다(이름 미확인) | `kind`·`label`·`definitionVersion`은 이미 열린 값이라 어휘 교체는 호환. 효과 필드는 server 선배포 필요 |
| ai → server | 분석 결과의 임의 후처리 값 | 정의에 따라 선택 필드로 싣는다. 저장 모양 미확인 | server 선배포 필요 |

### 명제 원장의 모양

`InternalNoteContextResponse.data.candidateLedger`는 `AnalysisCandidateLedger`(`snapshotKey`, `candidates`)다. 계약 예시의 항목은 `candidateId`·`revision`·`kind`·`status`·`closeReason`·`content`·`evidenceLinks`·`createdSequence`·`lastEvidenceSequence`·`aiSemanticRevisionCount`를 싣는다. 항목 스키마의 정본은 `openapi3-server.yml`의 `AnalysisCandidateLedgerEntry`이고, heymoa-ai는 안쪽 타입으로 옮길 때 계약 어휘 `candidate`를 우리 어휘 `Proposal`로 바꾼다. 원장에는 크기 상한이 없으므로 렌더 예산은 heymoa-ai가 정한다.

## 정상·실패 순서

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

위임이 멈춰도 `status`는 `success`다. 읽은 만큼의 근거로 답을 이어 가기 때문이다. 위임 자체가 예외로 끝나면 지금처럼 `error`와 `turn_failed` 경로를 탄다.

### 명제 정정과 관계 재판정 (제안)

재확인 표시는 명제 정정과 같은 반영 요청에 싣고, 재판정 결과는 다음 반영 요청으로 보낸다. 표시를 이력 사건으로 둘지는 [PRD 열린 결정](../prd.md#열린-결정)이다.

```mermaid
sequenceDiagram
    participant Speech as 발화
    participant H as heymoa-ai 실시간 H
    participant R as heymoa-ai 관계 호출 R
    participant S as heymoa-server
    participant W as heymoa-web
    Speech->>H: "그 결정은 운영까지 넓히죠"
    H->>S: 반영 요청 1: P1 정정 + P1에 걸린 관계 재확인 표시
    S->>W: 명제 변경 · 관계 재확인 필요
    Note over S,W: 감독 계산은 재확인 필요 관계를 읽지 않는다
    H-->>R: 확정된 P1 전달 (cycle을 기다리지 않음)
    R->>S: 반영 요청 2: 재판정 결과 (유지 또는 무효)
    S->>W: 관계 변경
    alt 사람이 이미 승인한 관계
        S-->>W: 상태는 그대로, 차이를 검토 목록에 추가
    end
    Note over R,S: 회의가 끝나면 전사 전체로 한 번 더 재판정한다
```

- `applyTranscriptAnalysisRun`은 현재 `PUT /internal/v1/notes/{noteId}/transcript-analysis-runs/{runId}`이고, `getTranscriptAnalysisRun`은 같은 경로의 `GET`이다. 적용 결과가 불명하면 `GET`으로 회수한다.
- 없는 명제나 저장되지 않은 판을 가리키는 관계 사건은 요청을 거절한다. 판정 판과 현재 판이 다르면 낡은 결과로 거절한다. 정확한 오류 응답은 미확인이다.
- 같은 `runId` 재시도는 저장된 결과에 수렴하고, 거절된 run은 같은 사유로 다시 거절한다.
- `/topic/notes/{noteId}`는 현재 `ProposalChanged`·`TranscriptAnalysisRunApplied`를 best-effort로 보낸다. `(proposalId, revision)`과 `runId`로 중복·역순을 흡수하고 `GET /v1/notes/{noteId}/proposals`로 복구한다. 관계 web 메시지는 PRO-50 예정 범위다.

## 경계 조건

- **식별자.** `toolCallId`는 턴 안에서 유일하다. `parentToolCallId`는 같은 턴의 위임 호출을 가리키고, 부모 카드의 `tool_call_start`가 자식보다 먼저 스트림에 들어간다.
- **순서.** 자식 카드의 `tool_call_result`는 부모 카드의 `tool_call_result`보다 먼저 들어간다. Valkey Stream은 쓰기 순서를 지키므로 heymoa-ai가 쓰는 순서가 곧 표시 순서다.
- **짝 맞추기.** `ToolCards`는 시작을 낸 호출만 결과를 낸다. 승인으로 스트림이 갈리면 `expect_result`로 짝을 잇는다. 읽기 하위 에이전트에는 쓰기 도구가 없어 위임 도중 승인으로 갈리지 않는다.
- **본문 금지.** 새 필드는 건수·레인 이름·사유 코드만 싣는다. 전사 본문·질의 원문·내부 식별자를 싣지 않는다. 기존 `summary`에서 UUID를 지우는 규칙(`tool_cards._UUID`)을 새 필드에도 적용한다.
- **`stopReason` 값.** 위임은 반복 중단·연속 실패·단계 상한, 관계 탐색은 `TraversalOutcome` 중 부분 결과 값(`DEPTH_LIMIT`·`ITEM_LIMIT`·`RELATION_LIMIT`·`READ_LIMIT`·`TIME_LIMIT`)이다. 값 목록은 [state.md](state.md)가 정한다. 문자열 표기는 미확인이다.
- **server 정산.** server는 `tool_call_start`·`tool_call_result`로 TOOL 행을 만들고, 짝을 못 찾으면 도구 이름을 `unknown`으로 기록한다. 위임 카드가 새로 생기면 TOOL 행이 늘어난다. 새 필드를 행에 저장할지는 미확인이다.
- **명제 설명.** 사람이 고친 설명은 늦게 온 AI 설명이 덮지 않는다. 확인하지 못한 필드 이름은 `미확인`으로 둔다.
- **관계 끝점.** 관계 사건은 이미 저장된 명제 정체성과 정확한 판만 가리킨다. 하나라도 없으면 전체 반영 요청을 거절한다.
- **사람 판단.** 승인·기각 관계에 AI 재판정이나 발화 철회가 오면 상태를 바꾸지 않고 차이만 기록한다.
- **회의 뒤 경계.** 회의 분석 callback의 `RELATIONS` 영역은 현재 `MeetingRelationsBody`로 온다. 실시간 사건과 합치는 필드는 미확인이다.

## 배포 순서와 정본 반영

```mermaid
flowchart TD
    AGREE["필드 이름 합의<br/>asyncapi-web-server.yml"] --> KIND{"경계"}
    KIND -->|"턴 스트림 선택 필드"| AI1["heymoa-ai 발행<br/>web 은 모르는 필드 무시"] --> WEB["heymoa-web 해석"]
    KIND -->|"분석 요청 명제 설명<br/>server → ai"| AI2["heymoa-ai 수신 선배포"] --> SRV1["heymoa-server 전송"]
    KIND -->|"실시간 적용 · 분석 결과 필드<br/>ai → server"| SRV2["heymoa-server 수신 선배포"] --> AI3["heymoa-ai 전송"]
```

- **턴 스트림은 발행자 선배포다.** 필드가 선택이고 web이 모르는 필드를 무시하므로 heymoa-ai가 먼저 내도 기존 web이 깨지지 않는다. 되돌릴 때는 heymoa-ai가 필드를 내지 않으면 된다.
- **받는 쪽이 닫힌 스키마면 받는 쪽이 먼저다.** `openapi3-ai.yml`의 `MeetingProposalBody`는 `additionalProperties: false`라 heymoa-ai가 새 필드를 받게 된 뒤에 server가 보낸다. server가 받는 결과 본문이 모르는 필드를 거절하는지는 미확인이므로 server 수신을 먼저 배포한다.
- **어휘 교체는 버전으로 섞는다.** 새 `definitionVersion`의 관계와 옛 버전의 관계가 한 프로젝트에 함께 있어도 server는 둘 다 보존한다. 되돌릴 때는 heymoa-ai가 옛 정의 버전으로 다시 낸다.
- **관계 이력은 server 수신부터 연다.** heymoa-server가 저장·멱등·판 검증과 조회를 먼저 배포하고, heymoa-ai가 사건을 발신한다. PRO-50 소비는 뒤에 붙인다.
- [ ] `asyncapi-web-server.yml`의 `ToolCallStart`·`ToolCallResult`에 선택 필드와 설명을 더한다.
- [ ] `openapi3-ai.yml`의 `MeetingProposalBody`, 관계 본문에 설명·효과 필드를 더한다. heymoa-ai가 소유한 수기 계약이다.
- [ ] `openapi3-server.yml`은 server 빌드 생성물을 복사한다.
- [ ] `agent-chat-flow.md`의 도구 호출 흐름에 위임 카드를 더한다.
