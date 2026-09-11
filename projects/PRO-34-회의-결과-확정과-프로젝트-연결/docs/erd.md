# 데이터 관계 변경 제안

## 다루는 데이터

heymoa-server 의 `heymoa` DB 가 원본 명제, 검토 항목과 사람 수정, 담당·기한, 충돌 판정, 승인 지식(항목·관계)의 이력을 정본으로 갖는다.
heymoa-ai DB 는 분석 실행 보관과 파생 데이터(승인 지식 색인, 커뮤니티)를 갖고, 파생 데이터는 `heymoa` DB 원본에서 언제든 다시 만든다.
이 프로젝트에서 모든 행은 저장 시각만 갖고, 현실의 유효 구간은 두지 않는다. 아래 이름 가운데 기존 테이블은 서버 `pro-34`
스키마의 이름이고, 나머지는 제안이며 spec 에서 확정한다.

## 관계

```mermaid
erDiagram
    PROPOSAL ||--o| MEETING_REVIEW_ITEM : "원본"
    MEETING_REVIEW_ITEM ||--o{ REVIEW_ITEM_REVISION : "사람 수정"
    MEETING_REVIEW_ITEM ||--o{ CONFLICT_FINDING : "충돌 판정"
    APPROVED_KNOWLEDGE_ITEM ||--o{ CONFLICT_FINDING : "충돌 대상"
    APPROVED_KNOWLEDGE_ITEM ||--|{ APPROVED_KNOWLEDGE_ITEM_REVISION : "항목 이력"
    APPROVED_KNOWLEDGE_ITEM ||--o{ APPROVED_KNOWLEDGE_RELATION : "끝점"
    APPROVED_KNOWLEDGE_RELATION ||--|{ APPROVED_KNOWLEDGE_RELATION_REVISION : "관계 이력"
    APPROVED_KNOWLEDGE_ITEM ||--o{ AI_KNOWLEDGE_INDEX : "파생 (heymoa-ai DB)"
    APPROVED_KNOWLEDGE_RELATION }o--o{ AI_COMMUNITY : "파생 (heymoa-ai DB)"
    MEETING_REVIEW_ITEM {
        string id PK
        string proposal_id FK
        string assignee_state "확정 · 미정"
        string assignee_speaker_ref "화자 참조"
        string assignee_text "이름 원문"
        string due_state "확정 · 미정"
        date due_date "연월일"
        json candidates "미정일 때 후보"
    }
    REVIEW_ITEM_REVISION {
        string item_id FK
        bigint revision
        timestamp created_at
    }
    CONFLICT_FINDING {
        string review_item_id FK
        string approved_item_id FK
        bigint approved_revision
        string reason
    }
    APPROVED_KNOWLEDGE_RELATION_REVISION {
        string relation_id FK
        bigint revision
        boolean current
        timestamp created_at
    }
```

`APPROVED_KNOWLEDGE_RELATION_REVISION`, `REVIEW_ITEM_REVISION`, `CONFLICT_FINDING`, 담당·기한 칼럼, heymoa-ai DB 의 두 파생 테이블이 새로 생긴다.
지금 `approved_knowledge_relations` 는 `current` 플래그로 덮어쓰고, 항목만 `approved_knowledge_item_revisions` 로 이력을 쌓는다.

## 불변식

| 불변식 | 강제하는 곳 | 위반 감지 |
|---|---|---|
| 사람 수정은 원본 명제와 AI 결과 행을 바꾸지 않는다 | 애플리케이션 (heymoa-server) | 수정 전후 원본 행을 대조하는 테스트 |
| 승인 지식 항목·관계는 덮어쓰지 않고 revision 행을 더하며, 현재 행은 하나다 | DB 제약 (항목·관계별 현재 행 유일) | 현재 행이 둘 이상인 항목·관계 질의 |
| 모든 이력 행은 저장 시각을 갖고, 유효 구간 칼럼은 두지 않는다 | 스키마 | 스키마 검토 |
| 담당자는 화자 참조·이름 원문·미정 중 하나이고, 화자 참조는 그 노트의 화자다 | 애플리케이션 (결과 콜백 검증) | 다른 노트 화자를 가리키는 결과를 거절하는 테스트 |
| 기한은 연월일 또는 미정이다 | DB 제약 | 형식 위반 행 질의 |
| 충돌 판정은 존재하는 승인 항목의 revision 을 가리킨다 | 애플리케이션 | 없는 revision 을 가리키는 결과를 거절하는 테스트 |
| heymoa-ai DB 파생 데이터는 `heymoa` DB 원본에서 다시 만들 수 있고, heymoa-ai 는 `heymoa` DB 에 쓰지 않는다 | heymoa-ai | 색인을 비우고 다시 만든 결과와 대조 |
| 삭제되거나 권한이 회수된 항목은 파생 데이터와 조회에서 사라진다 | heymoa-ai (반영 신호 처리) | 삭제 뒤 색인·커뮤니티 조회 |

## 생성·변경·삭제

| 데이터 | 만드는 쪽 | 바꾸는 쪽 | 지우는 쪽 |
|---|---|---|---|
| 원본 명제 | 실시간 lane (기존) | 실시간 lane (기존) | 기존 삭제 규칙 |
| 검토 항목·담당·기한·충돌 판정 | heymoa-server (회의 분석 콜백) | 사람 수정은 revision 을 더한다 | 노트 삭제를 따른다 |
| 승인 지식 항목·관계 revision | heymoa-server (확정 뒤 재점검·연결 결과) | 새 revision 만 더한다 | 범위를 확정할 수 있는 권한의 삭제 규칙 |
| 승인 지식 색인 | heymoa-ai (반영 신호) | heymoa-ai (반영 신호) | heymoa-ai (삭제·권한 회수 신호) |
| 커뮤니티 | heymoa-ai (플래그 켠 프로젝트의 확정마다) | 다시 계산한다 | 플래그를 끄면 계산·조회하지 않는다. 지울지는 `미확인` |

## 기존 데이터

관계 revision 과 사람 수정 revision 은 서버 `pro-34` 스키마가 운영에 나가기 전이라 옮길 행이 없다. 운영에 쌓인 구형 분석 결과는 지우지 않고
지난 노트에서 읽기 전용으로 남긴다 — [`migration.md`](migration.md).
