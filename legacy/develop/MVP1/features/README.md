# 기능별 전체 왕복 계약

> 갱신일: 2026-08-01
> 근거 기준: `web@87e0834` · `server@bf192cc` · `ai@60ee59a`

이 폴더는 사용자가 기능을 시작한 순간부터 Web, Server, Agent를 거쳐 화면과 영속 상태에 결과가 남을 때까지를 **기능 하나씩** 설명한다. 필드와 enum의 정본은 [contracts/](../contracts/INDEX.md), 경계 공통 규칙의 정본은 [interfaces/](../interfaces/INDEX.md)다.

## 전체 구조

```mermaid
flowchart LR
    U([사용자]) --> W[heymoa-web]
    W -->|public REST / SSE 요청| S[heymoa-server<br/>유일한 public edge]
    S -->|internal REST / SSE| A[heymoa-ai<br/>내부 전용]
    A -->|context pull / callback| S
    S --> SDB[(heymoa<br/>원본)]
    A --> ADB[(heymoa_ai<br/>파생)]
    S -->|SSE · REST 응답| W
    W --> U
```

브라우저는 Agent에 직접 연결하지 않는다. Server는 사용자 인증·권한·원본 데이터·잡 수명을 소유하고, Agent는 추론·대화 checkpoint·분석·도구 실행을 소유한다. 두 DB의 cross-database query는 금지한다.

## 기능 지도

| 기능 | 사용자 진입 | Server ↔ Agent | 완료 신호 | 주요 상태 |
|---|---|---|---|---|
| [개인 Agent 채팅](personal-chat/README.md) | 개인 chat session과 message API | 메시지 SSE + context pull | `message_end` | Server 히스토리 · Agent checkpoint |
| [공유 Agent 채팅](shared-chat/README.md) | note chat message와 history API | 메시지 SSE + note context pull | `message_end` | ACTIVE gate · 입력 lock · 공유 히스토리 |
| [컨텍스트 조회](context-retrieval/README.md) | 채팅 턴 내부에서 간접 실행 | Agent → Server internal GET | HTTP 응답 | Server 원본 snapshot · 비영속 runtime context |
| [조회 도구](read-tools/README.md) | 채팅 요청 안에서 Agent가 결정 | 외부 API + tool SSE | `tool_call_result` 후 `message_end` | 요청 스코프 credential · TOOL 기록 |
| [쓰기 도구 승인](write-tool-approval/README.md) | Web 승인 REST | interrupt 재개 REST + 열린 SSE | `tool_approval_resolved` | approval · run · 외부 변경 · 감사 기록 |
| [회의 분석](meeting-analysis/README.md) | 회의 종료 후 Server가 dispatch | `202 Accepted` + callback | callback `SUCCEEDED|FAILED` | `analysis_job` · Agent 멱등 캐시 |

## 문서 읽는 법

각 기능 폴더에는 세 파일이 있다.

- `README.md`: 전체 sequence, 단계별 API, 상태·저장·오류 분기, 계약과 구현 차이
- `examples.md`: 정상 요청·응답, SSE 또는 callback, 멱등·경계값 예제
- `errors.md`: 잘못된 요청, 최초 감지 지점, 화면 결과, 저장 여부, 재시도·복구

각 문서는 다음 근거 수준을 구분한다.

| 표기 | 뜻 |
|---|---|
| **구현 확인** | 기준 commit 코드 또는 생성 계약으로 확인 |
| **계약 정의** | OpenAPI·AsyncAPI·공통 규칙에 정의 |
| **계획** | 설계·계획 문서에만 존재 |
| **불일치** | 계약과 현재 구현이 다름 |
| **확인 불가** | 저장소 밖 운영값·외부 상태라 확인하지 못함 |

## 정본 경계

- path·method·field·enum·schema: [contracts/](../contracts/INDEX.md)
- 인증·오류·식별자·멱등성·SSE 종료: [common-conventions.md](../interfaces/common-conventions.md)
- Web ↔ Server 사용법: [server-web.md](../interfaces/server-web.md)
- Server ↔ Agent 사용법: [server-ai.md](../interfaces/server-ai.md)
- 제품 동작·권한: [pm/](../../../pm/INDEX.md)
- 실제 구현: [MVP1 기준 commit](../INDEX.md#기준-커밋)의 각 repository

새 기능 문서는 정본의 schema 전체를 복사하지 않는다. 흐름상 중요한 필드의 역할을 설명하고 원본 계약을 연결한다.
