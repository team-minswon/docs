# HeyMoa — 기술 문서

회의를 녹음하면 실시간으로 전사되고, 끝나면 개요·액션아이템·결정으로 정리된다. 정리된 회의록 위에서 챗봇에게 물어보고, 답을 Linear 이슈나 GitHub 이슈로 바로 내보낸다.

**[heymoa.app](https://heymoa.app)** · 이 문서는 **[tech.heymoa.app](https://tech.heymoa.app)**

이 사이트는 **지금 무엇이 어떻게 서 있는가**를 적은 것이다. 기능이 구현돼 있다는 사실이 제품 방향의 근거가 되지는 않는다 — MVP 1은 완성된 제품이 아니라 PoC·베타테스트였다.

## 시스템

```mermaid
flowchart LR
    U(["진행자 · 참여자 · ADMIN"])

    subgraph EDGE["Public Edge"]
        direction TB
        V["Vercel · heymoa.app"]
        NG["nginx + Certbot · api.heymoa.app"]
    end

    W["heymoa-web<br/>Next.js 16 · React 19"]
    S["heymoa-server<br/>Kotlin · Spring Boot 3.5"]
    A["heymoa-ai<br/>FastAPI · LangGraph"]

    DB1[("heymoa<br/>PostgreSQL · 원본")]
    DB2[("heymoa_ai<br/>PostgreSQL + pgvector · 파생")]

    subgraph EXT["외부"]
        direction TB
        E1["ElevenLabs · 실시간 STT"]
        E2["OpenAI"]
        E3["Google · Linear · GitHub"]
    end

    U --> V --> W
    W -->|"REST · STOMP · SSE"| NG --> S
    S --> DB1
    S --> E1
    S --> E3
    S -->|"분석 push · 채팅 relay"| A
    A -->|"callback · 컨텍스트 pull"| S
    A --> DB2
    A --> E2
```

| 저장소 | 무엇 | 왜 따로 있나 |
|---|---|---|
| **heymoa-web** | Next.js 16 · React 19 | 브라우저 능력(마이크·AudioWorklet)이 필요하고 화면 수명주기가 서버와 다르다. **영속 저장소를 두지 않는다** |
| **heymoa-server** | Kotlin · Spring Boot 3.5 · 도메인 12 | 인증·권한·도메인 상태가 한 곳에 모여야 감사와 잠금이 성립한다. **public edge 전부를 혼자 진다** |
| **heymoa-ai** | Python · FastAPI · LangGraph | LLM 호출은 초 단위로 느리고 실패율이 다르다. 같은 프로세스면 요청 스레드를 묶는다. **202로 끊고 callback으로 되돌려준다** |

## 어디부터 읽나

| 궁금한 것 | 문서 |
|---|---|
| 회의 전·중·후에 사용자가 무엇을 하나 | [사용자 흐름](architecture/user-flow/README.md) |
| 사용자가 무엇을 보나, URL은 어떻게 생겼나 | [Information Architecture](architecture/information-architecture/README.md) |
| 코드를 어디에 넣나, 이 import가 허용되나 | [Application Architecture](architecture/application-architecture/README.md) |
| 무엇이 무엇과 붙어 있나, 왜 여기서 끊겼나 | [System Architecture](architecture/system-architecture/README.md) |
| 어디에 떠 있나, 배포는 어떻게 되나 | [Cloud Architecture](architecture/cloud-architecture/README.md) |
| 데이터가 어디서 나서 어디로 흐르나 | [Data Architecture](architecture/data-architecture/README.md) |
| 이 칼럼이 무엇을 담나, 지우면 뭐가 따라 지워지나 | [ERD](architecture/erd/README.md) |
| API·이벤트 스키마 | [계약](contracts/README.md) |
| 계약을 어떻게 쓰나 (식별자·오류·멱등성·SSE 종료) | [인터페이스 규약](interfaces/README.md) |
| 도메인 용어와 권한 | [도메인 모델](domain/domain-model.md) |
| 왜 그렇게 정했나 | [ADR](adr/README.md) |
| 누가 무엇을 맡나 | [역할분담](team/README.md) |

## 지금 열려 있는 큰 것 다섯

| # | 무엇 | 어디에 |
|---|---|---|
| ⓪ | **회의 하나가 그 안에서 닫힌다.** 회의 전이 비어 있고 회의 후 산출물이 다음 회의로 안 넘어간다 — 목표와 두 달 계획은 [확장 판 사용자 흐름](architecture/scaling/user-flow.md) | [사용자 흐름 §5](architecture/user-flow/README.md#5-다음-회의로-넘어가는-것--없다) |
| ① | **AI 산출물의 원문 근거 연결이 아직 없다** — 제품 원칙이자 차별화의 본체. 설계(APP-391)는 끝났고 구현 전 | [IA §7](architecture/information-architecture/README.md#7-미확인--문서와-코드가-갈린-곳) |
| ② | **server → ai 경계에 애플리케이션 인증이 없다.** 지금은 보안그룹 하나가 막고 있다 | [SA §4](architecture/system-architecture/README.md#4-경계-다섯--프로토콜과-인증)·[§12](architecture/system-architecture/README.md#12-미확인) · [CA §4](architecture/cloud-architecture/README.md#4-네트워크-경로와-격리) |
| ③ | **앱 인스턴스 1개가 기능 정확성의 조건이다** — `enableSimpleBroker`는 JVM 내부 브로커라 스케일아웃하면 팬아웃이 조용히 반쪽 난다 | [SA §10](architecture/system-architecture/README.md#10-확장-천장--지금-구조가-못-넘는-선) |
| ④ | **IaC가 없다.** 운영 형상이 콘솔에만 있어 재생성이 전부 수작업이다 | [CA §3](architecture/cloud-architecture/README.md#3-의도적으로-두지-않은-것)·[§8](architecture/cloud-architecture/README.md#8-미확인--열려-있는-것) |

**추정을 사실로 승격하지 않는다.** 각 문서는 확인한 사실 / 설계 전제(뒤집힐 조건과 함께) / 미확인을 구분해서 적는다.

## 이 문서들의 원칙

| 원칙 | 왜 |
|---|---|
| **같은 사실을 두 문서에 적지 않는다** | 필요하면 링크한다. 두 곳에 적으면 한쪽이 반드시 낡는다 |
| **계약은 생성물이 정본이다** | OpenAPI·AsyncAPI는 코드에서 나온다. 산문이 계약을 다시 설명하지 않는다 |
| **결정은 고치지 않는다** | ADR은 확정 후 본문 불변. 바뀌면 새 문서를 쓰고 이전 것에 링크한다 |
| **미확인을 지운다고 없어지지 않는다** | 모르는 것은 "미확인" 절에 남긴다 |
