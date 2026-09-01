# PRO-33 데이터 구조

갱신: 2026-08-28

이 문서는 server `dev`의 데이터 구조를 프로젝트 관점에서 설명한다. 컬럼·제약의 상세 정본은 server의 `V30`·`V31`·`V32`·`V37` 마이그레이션이다.

## 마이그레이션 순서

| 파일 | 역할 |
|---|---|
| `V30__note_meeting_ended_at.sql` | 노트에 회의 종료 시각을 기록해 최근 종료 discovery를 지원한다. |
| `V31__context_classification_store.sql` | 실행, 후보, revision, 근거, operation 계보, resolution, outbox를 만든다. |
| `V32__analysis_candidate_ledger.sql` | 종료 분석 요청 시점의 후보 원장과 결과 항목의 후보 출처를 동결한다. |
| `V37__context_candidate_delivery.sql` | outbox 격리 상태와 successful batch 전달 outbox를 추가한다. |

## 관계

```mermaid
erDiagram
    NOTES ||--o{ CONTEXT_CLASSIFICATION_RUNS : owns
    NOTES ||--o{ CONTEXT_CANDIDATES : owns
    CONTEXT_CLASSIFICATION_RUNS ||--o{ CONTEXT_OPERATION_EVENTS : records
    CONTEXT_CANDIDATES ||--o{ CONTEXT_CANDIDATE_REVISIONS : versions
    CONTEXT_OPERATION_EVENTS ||--o{ CONTEXT_OPERATION_REVISION_LINKS : links
    CONTEXT_CANDIDATE_REVISIONS ||--o{ CONTEXT_CANDIDATE_EVIDENCE : supports
    CONTEXT_CANDIDATE_REVISIONS ||--o{ CONTEXT_CANDIDATE_ANCHORS : contextualizes
    CONTEXT_OPERATION_EVENTS ||--o| CONTEXT_RESOLUTIONS : resolves
    CONTEXT_RESOLUTIONS ||--o{ CONTEXT_RESOLUTION_RESULTS : yields
    CONTEXT_OPERATION_EVENTS ||--o| CONTEXT_OUTBOX_EVENTS : publishes
    CONTEXT_CLASSIFICATION_RUNS ||--o| CONTEXT_CLASSIFICATION_BATCH_OUTBOX_EVENTS : publishes
    ANALYSIS_JOBS ||--o| ANALYSIS_REQUEST_CANDIDATE_LEDGERS : freezes
    MEETING_ITEMS ||--o{ MEETING_ITEM_SOURCE_CANDIDATES : cites
```

## 핵심 불변식

- 후보와 revision은 `OPEN/null`, `CLOSED/RETRACTED`, `QUESTION + CLOSED/RESOLVED`만 저장할 수 있다.
- revision 출처와 actor 조합은 AI·HUMAN·SYSTEM 세 경우로 제한한다. 현재 PRO-33 `dev` 경로는 AI revision만 생산한다.
- `REAFFIRM`은 operation event와 evidence를 남기지만 새 revision과 candidate-change outbox를 만들지 않는다.
- RESOLVE 결과 후보의 계보는 resolution과 result 연결을 통해 원 operation까지 추적한다.
- 후보 저장과 outbox 생성은 같은 apply 트랜잭션에서 끝난다.
- malformed outbox는 실패 코드와 시각만 남기고 payload 원문이나 전사 내용을 오류 컬럼에 복사하지 않는다.
- 노트 삭제 시 후보·근거·실행·두 outbox가 함께 삭제되도록 현재 `dev`의 FK는 cascade를 사용한다.

## `lastEvidenceSequence` 두 의미

공개 목록에서는 후보 전체에 지금까지 붙은 근거 중 가장 큰 sequence를 뜻한다. revision 이력에서는 그 revision이 만들어진 시점의 값을 뜻한다. 저장 구조와 조회 목적이 다르므로 같은 계산식으로 합치지 않는다.

## 정본 경계

이 문서의 ERD는 관계를 설명하는 요약이다. 실제 테이블·컬럼·index·FK 삭제 규칙은 server `dev` 마이그레이션을 따른다. 종료 분석 원장 연결은 V32, 실시간 전달 격리와 batch outbox는 V37이 소유한다.
