# APP-451 이 건드리는 스키마

[spec](../spec.md) 의 변경 범위만 그린다. **스키마 변경은 `notes` 컬럼 하나뿐이고** 나머지
표는 읽기만 한다.

```mermaid
erDiagram
    notes ||--o{ transcription_sessions : "note_id"
    notes ||--o{ transcript_segments : "note_id · V25 에서 소속이 옮겨졌다"
    transcription_sessions ||--o{ transcript_segments : "transcription_session_id"

    notes {
        varchar13 id PK
        varchar20 meeting_status "IN_PROGRESS 만 discovery 후보"
        varchar13 meeting_started_by_user_id "nullable"
        timestamptz meeting_ended_at "V29 신규 · nullable · 백필 없음"
        varchar16 recording_seal "nullable"
        boolean audio_retained
    }

    transcription_sessions {
        varchar13 id PK
        varchar13 note_id FK
        varchar20 status "ACTIVE 또는 미만료 READY 여야 진행 중"
        timestamptz ready_expires_at "만료 READY 를 걸러내는 값"
        timestamptz started_at "회의 시작 시각을 이 최솟값으로 파생한다"
    }

    transcript_segments {
        varchar13 id PK "응답의 segmentId"
        varchar13 note_id FK
        varchar13 transcription_session_id FK
        bigint sequence "노트 범위 단조 · uk(note_id, sequence) · CHECK > 0"
        text text
        bigint started_at_ms "회의 축 좌표 · 정렬 기준이 아니다"
        bigint ended_at_ms
        timestamptz created_at "응답에는 finalizedAt 으로 나간다"
        varchar8 speaker_label "nullable · 회의 후에 채워진다"
    }
```

## 각 표가 이 계약에서 하는 일

| 표 | 무엇에 쓰나 | 변경 |
|---|---|---|
| `notes` | discovery 후보 판별에 `meeting_status`, 최근 종료 창에 `meeting_ended_at` | **컬럼 하나 추가** |
| `transcription_sessions` | "실제로 쌓이는 중인가" 판별 — `ACTIVE` 또는 미만료 `READY` | 없음 |
| `transcript_segments` | `maxSequence` 와 `boundarySequence` 산출, 범위 조회 | 없음 |

## 인덱스는 하나도 안 늘어난다

두 기존 인덱스가 새 질의를 그대로 받는다.

| 인덱스 | 어디서 왔나 | 무엇을 받나 |
|---|---|---|
| `uk_transcript_segments_note_sequence (note_id, sequence)` | `V25` | 범위 조회와 `max(sequence)` 그룹핑 |
| `uk_transcription_sessions_note_open (note_id) WHERE status IN ('READY','ACTIVE')` | `V1` | 진행 중 판별의 `EXISTS` 를 인덱스 한 번 조회로 |

`meeting_ended_at` 에는 지금 인덱스를 만들지 않는다. 창 질의가 이 컬럼으로 훑게 되면 그때
"누가 이 순서로 훑는다" 는 주석과 함께 붙인다.

## `V29` — `notes.meeting_ended_at`

`TIMESTAMP(6) WITH TIME ZONE`, **nullable**, 백필 없음.

```mermaid
flowchart TD
    A["notes.meeting_ended_at 추가"] --> B{"기존 행에 값을 넣나"}
    B -->|"백필한다"| C["세션의 마지막 ended_at 으로 추정"]
    C --> D["휴리스틱이라 백필한 값과<br/>원래 값을 구분할 수 없다"]
    D --> E["안 고른다"]
    B -->|"NULL 로 둔다"| F["NULL 의 뜻이 둘이 된다<br/>아직 안 끝났거나<br/>이 마이그레이션 이전에 끝났거나"]
    F --> G["그 뜻을 SQL 주석에 적는다"]
    G --> H["고른다"]
```

- **nullable 인 이유**: 기존 행에 종료 시각을 부여할 근거가 없다. `V11` 의
  `meeting_started_by_user_id` 가 같은 판단이었다
- **`CHECK` 를 `meeting_status = 'ENDED'` 와 묶지 않는다** — 기존 ENDED 행이 전부 위반한다
- **되돌리기**는 `ALTER TABLE notes DROP COLUMN meeting_ended_at;` 하나다. 새 열 하나뿐이라
  **기존 행의 값을 덮는 자리가 없다**
- **V 번호는 브랜치를 파기 직전에 `origin/dev` 최댓값 + 1 로 다시 확인한다.** 살아 있는
  워크트리가 여럿이면 같은 번호를 둘이 쓰게 되고, 나중에 병합하는 쪽이 Flyway 체크섬 충돌로
  기동에 실패한다

### 비대칭을 주석에 밝힌다

`notes` 에는 `meeting_started_at` 이 없다. 시작 시각은 `NoteQueryDaoImpl` 이 세션
`started_at` 의 최솟값으로 조립한다. 종료만 컬럼으로 두면 **시작은 파생, 종료는 저장**이라는
비대칭이 생긴다.

종료는 파생할 원천이 없어서 그렇게 간다 — 세션 종료가 회의 종료가 아니다. 세션은 재연결로
여러 번 끝나고 다시 열린다. 이 근거를 마이그레이션 주석에 남긴다.

## 엔티티

`Note.endMeetingBy` 안에서만 값을 세팅한다. public setter 를 노출하지 않고 `protected set`
으로 막는다. 영속 프로퍼티에 `final` 을 붙이지 않는다 — `allOpen` 이 `@Entity` 프로퍼티를
open 으로 바꿔야 한다.

## 검증에서 하지 않을 것

마이그레이션이 만든 컬럼이 마이그레이션에 적힌 그대로인지 되읽는 테스트를 쓰지 않는다.
마이그레이션을 고치면 그 테스트도 같이 고치게 되어 회귀를 못 잡는다.

여기서 지킬 것은 **컬럼의 존재가 아니라 조회의 의미**다 — 만료 READY 를 제외하는가, `PAUSED`
를 제외하는가, 다른 노트가 섞이지 않는가, 발화 0건 노트가 `0` 을 돌려주는가.
