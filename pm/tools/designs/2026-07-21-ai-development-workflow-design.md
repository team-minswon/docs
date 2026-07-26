# AI 개발 워크플로 통합 설계

- 날짜: 2026-07-21
- 상태: 승인됨
- Linear: [APP-91](https://linear.app/minswon/issue/APP-91/ai-개발-워크플로-통합-및-agent-연동-표준-정의)
- 범위: PM 문서 운영, Linear–Hermes 연동, 정기 자동화, 저장소별 코딩 Agent 표준

> **2026-07-21 운영 채널 변경:** Linear Native Agent와 별도 Adapter는 구현하지 않는다. 현재 운영 경로는 `팀원 → Slack → Hermes Gateway → Linear·Notion·Calendar MCP`이며, 최신 실행 계획은 [`Slack–Hermes 운영`](../plans/2026-07-21-slack-hermes-operations-implementation.md)이다. 아래 LinearAdapter 관련 내용은 최초 검토 기록으로만 남긴다.

## 1. 배경

프로젝트 정보가 Notion, Linear, Google Calendar, `docs`와 각 코드 저장소에 분산되어 있다. 현재 Hermes Agent는 홈서버에서 실행되며 프로젝트 저장소와 워크스페이스에 접근할 수 있다.

이 설계의 목적은 새 문서 시스템을 만드는 것이 아니다. 기존 도구의 역할을 고정하고 Hermes가 정보를 연결·비교·질문하도록 만드는 것이다. 이후 Codex·Claude 같은 코딩 Agent와 GitHub PR 리뷰도 같은 흐름에 연결한다.

## 2. 기존 문서 요약과 경계

### 제품 런타임 문서

- [`3-서비스 아키텍처 설계`](../../../superpowers/specs/2026-07-21-heymoa-service-contracts-design.md)는 `heymoa-web → heymoa-server → heymoa-ai`의 제품 런타임을 정의한다.
- [`contracts/README.md`](../../../develop/MVP1/contracts/README.md)는 OpenAPI·AsyncAPI 계약의 입구다.
- [`agent-chat-flow.md`](../../../develop/MVP1/contracts/agent-chat-flow.md)는 HeyMoa 제품 사용자가 사용하는 Agent 채팅과 SSE 흐름을 정의한다.

### 개발 운영 문서

Hermes는 팀의 개발 운영 제어면이다. 제품 사용자의 요청을 처리하는 `heymoa-ai` Agent 채팅과 별개로 운영한다.

```text
제품 런타임: 사용자 → heymoa-web → heymoa-server → heymoa-ai
개발 운영:  팀원 → Linear → LinearAdapter → Hermes → 업무 도구·코딩 Agent
```

두 경로는 코드, 인증 정보, 세션 저장소를 공유하지 않는다. 필요할 때 문서와 저장소 링크만 참조한다.

## 3. 정보의 단일 출처

| 도구 | 책임 | 저장하지 않는 내용 |
|---|---|---|
| Notion | 왜 만드는지, 무엇을 만들지, 회의록, 결정, 멘토링 기록 | 구현 상태와 코드 상세 |
| Linear | 누가 언제 하는지, 우선순위, 상태, 의존성, 승인 기록 | 장문의 제품·기술 문서 |
| `docs` | 서비스가 어떻게 연결되는지, 통신 계약, 공통 기술 설계 | 저장소 내부 구현 절차 |
| 각 코드 저장소 | 실제 구현, 테스트, 저장소별 실행 방법 | 제품 범위와 일정의 원본 |
| Google Calendar | 회의와 리뷰가 언제 열리는지 | 회의 결과와 작업 상태 |

Hermes는 어느 정보의 원본도 소유하지 않는다. 원본을 읽고 차이를 계산하며, 질문과 변경 초안을 만든다.

## 4. 목표와 제외 범위

### 목표

- Linear에서 Hermes를 언급하거나 이슈를 위임해 질의와 작업을 요청한다.
- Notion·Calendar·Linear·repo·`docs`를 근거로 답변한다.
- 변경 전 미리보기와 승인을 제공한다.
- 매일 13시 회의 기록을 정기적으로 정리한다.
- 코딩 Agent가 모델이나 제품에 관계없이 같은 작업 패킷과 완료 기준을 사용한다.
- 모든 자동 변경과 결과를 Linear에 남긴다.

### 현재 제외

- 별도 웹 채팅 UI
- Hermes와 HeyMoa 제품 런타임의 통합
- 완전 자율적인 일정·이슈·문서 변경
- GitHub PR 자동 리뷰 구현
- HeyMoa 전사 기반 회의록 생성

마지막 두 항목은 인터페이스만 고려하고 실제 구현은 요구사항이 확정될 때 별도 이슈로 만든다.

## 5. 전체 구조

```text
Linear Agent Session
        │  @mention / delegate / prompt
        ▼
LinearAdapter  ───────────────► Linear GraphQL API
        │                       Agent Activity / 결과 / PR URL
        │ Hermes Run API
        ▼
Hermes Agent Core
        ├── Notion Connector
        ├── Google Calendar Connector
        ├── Linear Tool
        ├── repo / docs 검색
        └── Coding Agent Adapter
              ├── Codex
              └── Claude
```

기존 Hermes GUI와 HTTPS 주소는 유지한다. 같은 주소에서 `/webhooks/linear`와 `/oauth/linear/callback`만 LinearAdapter로 라우팅한다.

## 6. Linear 연동

### 6.1 Native Agent 사용

Linear OAuth Application을 `actor=app`으로 설치한다. 최소 권한으로 `app:mentionable`, `app:assignable`과 필요한 읽기·댓글·이슈 변경 권한만 요청한다.

사람은 계속 이슈의 assignee다. Hermes는 delegate로 참여한다.

### 6.2 LinearAdapter 책임

LinearAdapter는 Linear 종속 코드를 한곳에 격리하는 얇은 서비스다.

- OAuth 설치와 토큰 보관
- `AgentSessionEvent` webhook 수신
- webhook 원문 HMAC과 timestamp 검증
- `Linear-Delivery` 기준 중복 방지
- Linear `promptContext`를 Hermes 실행 요청으로 변환
- Hermes 이벤트를 Linear Agent Activity로 변환
- 같은 Agent Session에서 질문·승인·결과 연결
- GitHub PR URL을 `externalUrls`에 연결하는 확장점 제공

Linear Agent API는 Developer Preview이므로 Hermes Core가 Linear 타입을 직접 사용하면 안 된다.

### 6.3 Hermes 호출

LinearAdapter는 Hermes의 HTTP API Server를 사용한다.

```text
POST /v1/runs                  실행 시작
GET  /v1/runs/{id}             상태 확인
GET  /v1/runs/{id}/events      실행 이벤트 스트림
POST /v1/runs/{id}/approval    승인 응답
POST /v1/runs/{id}/stop        실행 중단
```

Hermes의 범용 Webhook Adapter는 Linear Agent Session의 응답 채널을 제공하지 않으므로 주 경로로 사용하지 않는다. GitHub 등 단방향 이벤트 자동화에는 재사용할 수 있다.

### 6.4 최소 영속 상태

단일 홈서버 구성을 전제로 LinearAdapter는 SQLite에 다음 매핑만 저장한다.

| 필드 | 용도 |
|---|---|
| `linear_delivery_id` | webhook 중복 방지 |
| `linear_session_id` | Linear 대화 식별 |
| `hermes_run_id` | Hermes 실행 식별 |
| `status` | running, waiting, completed, failed |
| `pending_action_hash` | 승인 대상이 바뀌지 않았는지 검증 |
| `created_at`, `updated_at` | 만료와 감사 |

Notion 내용, Linear 이슈 본문, 저장소 파일을 복제해 저장하지 않는다.

## 7. 요청형 흐름

### 7.1 조회

1. 사용자가 Linear에서 Hermes를 언급하거나 delegate한다.
2. Linear가 `AgentSessionEvent`를 보낸다.
3. LinearAdapter는 검증 후 이벤트를 저장하고 5초 안에 응답한다.
4. Hermes는 필요한 도구만 읽기 권한으로 호출한다.
5. 답변에 사용한 Notion·Linear·repo·문서 링크를 포함한다.
6. LinearAdapter가 최종 Agent Activity를 기록한다.

### 7.2 변경

1. Hermes가 실행 대상, 변경 전후 값, 영향 범위를 제시한다.
2. Linear Agent Session을 `waiting` 상태로 두고 승인을 요청한다.
3. 사용자는 `승인`, `수정: ...`, `보류`로 응답한다.
4. 승인 시 `pending_action_hash`가 동일한지 확인한 뒤 실행한다.
5. 결과와 원본 링크를 Agent Activity로 남긴다.

승인 대상:

- Linear 이슈 생성·수정·상태 변경
- Calendar 일정 생성·수정·취소
- Notion 기준 문서 수정
- 커밋·push·PR 생성
- 배포, 외부 메시지, 데이터 삭제

## 8. 정기 흐름

초기 입력은 사람이 작성한 Notion 회의록이다.

1. 매일 13시 팀 회의를 진행한다.
2. 사람이 Notion 회의록 템플릿에 짧게 기록한다.
3. 기본 14시에 Hermes cron이 Calendar 일정, Notion 회의록, Linear 상태를 비교한다.
4. Hermes가 다음을 만든다.
   - 회의 요약
   - 결정사항
   - 담당 작업 초안
   - 미해결 질문
   - 기존 Linear 이슈와의 차이
5. 관련 이슈가 있으면 해당 이슈에 Agent Session을 생성하고, 없으면 `Hermes Inbox` 댓글에 Agent Session을 생성해 제안한다.
6. 승인된 변경만 원본에 반영한다.

추후 HeyMoa 전사를 사용해도 2번의 입력만 교체한다. 비교, 승인, 반영 흐름은 유지한다.

## 9. 코딩 Agent 연동

Hermes는 Codex나 Claude에 직접 종속되지 않는다. 공통 작업 패킷을 만들고 Agent Adapter가 각 실행 방식으로 변환한다.

### 작업 패킷

- Linear 이슈 ID와 URL
- 목표와 범위
- 수용 조건
- 관련 repo·브랜치·문서·계약 링크
- 금지 사항과 승인 필요 작업
- 실행할 검증 명령
- 결과 형식: 변경 파일, 테스트 결과, 남은 위험, PR URL

### 저장소 진입점

각 저장소는 `AGENTS.md` 또는 동등한 지침에 다음만 둔다.

- 프로젝트 구조와 주요 명령
- 필수 검증 명령
- 읽어야 할 공통 `docs` 링크
- 비밀정보, 외부 쓰기, 배포 규칙
- 저장소별 예외

공통 규칙을 저장소마다 복제하지 않고 이 저장소의 PM 표준을 링크한다.

### 실행 격리

- 코딩 작업은 별도 worktree 또는 격리된 작업 디렉터리에서 실행한다.
- 한 작업 패킷은 한 Linear 이슈와 한 작업 브랜치에 대응한다.
- Agent는 검증 결과 없이 완료를 보고할 수 없다.
- PR 생성 후 Linear Agent Session에 PR URL을 연결한다.

## 10. 보안과 신뢰성

- Webhook은 파싱 전 원문으로 서명을 검증한다.
- timestamp 허용 범위를 검사해 재전송 공격을 막는다.
- 수신 이벤트는 먼저 내구성 있게 기록한 뒤 5초 안에 응답한다.
- OAuth token과 Connector credential은 Hermes 프롬프트·세션·로그에 넣지 않는다.
- Webhook에서 시작한 Hermes 실행은 제한된 toolset과 격리된 terminal backend를 사용한다.
- 외부 입력은 신뢰하지 않으며 파괴적·외부 쓰기 작업의 승인을 유지한다.
- Connector 하나가 실패하면 다른 원본에 부분 변경하지 않는다.
- 재시도는 같은 delivery ID와 action hash를 사용해 멱등성을 보장한다.

## 11. 실패 처리

| 상황 | 처리 |
|---|---|
| Webhook 서명 오류 | 401, 실행하지 않음 |
| 중복 delivery | 200, 기존 실행 반환 |
| Hermes 실행 시작 실패 | Linear에 오류 표시, 제한된 재시도 |
| 근거 부족 | 추측하지 않고 elicitation 요청 |
| 승인 전 내용 변경 | 기존 승인 무효화, 새 미리보기 요청 |
| Connector 장애 | 부분 반영 금지, 실패 원본과 재시도 방법 기록 |
| 회의록 없음 | `Hermes Inbox`에 기록 요청, 변경 없음 |
| 코딩 Agent 실패 | 로그·검증 결과를 남기고 이슈 상태는 유지 |

## 12. 검증 전략

최소 통합 검증은 다음 흐름을 포함한다.

1. 유효·무효·만료된 Linear 서명
2. 같은 `Linear-Delivery`의 중복 webhook
3. Agent Session 생성과 추가 prompt 연결
4. 읽기 요청의 근거 링크 포함
5. 변경 미리보기와 승인 전 미실행
6. 승인 후 한 번만 실행
7. Connector 실패 시 부분 변경 없음
8. 회의록 없음 처리
9. Codex 또는 Claude 하나로 작업 패킷 실행과 검증 결과 반환
10. PR URL을 Linear Session에 연결하는 확장점

## 13. 단계적 도입

1. 읽기 전용 Linear Agent: repo·Notion·Calendar·Linear 질의
2. 승인 기반 Linear·Notion·Calendar 변경
3. 매일 회의 정리 cron
4. 저장소 하나에서 코딩 Agent 작업 패킷 검증
5. 모든 저장소로 표준 확대
6. 별도 이슈로 GitHub PR 리뷰 자동화

각 단계는 앞 단계의 로그와 실패율이 안정된 뒤 확장한다.

## 14. PM 문서 목표 구조

```text
pm/
├── README.md
├── operating-principles.md
├── workflows/
│   ├── daily-meeting.md
│   ├── documentation-sync.md
│   └── agent-operations.md
├── standards/
│   └── coding-agent-integration.md
├── templates/
│   ├── product-brief.md
│   ├── mvp-scope.md
│   ├── meeting-note.md
│   ├── decision-record.md
│   ├── linear-issue.md
│   ├── project-status.md
│   ├── agent-action-proposal.md
│   └── coding-agent-task-packet.md
└── designs/
    └── 2026-07-21-ai-development-workflow-design.md
```

## 15. 참고 자료

- [Linear Agents 시작 가이드](https://linear.app/developers/agents)
- [Linear Agent Interaction](https://linear.app/developers/agent-interaction)
- [Linear Webhooks](https://linear.app/developers/webhooks)
- [Hermes Programmatic Integration](https://github.com/NousResearch/hermes-agent/blob/main/website/docs/developer-guide/programmatic-integration.md)
- [Hermes Webhooks](https://github.com/NousResearch/hermes-agent/blob/main/website/docs/user-guide/messaging/webhooks.md)
