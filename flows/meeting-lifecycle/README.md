# 회의 처리 흐름

갱신: 2026-10-24

회의 한 건은 시작과 중지·재개를 거쳐 종료된다. 종료 뒤에는 오디오 조립, 화자 분리, 화자 확인, 분석이 차례로 이어진다. 각 상태에는 진입 조건과 실패했을 때 돌아갈 지점이 필요하다. 단계를 실행하는 프로세스와 통신 규약은 [시스템 아키텍처](../../architecture/system-architecture/)에 있다.

## 회의 상태와 종료 후 상태

> 용어 변경 진행 중: 이 문서의 「중지」(`PAUSED`)는 화면 용어 「일시정지」로 바뀌는 중이다([녹음을 잠시 멈추는 동작은 「일시정지」라 부른다](../../product/ledger/decisions.md#일시정지-용어), 초안). 반영이 끝나면 함께 고친다. 상태 이름 `PAUSED`는 그대로다.

```mermaid
stateDiagram-v2
    state "회의 중" as live {
        direction LR
        [*] --> NOT_STARTED: 회의록 생성
        NOT_STARTED --> IN_PROGRESS: 진행자가 시작
        IN_PROGRESS --> PAUSED: 진행자가 중지
        PAUSED --> IN_PROGRESS: 진행자가 재개
        IN_PROGRESS --> ENDED: 중지 없이 종료
        PAUSED --> ENDED: 진행자가 종료
    }

    state "회의 종료 뒤" as post {
        direction LR
        state "화자 분리 중" as DIAR
        state "화자 확인 대기" as CONFIRM
        state "요약 생성 중" as SUM
        state "검토 대기" as REVIEW
        state "확정" as FINAL

        DIAR --> CONFIRM: 화자 구간 도착
        CONFIRM --> SUM: 사람이 매핑을 확정
        DIAR --> SUM: 화자 분리 실패 시 매핑 생략
        SUM --> REVIEW: 분석 완료
        REVIEW --> FINAL: 사람이 확정
        FINAL --> REVIEW: 참여자가 다시 수정
        FINAL --> [*]
    }

    ENDED --> DIAR: 잡 발행
```

세 곳에서 멈출 수 있고, 셋 다 아직 답이 없다. `화자 분리 중`에서 벤더가 실패하거나 잡이
사라지면 지금은 1회 재시도가 끝이다. `화자 확인 대기`에서 사람이 영영 안 들어오면 자동으로
생성할지 계속 기다릴지 정하지 않았다. `요약 생성 중`에서 분석이 실패하면 워치독이 한 번
다시 보내고, 그 뒤는 미정이다.

`NOT_STARTED`, `IN_PROGRESS`, `PAUSED`, `ENDED`는 현재 회의록에 저장하는 상태다. 종료 뒤 처리에 필요한 `화자 분리 중`, `화자 확인 대기`, `요약 생성 중`, `검토 대기`, `확정`은 아직 저장 컬럼이 없다. 앞부분은 구현된 상태이고 뒷부분은 처리 흐름을 완성하기 위해 추가해야 할 상태다.

`확정`은 편집 금지를 뜻하지 않는다. 참여자가 내용을 고치면 다시 `검토 대기`로 돌아가 변경 내용을 확인할 수 있어야 한다. 반대로 종료된 회의를 다시 `IN_PROGRESS`로 되돌리는 전이는 허용하지 않는다. 녹음을 재개할 때는 같은 회의 아래에 새 run을 연다.

## 회의 중에는 run이 시간을 나눈다

```mermaid
sequenceDiagram
    autonumber
    participant B as 브라우저<br/>(진행자)
    participant API as api
    participant RT as realtime
    participant SN as Soniox
    participant S3 as S3
    participant DB as RDS
    participant V as 브라우저<br/>(뷰어)

    Note over B,V: 첫 번째 전사 세션 시작
    B->>API: 회의 시작
    API->>DB: 상태 = IN_PROGRESS
    B->>API: 티켓 요청
    API-->>B: ticket · 30초 · 일회용
    B->>RT: WebSocket 연결
    RT->>DB: run 1 열림 · offset 0

    loop 발화 중
        B->>RT: WebM/Opus 청크 + 캡처 오프셋
        RT->>SN: 중계
        SN-->>RT: 토큰
        RT-->>V: 확정 전 문장 팬아웃 · 유실 허용
        SN-->>RT: 문장 끝 신호
        RT->>DB: 세그먼트 1행
        RT->>S3: 30초마다 오브젝트 하나
        RT-->>V: 확정 줄
    end

    Note over B,V: 진행자가 회의를 중지
    B->>API: 중지
    API->>DB: 상태 = PAUSED
    API->>RT: 세션 종료 지시
    RT->>SN: finalize
    SN-->>RT: 남은 토큰 + 종료
    RT->>S3: 남은 꼬리를 오브젝트로
    RT->>DB: run 1 닫힘 · duration 기록

    Note over B,V: 재개할 때 새 전사 세션을 만든다
    B->>API: 재개
    API->>DB: 상태 = IN_PROGRESS
    B->>RT: 새 WebSocket · 새 티켓
    RT->>DB: run 2 열림 · offset = 앞선 run duration 합
```

전사 세션과 회의는 1:1 관계가 아니다. 사용자가 중지했다가 재개하거나 realtime task가 바뀌면 새 run이 열린다. Soniox 연결만 다시 맺을 때는 run을 유지하고 그 안에 새 `stt_stream`을 만든다. S3 오디오도 run과 segment 단위로 나뉜다.

| 규칙 | 적용 방식 |
|---|---|
| 회의 전체 좌표 | `soniox.start_ms + stt_stream.offset_ms + run.offset_ms` |
| `run` 안에서 잃은 구간 | 무음을 넣어 뒤쪽 좌표를 보존 |
| `run` 사이의 중지 시간 | 오디오에 넣지 않음 |
| 실제 시각 | `run.started_at + (합본 위치 - run.offset_ms)` |
| 동시성 | 한 회의에는 열린 run을 하나만 허용 |

중지 시간을 오디오에 넣지 않으므로 한 시간 쉬었다가 재개해도 모델 입력에 한 시간의 무음이 생기지 않는다. `run.offset_ms`는 앞선 `run`의 재생 길이 합으로 계산한다. 벽시계 경과 시간을 사용하면 중지 시간이 그대로 오디오 좌표에 섞인다.

회의 길이는 이 좌표의 끝 하나다. 시작한 세션마다 원점과 길이를 더해 가장 늦은 자리를 고르고, 진행 중 세션은 원점까지만 센 뒤 나머지를 화면이 잰다. 노트의 `recordedDurationMs`와 전사의 `recording.durationMs`가 같은 계산을 쓴다(server #535). 화면의 화자 띠는 이 값과 마지막 발화 끝 가운데 긴 쪽을 축으로 그리고, 누른 자리도 같은 축으로 되짚는다(web APP-1427). 판단은 [회의 길이는 한 규칙으로만 잰다](../../product/ledger/decisions.md#회의-길이-단일)에 있다.

요약의 근거 칩도 같은 좌표 체계를 사용해야 한다. 세션 안의 위치를 그대로 저장하면 서로 다른 run에서 같은 숫자가 나오고, 화면에서 엉뚱한 전사 문장을 가리킬 수 있다.

## 연결이 끊겼을 때 새 run을 여는 조건

| 끊긴 원인 | 예상 오디오 유실 | 이어 가는 방법 |
|---|---:|---|
| 진행자가 중지하거나 종료 | 0 | 남은 버퍼의 finalize를 기다린 뒤 run을 닫음 |
| 배포 또는 scale-in | 0 목표 | SIGTERM에서 버퍼를 마지막 세그먼트로 올리고 새 task에서 새 run을 엶 |
| realtime 태스크 비정상 종료 | 최대 30초 | 메모리 버퍼는 복구하지 못하고 새 `run`에서 재개 |
| RDS 장애 전환 | 60~120초 쓰기 지연 전제 | 재시도 버퍼로 흡수하도록 설계했으나 검증하지 않음 |

Soniox WebSocket 재연결은 `run`을 나누지 않는다. 같은 realtime 세션 안에서 새 `stt_stream`과 오프셋을 만들어 전사 좌표만 이어 붙인다. 새 `run`은 사용자 중지·재개나 실행 태스크 교체처럼 회의 수집 경계가 실제로 끊겼을 때 연다.

## 종료 요청 뒤에는 세 실행 주체가 이어받는다

**오디오를 합치기까지.** API는 열린 run 이 모두 닫힌 것을 확인한 뒤에야 조립 큐에 넣는다.

```mermaid
sequenceDiagram
    autonumber
    participant B as 브라우저
    participant API as api
    participant RT as realtime
    participant DB as RDS
    participant Q as 잡 큐<br/>(SQS)
    participant WK as 조립 함수<br/>(Lambda)
    participant S3 as S3

    B->>API: 종료 · 또는 워치독 타임아웃
    API->>RT: 진행 중 run 종료 지시
    RT->>S3: 남은 꼬리를 오브젝트로
    RT->>DB: run 닫힘 · duration 기록
    API->>DB: 상태 = ENDED
    API->>Q: 조립 잡 발행
    Q->>WK: 소비
    WK->>S3: 세그먼트들을 순서대로 읽는다
    Note over WK,S3: ffmpeg -c copy 를 쓰고 run 사이를 채우지 않는다
    WK->>S3: .ogg 합본 하나로 쓴다
    WK->>Q: 조립 완료 발행
```

**합본을 받은 뒤.** 화자 분리와 분석 사이에 사람이 한 번 들어온다.

```mermaid
sequenceDiagram
    autonumber
    participant B as 브라우저
    participant API as api
    participant DB as RDS
    participant Q as 잡 큐<br/>(SQS)
    participant PY as pyannote
    participant AI as heymoa-ai

    Q->>API: 조립 완료 소비
    API->>PY: presigned URL + webhook
    API->>DB: 제출 시각 기록 · 워치독용
    PY-->>API: 서명된 webhook
    API->>DB: 화자 구간 + 겹침 최장 기계 매핑
    API-->>B: 화자 확인 알림
    Note over B,AI: 사용자가 화자를 확인할 때까지 기다린다
    B->>API: 화자 매핑 · 수정 · 확인
    API->>Q: 분석 잡 발행
    Q->>AI: 전사 + 확정된 화자
    AI->>DB: 요약 · 결정 · 액션
    API-->>B: 회의 분석 완료 알림
    B->>API: 검토 후 확정
```

API는 열린 run이 모두 닫힌 것을 확인한 뒤 세그먼트 키 목록을 조립 큐에 넣는다. 조립 함수는 키 순서대로 오디오를 합쳐 S3에 저장하고 합본 키와 길이를 보낸다. API가 이 합본을 pyannote에 제출해 화자 구간을 받은 뒤, 전사 세그먼트와 가장 오래 겹친 화자를 연결한다.

기계 화자 `SPEAKER_01`을 실제 참여자 이름으로 바꾸는 일은 사용자가 맡는다. 이 확인이 끝나면 API가 확정 화자를 포함한 전사를 AI 분석 큐에 넣는다. AI가 만든 요약 문장에 화자 이름을 복사해 저장하지 않고, 근거 세그먼트와 화면에서 결합해 표시한다. 사용자가 화자 이름을 고쳐도 요약 본문을 다시 쓸 필요가 없게 하기 위해서다.

조립 함수는 S3와 SQS만 사용한다. 데이터베이스를 읽거나 pyannote를 호출하지 않는다. 외부 화자 분리 요청과 webhook 수용, 전사 매핑은 업무 상태를 소유한 API가 맡는다.

**화자 분리 뒤 음성을 지운다.** 화자 분리 잡이 결과(성공·실패 모두)를 받는 종결 전이에서 그 회의의 녹음 조각과 합본을 지우는 아웃박스 행을 같은 트랜잭션에 쓴다. 결과 뒤 늦게 봉인된 조각은 봉인 때 지우고, S3 수명주기(`notes/` 30일)가 남은 것을 줍는다. 데이터별 보존·삭제 기준은 `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/docs/data-flow.md`에 기록한다.

## 실패했을 때 끝나는 지점

| 상황 | 처리 상태 |
|---|---|
| 화자 분리 실패 | 화자 없이 분석을 계속하고 화면에 실패 상태 표시 |
| 사용자가 화자 확인 화면을 열지 않음 | 자동 진행 여부 미확인 |
| 작업이 두 번 실패 | watchdog 1회 재발행 뒤의 종착 정책 미확인 |
| 분석이 10분 넘게 끝나지 않음 | watchdog이 1분마다 확인해 한 번 재발행 |
| 늦게 도착한 화자 결과와 사용자 수정이 충돌 | 우선순위 미확인 |

`화자 확인 대기`는 장애 지연이 아니라 사용자의 입력을 기다리는 상태다. 처리 시간 경보에서 제외해야 한다. 반면 조립, 화자 분리, 분석은 시스템이 끝내야 하므로 제한 시간을 넘기면 운영 경보와 재처리가 필요하다.
