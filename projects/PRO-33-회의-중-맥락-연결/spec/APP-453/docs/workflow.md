# APP-453 흐름과 상태

갱신: 2026-08-28

[spec](../spec.md) 의 결정을 흐름·상태·락 관점으로 펼친 문서다. 계약의 정본은 spec 이고,
여기서는 그 계약이 실행 시점에 어떤 순서로 도는지를 본다.

## 1. 전체 경로와 소유 경계

한 batch 가 만들어져 후보로 커밋되기까지의 전 구간이다. 색이 아니라 **어느 subgraph 에
있는지**가 소유를 나타낸다.

```mermaid
flowchart TD
    subgraph AI["heymoa-ai 소유 · 배치 범위와 워터마크"]
        T["tick"] --> D["GET /internal/v1/notes/transcript-cursors"]
        D --> C{"watermark &lt; maxSequence?"}
        C -->|아니오| T
        C -->|예| P["GET .../transcript?afterSequence=watermark"]
        P --> G{"토큰 임계 · 시간 임계<br/>· 종료 경계 중 하나"}
        G -->|미달| T
        G -->|마감| B["afterSequence · toSequence 확정<br/>이전 문맥 범위 선택"]
        B --> SNAP["GET .../classification-snapshot"]
        SNAP --> CLS["분류 호출"]
        CLS --> MK["runKey 발급 · canonical payload 구성<br/>payloadHash 계산"]
        MK --> PUT["PUT .../runs/{runKey}"]
    end

    subgraph SV["heymoa-server 소유 · 정본 저장"]
        SNAP -.->|"일관된 읽기 하나"| SR["batch + 이전 문맥<br/>+ 후보 head + snapshotKey"]
        PUT -.-> TX1["tx1 · IN_PROGRESS run 행"]
        TX1 --> APPLY["apply tx · Note → runKey"]
        APPLY --> OB["outbox 행"]
        OB --> RELAY["스케줄러 relay"]
        RELAY --> EV["ApplicationEventPublisher"]
    end

    EV -.->|"APP-459가 변환"| CONS["Note topic 후보 변경·배치 적용 message"]
```

heymoa-server 는 아무것도 밀지 않는다. 세 조회 표면은 서로를 대체하지 않는다 — snapshot 은
`noteId` 를 요구해서 discovery 를 대신할 수 없고, `toSequence` 를 요구해서 segments 조회를
대신할 수 없다.

## 2. snapshot 은 한 번의 일관된 읽기다

```mermaid
sequenceDiagram
    autonumber
    participant AI as heymoa-ai
    participant C as InternalContextClassificationController
    participant S as GetContextClassificationSnapshotService
    participant DB as PostgreSQL

    AI->>C: GET .../snapshot?afterSequence=&toSequence=<br/>&contextFromSequence=
    C->>S: noteId · 범위
    S->>S: 이전 문맥 범위가 batch 바로 앞의 연속 구간인가
    S->>S: segment 수 ≤ 40 · NFC code point 합계 ≤ 20,000
    alt 범위 위반
        S-->>AI: 422 CONTEXT_SNAPSHOT_RANGE_INVALID
    else
        S->>DB: 단일 CTE 또는 이 조회 전용 REPEATABLE READ
        DB-->>S: batch · 이전 문맥 · 후보 head · meetingEnded · boundarySequence · maxSequence
        S->>S: snapshotKey 계산
        S-->>AI: 200 · snapshot
    end
```

**여러 `READ COMMITTED` SELECT 로 조립하지 않는다.** 문장마다 스냅샷이 달라 batch 와 후보
head 가 서로 다른 시점을 가리키는 혼합 상태가 나온다.

### snapshotKey 가 무엇에 반응하나

```mermaid
flowchart LR
    subgraph IN["material · 바뀌면 stale"]
        A["schemaVersion · noteId<br/>afterSequence · toSequence"]
        B["batch segment 의 의미 내용"]
        C["요청한 이전 문맥 범위와<br/>반환 원문 · 순서 · offset"]
        D["후보 head 집합 전체<br/>ordinal mapping · 결정적 순서"]
        E["meetingEnded<br/>boundarySequence · null 구분"]
    end
    subgraph OUT["material 아님 · 바뀌어도 stale 아님"]
        F["maxSequence"]
        G["toSequence 를 넘는 segment"]
        H["runKey · outbox 상태<br/>생성 · 수정 시각"]
        I["speakerLabel"]
    end
    IN --> K["snapshotKey"]
    OUT -. 제외 .-> K
```

`toSequence` 뒤에 전사가 더 쌓이는 것은 진행 중인 apply 를 무효로 만들지 않는다. 회의 종료와
후보 material 변경은 무효로 만든다. 위 분류가 그 성질을 만든다.

## 3. apply 의 두 단계와 락

```mermaid
sequenceDiagram
    autonumber
    participant AI as heymoa-ai
    participant C as InternalContextClassificationController
    participant H as ApplyClassificationRunHandler
    participant DB as PostgreSQL

    AI->>C: PUT .../runs/{runKey} · body + payloadHash
    C->>H: noteId · runKey · payload

    rect rgba(128,128,128,0.12)
    note over H,DB: tx1 · 짧게 · Note 락 없음
    H->>DB: INSERT run(run_key, note_id, payload_hash, IN_PROGRESS)<br/>ON CONFLICT DO NOTHING
    H->>DB: SELECT run WHERE run_key = ?
    H->>H: 기존 행이면 note_id · payload_hash exact compare
    H->>DB: COMMIT
    end

    alt note_id 불일치
        H-->>AI: 409 CONTEXT_RUN_KEY_NOTE_MISMATCH
    else payload_hash 불일치
        H-->>AI: 409 CONTEXT_RUN_KEY_PAYLOAD_MISMATCH
    else terminal 이미 존재
        H-->>AI: 저장된 status · HTTP · code · body 를 replay
    else
        rect rgba(128,128,128,0.12)
        note over H,DB: apply tx · 전역 락 순서
        H->>DB: SELECT note FOR UPDATE
        H->>DB: SELECT run WHERE run_key = ? FOR UPDATE
        H->>H: payloadHash 재계산 · snapshotKey 재계산
        H->>H: target revision · provenance · 불변식 검증
        alt snapshotKey 불일치
            H->>DB: run.status = REJECTED_STALE · COMMIT
            H-->>AI: 409 CONTEXT_SNAPSHOT_STALE
        else 불변식 위반
            H->>DB: run.status = REJECTED_INVALID · COMMIT
            H-->>AI: 422 CONTEXT_APPLY_INVALID
        else
            H->>DB: candidate · revision · evidence · anchor<br/>· resolution · drop · outbox · terminal run
            H->>DB: COMMIT
            H-->>AI: 200 · APPLIED / PARTIAL_RECORDED / REJECTED_OUTPUT
        end
        end
    end
```

거절이면 business row 는 **전체 0건**이다. 부분 구제를 하지 않는다.

### 왜 두 단계인가

```mermaid
flowchart TD
    Q["최초 PUT 이 커밋되기 전에<br/>recovery GET 이 들어오면?"]
    Q --> S1["단일 트랜잭션"]
    Q --> S2["두 단계"]
    S1 --> R1["미커밋 행을 못 본다<br/>→ 404"]
    R1 --> P1["아직 안 온 것과 영영 없는 것이<br/>같은 코드로 나온다"]
    P1 --> P2["heymoa-ai 가 모델을<br/>다시 부를지 판단할 수 없다"]
    S2 --> R2["tx1 이 이미 커밋했다<br/>→ IN_PROGRESS"]
    R2 --> P3["404 · IN_PROGRESS · terminal 셋이 갈린다"]
```

## 4. 전역 락 순서

```mermaid
flowchart LR
    N["Note 행<br/>PESSIMISTIC_WRITE"] --> R["runKey 행<br/>FOR UPDATE"]
    R -. "금지 · 리뷰 항목" .-> N

    EM["EndMeetingService"] --> N
    NSC["NoteSharedChatLockHandler"] --> N
    AP["apply tx"] --> N
    TX1["tx1"] --> R
    GET["recovery GET"] --> R
```

`EndMeetingService` 가 Note 행만 잡고 끝나므로 반대 방향 대기 변이 생기지 않는다.
`NoteSharedChatLockHandler` 가 Note 락 다음 챗 행 락이라 같은 방향 선례다. tx1 과 recovery
GET 은 runKey 행만 잡고 Note 를 **요구하지 않으므로** 전역 순서의 부분집합이다.

### 회의 종료와 apply 가 겹칠 때

```mermaid
sequenceDiagram
    autonumber
    participant A as apply tx
    participant N as Note 행
    participant E as EndMeetingService

    par 경합
        A->>N: SELECT FOR UPDATE
    and
        E->>N: requireNoteMemberForUpdate
    end

    alt apply 가 먼저 잡음
        A->>A: snapshotKey 재계산 · 일치
        A->>A: 커밋
        E->>N: 락 획득
        E->>E: 회의 종료 · 경계 확정
        note over A,E: 정상 적용
    else EndMeeting 이 먼저 잡음
        E->>E: 회의 종료 · 경계 확정 · 커밋
        A->>N: 락 획득
        A->>A: snapshotKey 재계산 · meetingEnded 가 바뀌어 불일치
        A-->>A: REJECTED_STALE
        note over A,E: 정상 거절
    end
```

둘 다 아닌 상태가 남지 않는다. `meetingEnded` 와 `boundarySequence` 가 `snapshotKey`
material 이라서 그렇다.

## 5. run 의 상태

```mermaid
stateDiagram-v2
    [*] --> IN_PROGRESS: tx1 커밋
    IN_PROGRESS --> APPLIED: 전부 적용
    IN_PROGRESS --> PARTIAL_RECORDED: 일부 적용 + 일부 drop
    IN_PROGRESS --> REJECTED_OUTPUT: 전부 drop
    IN_PROGRESS --> REJECTED_STALE: snapshotKey 불일치
    IN_PROGRESS --> REJECTED_INVALID: 불변식 위반
    IN_PROGRESS --> IN_PROGRESS: 프로세스 사망 · 같은 key·hash 재전송이 완주

    APPLIED --> [*]
    PARTIAL_RECORDED --> [*]
    REJECTED_OUTPUT --> [*]
    REJECTED_STALE --> [*]
    REJECTED_INVALID --> [*]

    note right of IN_PROGRESS
        lease 를 두지 않는다.
        같은 runKey + 같은 payloadHash 의
        재전송이 행 락을 잡고 완주한다.
    end note
```

terminal 은 불변이다. 그 뒤의 같은 key·hash 재전송은 저장된 응답을 그대로 replay 한다.

### 결과가 갈리는 기준

```mermaid
flowchart TD
    A["apply 전제 검증"] --> B{"snapshot · target revision<br/>· provenance · 불변식"}
    B -->|"snapshotKey 불일치"| ST["REJECTED_STALE · 409"]
    B -->|"불변식 위반"| IV["REJECTED_INVALID · 422"]
    B -->|통과| C{"적용 가능한 delta 수"}
    C -->|"0 · drop 도 0"| AP1["APPLIED · 200<br/>정상적으로 빈 출력"]
    C -->|"0 · drop ≥ 1"| RO["REJECTED_OUTPUT · 200"]
    C -->|"≥ 1 · drop 0"| AP2["APPLIED · 200"]
    C -->|"≥ 1 · drop ≥ 1"| PR["PARTIAL_RECORDED · 200"]
```

`drops` 가 비어 있지 않은 것과 `partialInvalid = true` 는 항상 일치한다. drop 은
`outputOrdinal` 과 사유만 감사로 남기고 원본 delta 는 server 정본에 저장하지 않는다.

## 6. 복구

```mermaid
flowchart TD
    P["PUT 결과 불명<br/>timeout · connection loss"] --> G["GET .../runs/{runKey}"]
    G --> R{"응답"}
    R -->|"404 CONTEXT_RUN_NOT_FOUND"| N["tx1 도 커밋되지 않았다<br/>같은 key·hash 로 PUT 재전송"]
    R -->|"200 IN_PROGRESS"| I["같은 key·hash 로 PUT 재전송<br/>기존 run 을 이어서 완주한다"]
    R -->|"200 terminal"| T["저장된 결과를 그대로 쓴다<br/>모델을 다시 부르지 않는다"]
    N --> G
    I --> G
```

`IN_PROGRESS` 는 스스로 작업을 재개하지 않는다. **heymoa-ai 가 같은 key 와 hash 로
재전송하는 규칙이 계약 필수다.**

### runKey 를 새로 만들어야 하는 때

```mermaid
flowchart TD
    A{"무엇이 바뀌나"} -->|"payload 그대로<br/>결과만 불명"| S["같은 runKey · 같은 payloadHash"]
    A -->|"REJECTED_STALE 뒤<br/>새 snapshot 으로 다시"| N1["새 runKey"]
    A -->|"REJECTED_INVALID 뒤<br/>원인을 고친 payload"| N2["새 runKey"]
    S --> OK["IN_PROGRESS 면 완주<br/>terminal 이면 replay"]
    N1 --> OK2["새 snapshotKey · 새 payloadHash"]
    N2 --> OK2
    A -->|"기존 runKey 에<br/>바뀐 payload"| ERR["409 CONTEXT_RUN_KEY_PAYLOAD_MISMATCH<br/>언제나"]
```

두 규칙의 강도가 다르다.

| 누구 | 강도 | 무엇 |
|---|---|---|
| heymoa-server | **MUST** | 같은 runKey·같은 hash 의 재전송을 언제든 멱등하게 받는다. `IN_PROGRESS` 면 완주, terminal 이면 최초 응답의 HTTP status·code·body 를 결정적으로 replay 한다 |
| heymoa-ai | SHOULD | 결과 불명이거나 `IN_PROGRESS` 복구일 때만 같은 key·hash 를 재전송한다 |

terminal 을 이미 받은 뒤의 재전송도 계약 오류로 만들지 않는다. replay 여부를 나타내는
필드는 두지 않는다.

## 7. REAFFIRM

```mermaid
flowchart TD
    A["REAFFIRM delta 도착"] --> B{"대상 후보 status"}
    B -->|"CLOSED · RESOLVED"| X["허용하지 않는다"]
    B -->|OPEN| C["현재 head revision 을 대상으로"]
    C --> D{"segment 별 evidence 중복"}
    D -->|"전부 중복"| E["APPLIED no-op<br/>lastEvidenceSequence 도 안 바뀐다"]
    D -->|"일부 신규"| F["신규만 append · APPLIED"]
    D -->|"전부 신규"| G["전부 append · APPLIED"]
    F --> H["lastEvidenceSequence 전진"]
    G --> H
    H --> I["후보 head 가 바뀐다"]
    I --> J["다음 snapshotKey 가 달라진다<br/>정상 동작"]

    C -.->|만들지 않는다| K["새 revision 행"]
    C -.->|만들지 않는다| L["outbox 행"]
    C -.->|올리지 않는다| M["aiSemanticRevisionCount"]
```

중복 판정의 단위는 `UNIQUE (candidate_revision_id, segment_id, evidence_role)` 이다. 후보
전역으로 잡으면, 후보를 고쳐 새 revision 이 된 뒤 같은 segment 가 그 revision 도 근거 지을 때
provenance 를 남길 수 없다.

### 닫힌 후보를 가리켰을 때 세 계층

```mermaid
flowchart TD
    A["출력이 닫힌 후보를 가리킴"] --> B{"어디서 걸리나"}
    B -->|"classifier 가 snapshot 상<br/>CLOSED 를 골랐다"| C["CLOSED_TARGET drop"]
    C --> D{"다른 유효 delta"}
    D -->|있음| E["PARTIAL_RECORDED · 200"]
    D -->|없음| F["REJECTED_OUTPUT · 200"]
    B -->|"resolved delta 에 들어왔고<br/>참조 snapshot 에서도 닫혀 있었다"| G["요청 전체<br/>REJECTED_INVALID · 422"]
    B -->|"snapshot 에서는 열려 있었는데<br/>apply 시점에 닫혔다"| H["REJECTED_STALE · 409"]
```

## 8. resolution 이 만드는 것

질문 후보 하나를 닫으면서 결과 후보 여럿을 만드는 연산이다. 한 apply 안에서 전부 성공하거나
전부 없다.

```mermaid
flowchart LR
    Q["QUESTION 후보<br/>status OPEN"] -->|"expectedTargetRevision"| R1["RESOLVED revision<br/>closedQuestionRevisionNo"]
    R1 --> RES["resolution 행"]
    RES --> RR1["resolution_result · ordinal 1"]
    RES --> RR2["resolution_result · ordinal 2"]
    RR1 --> C1["결과 후보 A<br/>새 revision"]
    RR2 --> C2["결과 후보 B<br/>새 revision"]
    C1 --> E1["evidence · batch segment"]
    C2 --> E2["evidence · batch segment"]
    C1 --> A1["context anchor · 이전 문맥"]
```

**evidence 를 resolution 행에 복제하지 않는다.** evidence 는 각 결과 revision 의 내용을
근거 짓고, resolution 은 질문과 답의 관계만 든다. context anchor 는 답을 해석하는 데 쓴
이전 문맥이라 근거가 아니고 `lastEvidenceSequence` 계산에서도 뺀다.

## 9. outbox

```mermaid
sequenceDiagram
    autonumber
    participant H as ApplyClassificationRunHandler
    participant DB as PostgreSQL
    participant SCH as 스케줄러
    participant EP as ApplicationEventPublisher
    participant CONS as APP-458 · 459 · 460

    rect rgba(128,128,128,0.12)
    note over H,DB: apply tx 안
    H->>DB: 의미 있는 변화만 outbox INSERT
    H->>DB: COMMIT
    end

    loop 주기
        SCH->>DB: published_at IS NULL 인 행을 순서대로
        DB-->>SCH: 행
        SCH->>EP: 발행
        alt 성공
            SCH->>DB: published_at 갱신
        else 실패
            SCH->>SCH: 다음 주기에 같은 행을 다시
        end
    end

    EP-->>CONS: 아직 구독자가 없다
```

`outbox_events.id` 가 소비자의 멱등 키다. 행은 불변이라 발행이 실패해도 커밋된 후보를
되돌리지 않는다. 새 broker 를 만들지 않고, `EndMeetingService` 가 `NoteMeetingEndedEvent` 로
이미 쓰는 발행 경로를 그대로 쓴다.

무엇이 outbox 행이 되는지는 한 문장으로 갈린다 — **새 후보와 기존 후보의 내용 수정만**이다.
REAFFIRM 은 아니다.
