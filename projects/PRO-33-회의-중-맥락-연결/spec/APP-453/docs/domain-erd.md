# APP-453 이 추가하는 도메인

갱신: 2026-08-28

heymoa-server 의 새 도메인 `com.heymoa.contextclassification` 이 추가하는 엔티티와 관계다.
이번 변경 범위만 그린다. `transcript_segments` 와 `notes` 는 이미 있는 것이고, 참조를 보이려고
넣었다.

```mermaid
erDiagram
    NOTES ||--o{ CONTEXT_CANDIDATES : "회의 하나가 후보 여럿"
    NOTES ||--o{ CONTEXT_CLASSIFICATION_RUNS : "회의 하나가 분석 실행 여럿"
    NOTES ||--o{ CONTEXT_OUTBOX_EVENTS : ""

    CONTEXT_CANDIDATES ||--o{ CONTEXT_CANDIDATE_REVISIONS : "의미 변경마다 하나"
    CONTEXT_CANDIDATE_REVISIONS ||--o{ CONTEXT_CANDIDATE_EVIDENCE : "내용의 근거"
    CONTEXT_CANDIDATE_REVISIONS ||--o{ CONTEXT_CANDIDATE_ANCHORS : "해석에 쓴 이전 문맥"
    TRANSCRIPT_SEGMENTS ||--o{ CONTEXT_CANDIDATE_EVIDENCE : "근거 앵커"
    TRANSCRIPT_SEGMENTS ||--o{ CONTEXT_CANDIDATE_ANCHORS : "문맥 앵커"

    CONTEXT_CLASSIFICATION_RUNS ||--o{ CONTEXT_CANDIDATE_REVISIONS : "이 실행이 만들었다"
    CONTEXT_CLASSIFICATION_RUNS ||--o{ CONTEXT_OPERATION_EVENTS : "출력마다 operation 하나"
    CONTEXT_OPERATION_EVENTS ||--o{ CONTEXT_CANDIDATE_REVISIONS : "의미 revision"
    CONTEXT_OPERATION_EVENTS ||--o{ CONTEXT_CANDIDATE_EVIDENCE : "REAFFIRM 포함 근거 계보"
    CONTEXT_OPERATION_EVENTS ||--o{ CONTEXT_CANDIDATE_ANCHORS : "문맥 계보"
    CONTEXT_OPERATION_EVENTS ||--o| CONTEXT_RESOLUTIONS : "질문 해결"
    CONTEXT_OPERATION_EVENTS ||--o| CONTEXT_OUTBOX_EVENTS : "REAFFIRM 제외 의미 변화"
    CONTEXT_CLASSIFICATION_RUNS ||--o{ CONTEXT_RUN_DROPS : "버린 출력의 감사 기록"
    CONTEXT_CLASSIFICATION_RUNS ||--o{ CONTEXT_RESOLUTIONS : ""
    CONTEXT_CLASSIFICATION_RUNS ||--o{ CONTEXT_OUTBOX_EVENTS : "커밋된 의미 변화만"

    CONTEXT_CANDIDATES ||--o{ CONTEXT_RESOLUTIONS : "닫힌 질문 후보"
    CONTEXT_RESOLUTIONS ||--o{ CONTEXT_RESOLUTION_RESULTS : "1~N 개의 결과 후보"
    CONTEXT_CANDIDATES ||--o{ CONTEXT_RESOLUTION_RESULTS : "결과 후보"

    NOTES {
        string id PK "TSID"
        string meeting_status
    }
    TRANSCRIPT_SEGMENTS {
        string id PK "TSID"
        string note_id FK
        long sequence "note 범위 · UNIQUE(note_id, sequence)"
    }
    CONTEXT_CANDIDATES {
        string id PK "TSID · server 발급"
        string note_id FK
        string kind "DECISION · TODO · QUESTION 등"
        string status "OPEN · CLOSED"
        string close_reason "nullable · RETRACTED · RESOLVED"
        long current_revision_no "expectedTargetRevision 의 비교 단위"
        long created_sequence
        long last_evidence_sequence "REAFFIRM 으로도 전진한다"
        int ai_semantic_revision_count "REAFFIRM 은 올리지 않는다"
    }
    CONTEXT_CANDIDATE_REVISIONS {
        string id PK "TSID"
        string candidate_id FK
        long revision_no
        string content "정규화된 내용"
        string run_id FK
        int output_ordinal FK
    }
    CONTEXT_CANDIDATE_EVIDENCE {
        string id PK "TSID"
        string candidate_revision_id FK,UK "근거는 후보가 아니라 이 revision 에 붙는다"
        string segment_id FK,UK "batch 안의 확정 전사"
        string evidence_role UK "SUPPORTS 등"
        string run_id FK "어느 실행이 붙였나"
        int output_ordinal FK "run 안의 어느 operation output인가"
    }
    CONTEXT_CANDIDATE_ANCHORS {
        string id PK "TSID"
        string candidate_revision_id FK
        string segment_id FK "이전 문맥 구간 · evidence 가 아니고 last_evidence_sequence 계산에서 뺀다"
        string run_id FK "어느 실행이 붙였나"
        int output_ordinal FK "run 안의 어느 operation output인가"
    }
    CONTEXT_RESOLUTIONS {
        string id PK "TSID"
        string run_id FK
        int output_ordinal FK
        string question_candidate_id FK
        long closed_question_revision_no
    }
    CONTEXT_RESOLUTION_RESULTS {
        string resolution_id FK
        int result_ordinal
        string result_candidate_id FK
        long created_revision_no
    }
    CONTEXT_CLASSIFICATION_RUNS {
        string id PK "TSID"
        string run_key "UNIQUE · 전역 · heymoa-ai 발급 멱등키 · TSID 아님"
        string note_id FK "run_key 재사용을 계약 오류로 드러내는 값"
        string payload_hash "exact compare · 불일치는 fail-closed"
        string snapshot_key
        string status "IN_PROGRESS · APPLIED · PARTIAL_RECORDED · REJECTED_*"
        int drop_count
        string flags
    }
    CONTEXT_OPERATION_EVENTS {
        string run_id PK,FK
        int output_ordinal PK
        string operation "CREATE · AMEND · CORRECT · RETRACT · RESOLVE · REAFFIRM"
    }
    CONTEXT_RUN_DROPS {
        string run_id FK
        int output_ordinal
        string reason "CLOSED_TARGET 등"
    }
    CONTEXT_OUTBOX_EVENTS {
        string id PK "TSID · 소비자의 멱등 키"
        string note_id FK
        string run_id FK
        int output_ordinal FK
        string type
        string payload
        datetime occurred_at
        datetime published_at "nullable · 스케줄러가 채운다"
    }
```

## 이 그림에서 읽어야 할 것

**세 종류의 앵커가 다르다.** `CONTEXT_CANDIDATE_EVIDENCE` 는 그 revision 의 내용을 근거 짓는
batch 전사이고, `CONTEXT_CANDIDATE_ANCHORS` 는 대명사와 생략을 푸는 데 쓴 이전 문맥이다.
후자는 근거가 아니므로 `last_evidence_sequence` 계산에서 뺀다.

**evidence 의 unique 가 revision 단위다.** 후보 단위로 잡으면, 후보를 고쳐 새 revision 이 된
뒤 같은 segment 가 그 revision 도 근거 지을 때 provenance 를 남길 수 없다.

**`current_revision_no` 는 낙관적 동시성의 비교 단위다.** heymoa-ai 가 보내는
`expectedTargetRevision` 이 이 값과 대조된다. 그래서 의미가 바뀌지 않는 REAFFIRM 은 이 값을
올리지 않는다.

**`run_key` 는 리소스 식별자가 아니다.** heymoa-ai 가 발급하고 server 는 파싱하지 않는
멱등키라서 TSID 규칙의 예외다. `note_id` 를 함께 들고 있는 이유는 같은 키를 다른 회의에
재사용한 것을 계약 오류로 드러내기 위해서다.

**`CONTEXT_OUTBOX_EVENTS.id` 가 소비자의 멱등 키다.** 행은 apply 트랜잭션 안에서 만들어지고
불변이며, 발행은 별도 스케줄러가 `published_at` 을 채우는 것으로 끝난다.

## 제약과 인덱스

계약을 지키는 것이 코드가 아니라 DB 제약인 자리를 모았다. 여기 있는 것은 애플리케이션이
실수해도 막힌다.

| 테이블 | 제약·인덱스 | 무엇을 막나 |
|---|---|---|
| `context_classification_runs` | `UNIQUE (run_key)` | 같은 실행이 두 번 적용되는 것. tx1 의 `ON CONFLICT DO NOTHING` 이 이 제약을 탄다 |
| `context_classification_runs` | `note_id` 를 함께 저장하고 apply 진입에서 exact compare | 같은 runKey 를 다른 회의에 재사용하는 것. `CONTEXT_RUN_KEY_NOTE_MISMATCH` 로 드러난다 |
| `context_classification_runs` | `payload_hash` exact compare | 같은 runKey 에 의미가 다른 payload 가 통과하는 것. `CONTEXT_RUN_KEY_PAYLOAD_MISMATCH` |
| `context_classification_runs` | `INDEX (note_id, created_at)` | 회의별 실행 이력 조회 |
| `context_candidate_evidence` | `UNIQUE (candidate_revision_id, segment_id, evidence_role)` | 같은 근거가 같은 revision 에 두 번 붙는 것. REAFFIRM 의 중복 흡수가 이 제약이다 |
| `context_candidate_revisions` | `UNIQUE (candidate_id, revision_no)` | revision 번호가 겹치는 것 |
| `context_candidates` | `INDEX (note_id, status)` | 열린 후보 head 조회. snapshot 이 매번 탄다 |
| `context_outbox_events` | `INDEX (published_at, occurred_at)` where `published_at IS NULL` | 미발행 행을 순서대로 긁는 스케줄러 조회 |
| `context_resolution_results` | `UNIQUE (resolution_id, result_ordinal)` | 결과 순서가 겹치는 것 |

`candidate_revision_id` 로 unique 를 잡는 이유를 다시 적는다. 후보 전역으로 잡으면 revision 1 을
고쳐 revision 2 가 된 뒤 같은 segment 가 revision 2 도 근거 지을 때 그 provenance 를 남길 수
없다. 근거는 후보가 아니라 **그 revision 의 내용**에 붙는다.

## 어느 트랜잭션이 어느 테이블을 쓰나

```mermaid
flowchart LR
    subgraph TX1["tx1 · 짧게 · Note 락 없음"]
        R1["context_classification_runs<br/>INSERT IN_PROGRESS"]
    end

    subgraph APPLY["apply tx · Note 행 → runKey 행"]
        C["context_candidates"]
        RV["context_candidate_revisions"]
        E["context_candidate_evidence"]
        A["context_candidate_anchors"]
        RS["context_resolutions"]
        RR["context_resolution_results"]
        D["context_run_drops"]
        R2["context_classification_runs<br/>UPDATE terminal"]
        O["context_outbox_events<br/>INSERT"]
    end

    subgraph SCHED["relay 스케줄러 · 별도 트랜잭션"]
        O2["context_outbox_events<br/>UPDATE published_at"]
    end

    TX1 --> APPLY --> SCHED
```

apply 안의 아홉 개는 **한 트랜잭션**이다. 거절되면 그 전부가 0건이고 `context_classification_runs`
의 terminal 전환만 남는다. relay 는 커밋된 뒤에 돌아서 `published_at` 만 채운다.

## 마이그레이션 주의

- 새 테이블만 추가한다. 기존 행의 값을 `UPDATE` 로 덮는 것이 없어서 원본을 남길 자리를
  따로 정하지 않는다.
- V 번호는 브랜치를 파기 **직전에** `origin/dev` 의 최댓값 + 1 로 정한다. 살아 있는
  워크트리가 여럿이면 같은 번호를 둘이 쓰게 되고, 나중에 병합하는 쪽이 Flyway 체크섬
  충돌로 기동에 실패한다.
- 식별자 컬럼은 전부 `VARCHAR(13)` 이다. `run_key` 만 예외로 `VARCHAR(64)` 다 — TSID 가
  아니라 heymoa-ai 가 발급하는 멱등키다.
- 마이그레이션이 만든 테이블·인덱스가 마이그레이션에 적힌 그대로인지 되읽는 테스트를
  쓰지 않는다. 마이그레이션을 고치면 그 테스트도 같이 고치게 되어 회귀를 못 잡는다.
  검증할 것은 제약이 **실제로 막는가**다 — 중복 runKey, 다른 note 의 runKey, 같은
  revision 에 같은 근거를 넣어 보는 쪽이다.
