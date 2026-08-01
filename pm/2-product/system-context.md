# 시스템 컨텍스트

갱신: 2026-07-25 · 구현 설계의 정본은 각 repo와 [contracts/](../../develop/MVP1/contracts/README.md) — 이 문서는 제품 관점 요약

![사용자와 HeyMoa, 외부 도구 사이의 제품 경계](attachment/system-context-overview.png)

1. 사용자는 웹에서 회의와 프로젝트를 다룬다.
2. 회의 음성과 사용자 요청이 제품으로 들어온다.
3. server가 인증과 공개 경계를 맡는다.
4. 내부 서비스가 분석과 프로젝트 맥락을 처리한다.
5. 외부 도구는 권한 확인과 승인 뒤에만 읽거나 쓴다.

## 서비스 구성

```mermaid
flowchart TD
    U[사용자] --> W[heymoa-web<br/>유일한 사용자 접점]
    W -->|REST · STOMP · SSE| S[heymoa-server<br/>유일한 public edge]
    S -->|내부 REST · SSE<br/>X-Internal-Token| A[heymoa-agent<br/>내부 전용 AI]
    A --> L[Langfuse<br/>프롬프트 · 트레이스 · 평가]
    I[heymoa-infra<br/>terraform · monitoring] -. 운영 .-> W
    I -. 운영 .-> S
    I -. 운영 .-> A
    T[heymoa-stt<br/>자체 서빙 검증 시] -. 예정 .-> S
```

## 핵심 아키텍처 결정 (제품에 영향을 주는 것)

| 결정 | 내용 | 제품 함의 |
|---|---|---|
| 데이터 소유권 | 진실의 원본은 server(Postgres `heymoa`), AI는 파생 상태만(`heymoa_ai` — pgvector·checkpoint) | AI 저장소 소실에도 사용자 데이터 무손실. 크로스 DB 쿼리 금지, API payload로만 이동 |
| 분석 잡 | HTTP + callback(202), `analysisId` 멱등, 10분 워치독 1회 재디스패치 | 요약 생성 실패·중복에 견고. "분석 중" 상태 UX 필요 |
| 챗봇 스트림 | 전 구간 SSE, server는 passthrough + tee(메시지 영속화) | 채팅 히스토리는 server 소유 — 목록·아카이브 UI의 근거 |
| 컨텍스트 전달 | scope 컨텍스트는 AI가 내부 조회 API로 당겨감 (payload에 전사 안 실음) | 노트 스코프·워크스페이스 스코프 동일 경로 |
| 도구 크리덴셜 | refresh token은 server 암호화 보관(워크스페이스 자산). AI에는 요청 스코프 단기 토큰만 — config 주입, 저장·로그 금지 | 보안 원칙의 기술적 담보. 연동 명의는 ADMIN 계정(수용) |
| 그래프/임베딩 | Neo4j 보류(pgvector·recursive CTE 우선), 임베딩 RAG 보류(agentic 검색 우선) | MVP 3~4에서 트리거 판정 후 상향 |

## 계약 우선 원칙

- 서비스 경계 변경은 contracts/의 OpenAPI·AsyncAPI 갱신이 선행한다.
- web은 orval codegen이 계약 위반을 빌드 타임에 검출. server 미러는 빌드 생성물(수정 금지).
- 채팅 SSE 이벤트: `message_start · token · tool_call_start · tool_call_result · tool_approval_request · tool_approval_resolved · message_end · error`
