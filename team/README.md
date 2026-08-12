---
title: 역할분담
---

# 역할분담

3인 팀이 저장소 3개를 나눠 갖는다. **저장소 하나에 주 담당 1명**이고, 경계는 계약으로 만난다.

## 담당

| 저장소 | 주 담당 | 보조 | 하는 일 |
|---|---|---|---|
| **heymoa-server** | `alstn113` | `wldnjs8022` | 인증·권한·도메인 12모듈 · 실시간 전사 중계(STOMP·ElevenLabs) · 분석 디스패치와 워치독 · 채팅 SSE passthrough와 승인 게이트 |
| **heymoa-web** | `alstn113` | — | Next.js App Router · 오디오 캡처(AudioWorklet·PCM16) · STOMP 구독과 노트 토픽 · SSE 소비 · 생성 API 클라이언트 |
| **heymoa-ai** | `leeswallow` | `wldnjs8022` | LangGraph 분석 그래프(섹션 병렬) · 채팅 그래프와 도구 레지스트리 · 임베딩 검색(pgvector) · Langfuse 관측·평가 |
| **docs** | `alstn113` | `leeswallow` | 아키텍처 4축 · 계약 미러 · 인터페이스 규약 · ADR |

## 기여 분포

2026-06-10 ~ 2026-08-10, 총 **1,762 커밋** · Linear 이슈 **APP-411**까지.

```mermaid
flowchart LR
    A(["alstn113<br/>1,133"])
    B(["leeswallow<br/>408"])
    C(["wldnjs8022<br/>169"])

    A --> a1["heymoa-server · 527"]
    A --> a2["heymoa-web · 479"]
    A --> a3["docs · 127"]
    B --> b1["heymoa-ai · 357"]
    B --> b2["docs · 51"]
    C --> c1["heymoa-server · 109"]
    C --> c2["heymoa-ai · 48"]
    C --> c3["heymoa-web · 12"]

    classDef who fill:#ffffff,stroke:#292524,color:#1c1917
    classDef srv fill:#e6f7f1,stroke:#2f8f74,color:#1c1917
    classDef web fill:#e8f1fa,stroke:#4a7fb0,color:#1c1917
    classDef ai fill:#f0ebf8,stroke:#7a5fa8,color:#1c1917
    classDef doc fill:#f0efed,stroke:#777169,color:#1c1917

    class A,B,C who
    class a1,c1 srv
    class a2,c3 web
    class b1,c2 ai
    class a3,b2 doc
```

| 저장소 | 커밋 | 기간 |
|---|---|---|
| heymoa-server | 651 | 2026-06-10 ~ 2026-08-09 |
| heymoa-web | 491 | 2026-06-10 ~ 2026-08-09 |
| heymoa-ai | 419 | 2026-07-21 ~ 2026-08-07 |
| docs | 201 | 2026-06-23 ~ 2026-08-10 |

`heymoa-ai`는 6주 늦게 시작했다. 그 전까지 분석·챗봇은 `heymoa-server` 안의 스텁이었고, LLM 호출의 지연·실패가 요청 스레드를 묶는다는 것을 확인한 뒤 분리했다.

## 경계의 소유자

담당자가 나뉘어 있으므로 **무엇을 누가 정하는가**가 계약보다 먼저 정해져 있어야 한다.

| 무엇 | 소유자 | 근거 |
|---|---|---|
| 사용자에게 보일 한국어 오류 문구 | **server** | 클라이언트가 코드별 문구를 다시 만들면 갈라진다 |
| 멱등성 키 (`analysisId`) 발급 | **server** | 재시도·워치독을 server가 단독 소유하므로 |
| 재시도와 워치독 | **server** | ai 큐는 인메모리라 프로세스가 죽으면 접수분이 사라진다. **ai는 무상태 재시작이 가능해야 한다** |
| 권한 재검증 | **server** | 승인 재개 직전 현재 멤버십을 다시 검증한다. **ai는 권한을 재검증하지 않는다** |
| 외부 OAuth 토큰 보관 | **server** | `tool_connection`에 암호화 저장. **ai는 갖지 않는다** — 요청 스코프 단기 토큰만 받는다 |
| 프롬프트와 모델 선택 | **ai** | `sections.yml` · `profiles.yml` 데이터로 표현 |
| LLM 관측·평가 | **ai** | Langfuse tracing · 골든셋 |
| 화면 상태와 재연결 정책 | **web** | 종료 이벤트 없이 끊기는 것은 web에서 **정상 시나리오**다 |
| 맥락 프리픽스 조립과 순서 📋 | **server** | 세 소비자(요약·채팅·게이트)가 같은 프리픽스를 봐야 prompt caching이 맞는다. 조립을 세 곳에 흩으면 순서가 갈린다 |

**외부 시스템의 소유자는 하나씩만.** 음성(ElevenLabs)·OAuth(Google·Linear·GitHub)·메일(SES)은 server, LLM(OpenAI)·프롬프트 관측(Langfuse)은 ai. 두 서비스가 같은 외부 시스템에 붙으면 크리덴셜도 둘로 늘어난다.

## 다음 두 달 — 누가 무엇을

무엇을 왜 이 순서로 하는지는 [사용자 흐름 §8](../architecture/scaling/user-flow.md#8-무엇부터-하나--두-달)이 갖는다. **여기는 그 표를 사람에 붙인 것만 갖는다.**

```mermaid
flowchart LR
    W1["1–2주<br/>근거 연결"] --> W2["2–3주<br/>ActionItem 1급"] --> W3["3–5주<br/>맥락 세 층"] --> W4["5–6주<br/>회의 전 화면"] --> W5["6–7주<br/>완료 push · 내부 인증"] --> W6["7–8주<br/>Decision 시간축"]

    classDef a fill:#e6f7f1,stroke:#2f8f74,color:#1c1917
    classDef b fill:#e8f1fa,stroke:#4a7fb0,color:#1c1917
    class W1,W2,W3 a
    class W4,W5,W6 b
```

| 주 | 무엇 | `alstn113` (server·web) | `leeswallow` (ai) | `wldnjs8022` (보조) |
|---|---|---|---|---|
| 1–2 | 근거 연결 (APP-391) | 세그먼트 ID 전달 · evidence 영속화 · 근거 칩 | 인덱스 역변환 · 프롬프트 | server 회귀 테스트 |
| 2–3 | ActionItem 1급 객체화 | 테이블 · 상태 전이 · 할 일 탭 | 구조화 출력 | web 목록 화면 |
| 3–5 | **맥락 세 층** | `context` 모듈 · 3테이블 · 얼리기 · 입력 화면 셋 | 프리픽스 조립 · 캐싱 계측 | 워크스페이스 용어집 화면 |
| 5–6 | 회의 전 화면 | 브리핑 질의 · 노트 생성 개편 | — | 브리핑 목록 UI |
| 6–7 | 완료 push · server→ai 인증 | STOMP 완료 이벤트 · 폴링 제거 | 헤더 검증 | 양쪽 시크릿 이름 정리 |
| 7–8 | Decision 시간축 설계 | 스키마 초안 | 추출 정확도 골든셋 | — |

**`alstn113` 이 병목이다.** 저장소 셋 중 둘(server·web)을 혼자 지고 있고 위 표의 모든 주에 들어가 있다 — 위 순서는 사실상 그 한 사람의 시간 순서다. 커밋 분포(1,133 / 408 / 169)가 이미 같은 말을 하고 있다.

**그래서 계약을 먼저 머지하는 규칙이 여기서 값을 낸다**(아래). 맥락 세 층은 server가 테이블을 만들기 전에 프리픽스 응답 모양만 정하면 ai가 조립을 병렬로 짤 수 있고, 3–5주가 겹치는 만큼 줄어든다.

| 두 달 안에 안 하는 것 | 왜 |
|---|---|
| 화자 분리 · voice print · GPU | 오디오 보관부터 필요하다. [확장 개요 §6](../architecture/scaling/README.md#6-등록-1만-명--무엇을-하는가)의 1만 명 구간 |
| Neo4j · 그래프 투영 | 브리핑을 Postgres 질의로 먼저 세운다. 그래프를 먼저 하면 두 달이 인프라로 끝난다 |
| MCP · 외부 토큰 | public edge가 둘이 되는 변경이다. 지금 쓸 사람이 없다 |
| ECS · IaC | 인스턴스 1대로 버티는 동안은 정확성 문제가 아니다 |

## 저장소를 가로지르는 변경은 어떻게

한 기능이 세 저장소를 건드리는 일이 흔하다 — SSE 릴레이(APP-74), 승인 릴레이(APP-107), 내부 인증 경계(APP-122), 회의 생명주기(APP-288).

1. **계약을 먼저 고정한다.** [`contracts/`](../contracts/README.md)에 PR을 올려 머지한다
2. 계약이 머지되면 **세 저장소가 병렬로 구현**한다. 서로 기다리지 않는다
3. 마지막 PR과 함께 [아키텍처 문서](../architecture/README.md)를 갱신한다

계약이 먼저 머지되지 않으면 web이 server를 기다리고 ai가 server를 기다린다. **순서가 아니라 계약이 병렬성을 만든다.**

## 작업 방식

세 저장소 모두 **AI 에이전트가 구현하고 사람이 리뷰한다.** 각 저장소에 `CLAUDE.md`(+`AGENTS.md`)와 `.claude/rules`·`.claude/skills`가 있고, `heymoa-ai`는 하네스를 `harness/v00N-<날짜>/`로 버전 관리하며 게이트와 지표를 원장(`gates-ledger.tsv`·`metrics.tsv`·`findings-ledger.md`)에 남긴다.

작업 방식 결정은 `scope: harness`로 분류해서 제품 코드 결정([ADR](../adr/README.md))과 섞지 않는다.
