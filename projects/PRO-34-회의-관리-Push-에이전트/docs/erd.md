# 데이터 관계 변경 제안

갱신: 2026-08-19

## 다루는 데이터

server가 노트의 현재 회의에 속한 `MeetingSupervision`과 공동 Viewer 투영을 소유한다. ai는 근거가 있는 사건 변화만 제안하고 Push Agent의 Viewer·Notifier 저장 상태를 소유하지 않는다. web은 revision이 붙은 Push를 적용하며 누락을 발견하면 REST 스냅숏을 다시 읽는다. Viewer 항목, Notifier 공유 설정, 강조 알림과 사용자별 닫기는 서로 다른 생애를 가진다.

교차 회의 검색용 전사 투영은 이 ERD의 소유 범위가 아니다. server DB는 전사 원본·권한·삭제의 정본을 유지하고, ai DB는 같은 RDS 인스턴스의 별도 논리 DB에 재생성 가능한 텍스트 스냅숏·검색 인덱스·임베딩을 둘 수 있다. 두 DB는 외래 키나 교차 DB 조인으로 묶지 않고, 노트·청크 식별자와 소스 revision으로만 연결한다. PRO-34는 이 검색 투영을 소유하지 않고, 권한 확인을 마친 근거 식별자만 소비한다.

## 관계

```mermaid
erDiagram
    NOTE ||--o| MEETING_SUPERVISION : "현재 회의 감독"
    MEETING_SUPERVISION ||--|{ PROJECTION_REVISION : "불변 revision"
    MEETING_SUPERVISION ||--o{ VIEWER_ITEM : "공동 항목"
    VIEWER_ITEM ||--|{ VIEWER_ITEM_REVISION : "변화 이력"
    VIEWER_ITEM ||--o{ ITEM_EVIDENCE : "허용된 근거"
    MEETING_SUPERVISION ||--|| NOTIFIER_SETTING : "공유 on/off"
    MEETING_SUPERVISION ||--o{ EMPHASIS_NOTIFICATION : "게이트 통과 강조"
    EMPHASIS_NOTIFICATION ||--o{ NOTIFICATION_RECEIPT : "사용자별 열람·닫기"
    EMPHASIS_NOTIFICATION ||--o{ DELIVERY_ATTEMPT : "전달 시도"
    MEETING_SUPERVISION ||--o{ PROCESSING_GAP : "실패 범위"

    MEETING_SUPERVISION {
        tsid id PK
        tsid note_id UK
        bigint current_revision
        enum status
    }
    PROJECTION_REVISION {
        tsid id PK
        tsid supervision_id FK
        bigint revision UK
        timestamp occurred_at
    }
    VIEWER_ITEM {
        tsid id PK
        tsid supervision_id FK
        enum kind
        bigint current_revision
        enum state
    }
    VIEWER_ITEM_REVISION {
        tsid id PK
        tsid viewer_item_id FK
        bigint revision
        enum change_type
        enum actor_type
    }
    ITEM_EVIDENCE {
        tsid id PK
        tsid viewer_item_id FK
        string source_type
        string source_id
        string source_revision
    }
    NOTIFIER_SETTING {
        tsid supervision_id PK
        boolean enabled
        bigint revision
        tsid changed_by
    }
    EMPHASIS_NOTIFICATION {
        tsid id PK
        tsid supervision_id FK
        string dedupe_key UK
        enum reason
        bigint raised_revision
    }
    NOTIFICATION_RECEIPT {
        tsid notification_id PK
        tsid user_id PK
        enum action
        timestamp acted_at
    }
    DELIVERY_ATTEMPT {
        tsid id PK
        tsid notification_id FK
        string connection_id
        enum result
    }
    PROCESSING_GAP {
        tsid id PK
        tsid supervision_id FK
        bigint from_revision
        bigint to_revision
        enum status
    }
```

이 ERD는 구현 테이블을 확정하지 않는다. 논리 엔티티와 불변식의 변경 제안이며, 물리 스키마는 server 구현 이슈에서 현재 모델과 대조한다.

## 개념과 소유권

| 개념 | 역할 | 소유·수명 |
|---|---|---|
| `MeetingSupervision` | 한 노트의 현재 회의에서 Viewer·Notifier revision을 묶는다 | server 소유. 회의 종료 뒤 후속 분석 인계가 끝날 때까지 읽을 수 있다 |
| `ProjectionRevision` | web이 순서 누락과 역전을 판정하는 단조 증가 revision | server만 발급하며 한번 발행하면 바꾸지 않는다 |
| `ViewerItem` | 안건·질문·답·결정 후보·할 일·이월·변화 후보의 현재 투영 | 잠정 상태이며 프로젝트 기억의 승인 지식이 아니다 |
| `ViewerItemRevision` | ai 제안과 사람 수정이 항목을 바꾼 이력 | 사람 수정과 자동 결과의 작성 주체를 분리한다 |
| `ItemEvidence` | Viewer 항목이 가리키는 전사·현재 기억·첨부 근거 | 현재 권한을 잃으면 새 투영과 Push에서 본문을 제거한다 |
| `NotifierSetting` | 회의 시작자가 바꾸는 회의 공용 Notifier on/off | Viewer·분석 상태와 분리하며 참가자 전원이 같은 값을 본다 |
| `EmphasisNotification` | 품질 게이트를 통과해 한 번 강조할 사건 | Viewer 항목을 참조하며 닫아도 항목과 근거는 남는다 |
| `NotificationReceipt` | 사용자가 강조를 열거나 닫은 처리 | 사용자별이다. 다른 참석자의 Viewer 상태나 승인 상태를 바꾸지 않는다 |
| `DeliveryAttempt` | 연결별 전달 성공·실패 관측 | 제품 본문을 저장하지 않고 전송 결과만 남긴다 |
| `ProcessingGap` | 적용하지 못했거나 순서가 비어 있는 revision 범위 | 스냅숏 복구 또는 회의 후 인계까지 유지한다 |

## 불변식

| 불변식 | 강제하는 곳 | 위반 감지 |
|---|---|---|
| 노트의 현재 회의에는 활성 `MeetingSupervision`이 최대 하나다 | server | 중복 시작이 같은 식별자와 revision으로 수렴하는지 검증 |
| revision은 감독 범위에서 1씩 증가하고 한번 발행한 revision은 바뀌지 않는다 | server | web이 `현재+1`이 아닌 Push를 받으면 적용하지 않고 스냅숏 재조회 |
| Viewer 항목은 같은 감독 범위의 근거만 가리킨다 | server | 다른 note·권한 밖 근거를 저장·직렬화하려 하면 거부 |
| 사람 수정 뒤 늦은 ai 결과는 현재 항목을 되돌리지 않는다 | server | 기준 revision 불일치를 새 후보 또는 충돌로 분리 |
| Notifier off는 강조 발행만 막고 Viewer·분석·revision 진행을 막지 않는다 | server | off 상태에서 Viewer revision이 계속 증가하는지 통합 검증 |
| 강조는 같은 감독 범위·이유·근거 집합의 `dedupeKey`당 하나다 | server | 재시도·재연결 뒤 중복 알림 수를 검증 |
| 알림 열람·닫기는 후보를 검토됨·승인됨으로 바꾸지 않는다 | server | receipt 저장 전후 Viewer와 프로젝트 기억 상태가 같은지 검증 |
| 권한 상실 뒤 새 Push·스냅숏·오류는 대상의 존재도 드러내지 않는다 | server | 탈퇴·권한 변경 E2E에서 404와 구독 해제를 검증 |

## 생성·변경·삭제

- server가 회의 시작을 확정할 때 감독 범위를 만들고 첫 projection revision을 발행한다. 사용자 안건과 브리핑이 비어 있어도 빈 Viewer는 정상이다.
- ai의 사건 제안과 사람의 안건 수정은 server가 권한·기준 revision·중복을 확인한 뒤 새 `ProjectionRevision`과 항목 이력으로 남긴다.
- 회의 시작자가 Notifier를 바꾸면 Viewer 내용과 별개 revision으로 공유 설정을 갱신한다. 같은 값을 다시 요청하면 새 의미 변화로 세지 않는다.
- 품질 게이트를 통과한 사건만 `EmphasisNotification`을 만든다. 이탈 알림은 만들지 않고, 충돌·종료 임박도 게이트가 미확인인 동안 발행하지 않는다.
- 사용자가 강조를 닫으면 개인 receipt만 바뀐다. 공용 Viewer 항목과 다른 참석자의 receipt는 그대로다.
- 회의 종료 뒤 새 실시간 강조를 만들지 않는다. 마지막 revision, 실패 범위와 미전달 항목을 회의 후 분석에 인계한다.
- 노트가 삭제되면 감독 투영·근거·알림·receipt가 새 조회와 재연결에서 다시 나타나지 않게 한다. 감사 보존 기간과 물리 삭제 방식은 미확인이다.

## 기존 데이터

기존 종료 회의를 소급해 Viewer·알림 이력으로 만들지 않는다. 진행 중 회의에 기능을 켤 때 첫 REST 스냅숏을 기준 revision으로 삼을지는 rollout 설계에서 결정한다. 물리 마이그레이션은 server의 현재 노트·회의 모델을 대조한 뒤 별도 문서가 필요할 때만 작성한다.
