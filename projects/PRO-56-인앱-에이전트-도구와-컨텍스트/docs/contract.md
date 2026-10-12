# 계약 변경 제안

- 관련 정본: [`contracts/agent-chat-flow.md`](../../../contracts/agent-chat-flow.md), [`contracts/specs/openapi3-ai.yml`](../../../contracts/specs/openapi3-ai.yml), [`contracts/specs/openapi3-server.yml`](../../../contracts/specs/openapi3-server.yml)
- 발행자: `heymoa-server`(노트 상태, 내부 쓰기 경로), `heymoa-ai`(쓰기 도구 결과 프레임)
- 소비자: `heymoa-ai`(노트 상태, 내부 쓰기 경로), `heymoa-web`(도구 결과 프레임)

필드와 경로의 이름은 제안이다. 확정은 해당 이슈의 spec에서 하고, 스키마는 openapi 파일이 정본이다.

## 바뀌는 약속

| 방향 | 경로·이벤트 | 변경 | 호환성 |
|---|---|---|---|
| server → ai | `agent-chat-flow.md` §3 경계 규칙 | 「ai → server HTTP는 없다」를 「ai는 승인한 쓰기에 한해 server 내부 쓰기 경로를 부른다」로 바꾼다 | 문서 원칙 변경 |
| server → ai | `POST /internal/v1/agent-chats/{chatId}/messages` | 범위 노트마다 회의 진행 상태와 분석 흐름 상태를 싣는 필드를 더한다(제안: `noteStates`). `noteIds`는 그대로 둔다 | 호환. 필드가 없으면 ai는 지금처럼 고른다 |
| server → ai | `POST /internal/v1/agent-chats/{chatId}/approvals/{approvalId}/resolve` | 위와 같은 필드를 싣는다. 값은 턴 시작 때 찍은 것과 같아야 한다 | 호환 |
| ai → server | `/internal/v1/...` 내부 쓰기 경로(신규) | 검토 항목 수정, 할 일 생성·수정, 화자 지정, 회의 생성, 메일 발송. 요청자는 `requestedBy`로 싣는다 | 신규 |
| ai → web | `tool_call_result` | 성공한 쓰기가 무엇을 바꿨는지 web이 알 수 있어야 한다. 방식은 열린 결정이다 | 호환 |
| ai → web | `tool_approval_request` | 여러 건의 쓰기를 카드 하나로 묶을지는 열린 결정이다. 묶으면 프레임 모양이 바뀐다 | 묶으면 비호환 |

노트 상태의 값은 server가 이미 공개 계약에 쓰는 이름을 그대로 쓴다. 회의 진행 상태는 노트 응답의 `meetingStatus`, 분석 흐름 상태는 `MeetingAnalysisFlowResponse`의 `status`다. 값 목록은 `openapi3-server.yml`에서 읽고 여기에 옮겨 적지 않는다.

## 정상·실패 순서

```mermaid
sequenceDiagram
    participant W as heymoa-web
    participant S as heymoa-server
    participant A as heymoa-ai
    W->>S: 질문(noteIds · projectIds)
    S->>S: 노트 상태를 찍어 턴 행에 저장
    S->>A: 턴 시작(+ 노트 상태)
    A-->>W: tool_call_start · tool_approval_request
    W->>S: 승인
    S->>A: 재개(같은 노트 상태)
    A-->>W: tool_approval_resolved
    A->>S: 내부 쓰기(requestedBy)
    alt 성공
        S-->>A: 바뀐 결과
        A-->>W: tool_call_result(성공, 무엇이 바뀌었나)
        W->>W: 해당 화면 캐시 무효화
    else 권한 없음 · 검토 확정됨 · 버전 충돌
        S-->>A: 오류 코드
        A-->>W: tool_call_result(실패) · 이유를 담은 답
        Note over W: 캐시를 무효화하지 않는다
    else 응답 없음 · 시간 초과
        S--xA: 끊김
        A->>S: 같은 쓰기 키로 다시 요청
        Note over A,S: 쓰기 키가 같으면 한 번만 반영된다
    end
```

## 경계 조건

- **요청자**: 내부 쓰기는 `requestedBy`의 사용자로 판정한다. server는 그 사용자가 지금도 워크스페이스 멤버인지 다시 확인한다. 승인 재개 직전의 멤버십 재검증과 같은 규칙이다
- **멱등성**: 같은 승인을 다시 실행해도 한 번만 반영되어야 한다. ai는 Linear 쓰기에서 쓰는 방식(대화 id와 내용으로 만든 키)과 같은 쓰기 키를 싣는다. server가 이 키를 어디에 기록할지는 `미확인`이다(spec에서 정한다)
- **낙관적 버전**: 검토 항목과 할 일은 기존 버전 검사(`expectedReviewVersion` · `expectedItemRevision` · `expectedRevision`)를 그대로 쓴다. ai 도구가 쓰기 직전에 최신 값을 읽어 버전을 싣는다. 충돌하면 덮어쓰지 않고 최신 값을 모델에게 돌려준다
- **노트 상태의 시점**: 턴 시작 때 찍은 값이다. 재개는 지금 상태가 아니라 이 값을 쓴다. 지금 상태가 다르면 server 쓰기 서비스가 거절하고, 그 거절이 사용자에게 보인다
- **메일 수신자**: 워크스페이스 멤버와 해당 회의 참석자만 받는다. server가 수신자를 다시 검사하고, 범위 밖 주소가 하나라도 있으면 전부 거절한다
- **오류 코드**: 기존 공개 API의 오류 코드를 그대로 쓴다. ai는 코드를 우리 말로 옮기기만 한다

## 배포 순서와 정본 반영

```mermaid
flowchart TD
    C["계약 합의<br/>docs 검토 PR"] --> S1["server 선배포<br/>노트 상태 필드 · 내부 쓰기 경로 · 메일 일반화"]
    S1 --> A1["ai 배포<br/>heymoa 쓰기 스위치 꺼짐"]
    A1 --> W1["web 배포<br/>승인 뒤 화면 갱신"]
    W1 --> ON["ai 쓰기 스위치 켜기"]
    ON -->|"이상"| OFF["스위치 끄기<br/>쓰기 도구가 외부로 요청을 보내지 않음"]
```

발행자를 먼저 배포한다. server가 새 필드와 새 경로를 먼저 열어 두면, 옛 ai는 새 필드를 무시하고 새 경로를 부르지 않으므로 그대로 돈다. 소비자인 ai를 먼저 배포하면 없는 경로를 부르게 된다.

| 단계 | 허용되는 조합 | 되돌림 |
|---|---|---|
| server만 새 버전 | 옛 ai는 새 필드를 무시하고 지금처럼 noteIds·projectIds로 고른다 | server 되돌림 |
| server와 ai가 새 버전, 스위치 꺼짐 | 상태 기반 profile과 상황 블록은 돈다. heymoa 쓰기는 실행되지 않는다 | ai 되돌림 |
| 셋 다 새 버전, 스위치 켜짐 | 전체 기능 | 스위치를 끄면 쓰기만 멈춘다 |

ai의 쓰기 스위치는 지금 외부 쓰기를 막는 장치(`writes_allowed`)와 같은 방식으로 둔다. heymoa 쓰기를 외부 쓰기와 따로 끌 수 있어야 하는지는 spec에서 정한다.

승인 카드 묶기를 택하면 `tool_approval_request` 모양이 바뀐다. 이때는 web이 두 모양을 다 읽게 먼저 배포하고, 그 뒤에 ai가 묶은 카드를 내보낸다.

- [ ] `contracts/agent-chat-flow.md` §3 문장과 시퀀스 그림에 내부 쓰기 경로를 더한다
- [ ] `openapi3-ai.yml`의 턴·재개 요청 스키마에 노트 상태 필드를 더한다. server가 스키마를 생성하는 방식을 따른다
- [ ] `openapi3-server.yml`에 내부 쓰기 경로를 더한다
