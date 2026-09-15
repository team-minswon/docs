# 화자 분리 조립·제출을 큐로 옮긴다

> ⚠️ **2026-09-15 — 이 이슈는 PRO-47 을 떠났다.** 조립·제출이 제대로 구현돼 있는지 확신이
> 서지 않아, 큐로 옮기기 전에 그쪽을 먼저 보기로 했다. Linear 에서 프로젝트를 비우고 Backlog 로
> 내렸다. **아래 설계는 그대로 유효하다** — `heymoa-media` 큐와 IAM 도 계정에 서 있다.
> 새 프로젝트가 정해지면 이 문서를 그리로 옮긴다.

> 회의가 끝나면 스케줄러 tick 을 기다리지 않고 즉시 조립이 시작된다. `DiarizationScheduler` 는 **백스톱으로 남는다.**

- 이슈: [APP-591](https://linear.app/minswon/issue/APP-591)
- 프로젝트: [PRO-47 SQS 도입](../../prd.md)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음
- 근거 계약·ADR: 없음
- 선행: [APP-596](../APP-596/spec.md) 배선

## 1. 큐가 주는 것은 내구성이 아니다

`diarization_jobs` 표가 이미 **작업 목록이자 상태 머신**이고, lease 와 `FOR UPDATE SKIP LOCKED` 가 배제를 한다. 잃어버릴 일이 없다.

**큐가 사는 것은 「즉시」다.** 지금은 회의가 끝나도 다음 tick(최대 1분)까지 아무 일도 안 일어난다.

```mermaid
flowchart LR
    subgraph now["지금"]
        E1["회의 종료"] --> R1["stage=READY"]
        R1 -.->|"최대 1분 대기"| T1["스케줄러 tick"]
        T1 --> A1["조립 시작"]
    end
    subgraph after["뒤"]
        E2["회의 종료"] --> R2["stage=READY<br/>+ 아웃박스 행"]
        R2 -->|"큐"| A2["조립 시작"]
        T2["스케줄러 tick"] -.->|"백스톱"| A2
    end
```

## 2. ⚠ 첫 결정 — 리스너에서 조립을 직접 돌릴 수 없다

**Spring Cloud AWS 의 Standard 경로에는 처리 중 visibility 를 미는 장치가 없다.** 그것은 FIFO 경로(`FifoSqsComponentFactory`)에만 있다.

큐의 `VisibilityTimeout` 은 **2분**이고 조립은 **몇 분**이다(`AssembleDiarizationJobService` 가 자기 주석에 그렇게 적는다. **실측은 없다**).

```mermaid
sequenceDiagram
    participant Q as heymoa-media
    participant L as 리스너
    participant J as diarization_jobs
    Q->>L: kick
    L->>J: lease 걸고 조립 시작
    Note over L: 2분 경과 — visibility 만료
    Q->>L: 같은 메시지 재배달
    L->>J: lease 가 살아 있어 아무것도 못 집는다
    Note over Q: 3회 넘기면 DLQ 로 간다
```

**데이터는 안 깨진다**(lease 가 막는다). 깨지는 것은 **큐의 판정**이다 — 정상 처리가 DLQ 로 가고 알람이 운다.

| 선택지 | 무엇을 얻고 무엇을 잃나 |
|---|---|
| **A. visibility 를 조립 길이에 맞춘다** | 간단하다. 대신 **죽은 워커의 메시지가 그만큼 묶인다** — lease 백스톱과 큐가 서로 다른 시간을 든다 |
| **B. 받자마자 전용 executor 로 넘기고 반환** | visibility 를 안 넘긴다. 대신 **배압이 큐에서 메모리로 숨는다** — 아래 넷을 같이 정해야 한다 |
| **C. 리스너는 lease 만 걸고 조립은 스케줄러가** | 큐는 순수 kick 이 된다. 대신 「즉시」의 이득이 반만 남는다 |

**B 를 고르면 같이 정할 넷**

- executor 큐 용량
- 가득 찼을 때 ACK 할지 말지
- 종료 때 대기 작업 처리
- **lease 를 먼저 잡고 executor 에서 오래 기다리면 실행도 못 해 보고 lease 가 만료된다**

**이 결정을 내리기 전에 착수하지 않는다.**

## 3. 무엇을 싣나

| | |
|---|---|
| 큐 | `heymoa-media` |
| `eventType` | 조립 kick 하나. 제출은 조립이 끝나서 트리거되므로 별도 이벤트가 아니다 |
| `aggregateId` | `diarization_jobs` 의 id |
| payload | 식별자만. 입력은 소비자가 다시 읽는다 |

**리스너는 큐마다 하나다.** 종류별로 두면 SQS 가 배정을 보장하지 않는다 — [APP-596](../APP-596/spec.md).

## 4. 언제 아웃박스 행이 생기나

`stage` 가 `READY` 로 전이하는 **그 트랜잭션 안에서** 같이 쓴다. 비즈니스 커밋과 발행 의도가 원자적으로 묶인다.

```mermaid
stateDiagram-v2
    [*] --> READY: 봉인 완료 + 아웃박스 행
    READY --> ASSEMBLING: 리스너 또는 스케줄러가 집는다
    ASSEMBLING --> SUBMITTED: 업체 제출
    SUBMITTED --> [*]: webhook 또는 recover
```

## 5. 안 하는 것

| 뺀 것 | 왜 |
|---|---|
| `DiarizationScheduler` 제거 | **백스톱으로 남는다.** 큐가 사는 것은 「즉시」이지 「확실히」가 아니다 |
| `diarization_jobs` 를 큐로 대체 | **상태 머신이지 작업 목록이 아니다** |
| `recover()` 를 큐로 | webhook 유실을 줍는 조회다. 이벤트가 없다 |
| FIFO | 배제는 lease 와 `SKIP LOCKED` 가 한다 |
| 조립 소요 시간 실측 | 필요하지만 별개다 — 다만 **선택지 A 를 고르면 먼저 재야 한다** |

## 6. 성공 기준

- [ ] 회의가 끝나면 **tick 을 안 기다리고** 조립이 시작된다
- [ ] 같은 kick 이 두 번 와도 **조립이 한 번만** 돈다 (둘째 리스너는 lease 에 막힌다)
- [ ] 리스너를 내려도 스케줄러가 **결국 집는다**
- [ ] 조립이 visibility 보다 오래 걸려도 **DLQ 로 안 간다** — 2절의 선택이 실제로 그것을 막는다
- [ ] `./gradlew spotlessCheck build` 초록
