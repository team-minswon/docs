# 오프라인 회의 MVP — 기능 구체화와 이슈 계획

날짜: 2026-07-22
기획 근거: [오프라인 회의 중심 제품 기획](../specs/2026-07-22-offline-meeting-product-design.md)
목적: 기획 v2를 기능 단위로 쪼개고, Linear 이슈 재편성(웹 전면 재생성 + 서버 신규 + AI 수정)의 단일 출처가 된다.

## 1. 서비스 구성도

```mermaid
flowchart LR
    subgraph web[heymoa-web]
        UI[노트 화면<br/>전사/요약 탭]
        SC[공유 챗봇 UI]
        PC[개인 챗봇 플로팅]
        IG[연동 설정 · ADMIN]
        NB[알림 벨 · 멤버 탭]
    end

    subgraph server[heymoa-server]
        REST[REST API]
        STOMP[STOMP 실시간 전사]
        RELAY[SSE 중계 + tee]
        WI[워크스페이스 연동 토큰]
        LOCK[공유 챗봇 입력 잠금]
    end

    subgraph ai[heymoa-ai]
        LOOP[LangGraph 채팅 루프]
        TOOLS[Linear/GitHub/Slack 도구<br/>조회=자동 · 쓰기=승인]
        SEARCH[워크스페이스 검색 도구<br/>노트 목록/전사 조회]
        ANAL[분석 파이프라인]
    end

    EXT[Linear · GitHub · Slack]

    UI -->|REST| REST
    UI -->|WebSocket| STOMP
    SC & PC -->|SSE| RELAY
    IG & NB -->|REST| REST
    RELAY -->|SSE + tool_credentials| LOOP
    LOOP --> TOOLS --> EXT
    LOOP --> SEARCH -->|내부 REST| REST
    REST -->|회의 종료| ANAL -->|callback| REST
    WI -.->|워크스페이스 토큰| RELAY
```

## 2. 회의 라이프사이클과 챗봇 쓰기 가능 구간

```mermaid
stateDiagram-v2
    [*] --> ACTIVE : 시작자가 녹음 시작
    ACTIVE --> PAUSED : 중지 (시작자만)
    PAUSED --> ACTIVE : 재개 (시작자만)
    ACTIVE --> ENDED : 종료 (시작자만) → 요약 생성
    PAUSED --> ENDED : 종료 (시작자만)
    ENDED --> [*]

    note right of ACTIVE
        공유 챗봇 쓰기 가능
        final 세그먼트 실시간 저장
    end note
    note right of PAUSED
        공유 챗봇 읽기 전용
        (잡담이 회의 기록에 안 쌓임)
    end note
    note right of ENDED
        공유 챗봇 아카이브
        개인 챗봇(노트 스코프)이 주인공
    end note
```

## 3. 공유 챗봇 + 도구 승인 흐름

```mermaid
sequenceDiagram
    actor A as 입력자 (멤버 A)
    actor B as 관전자 (멤버 B)
    participant W as heymoa-web
    participant S as heymoa-server
    participant AI as heymoa-ai
    participant L as Linear

    A->>W: 공유 챗봇에 질문
    W->>S: POST 메시지 (SSE)
    S->>S: note ACTIVE 확인 + 입력 잠금 획득
    Note over B: "A님이 입력 중" 표시 (잠금)
    S->>AI: SSE 중계 + 워크스페이스 tool_credentials
    AI-->>W: token 스트리밍 (수신자는 입력자뿐 — 관전자는 폴링으로 완성본 확인)
    AI-->>W: tool_approval_request (쓰기 도구)
    Note over A: 승인/거절 버튼
    Note over B: "A님이 승인 대기 중" 표시
    A->>W: 승인
    W->>S: POST 승인 응답
    S->>AI: 승인 전달
    AI->>L: 이슈 생성 (워크스페이스 연동 계정 명의)
    AI-->>W: tool_call_result + message_end
    S->>S: 메시지 tee 저장 + 잠금 해제
    Note over B: 다음 사람 입력 가능
```

## 4. 기능 목록과 성공 기준

| # | 기능 | 성공 기준 |
|---|---|---|
| F1 | 회의 종료 + 요약 3종 표시 | 시작자만 종료 버튼 노출. 종료 → 분석 폴링 → overview/actionItems/insights 마크다운 렌더. 실패 시 재분석 |
| F2 | 전사/요약 탭 | ENDED 노트에서 전사 ↔ 요약 탭 전환. 진행 중 노트는 전사만 |
| F3 | 공유 챗봇 | ACTIVE에만 입력 가능, 한 번에 한 명(잠금 상태 전원 표시), 기록 영구 보존, PAUSED/ENDED 읽기 전용, 아카이브에서 전사 타임라인과 시간순 조인 표시 |
| F4 | 개인 챗봇 | 글로벌 플로팅, 여는 위치가 스코프 결정(워크스페이스/노트), 스코프 대상별 활성 세션 1개 새로고침 유지, "새로운 대화 시작", 노트 side 모드에선 숨김 |
| F5 | 도구 호출 + 승인 | 조회 자동 실행, 쓰기는 입력자에게 승인/거절 카드, 관전자에겐 대기 상태 표시, 결과가 채팅 기록에 남음 |
| F6 | 워크스페이스 연동 | ADMIN만 연결/해제, MEMBER는 상태 열람, 토큰은 워크스페이스 자산 |
| F7 | 초대 + 알림 | 기존 계획 유지 — ADMIN 초대, 인앱 알림 벨(수락/거절 인라인), 설정 멤버 탭 |

## 5. 고려사항

- **동시성**: 공유 챗봇 입력 잠금은 서버가 소유(요청 시작~message_end/error). 클라이언트 이탈로 잠금이 새는 경우 대비 타임아웃 필요.
- **승인 대기 상태의 전파**: 관전자 화면의 "입력 중/승인 대기" 표시는 MVP에선 폴링(주기 짧게)으로 시작 — 공유 챗봇 메시지 조회에 잠금 상태 포함. 실시간 push(STOMP 확장)는 보류.
- **워크스페이스 토큰 보안**: server가 보관, AI에는 요청 스코프로만 전달(기존 tool_credentials 원칙 유지 — 로그 마스킹, checkpointer 저장 금지).
- **명의 트레이드오프**: 외부 도구 기록은 연동 계정(ADMIN) 명의. 실제 수행자는 채팅 기록으로 추적(수용).
- **계약 선행**: asyncapi(승인 이벤트)·openapi(공유 챗봇·연동 경로)를 먼저 갱신해야 web이 mock-first로 병렬 진행 가능.
- **APP-68 재작업 비용**: 완료된 개인 OAuth를 워크스페이스 스코프로 이관. 스키마·경로·검증 전부 변경(수용 결정).
- **임베딩 보류**: APP-78은 기획 결정(agentic 검색 우선)에 따라 보류. 노트 수백 개 규모에서 재개.

## 6. 이슈 맵과 의존 관계

```mermaid
flowchart TD
    C1[APP-103 계약 갱신<br/>챗봇 2종·연동·승인 이벤트]

    subgraph server
        S1[APP-104 연동 워크스페이스 재작업]
        S2[APP-105 노트 공유 챗봇<br/>잠금+SSE]
        S3[APP-106 개인 챗봇 세션+스코프]
        S4[APP-107 승인 중계<br/>+TOOL 메시지 tee]
        S5[APP-120 회의 상태 머신<br/>PAUSED+시작자 조작권]
        S6[APP-121 AI 내부 조회 API<br/>노트 목록+컨텍스트]
    end

    subgraph ai
        A1[APP-108 워크스페이스 검색 도구]
        P76[APP-76 채팅 루프 · 수정됨]
        P79[APP-79 도구 실행 · 수정됨]
    end

    subgraph web
        W0[APP-109 mvp.pen 디자인]
        W1[APP-110 계약 orval+MSW]
        W2[APP-111 회의 종료+분석 UI]
        W3[APP-112 공유 챗봇 UI]
        W4[APP-113 개인 챗봇 UI]
        W5[APP-114 도구 승인 UX]
        W6[APP-115 연동 설정 UI]
        W7[APP-116 알림 벨]
        W8[APP-117 멤버 탭]
    end

    C1 --> S1 & S2 & S3 & S4 & A1 & P76 & P79 & W1
    S1 --> P79
    S1 --> W6
    S2 --> W3
    S3 --> W4
    S4 --> W5
    S5 --> S2 & W2 & W3
    S6 --> A1 & P76
    P79 --> W5
    W0 --> W2 & W3 & W4 & W5 & W6 & W7 & W8
    W1 --> W2 & W3 & W4 & W5 & W6 & W7 & W8
```

- 초대 체인(APP-82~87)은 기획 무변으로 그대로 진행. W7·W8은 W1의 오버레이 목으로 선행 가능하고, E2E만 APP-87 산출을 기다린다.

### 실행 순서 (2026-07-22 결정: server-first)

계약이 서버 구현 중 크게 바뀔 수 있어 web mock-first를 보류하고 server 체인을 먼저 완주한다.

1. **APP-104** 연동 워크스페이스 재작업 (In Progress) — 독립적이면서 이민형의 APP-79를 unblock
2. **APP-121** AI 내부 조회 API — 이민형의 APP-108·APP-76을 unblock (2026-07-22 재검토 신설, 조회 전용이라 작음)
3. **APP-106** 개인 챗봇 세션/스코프 — 기존 AgentChat 확장, 챗봇 계약의 실형태 검증
4. **APP-120** 회의 상태 머신 — APP-105의 ACTIVE 게이트 전제 (2026-07-22 재검토 신설)
5. **APP-105** 공유 챗봇 — 신규 도메인
6. **APP-107** 승인 중계 + TOOL 메시지 tee — 105/106의 릴레이 인프라 위에 구현
7. 서버 완주 후: `./gradlew openapi3` → 미러 갱신 → **v2-draft와 diff 검증 후 draft 삭제**
8. **web 시작** (안정된 생성 스펙 기반): APP-110 → APP-109 → 화면 구현 병렬. AI 트랙(76·79·108, 이민형)은 104·121 이후 병렬

이에 따라 server 이슈 간 blockedBy를 104→106→105→107(+120→105, 121→108·76) 순으로 연결했다.
web 이슈의 blockedBy는 "실서버 E2E 완료" 기준 의존 그대로다.

## 7. Linear 재편성 내역 (완료)

- **취소**: APP-70, 71, 77, 88, 89, 90 (기획 v2 기준으로 재생성)
- **수정**: APP-76(스코프·공유/개인 반영), APP-79(워크스페이스 토큰·조회/쓰기 메타·승인 interrupt), APP-78(보류 표기, APP-108이 대체)
- **신규**: 에픽 APP-102 하위로 —
  - 계약: APP-103
  - server: APP-104(연동 재작업) · APP-105(공유 챗봇) · APP-106(개인 챗봇 세션/스코프) · APP-107(승인 중계)
  - ai: APP-108(agentic 검색 도구)
  - web: APP-109(디자인) · APP-110(orval+MSW) · APP-111(분석 UI) · APP-112(공유 챗봇 UI) · APP-113(개인 챗봇 UI) · APP-114(승인 UX) · APP-115(연동 설정) · APP-116(알림 벨) · APP-117(멤버 탭)
- **유지**: APP-63, 82~87(초대), 96, 98~101(ai 분석·에러 계약), 91~95(운영)

## 8. 2026-07-22 재검토 반영 (구멍 4 + 모순 2)

이슈 체인·계약 재검토에서 발견된 갭을 반영했다:

1. **회의 상태 머신 부재** → APP-120 신설 (PAUSED + 시작자 조작권 + ACTIVE 판정 규칙 `meetingStatus == IN_PROGRESS` 단일화). 105·111·112를 block
2. **AI→server 내부 조회 API 부재** → APP-121 신설 (`/internal/v1/workspaces/{workspaceId}/notes`, `/internal/v1/notes/{noteId}/context`). 108·76을 block
3. **scope=note 컨텍스트 전달 경로 미정** → **AI가 내부 API로 당겨가는 설계로 확정** (payload에 전사 안 실음). heymoa-ai.openapi.yml·flow doc 반영
4. **승인·도구 실행 기록 영속화 모델 부재** → **APP-107 소속으로 확정**: role=TOOL 메시지 + `toolEvent` 구조화 payload로 tee 확장. v2-draft messages 스키마 반영
5. **관전자 스트림 여부 모순** → "스트림은 입력자만, 관전자는 폴링" 으로 전 문서 통일 (components asyncapi·본 문서 §3 수정)
6. **잠금 vs 승인 타임아웃 관계 미정** → "pendingApproval 존재 시 잠금 타임아웃 정지, 승인 타임아웃이 잠금 해제 트리거" 로 확정 (APP-105·flow doc 반영)

부수: createAgentChat/getActiveAgentChat에 scope-대상 불일치 400 정의 추가, APP-115에 SLACK 미노출 명시.
