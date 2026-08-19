# 데이터 관계 변경 제안

갱신: 2026-08-19

## 다루는 데이터

server가 회의에 속한 `MeetingContext`와 그 변화 이력을 소유한다. 시작 스냅숏은 사용자가 회의 생성 시 확정한 브리핑을 고정하고, 잠정 사건은 끝난 전사의 기여와 기존 지식 관계 후보를 가진다. ai가 만든 표현은 파생 결과이고, 사람 정정은 따로 보존한다. 회의가 끝나면 성공·실패 범위를 포함한 인계 revision이 회의 후 분석으로 넘어간다.

## 관계

```mermaid
erDiagram
    MEETING ||--|| MEETING_CONTEXT : "하나의 맥락"
    MEETING_CONTEXT ||--o{ SNAPSHOT_ITEM : "시작 시점에 고정"
    MEETING_CONTEXT ||--o{ PROVISIONAL_EVENT : "사건 누적"
    MEETING_CONTEXT ||--o{ PROCESSING_GAP : "실패 범위"
    MEETING_CONTEXT ||--|| REVIEW_HANDOFF : "종료 인계 묶음"
    PROVISIONAL_EVENT ||--o{ EVENT_REVISION : "변화 이력"
    PROVISIONAL_EVENT ||--o{ EVENT_EVIDENCE : "근거 연결"
    TRANSCRIPT_SEGMENT ||--o{ EVENT_EVIDENCE : "여러 사건에 기여"
    EVENT_EVIDENCE ||--o{ EVIDENCE_CONTRIBUTION : "기여 의미"
    PROVISIONAL_EVENT ||--o{ RELATION_PROPOSAL : "관계 후보"
    SNAPSHOT_ITEM ||--o{ RELATION_PROPOSAL : "기존 맥락과 연결"
    EVENT_REVISION ||--o| HUMAN_CORRECTION : "사람 판단"
    REVIEW_HANDOFF ||--|{ HANDOFF_REVISION : "불변 revision"
    HANDOFF_REVISION ||--o{ HANDOFF_EVENT : "인계한 사건 버전"
    HANDOFF_REVISION ||--o{ HANDOFF_EVIDENCE : "인계한 근거·기여"
    HANDOFF_REVISION ||--o{ HANDOFF_CORRECTION : "인계한 사람 수정"
    HANDOFF_REVISION ||--o{ HANDOFF_GAP : "인계한 실패·처리 중 범위"
    PROVISIONAL_EVENT ||--o{ HANDOFF_EVENT : "사건별 스냅숏"
```

| 개념 | 역할 | 소유·수명 |
|---|---|---|
| `MeetingContext` | 회의 시작·진행·종료를 이음 | server가 소유하고 회의·노트 삭제 범위를 따름 |
| `SnapshotItem` | 사용자가 확정한 안건·보조 맥락·첨부 참조·선택 설정 | 사용자 추가·제거·수정·순서를 보존하며 자동 갱신하지 않음 |
| `ProvisionalEvent` | 안건·결정 후보·논의안·할 일·질문과 답·보고·인사이트 후보 | 회의 안에서만 잠정으로 유지 |
| `EventEvidence` | 사건과 끝난 전사의 다대다 연결 | 원 전사 식별자를 보존하고 자동 표현을 지워도 유지 |
| `EvidenceContribution` | 발화가 사건에 기여한 역할·순서·근거 묶음·원문 구간과 전사 버전 | 값은 그 값을 주장한 발화에서만 가져오며 ai 제안과 사람 판단의 출처를 구분 |
| `RelationProposal` | 사건과 안건·스냅숏 항목·기존 지식 사이의 잠정 관계 | 관계 종류·근거·버전·실패 범위를 보존하고 승인 관계로 승격하지 않음 |
| `EventRevision` | 사건을 열고·보완하고·정정한 순서 | ai 제안과 사람 변경의 작성 주체를 구분 |
| `HumanCorrection` | 사람이 고친 유형·내용·안건 관계 | 늦은 ai 결과로 덮지 않고 검토 인계까지 유지 |
| `ProcessingGap` | 처리하지 못한 입력 범위와 마지막 정상 지점 | 복구하거나 검토에 인계할 때까지 유지 |
| `ReviewHandoff` | 한 회의의 종료 인계를 묶는 논리 단위 | server가 하나만 소유하고 revision 순서를 관리 |
| `HandoffRevision` | 한 시점의 사건·근거·관계·수정·실패·처리 중 범위 | 한번 발행하면 바꾸지 않으며 회의 후 분석이 명시한 revision을 소비 |

## 불변식

| 불변식 | 강제하는 곳 | 위반 감지 |
|---|---|---|
| 회의당 `MeetingContext`는 하나다 | server | 중복 시작을 같은 맥락으로 수렴하는지 검증 |
| 근거 전사는 같은 회의에 속한다 | server | 다른 회의·권한 밖 식별자를 거부 |
| 한 전사는 여러 사건에, 한 사건은 여러 전사에 연결될 수 있다 | server | 중복 연결은 하나로 수렴하고 복수 연결은 보존 |
| 사건 값은 그 값을 주장한 발화와 기여 역할을 가리킨다 | server·ai | 동의 발화에서 앞선 제안의 값을 새로 만들어 내지 않는지 검증 |
| 관계 제안은 대상·종류·근거·작성 주체·버전을 가진다 | server·ai | 승인 관계로 저장되거나 근거 없는 관계가 생기면 실패 |
| 사람 정정은 작성 주체·시각·대상 버전을 가진다 | server | 늦은 ai 제안이 정정 필드를 바꾸려 하면 차이로 분리 |
| 종료 인계 revision은 사건별 현재 버전·근거·관계·수정과 `APPLIED`·`FAILED`·`PENDING` 범위를 함께 가진다 | server | 빈 성공과 부분 실패를 구분하는 통합 검증 |
| 인계는 승인된 프로젝트 기억을 변경하지 않는다 | server·최종 검토 | 인계 직후 현재 프로젝트 상태가 바뀌지 않았는지 확인 |

## 생성·변경·삭제

- server가 회의를 시작할 때 회의 생성 시 확정된 브리핑으로 맥락과 스냅숏을 만든다. 원 항목이 바뀌거나 자동 초본이 늦게 와도 사용자가 제거·수정·정렬한 결과를 조용히 교체하지 않는다.
- ai가 사건 제안과 근거 연결을 내면 server가 순서·중복·권한을 확인한 뒤 변화 이력으로 남긴다.
- 사람 정정은 기존 이력을 지우지 않고 새 변화로 남긴다. 자동 결과는 정정을 적용한 현재 표현을 과거로 되돌릴 수 없다.
- 종료 뒤 보완은 같은 `ReviewHandoff` 아래 새 `HandoffRevision`을 만들며 이전 revision을 수정하지 않는다.
- 노트나 회의를 삭제하면 맥락·사건·근거 연결·정정·인계본이 새 인출과 복구 표면에서 되살아나지 않게 한다. 참조한 프로젝트 항목이나 첨부 원본이 삭제되면 새 읽기·분석·인계에서 본문·표시 요약을 제거하되 시작 당시 스냅숏 자체를 다시 쓰지 않는다.

## 기존 데이터

기존 회의를 소급해 잠정 사건으로 자동 생성하지 않는다. 기존 회의 후 분석 결과는 그 시점의 계약을 따르며, 소급 이전이 필요하면 별도 migration 문서와 사용자 가치를 먼저 확정한다.
