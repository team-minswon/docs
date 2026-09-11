# APP-563 저장 모델 변경 범위

검토용 그림이다. 칼럼 이름과 타입은 서버 마이그레이션(`V46`)이 정본이고 여기서는 개체와 관계의 뜻만 보인다.
설계 근거는 [spec](../spec.md) 「저장 모델」에 있다.

## 없어지는 것

`approved_knowledge_items` · `approved_knowledge_item_revisions` · `approved_knowledge_evidence` ·
`approved_knowledge_item_evidence` · `approved_knowledge_relation_evidence` · `approved_knowledge_item_revision_evidence` ·
`meeting_approval_items`. 명제 내용은 동결 검토 항목에만 살고, 근거는 발화 id 참조만 한다.

## 바뀐 뒤

```mermaid
erDiagram
    PROJECT ||--o{ NOTE : ""
    PROJECT ||--o{ TASK : "할 일"
    PROJECT ||--o{ KNOWLEDGE_RELATION : ""
    NOTE ||--o{ NOTE_AGENDA : "사전 안건 · 종료 뒤 동결"
    NOTE ||--o| MEETING_REVIEW : ""
    NOTE ||--o| MEETING_APPROVAL : "확정 기록 · note RESTRICT"
    MEETING_REVIEW ||--o{ MEETING_REVIEW_ITEM : "편입 뒤 할 일이 아닌 포함 항목 = 지식 노드"
    MEETING_REVIEW_ITEM ||--o{ MEETING_REVIEW_ITEM_REVISION : "확정 전 수정 이력(분석·사람)"
    MEETING_REVIEW_ITEM ||--o{ MEETING_REVIEW_ITEM_CITATION : "근거 발화"
    MEETING_APPROVAL ||--o{ MEETING_APPROVAL_ASSIGNEE : "확정 때 할 일 담당 풀이"
    TASK ||--o{ TASK_REVISION : "변경마다 판 · 출처(사람·편입)"
    MEETING_REVIEW_ITEM |o--o{ TASK : "회의에서 온 할 일의 출처"
    MEETING_APPROVAL |o--o{ KNOWLEDGE_RELATION : "편입한 확정"
    KNOWLEDGE_RELATION }o--o{ TRANSCRIPT_SEGMENT : "근거 발화"

    PROJECT {
        long approval_version "편입·사람의 할 일 변경마다 +1"
    }
    MEETING_APPROVAL {
        long review_revision
        timestamp integrated_at "편입 완료"
        long approval_version "편입 때 채움"
    }
    MEETING_REVIEW_ITEM {
        string kind "바뀌지 않음"
        timestamp ended_at "현재성 종료"
        string ended_by_approval_id
        string assignee "할 일만"
        date due "할 일만"
    }
    TASK {
        long revision
        string status "OPEN·COMPLETED·CANCELLED"
        string assignee "사람·회의 라벨·없음"
        date due
    }
    KNOWLEDGE_RELATION {
        string source_kind "노드·할 일·사전 안건"
        string source_id
        string target_kind
        string target_id
        string kind "AI 소유 어휘"
        timestamp ended_at
        string ended_by_approval_id
    }
```

## 불변식

- 지식 노드 = 편입 완료된 확정 기록을 가진 동결 검토본의 포함 항목 중 `ACTION_ITEM` 이 아닌 것. 현재 = `ended_at` 없음.
- 동결 검토 항목에서 바뀔 수 있는 것은 종료 두 칼럼뿐이다.
- 관계 끝점은 종류와 id 이고, 한 표에 여러 대상 FK 를 걸 수 없어 끝점 존재·프로젝트 소속은 도메인이 편입 트랜잭션에서 검증한다.
- 할 일의 현재 행과 최신 판 이력 행은 같은 트랜잭션에서 쓴다. 할 일은 지우지 않는다.
- 확정된 노트는 `MEETING_APPROVAL` 의 note FK(`RESTRICT`)와 삭제 가드가 지킨다.
