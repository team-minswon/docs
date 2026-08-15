# 시스템 아키텍처 (SA)

> **실행 중인 시스템들이 어떻게 협력하는가?**

돌고 있는 것들 사이에 **무엇이 어떤 방식으로 오가는지** 그린다. AA 가 정적인 책임 분할이라면 여기는 움직이는 그림이다.

- **집중하는 것** — Runtime Component 와 통신
- **담는 것** — Client, Server, DB, Queue, STT, AI, 외부 API, WS/SSE/HTTP
- **빼는 것** — 코드 클래스, AWS 상세 설정
- **구체성** — 중간~구체적

---

**세는 단위는 따로 재기동되는 것이다.** 합치거나 쪼개면 이 문서가 틀린다. **기술 이름은 적되 배치는 적지 않는다** — PostgreSQL 은 여기, `db.r6g.large` 는 [CA](../cloud-architecture/)다.

**시간 순서는 여기 없다.** 아래 그림들은 **구조**를 그린다 — 누가 무엇에 어떤 방식으로 붙나. 무엇이 먼저 오고 실패하면 어디로 가는지는 [핵심 흐름도](../meeting-lifecycle/)가 진다. **SA 는 경계를, 흐름 문서는 순서를 진다.**

| 그림 | 답하는 질문 |
|---|---|
| [§1](#1-전체--무엇이-따로-돌고-무엇에-붙나) | 무엇이 따로 돌고 무엇에 붙나 |
| [§2](#2-실시간-전사) | 오디오와 전사가 어떤 연결을 타고 오가나 |
| [§3](#3-에이전트-상호작용) | 질의와 응답 스트림이 어디를 지나나 |
| [§4](#4-회의-종료-뒤) | 종료 다음의 일이 어떻게 넘어가나 |

## 1. 전체 — 무엇이 따로 돌고 무엇에 붙나

```mermaid
flowchart LR
    ACT(["진행자 · 참여자 · ADMIN"])
    CF["Cloudflare · Vercel<br/>정적과 웹"]
    WEB["heymoa-web · Next.js"]
    ALB["ALB + ACM<br/>호스트 라우팅 · TLS 종료"]

    subgraph RUN["실행 단위 — 따로 재기동되는 것"]
        API["api<br/>요청과 업무 상태"]
        RT["realtime<br/>오래 무는 연결"]
        WK["worker<br/>무거운 뒤처리"]
        AI["heymoa-ai<br/>에이전트와 분석"]
    end

    ASY["비동기 경계 · SQS"]
    STO[("저장소<br/>PostgreSQL · Redis · S3 · Neo4j")]
    EXT["외부 제공자<br/>전사 · 화자 분리 · LLM · 로그인<br/>이슈 트래커 · 메일 · 관측"]

    ACT --> CF --> WEB
    WEB -->|"REST · WebSocket · SSE"| ALB
    ALB --> API
    ALB --> RT

    API --> AI
    RT --> AI
    AI -.-> API
    API -.->|"발행"| ASY
    ASY -.->|"소비"| WK
    ASY -.->|"소비"| AI

    API --> STO
    RT --> STO
    WK --> STO
    AI --> STO
    API --> EXT
    RT --> EXT
    WK --> EXT
    AI --> EXT

    classDef edge fill:#fbeef1,stroke:#b06a7e,color:#1c1917
    classDef web fill:#e8f1fa,stroke:#4a7fb0,color:#1c1917
    classDef srv fill:#e6f7f1,stroke:#2f8f74,color:#1c1917
    classDef ai fill:#f0ebf8,stroke:#7a5fa8,color:#1c1917
    classDef db fill:#fdefe5,stroke:#b5713f,color:#1c1917
    classDef ext fill:#f0efed,stroke:#777169,color:#1c1917
    classDef q fill:#fff6e0,stroke:#b58b00,color:#1c1917
    class CF,ALB edge
    class WEB web
    class API,RT,WK srv
    class AI ai
    class STO db
    class EXT ext
    class ASY q
```

**10초 안에 읽혀야 하는 것** — 따로 재기동되는 것이 넷이고, **ALB 뒤에 두 개만 있고**, 비동기로 갈린 자리가 하나 있다는 것.

| 그림이 말하는 것 | 무엇 |
|---|---|
| **ALB 뒤가 둘뿐이다** | worker 는 인바운드가 0개이고 ai 는 타깃 그룹이 없다. **브라우저에서 그 둘에 도달할 길이 없다** |
| **넷이 다 저장소에 붙는다** | 다만 붙는 대상이 다르다. **어느 실행 단위가 무엇에 붙는지는 [§5](#5-무엇이-무엇에-붙나)가 진다** — 거기서 빠진 선은 보안그룹에서도 빠진다 |
| **realtime 만 프록시를 안 지난다** | 오디오를 Cloudflare 로 흘리지 않기로 했다. 프록시는 호스트 단위라 경로로 못 나눈다 |
| **realtime 만 상태를 갖는다** | 오디오 버퍼와 확정 전 토큰이 그 인스턴스 메모리에 산다 |

### 실행 단위를 왜 이렇게 갈랐나

| 컨테이너 | 무엇으로 도나 | 왜 따로 있나 | 상태를 갖나 |
|---|---|---|---|
| **heymoa-web** | Next.js · Vercel | 마이크와 오디오 처리는 브라우저에서만 된다 | ❌ |
| **api** | Spring Kotlin | 인증·권한·업무 상태가 한 곳에 모여야 감사와 잠금이 성립한다 | ❌ |
| **realtime** | Spring Kotlin | **연결 수명이 REST 와 다르다.** 나눈 목적은 배포다 — api 를 하루 세 번 올려도 진행 중인 회의가 안 끊긴다 | ⚠️ **오디오 버퍼와 확정 전 토큰을 든다** |
| **worker** | Spring Kotlin | 인코딩이 api 의 CPU 를 나눠 쓰면 안 된다 | ❌ |
| **heymoa-ai** | FastAPI · LangGraph | LLM 호출은 초 단위로 느리고 실패율이 다르다 | ⚠️ 큐를 프로세스 안에 들고 있다. 밖으로 빼야 한다 |

**`api` · `realtime` · `worker` 는 한 저장소 안의 boot 모듈 셋으로 갈린다.** 스프링 프로필로 한 덩어리를 세 가지로 기동하던 것을 빌드에서 가른다.

**realtime 이 상태를 갖는다는 것이 이 구조의 핵심 제약이다.** 오디오 버퍼와 아직 문장이 되지 못한 토큰이 그 인스턴스 메모리에 산다. 배포·축소·크래시가 전부 여기서 갈린다.

---

## 2. 실시간 전사

```mermaid
flowchart LR
    WEB["heymoa-web<br/>마이크 캡처 · 뷰어"]
    ALB["ALB"]
    RT["realtime<br/>수신 · 중계 · 팬아웃 · 적재"]
    API["api<br/>티켓 발급"]
    SN["Soniox · STT"]
    S3[("S3<br/>원본 PCM")]
    PG[("PostgreSQL · heymoa<br/>세션 · 세그먼트")]
    RED[("Redis<br/>티켓 · 팬아웃")]

    WEB -->|"① REST · 티켓 요청"| ALB
    ALB --> API
    API -->|"티켓 발급"| RED
    WEB -->|"② STOMP over WebSocket<br/>PCM16 바이너리 · 티켓 인증"| ALB
    WEB -->|"③ SSE · 전사와 상태"| ALB
    ALB --> RT
    RT -->|"티켓 소비 · 팬아웃"| RED
    RT -->|"④ WebSocket · 원본 PCM"| SN
    SN -.->|"확정 전 · 확정 문장"| RT
    RT -->|"⑤ 멀티파트 업로드"| S3
    RT -->|"세션 · 세그먼트 쓰기"| PG

    classDef edge fill:#fbeef1,stroke:#b06a7e,color:#1c1917
    classDef web fill:#e8f1fa,stroke:#4a7fb0,color:#1c1917
    classDef srv fill:#e6f7f1,stroke:#2f8f74,color:#1c1917
    classDef db fill:#fdefe5,stroke:#b5713f,color:#1c1917
    classDef ext fill:#f0efed,stroke:#777169,color:#1c1917
    class ALB edge
    class WEB web
    class RT,API srv
    class S3,PG,RED db
    class SN ext
```

**같은 오디오가 두 갈래로 나간다** — ④는 전사하려고 Soniox 로, ⑤는 보관하려고 S3 로. 둘 다 월 TB 단위다.

**티켓이 있는 이유는 realtime 에 인증 코드를 안 두려는 것이다** — api 가 발급하고 Redis 에 일회용으로 둔다.

---

## 3. 에이전트 상호작용

```mermaid
flowchart LR
    WEB["heymoa-web<br/>범위 지정 · 승인 카드"]
    ALB["ALB"]
    API["api<br/>채팅 접수 · 승인 기록"]
    RT["realtime<br/>응답 스트림 중계"]
    AI["heymoa-ai<br/>에이전트 런타임"]
    LLM["OpenAI"]
    TOOL["Linear · GitHub"]
    PG[("PostgreSQL<br/>heymoa · heymoa_ai")]
    RED[("Redis<br/>승인 알림")]

    WEB -->|"① REST · 질의와 승인"| ALB
    WEB -->|"③ SSE · 응답 스트림"| ALB
    ALB --> API
    ALB --> RT
    API -->|"채팅 · 승인 쓰기"| PG
    API <-->|"승인 알림"| RED
    RT -->|"⑨ 스트림을 길게 문다"| AI
    AI -.->|"⑦ 맥락 조회"| API
    AI -->|"자기 스키마"| PG
    AI --> LLM
    AI -->|"쓰기는 승인을 거친다"| TOOL

    classDef edge fill:#fbeef1,stroke:#b06a7e,color:#1c1917
    classDef web fill:#e8f1fa,stroke:#4a7fb0,color:#1c1917
    classDef srv fill:#e6f7f1,stroke:#2f8f74,color:#1c1917
    classDef ai fill:#f0ebf8,stroke:#7a5fa8,color:#1c1917
    classDef db fill:#fdefe5,stroke:#b5713f,color:#1c1917
    classDef ext fill:#f0efed,stroke:#777169,color:#1c1917
    class ALB edge
    class WEB web
    class API,RT srv
    class AI ai
    class PG,RED db
    class LLM,TOOL ext
```

⚠️ **스트림을 realtime 이 문다.** 이 구간이 스레드를 점유해 동시 32가 관측됐고, 원인은 프로토콜이 아니라 **블로킹으로 읽는 방식**이다.

---

## 4. 회의 종료 뒤

```mermaid
flowchart LR
    WEB["heymoa-web<br/>종료 · 화자 확인 · 검토"]
    API["api<br/>종료 접수 · 화자 결과 수용"]
    QD["종료 → 인코딩<br/>SQS 표준 큐"]
    WK["worker<br/>이어 읽기 · Opus 인코딩"]
    PY["pyannote · 화자 분리"]
    QA["매핑 확정 → 분석<br/>SQS 표준 큐"]
    AI["heymoa-ai · 회의 분석"]
    DLQ["처리 실패의 종착<br/>DLQ"]
    S3[("S3<br/>원본 · Opus")]
    PG[("PostgreSQL<br/>heymoa · heymoa_ai")]

    WEB -->|"① 종료"| API
    API -.->|"발행"| QD
    QD -.->|"소비"| WK
    WK -->|"원본 읽기 · Opus 쓰기"| S3
    WK -->|"⑧ 분리 제출 · presigned URL"| PY
    PY -.->|"webhook · 서명 검증<br/>결과는 api 가 받는다"| API
    API -->|"화자 결과 쓰기"| PG
    WEB -->|"① 매핑 확정"| API
    API -.->|"발행"| QA
    QA -.->|"소비"| AI
    AI -->|"요약 · 결정 · 액션"| PG
    QD -.-> DLQ
    QA -.-> DLQ

    classDef web fill:#e8f1fa,stroke:#4a7fb0,color:#1c1917
    classDef srv fill:#e6f7f1,stroke:#2f8f74,color:#1c1917
    classDef ai fill:#f0ebf8,stroke:#7a5fa8,color:#1c1917
    classDef db fill:#fdefe5,stroke:#b5713f,color:#1c1917
    classDef ext fill:#f0efed,stroke:#777169,color:#1c1917
    classDef q fill:#fff6e0,stroke:#b58b00,color:#1c1917
    class WEB web
    class API,WK srv
    class AI ai
    class S3,PG db
    class PY ext
    class QD,QA,DLQ q
```

**큐를 넣는 조건은 하나다 — 생산자와 소비자가 같은 프로세스 안에 있는가.** 이 셋은 전부 런타임 경계를 넘으므로 큐가 필요하다. **같은 프로세스 안의 일에는 큐를 끼우지 않는다** — 그래프 투영, 승인 만료 정리는 DB 행으로 남는다. 거기에 큐를 끼우면 네트워크 홉과 권한과 DLQ 운영이 늘 뿐 얻는 게 없다.

**경계 이름에는 수단을 안 박는다.** 상자 이름은 「종료 → 인코딩」이고 SQS 는 그 아래 줄이다 — 수단이 또 바뀌어도 경계 이름은 그대로 살아야 한다.

⚠️ **사람이 한 번 끼어든다.** 화자 분리 결과가 와도 바로 분석으로 안 간다 — 매핑을 사람이 확정해야 다음 경계가 열린다. **그 화면이 [IA](../information-architecture/)에 아직 없다.**

| 선 | 뜻 |
|---|---|
| ── 실선 | 동기. 부르는 쪽이 답을 기다린다 |
| ┄┄ 점선 | 비동기. 큐에 넣거나 되불러온다 |

**선 굵기로 오디오를 표시하지 않는다.** 굵기는 눈에 먼저 띄는데 그렇게 강조된 것이 정작 이 층이 답해야 하는 것이 아니다. 월 TB 단위인 구간은 ② ④ ⑤ 와 worker ↔ S3 넷이고, 그건 아래 표와 [CA](../cloud-architecture/)의 비용 표가 진다.

---

## 5. 무엇이 무엇에 붙나

**묶어서 적지 않는다.** 보안그룹은 **연결 하나마다 규칙 하나**이므로 **여기서 빠진 선은 거기서도 빠진다.**

| 실행 단위 | 붙는 것 | 무엇을 하나 |
|---|---|---|
| **api** | `heymoa` DB · Redis · **heymoa-ai** · Neo4j · SES · Google OAuth2 · **잡 발행** | 업무 데이터 쓰기 · 티켓 발급 · 승인 알림 · 관계 투영 · 화자 결과 수용 |
| **realtime** | `heymoa` DB · Redis · **Soniox** · **S3** · **heymoa-ai** | 세션과 세그먼트 쓰기 · 티켓 소비 · 팬아웃 · 오디오 중계와 적재 · 채팅 중계 |
| **worker** | `heymoa` DB · **S3** · **pyannote** · **잡 소비** | 자기 잡 진행 상태만 쓴다 · 원본 읽고 Opus 쓰기 · 제출 |
| **heymoa-ai** | **`heymoa_ai` DB** · api · OpenAI · Linear · GitHub · 잡 소비 | 자기 스키마를 직접 읽고 쓴다 · 맥락 조회와 결과 반환 · 도구 실행 |
| 전부 | Grafana Cloud · Langfuse | 메트릭 · 트레이스 · 로그 |

**없다고 확인한 것도 적는다** — heymoa-ai 는 **Redis·Neo4j·S3·SES 를 쓰지 않고**, worker 는 **Redis 를 쓰지 않으며**, 브라우저는 **heymoa-ai 에 도달할 수단이 없다.** 안 적으면 다음에 또 묻게 된다.

⚠️ **heymoa-ai 가 데이터베이스에 직접 붙는다.** 같은 인스턴스 안의 **다른 데이터베이스**이고 자기 마이그레이션과 벡터 테이블을 갖는다. **이 선을 빠뜨리면 ai 가 기동하자마자 죽는다.**

---

## 6. 경계

**구현할 때 필요한 것은 다섯 칸이다** — 무엇으로 말하나 · 누구인지 어떻게 아나 · 무엇이 오가나 · **깨지면 어떻게 되나** · 얼마나 기다리나.

| # | 구간 | 프로토콜 | 인증 | 무엇이 오가나 | 깨지면 | 시간 |
|---|---|---|---|---|---|---|
| ① | web → api | REST | `access_token` HttpOnly 쿠키 | JSON | 401 → 재발급 → 실패하면 재로그인 | 토큰 30분 |
| ② | web ↔ realtime | **STOMP over WebSocket** | **티켓** (api 발급, Redis 일회용) | **PCM16 바이너리** + STOMP 프레임 | 티켓 무효면 연결 거부. **재연결은 티켓 재발급부터** | 티켓 30초 · 유휴 60초 |
| ③ | web ← realtime | **SSE** | 티켓 | 전사·상태 이벤트 JSON | 끊기면 재연결. **확정 전 문장은 유실 허용** | 절대 상한 30분 |
| ④ | realtime → Soniox | WebSocket | 벤더 API 키 | 원본 PCM | **재연결이 세션 경계가 아니다** — 아직 안 정했다 | 세션 상한 미정 |
| ⑤ | realtime → S3 | 멀티파트 업로드 | 태스크 IAM 역할 | **파트 하나 = 약 109초** | 파트 실패 시 재시도 정책 **미정** | 미완료 7일 정리 |
| ⑥ | api → ai | REST 202 + 콜백 | 공유 토큰 | 분석 요청 JSON | 잡 상태로 남고 **워치독이 다시 던진다** | 유휴 60초 |
| ⑦ | ai → api | REST 내부 경로 | 내부 토큰 헤더 | 콜백 결과 · 맥락 조회 JSON | **미정** — 콜백이 계속 실패하면 무엇을 하나 | — |
| ⑧ | worker → pyannote | REST + webhook | presigned URL · 서명 검증 | Opus URL → 화자 구간 | **화자 없이 검토 대기까지 간다** | 미정 |
| ⑨ | realtime → ai | REST + SSE 소비 | ⑥과 같은 토큰 | 채팅 토큰 · 승인 카드 | **미정** — 중간에 끊기면 사용자에게 무엇을 보이나 | 승인 대기 300초 |
| ⑩ | **종료 → 인코딩** | **SQS 표준 큐** | 태스크 IAM 역할 | 회의 식별자 · 세션 목록 | **적어도 한 번 — 소비자에 멱등키가 필요하다** | **재시도 창 미정** |
| ⑪ | **매핑 확정 → 분석** | 〃 | 〃 | 전사 + 확정된 화자 | 〃 | 〃 |
| ⑫ | **처리 실패의 종착** | **DLQ** | — | 죽은 잡 | **버려지는 자리가 있어야 한다.** 아무도 안 보면 회의 하나가 영영 처리되지 않는다 | — |

⚠️ **⑧의 되돌아오는 쪽만 밖에서 안으로 들어온다.** 보내는 것은 worker 인데 **결과는 api 가 받는다.**

⚠️ **재시도 창이 인코딩보다 짧으면 같은 회의가 두 번 인코딩된다.** 5시간 회의의 인코딩은 분 단위로 추정되는데 큐 제품의 기본 가시성 타임아웃은 그보다 훨씬 짧다. **실측 없이는 못 정하고, 잘못 두면 에러 없이 조용히 중복된다.**

**티켓의 값은 도메인 분리가 아니다** — ① 연결 수명(최대 5시간)이 토큰 수명(30분)보다 긴 문제를 정면으로 푸는 것, ② **realtime 에서 인증 코드를 걷어내는 것**이다.

**브라우저가 S3 에 직접 올리지 않는다.** 오디오가 서버를 지나야 벤더 중계·버퍼링·세션 기록이 한 자리에서 일어난다. 그 대가로 ⑤ 구간의 대역폭을 우리가 낸다.

---

## 7. 오디오 포맷 체인

경계마다 형식이 다르고 **어디서 압축하느냐가 유실 노출과 벤더 한도를 동시에 가른다.**

| 구간 | 형식 | 왜 |
|---|---|---|
| 브라우저 → realtime | **PCM16 24kHz mono** | 바꿀 이유가 없다 |
| ④ realtime → Soniox | **같은 원본 PCM** | STT 에 손실 압축을 먹이지 않는다 |
| ⑤ realtime → S3 | **원본 그대로**, 5 MiB 멀티파트 | 압축하면 파트 하나가 21분이 되어 **유실 노출 창이 12배**가 된다 |
| worker → S3 | **Opus / Ogg** | 세션 오브젝트를 순서대로 읽으며 인코딩 — 조립·변환·압축이 한 번에 |
| ⑧ S3 → pyannote | **`.ogg`** | pyannote 가 권장하는 형식. 5시간이 한도에 여유 있게 들어간다 |

**WAV 를 쓰지 않는다.** 헤더의 전체 길이 필드는 회의가 끝나야 아는 값인데 S3 오브젝트는 불변이라 나중에 고칠 수 없다.

---

## 8. 시간 상수

> **짧은 쪽이 긴 쪽보다 먼저 끊으면 안 된다.** 이 표는 그 순서가 지켜지는지 확인하려고 있다.

| 상수 | 값 | 구간 |
|---|---|---|
| **회의 최대 길이** | **5시간** | 제품 |
| 티켓 TTL | 30초, 일회용 | web → realtime |
| 세션 heartbeat / 만료 | 10초 / 60초 | realtime → RDS |
| STOMP heartbeat / WS 유휴 | 10초 / 60초 | web ↔ realtime |
| ai keepalive | 15초 이내 | ai → api |
| upstream 유휴 read timeout | 60초 | api ← ai |
| 승인 대기 상한 | 300초 | 도구 승인 |
| SSE 절대 상한 | 30분 | api → web |
| ALB 드레이닝 | 기본 300초 · 최댓값 미정 | ALB → realtime |
| 멀티파트 정리 | 7일 | S3 |
| **잡 재시도 창** | **미정 — 인코딩 실측보다 길어야 한다** | ⑩ ⑪ |
| **몇 번 실패하면 포기하나** | **미정** | ⑫ |

---

## 9. 이 구조가 감당하지 못하는 것

| 무엇 | 내용 |
|---|---|
| **드레이닝으로 회의를 덮을 수 없다** | 회의가 최대 5시간인데 드레이닝은 그보다 짧다. **재연결 흡수가 필수다** |
| **realtime 축소** | ECS 가 어느 태스크를 죽일지 고르게 해주지 않는다. 축소가 곧 회의 강제 종료다 |
| **온라인 회의** | 에코 캔슬레이션이 상대방 목소리를 지운다. **지금은 오프라인 전용** |
| RDS 장애 전환 중 쓰기 | 1~2분 공백. 프록시를 넣어도 없어지지 않는다 |
| **Soniox 동시 스트림 한도** | **문의로 늘릴 수 있다고 전제하고 있다.** 이게 틀리면 목표 동시 회의 수가 성립하지 않는다 |

---

## 10. 아직 안 정한 것

- 팬아웃 수단 — Redis Pub/Sub 인가 브로커인가
- SQS 재시도 횟수 · 가시성 타임아웃 · DLQ 경보 임계
- Soniox 동시 한도 · 세션 시간 상한
- pyannote 과금 단위 · 동시 제출 한도 · 서명 규약
- 그래프에 무엇을 투영하나
- 언어 — 한국어 전용인가 자동 감지인가
