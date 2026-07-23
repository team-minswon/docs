# Heymoa 3-서비스 아키텍처 & 통신 계약 설계

> **일부 대체됨 (2026-07-22)**: 기획 v2([오프라인 회의 중심 제품 기획](2026-07-22-offline-meeting-product-design.md))로
> 다음 결정이 바뀌었다 — ①도구 연동은 개인이 아니라 **워크스페이스 단위**, ②채팅은 개인 단일 모델이 아니라
> **공유(노트)/개인(스코프) 2종**이고 채팅 목록 UI는 스코프 대상별 활성 세션으로 대체, ③경로는 `/api`가 아니라 `/v1`,
> ④쓰기 도구는 **입력자 승인** 필요. 3-서비스 경계·SSE passthrough·tee·callback 구조는 그대로 유효하다.

- 날짜: 2026-07-21
- 상태: 승인됨 → 기획 v2로 일부 대체 (위 참조)
- 범위: heymoa-web / heymoa-server / heymoa-ai 간 책임 경계, 통신 규약, 데이터 소유권, Linear 이슈 분해

## 1. 배경과 목표

실시간 전사(heymoa-server에 구현 완료)를 바탕으로 회의 종료 후 overview / action items / insight를 도출하고, 외부 도구(Linear, GitHub)를 호출하는 agent 기반 채팅을 제공한다. 지식 그래프는 향후 도입 예정이다.

프론트(heymoa-web), 서버(heymoa-server), AI(heymoa-ai)를 분리해서 작업하므로, 코드보다 먼저 통신 계약을 확정한다.

## 2. 핵심 결정 요약

| 결정 | 선택 | 이유 |
|---|---|---|
| AI 상태 소유 | AI는 분석용 파생 상태만 소유 (임베딩, checkpoint, 후일 그래프) | 진실의 원본은 server. AI DB가 소실돼도 server 데이터로 전부 재구성 가능해야 함 |
| AI 노출 | 내부 전용. heymoa-server가 유일한 public edge | AI는 auth/CORS 부담 없음. 모든 브라우저 트래픽은 server 경유 |
| 분석 잡 전달 | HTTP + callback (202 패턴) | 브로커 인프라 없이 비동기 처리. DB row가 큐 역할 |
| 도구 실행 위치 | AI가 LangGraph 루프 안에서 직접 실행. OAuth 토큰은 server가 보관, 요청마다 단기 access token 전달 | 루프 구현이 자연스럽고, 장기 크리덴셜은 server에만 존재 |
| 채팅 스트리밍 | web↔server, server↔AI 모두 SSE | 양끝 포맷이 같아 server 중계가 passthrough. gRPC는 변환 계층·계약 이원화 비용 대비 이득 없음 |
| AI 스토어 | server와 같은 Postgres 인스턴스의 별도 database (`heymoa_ai`) + pgvector | 인프라 한 대. Neo4j는 그래프 쿼리가 병목으로 입증될 때 도입 |
| 전사 데이터 전달 | Push — 분석 요청 payload에 전사 전체 포함 | 1시간 회의도 ~100KB 수준. AI가 server를 역호출할 필요 없음 |
| 내부 경로 규칙 | 내부 요청 경로는 `/internal/v1/...` | server의 callback 수신, AI의 전체 API에 대칭 적용 |

서비스 간 인증은 이번 범위에서 제외한다.

## 3. 시스템 구도

```
                    ┌─ REST (OpenAPI → orval codegen)
  heymoa-web ───────┼─ STOMP/WS (실시간 전사, 기존)
  (Next.js)         └─ POST + SSE (agent 채팅, 신규)
       │
       ▼  ── 유일한 public edge ──
  heymoa-server (Kotlin Spring) ◄─── callback (분석 결과)
  · auth, user, workspace, project, note, transcription (기존)
  · analysis 잡 라이프사이클 (신규)
  · integration: Linear/GitHub OAuth + 토큰 보관 (신규)
  · agent 채팅 세션 관리 + SSE 중계 (신규)
  · PostgreSQL `heymoa` database (비즈니스 상태 전부)
       │
       ▼  ── 내부 전용 ──
  heymoa-ai (FastAPI + LangGraph)
  · POST /internal/v1/analyses → 202 → 비동기 분석 → callback
  · POST /internal/v1/agent-chats/{id}/messages → SSE 스트림
  · 도구 실행 (Linear/GitHub — 단기 토큰, LangGraph config 주입)
  · 같은 Postgres 인스턴스의 `heymoa_ai` database
    (pgvector 임베딩, LangGraph checkpoint, 후일 nodes/edges)
```

## 4. 데이터 소유권

**원칙: 진실의 원본은 server, 파생물은 AI.**

- `heymoa` database — server 소유. Flyway 마이그레이션. note, transcript, analysis_jobs, 분석 결과, integration 토큰, 채팅 세션·메시지 사본.
- `heymoa_ai` database — AI 소유. Alembic 마이그레이션. 임베딩(pgvector), LangGraph checkpoint, 후일 그래프 테이블.
- **cross-database 쿼리 금지.** 데이터는 오직 API payload로만 이동한다.
- AI database가 통째로 소실돼도 server 데이터로 전부 재구성 가능해야 한다.

## 5. 계약 문서 (`docs/contracts/`)

| 파일 | 형식 | 내용 |
|---|---|---|
| `heymoa-server.openapi.yml` | OpenAPI 3.0 | public REST — heymoa-server 빌드(restdocs-api-spec) 생성물의 미러. 손으로 수정 금지 |
| `heymoa-ai.openapi.yml` | OpenAPI 3.1 | server→AI 내부 API: `/internal/v1/analyses`, `/internal/v1/agent-chats/**`. 분석 결과 callback(`POST /internal/v1/callbacks/analyses/{analysisId}`)은 AI가 보내는 요청이므로 이 스펙의 OpenAPI `callbacks`로 정의 — server 생성 스펙에는 구현 후 자동 포함 |
| `agent-chat.components.asyncapi.yml` | AsyncAPI 3.0 | SSE 이벤트 정의의 단일 출처 (passthrough라 양 구간 동일) |
| `agent-chat.web-server.asyncapi.yml` | AsyncAPI 3.0 | web↔server 채팅 SSE 구간 — 이벤트는 components를 $ref |
| `agent-chat.server-ai.asyncapi.yml` | AsyncAPI 3.0 | server↔AI 채팅 SSE 구간 — 이벤트는 components를 $ref |
| `transcription.asyncapi.yml` | AsyncAPI 3.0 | 기존 STOMP asyncapi.yml 미러 |

SSE 이벤트 타입 (양 구간 동일 — server는 passthrough):

```
message_start · token · tool_call_start · tool_call_result · message_end · error
```

## 6. 흐름 ① — 분석 잡 (overview / action items / insight)

1. 회의 종료(유저의 명시적 액션, `POST /v1/notes/{noteId}/meeting-end`) → note가 `ENDED`로 전이(이후 전사 차단, 재분석은 허용) → server가 `analysis_jobs` row 생성 (`PENDING`, `analysisId` = 13자 TSID)
2. server → AI: `POST /internal/v1/analyses` — payload: `analysisId`, `noteId`, 전사 세그먼트 전체, 언어·참석자 메타. AI는 검증 후 `202` 즉시 반환
3. AI: LangGraph 파이프라인 실행 → 세그먼트 임베딩을 자기 스토어에 적재 → 결과 산출
4. AI → server: `POST /internal/v1/callbacks/analyses/{analysisId}` — 성공 시 `overview`, `actionItems[]`, `insights[]`, 실패 시 구조화 에러(`error.code`, `error.message`)
5. server: note에 결과 영속화, 잡 상태 갱신 → 기존 STOMP note 토픽으로 "analysis completed" 이벤트 push. 세션이 없으면 web이 REST 조회로 확인

### 신뢰성

- **멱등성**: `analysisId` 기준. 같은 id 재요청 시 AI는 진행 중이면 `202`, 완료 상태면 callback 재발송. server도 완료된 잡에 대한 중복 callback을 무시
- **워치독**: server 스케줄러가 10분 초과 `RUNNING` 잡을 감지해 1회 재디스패치, 재실패 시 `FAILED`. 브로커 없음 — DB row가 큐. 타임아웃 값은 설정으로 조정 가능
- **AI 재배포로 인한 잡 유실**: 워치독이 잡아서 재디스패치. AI는 무상태 재시작 가능해야 함

## 7. 흐름 ② — Agent 채팅

1. web: `POST /api/agent-chats/{chatId}/messages` (유저 메시지) → 응답이 `text/event-stream`
2. server: 인증·권한 확인 → 유저의 연동 도구 access token 준비(만료 시 refresh) → AI에 `POST /internal/v1/agent-chats/{chatId}/messages` — payload: 메시지, `noteId` 컨텍스트, `toolCredentials`
3. AI: LangGraph 루프 실행, 도구 직접 호출, SSE 이벤트 스트림 반환
4. server: SSE passthrough + **tee** — 유저 메시지와 최종 assistant 메시지를 자기 DB에 저장 (채팅 목록·히스토리 UI용. AI 조회 API 불필요)

### 대화 상태 소유권

- LangGraph checkpointer(`heymoa_ai`)가 루프용 full state 소유
- server는 채팅 세션 레지스트리(id, note 연결, 제목)와 표시용 메시지 사본 소유

### 단기 access token 취급 규칙

- **요청 스코프 메모리에만 존재.** DB·파일·로그 저장 금지
- LangGraph **config(`configurable`)로 주입**한다. graph state에 넣으면 checkpointer가 DB에 영속화하므로 **state 주입 금지**
- server·AI 양쪽 모두 요청 로깅 시 `toolCredentials` 필드 마스킹
- 도구 호출이 `401`을 받으면 해당 tool 호출만 "연동 만료" 에러로 처리. 다음 메시지 요청 때 server가 새 토큰을 전달하면 자연 복구. 토큰 재발급 내부 API는 만들지 않는다 (필요 입증 시 추가)

## 8. heymoa-ai 인프라·책임 경계

| heymoa-ai가 소유 | heymoa-ai가 소유하지 않음 |
|---|---|
| FastAPI 앱, LangGraph 파이프라인 | public edge, CORS, 유저 인증 |
| `heymoa_ai` database 스키마·마이그레이션 | 비즈니스 데이터 원본 (note, user, workspace) |
| LLM provider API 키 | OAuth refresh token (server 소유) |
| 프롬프트, 모델 선택, 평가 | 잡 상태·재시도·워치독 (server 소유) |
| 임베딩·검색·지식그래프 구축 로직 | 결제·쿼터·웹훅 |

## 9. 지식 그래프 로드맵

- 초기: 분석 중 추출한 엔티티·관계를 `heymoa_ai`의 nodes/edges 테이블에 저장. 그래프 탐색은 recursive CTE로 충분 (수백만 엣지 규모까지)
- Neo4j 도입 조건: 그래프 쿼리가 실측 병목이 되고 그래프 스키마가 안정화됐을 때. 그 전에는 도입하지 않는다

## 10. 프론트엔드 계획

- **분석 결과 UI**: note 페이지에 overview / action items / insights 렌더 + 분석 상태(분석 중/완료/실패) 표시. 완료는 STOMP note 토픽 이벤트 수신 → refetch
- **agent 채팅 UI**: SSE 클라이언트(`fetch` + ReadableStream), 토큰 스트리밍 렌더, tool call 진행 표시, 에러·중단 UX, 채팅 목록·히스토리
- **연동 설정 UI**: Linear/GitHub OAuth connect/disconnect, 연동 상태 표시
- 타입은 기존 orval 파이프라인으로 계약 문서에서 생성

## 11. 테스트 전략

- **계약 테스트**: server는 `heymoa-ai.openapi.yml` 기반 WireMock stub으로 클라이언트 검증. AI는 schemathesis로 자기 스펙 준수 검증. web은 orval codegen이 계약 위반을 빌드 타임에 잡음
- 통합 테스트는 각 서비스 자체 스택으로. E2E 테스트는 이번 범위에서 만들지 않는다 — 계약 테스트가 경계를 지킨다
- A5 검증 항목: 토큰이 checkpoint 테이블에 저장되지 않음을 확인하는 테스트 포함

## 12. Linear 이슈 분해

의존 그래프:

```
C1 (공통) ──┬── S1 ── S2 ── S3          [server: 분석]
            ├── S4 ── S5                 [server: 연동/채팅]
            ├── A1 ─┬─ A2 ── A3         [ai: 분석]
            │       └─ A4 ── A5         [ai: 채팅/도구]
            ├── W1  (E2E 확인은 S2 필요)
            ├── W2  (E2E 확인은 S5+A4 필요)
            └── W3  (S4 필요)
```

착수 순서: **C1 먼저** (전부를 블록) → 이후 3개 서비스 병렬. web은 mock 기반으로 UI 골격 선행 가능.

### 공통

**C1 — 통신 계약 문서 작성**
- 내용: `heymoa-ai.openapi.yml`, `agent-chat.asyncapi.yml` 신규 작성. server openapi에 `/internal/v1/callbacks/**` 추가. 기존 openapi3.yml·asyncapi.yml을 `docs/contracts/`로 이관
- 의존: 없음
- 성공 기준: 4개 계약 파일이 `docs/contracts/`에 존재, 3팀 리뷰 승인, orval codegen 통과

### heymoa-server

**S1 — analysis 도메인: 잡 생성 + AI 디스패치**
- 내용: note 회의 상태(IN_PROGRESS/ENDED) + 회의 종료 API, `analysis_jobs` 테이블(Flyway), 종료 시 잡 생성 → `POST /internal/v1/analyses` 디스패치, 202 수신 처리
- 의존: C1
- 성공 기준: 회의 종료 시 잡 생성·디스패치, `analysisId` 멱등성 테스트 통과

**S2 — 분석 callback 수신 + 결과 영속화 + 알림**
- 내용: `POST /internal/v1/callbacks/analyses/{analysisId}` endpoint, note에 overview/actionItems/insights 저장, STOMP note 토픽으로 완료 이벤트 발행
- 의존: S1
- 성공 기준: callback 수신→저장→이벤트 발행 흐름 테스트, 중복 callback 무시 테스트 통과

**S3 — 잡 워치독**
- 내용: 10분(설정 가능) 초과 `RUNNING` 잡 감지 스케줄러, 1회 재디스패치, 재실패 시 `FAILED`
- 의존: S1
- 성공 기준: 타임아웃 잡이 재디스패치·FAILED 처리되는 테스트 통과

**S4 — integration 도메인: Linear/GitHub OAuth**
- 내용: OAuth 연동/해제 플로우, refresh token 암호화 저장, access token 발급·갱신
- 의존: C1
- 성공 기준: 연동/해제/만료 refresh 동작, 토큰 암호화 저장 확인

**S5 — agent-chat 세션 + SSE 중계**
- 내용: 채팅 세션 CRUD, `POST /api/agent-chats/{chatId}/messages` → AI SSE passthrough, 유저·assistant 메시지 tee 저장, `toolCredentials` 로그 마스킹
- 의존: S4
- 성공 기준: web→server→AI SSE 스트림 동작, 마스킹 확인, 히스토리 조회 동작

### heymoa-ai

**A1 — 프로젝트 스캐폴드**
- 내용: FastAPI 앱, `heymoa_ai` database 생성, Alembic 초기 마이그레이션, `/health`
- 의존: C1
- 성공 기준: 컨테이너 기동, 마이그레이션 적용, `/health` 200

**A2 — 분석 파이프라인**
- 내용: `POST /internal/v1/analyses` 202 응답, LangGraph 분석 파이프라인(overview/actionItems/insights), callback 발송, 실패 시 구조화 에러
- 의존: A1
- 성공 기준: 전사 입력→결과 callback 발송, 실패 케이스에 구조화 에러 callback

**A3 — 임베딩 적재**
- 내용: 분석 시 전사 세그먼트 임베딩 생성, pgvector 저장, 유사도 검색 함수
- 의존: A2
- 성공 기준: 분석 후 임베딩 저장 확인, 유사도 검색 쿼리 동작

**A4 — agent chat 루프**
- 내용: `POST /internal/v1/agent-chats/{chatId}/messages` SSE endpoint, LangGraph 루프, Postgres checkpointer로 멀티턴 상태 유지
- 의존: A1
- 성공 기준: 멀티턴 대화 상태 유지, SSE 이벤트가 계약 준수(schemathesis)

**A5 — 도구 실행**
- 내용: Linear/GitHub tool 구현, `toolCredentials`를 config로 주입, 401 시 "연동 만료" 에러 처리
- 의존: A4
- 성공 기준: tool 호출 성공·401 처리 테스트, 토큰이 checkpoint에 미저장 검증 테스트

### heymoa-web

**W1 — 분석 결과 UI**
- 내용: note 페이지에 분석 상태 표시 + overview/actionItems/insights 렌더, STOMP 완료 이벤트 수신 시 refetch
- 의존: C1 (E2E 확인은 S2)
- 성공 기준: 분석 중→완료 전환 렌더, 실패 상태 표시

**W2 — agent 채팅 UI**
- 내용: SSE 클라이언트, 토큰 스트리밍 렌더, tool call 진행 표시, 에러·중단 UX, 채팅 목록·히스토리
- 의존: C1 (E2E 확인은 S5+A4)
- 성공 기준: 토큰 실시간 렌더, tool call 표시, 중단·에러 UX 동작

**W3 — 연동 설정 페이지**
- 내용: Linear/GitHub connect/disconnect UI, 연동 상태 표시
- 의존: S4
- 성공 기준: connect/disconnect 동작, 연동 상태 반영

## 13. 범위 제외 (스코프 아웃)

- 서비스 간 인증 (mTLS, 서비스 토큰 등)
- 메시지 브로커 (Redis Stream, RabbitMQ)
- gRPC
- Neo4j (병목 입증 시)
- 토큰 재발급 내부 API (필요 입증 시)
- E2E 테스트 스위트
