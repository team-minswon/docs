# 회의 — 시작에서 확정까지

> **회의 하나가 시작해서 확정될 때까지 무엇이 어떤 순서로 일어나는가?**

중지 · 재개 · 끊김 · 실패까지 그린다. **[SA](../system-architecture/)는 경계를, 이 문서는 순서를 진다.**

---

**실제로 깨지는 자리는 전부 예외 경로에 있다.** 정상 경로 한 줄기만 그리면 만들 때 반드시 구멍이 난다.

## 1. 회의 하나의 상태

```mermaid
stateDiagram-v2
    direction TB
    [*] --> NOT_STARTED : 회의록 생성

    NOT_STARTED --> IN_PROGRESS : 진행자가 시작
    IN_PROGRESS --> PAUSED : 진행자가 중지
    PAUSED --> IN_PROGRESS : 진행자가 재개
    IN_PROGRESS --> ENDED : 진행자가 종료
    PAUSED --> ENDED : 중지 상태에서 종료

    ENDED --> 화자분리중 : 잡 발행
    화자분리중 --> 화자확인대기 : 화자 구간 도착
    화자분리중 --> 요약생성중 : 벤더 실패 — 매핑을 건너뛴다
    화자확인대기 --> 요약생성중 : 사람이 매핑을 확정
    요약생성중 --> 검토대기 : 분석 완료
    검토대기 --> 확정 : 사람이 확정
    확정 --> 검토대기 : 참여자가 다시 수정
    확정 --> [*]

    note right of PAUSED
        전사 세션이 여기서 끊긴다.
        재개하면 새 세션이 열린다.
    end note

    note right of 화자확인대기
        여기만 사람 대기다.
        며칠이 될 수 있다.
        지연 알람에서 빼야 한다.
    end note
```

| 상태 | 성격 |
|---|---|
| `NOT_STARTED` · `IN_PROGRESS` · `PAUSED` · `ENDED` | 회의록에 이미 있는 값 넷 |
| `화자분리중` · `화자확인대기` · `요약생성중` · `검토대기` · `확정` | **아직 컬럼이 없다** |
| `확정 → 검토대기` | **참여자 전원이 다시 고칠 수 있다.** 잠그지 않는다 |

⚠️ **지금 스키마는 `ENDED` 에서 끝난다** — 종료 후 파이프라인의 상태를 담을 자리가 없다. 마이그레이션 묶음에 같이 넣어야 한다.

---

## 2. 회의 중 — 중지와 재개가 세션을 가른다

**전사 세션은 회의와 1:1 이 아니다.** 중지·재개마다 새 세션이 열리고, **오디오 오브젝트도 세션마다 하나**다.

```mermaid
sequenceDiagram
    autonumber
    participant B as 브라우저(진행자)
    participant API as api
    participant RT as realtime
    participant SN as Soniox
    participant S3 as S3
    participant DB as RDS
    participant V as 브라우저(뷰어)

    rect rgba(230,247,241,0.5)
    Note over B,V: 세션 1 — 시작
    B->>API: 회의 시작
    API->>DB: 상태 = IN_PROGRESS
    B->>API: 티켓 요청
    API-->>B: ticket (30초 · 일회용)
    B->>RT: WebSocket 연결
    RT->>DB: run 1 열림 · offset 0
    loop 발화 중
        B->>RT: WebM/Opus 청크 + 캡처 오프셋
        RT->>SN: 중계
        SN-->>RT: 토큰
        RT-->>V: 확정 전 문장 팬아웃 (유실 허용)
        SN-->>RT: 문장 끝 신호
        RT->>DB: 세그먼트 1행
        RT->>S3: 30초마다 오브젝트 하나
        RT-->>V: 확정 줄
    end
    end

    rect rgba(255,246,224,0.6)
    Note over B,DB: 중지
    B->>API: 중지
    API->>DB: 상태 = PAUSED
    API->>RT: 세션 종료 지시
    RT->>SN: finalize
    SN-->>RT: 남은 토큰 + 종료
    RT->>S3: 남은 꼬리를 오브젝트로
    RT->>DB: run 1 닫힘 · duration 기록
    end

    rect rgba(240,235,248,0.6)
    Note over B,DB: 재개 — 여기가 어긋나기 쉬운 자리
    B->>API: 재개
    API->>DB: 상태 = IN_PROGRESS
    B->>RT: 새 WebSocket (새 티켓)
    RT->>DB: run 2 열림 · offset = 앞선 run 들의 duration 합
    Note over RT,DB: run 사이의 무음은 채우지 않는다
    end
```

| 규칙 | 내용 |
|---|---|
| **좌표** | **층이 셋이다** — `soniox.start_ms + stt_stream.offset_ms + run.offset_ms`. 벤더가 재연결하면 `start_ms` 가 0으로 리셋되므로 그걸 흡수할 층이 따로 있어야 한다 → [SA](../system-architecture/) |
| **run 사이 무음** | **채우지 않는다.** run *안*의 유실만 채운다. 점심시간 1시간이 무음 1시간이 되면 pyannote 과금과 모델 입력을 둘 다 버린다 |
| **실제 시각** | `run.started_at + (합본 안의 위치 − run.offset_ms)`. **벽시계는 run 마다 하나씩 박는 못일 뿐, 미디어 시간을 재지 않는다** |
| **오브젝트** | 세션마다 하나. 키가 회의 식별자로 시작한다 |
| **동시 세션 금지** | 한 회의에 살아 있는 세션은 하나뿐이라고 스키마가 강제한다 |

> **요약에서 전사로 점프하는 근거 칩이 여기 걸린다** — 저장된 시각이 세션 오프셋이라 **세션이 둘 이상이면 같은 `04:12` 가 다른 줄을 가리킨다.** 세션 시작 오프셋이 그것을 닫는다.

---

## 3. 회의 중에 끊기는 세 가지

**셋 다 "회의가 끝난 것"이 아니다.** 구분해서 다뤄야 한다.

```mermaid
flowchart TB
    START["연결이 끊겼다"]
    Q1{"누가 끊었나"}
    U["진행자가 중지·종료<br/>─────<br/>의도된 것"]
    D["배포·스케일 인<br/>SIGTERM<br/>─────<br/>계획된 것"]
    C["태스크 크래시 · 네트워크<br/>─────<br/>예기치 않은 것"]

    U --> UR["세션 COMPLETED<br/>오디오 유실 0"]
    D --> DR["남은 버퍼를 마지막 파트로<br/>세션 INTERRUPTED<br/>─────<br/>오디오 유실 0"]
    C --> CR["버퍼가 메모리와 함께 사라진다<br/>─────<br/>최대 109초 유실"]

    UR --> RECON
    DR --> RECON
    CR --> RECON
    RECON["브라우저 자동 재연결<br/>새 태스크 · 새 세션<br/>오프셋이 이어 붙인다"]
    RECON --> WD["heartbeat 60초 초과<br/>다른 태스크가 죽은 세션을 정리"]

    START --> Q1
    Q1 --> U
    Q1 --> D
    Q1 --> C

    classDef ok fill:#e6f7f1,stroke:#2f8f74,color:#1c1917
    classDef warn fill:#fff6e0,stroke:#b58b00,color:#1c1917
    classDef bad fill:#fdecea,stroke:#c0392b,color:#5c2408
    class U,UR ok
    class D,DR warn
    class C,CR bad
```

| 무엇 | 유실 | 왜 |
|---|---|---|
| 진행자의 중지·종료 | **0** | finalize 를 기다린다 |
| **배포·스케일 인** | **0** | SIGTERM 에서 버퍼를 밀어 넣는다 → [CA](../cloud-architecture/) |
| 태스크 크래시 | **최대 30초** | 세그먼트 주기. **S3 가 정한 값이 아니라 우리가 고른 값이다** |
| RDS 장애 전환 | 60~120초의 세그먼트 쓰기 | 재시도 버퍼로 흡수할 계획 |

⚠️ **STT 재연결은 세션 경계가 아니다.** Soniox 연결이 끊겨 다시 붙는 것은 **전사 세션을 새로 열 이유가 아니다.** 지금 그 구분이 문서에 없다.

---

## 4. 종료 후 — 화자 분리에서 확정까지

```mermaid
sequenceDiagram
    autonumber
    participant B as 브라우저
    participant API as api
    participant RT as realtime
    participant DB as RDS
    participant Q as 잡 큐
    participant WK as 조립 함수
    participant S3 as S3
    participant PY as pyannote
    participant AI as heymoa-ai

    B->>API: 종료 (또는 워치독 타임아웃)
    API->>RT: 진행 중 run 종료 지시
    RT->>S3: 남은 꼬리를 오브젝트로
    RT->>DB: run 닫힘 · duration 기록
    API->>DB: 상태 = ENDED
    API->>Q: 조립 잡 발행 (열린 run 0 확인 후)

    Q->>WK: 소비
    WK->>S3: 세그먼트들을 순서대로 읽는다
    Note over WK: ffmpeg -c copy · 디코딩 없음<br/>run 사이는 안 채운다
    WK->>S3: .ogg 합본 하나로 쓴다
    WK->>Q: 조립 완료 발행
    Q->>API: 소비
    API->>PY: presigned URL + webhook
    API->>DB: 제출 시각 기록 (워치독용)

    PY-->>API: 서명된 webhook
    API->>DB: 화자 구간 + 겹침 최장 기계 매핑
    API-->>B: 알림 — 화자를 확인해 주세요

    Note over B,API: 여기서 며칠이 될 수 있다

    B->>API: 화자 매핑 · 수정 · 확인
    API->>Q: 분석 잡 발행
    Q->>AI: 전사 + 확정된 화자
    AI->>DB: 요약 · 결정 · 액션 (담당자 제안 포함)
    API-->>B: 알림 — 요약 완료
    B->>API: 검토 후 확정
```

| 규칙 | 내용 |
|---|---|
| **요약은 화자 확정 뒤에** | AI 가 **화자를 알고** 써야 담당자를 제안하고 결정을 사람에게 귀속할 수 있다 |
| **요약 문장에 이름을 안 박는다** | 근거 세그먼트를 참조하고 화면이 조인한다. 확정 후에도 화자를 고칠 수 있어야 하므로 |
| **매핑이 둘이다** | **기계 매핑**(겹침 최장, api 가 webhook 받자마자 SQL 한 번)과 **사람 매핑**(`SPEAKER_01` ↔ 실제 사람)은 다른 단계다. 동률이면 먼저 시작한 쪽, 안 겹치면 비운다 |
| **조립 앞에 게이트** | **열린 run 이 0개일 때만 발행한다.** 없으면 뒷부분이 통째로 빠진 오디오가 **에러 없이** 화자 분리까지 간다 |
| **끊긴 회의도 결과를 낸다** | 종료 버튼이 유일한 트리거면 안 된다. **태스크 교체는 배포할 때마다 일어난다** — 그러면 「배포 중에 회의하던 사람은 회의록을 못 받는다」가 정상 동작이 되어 버린다 |
| **분리 제출에 워치독** | webhook 이 안 오면 `화자 분리 중` 이 영영 남는다 |
| **세그먼트 불변** | 한 번 쓰면 지우고 다시 만들지 않는다. 파생은 따로 둔다 |
| **webhook 은 api 가 받는다** | **제출도 api 가 한다.** 조립 함수는 벤더를 모른다 |
| **목표 시간을 두지 않는다** | 배치로 돌려 보고 느리면 그때 개선한다 |

---

## 5. 종료 후에 어긋나는 것들

```mermaid
flowchart TB
    E["종료"] --> D1{"화자 분리"}
    D1 -->|"성공"| M["화자 확인 대기"]
    D1 -->|"벤더 실패"| SKIP["매핑을 건너뛴다<br/>화자 없이 요약으로"]
    D1 -->|"잡이 죽었다"| DEAD["갈 곳이 없다<br/>지금은 1회 재시도가 끝"]

    M --> D2{"사람이 들어오나"}
    D2 -->|"들어옴"| A["분석"]
    D2 -->|"영영 안 들어옴"| NEVER["미정<br/>자동 생성하나 계속 기다리나"]

    A --> D3{"분석"}
    D3 -->|"성공"| R["검토 대기"]
    D3 -->|"실패"| RETRY["워치독이 1회 재디스패치<br/>그 뒤는 미정"]

    SKIP --> A
    R --> CF["확정"]
    CF --> R

    classDef ok fill:#e6f7f1,stroke:#2f8f74,color:#1c1917
    classDef warn fill:#fff6e0,stroke:#b58b00,color:#1c1917
    classDef gap fill:#fdecea,stroke:#c0392b,color:#5c2408
    class M,A,R,CF,SKIP ok
    class RETRY warn
    class DEAD,NEVER gap
```

| 예외 | 처리 |
|---|---|
| **화자 분리 실패** | 매핑을 건너뛰고 바로 요약으로. **화면에 배너를 띄우고 화자 없이 진행** |
| **사용자가 영영 안 들어옴** | **미정** — 자동 생성할지 계속 기다릴지 |
| **잡이 두 번 죽음** | **미정 — 갈 곳이 없다.** 워치독이 1회 재디스패치하고 끝이다 |
| **분석 실패** | 워치독이 1분마다 스캔해 10분 넘은 것을 1회 재디스패치 |
| **늦은 화자 결과가 사용자 수정을 덮음** | **미정** |

⚠️ **지연 알람에서 `화자 확인 대기` 를 빼야 한다.** 나머지는 시스템이 진행 중인 것이고 이것만 사람을 기다린다. 안 빼면 사용자가 안 들어온 회의가 전부 장애로 잡힌다.
