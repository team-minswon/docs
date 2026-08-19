# PRO-34 ERD와 데이터 경계

갱신: 2026-08-19

## DB 경계

~~~mermaid
flowchart LR
    subgraph HEYMOA["heymoa DB · server"]
        subgraph P33["PRO-33 정본"]
            SOURCE["candidate·transition·evidence"]
            LEDGER["candidate change ledger<br/>meeting event sequence"]
            SOURCE --> LEDGER
        end
        subgraph P34["PRO-34 재구축 가능 projection"]
            CHECKPOINT["consumer checkpoint"]
            PROJ["viewer projection"]
            POLICY["notifier policy"]
            NOTICE["notification·receipt"]
            OUTBOX["durable outbound"]
            CHECKPOINT --> PROJ
            PROJ --> OUTBOX
            POLICY --> NOTICE --> OUTBOX
        end
    end
    LEDGER -. "snapshot cutoff 다음 sequence" .-> CHECKPOINT

    classDef p33 fill:#dbeafe,stroke:#2563eb,color:#172554,stroke-width:2px
    classDef p34 fill:#dcfce7,stroke:#16a34a,color:#14532d,stroke-width:2px
    class SOURCE,LEDGER p33
    class CHECKPOINT,PROJ,POLICY,NOTICE,OUTBOX p34
    style P33 fill:#eff6ff,stroke:#2563eb,stroke-width:2px
    style P34 fill:#f0fdf4,stroke:#16a34a,stroke-width:2px
~~~

PRO-34는 같은 heymoa DB 안에 있지만 PRO-33 후보 정본을 복제하지 않는다. projection row는 source aggregate ID와 revision만 가리키며 snapshot과 ordered event log에서 다시 만들 수 있다.

## 논리 ERD

~~~mermaid
erDiagram
    MEETING_SUPERVISION ||--|| CONSUMER_CHECKPOINT : resumes
    MEETING_SUPERVISION ||--o{ PROJECTION_REVISION : projects
    MEETING_SUPERVISION ||--o{ VIEWER_ITEM : contains
    MEETING_SUPERVISION ||--|| NOTIFIER_POLICY : controls
    MEETING_SUPERVISION ||--o{ USER_NOTIFICATION_FEED : allocates
    MEETING_SUPERVISION ||--o{ NOTIFICATION : raises
    NOTIFICATION ||--o{ NOTIFICATION_RECEIPT : handled_by
    MEETING_SUPERVISION ||--o{ OUTBOUND_EVENT : delivers
    OUTBOUND_EVENT ||--o{ DELIVERY_ATTEMPT : attempts

    MEETING_SUPERVISION {
        string id PK
        string meeting_id UK
        string status
        bigint projection_revision
        bigint shared_delivery_sequence
    }
    CONSUMER_CHECKPOINT {
        string supervision_id PK
        bigint last_event_sequence
        string last_publish_id
        timestamp applied_at
    }
    PROJECTION_REVISION {
        string id PK
        string supervision_id FK
        bigint projection_revision UK
        bigint source_event_sequence UK
        timestamp occurred_at
    }
    VIEWER_ITEM {
        string id PK
        string supervision_id FK
        string source_aggregate_id
        bigint source_aggregate_revision
        string display_kind
        string display_text
        string status
    }
    NOTIFIER_POLICY {
        string supervision_id PK
        boolean enabled
        bigint policy_revision
        string changed_by
    }
    USER_NOTIFICATION_FEED {
        string supervision_id PK
        string user_id PK
        bigint last_allocated_sequence
        timestamp updated_at
    }
    NOTIFICATION {
        string id PK
        string supervision_id FK
        string source_publish_id
        string source_aggregate_id
        bigint source_aggregate_revision
        bigint policy_revision
        string recipient_user_id
        string dedupe_key UK
        string status
    }
    NOTIFICATION_RECEIPT {
        string notification_id PK
        string user_id PK
        string action
        timestamp acted_at
    }
    OUTBOUND_EVENT {
        string id PK
        string supervision_id FK
        string feed_kind
        bigint delivery_sequence
        string event_type
        bigint required_projection_revision
        string recipient_user_id
        string status
    }
    DELIVERY_ATTEMPT {
        string id PK
        string outbound_event_id FK
        string channel
        string result
        timestamp attempted_at
    }
~~~

## 다섯 가지 순서 축

| 축 | 범위 | 용도 |
|---|---|---|
| meeting event sequence | 회의별 PRO-33 event log | gap 검출, snapshot cutoff 다음 재생, consumer checkpoint |
| projection revision | meeting supervision별 Viewer 상태 | source event를 적용한 표시 상태의 낙관적 동시성 |
| policy revision | meeting supervision별 공용 Notifier 설정 | on/off command 충돌 판정 |
| shared delivery sequence | meeting supervision별 web 전달 | 모든 참가자가 받는 Viewer·policy message 누락 검출 |
| user notification sequence | meeting·사용자별 전달 | 해당 사용자만 받는 notification 누락 검출 |

하나의 revision을 여러 용도로 재사용하지 않는다. notification은 자신이 의존하는 required projection revision과 policy revision을 함께 가진다. 사용자별 notification sequence가 공용 delivery feed에 빈 번호를 만들지 않는다.

`USER_NOTIFICATION_FEED` 행이 회의·사용자별 할당 high-water mark를 소유한다. notification outbox를 만들 때 counter 증가와 `(supervision_id, recipient_user_id, delivery_sequence)` 유일성을 같은 transaction에서 확정한다. 취소된 outbox도 삭제하지 않고 status를 남겨 번호 재사용과 cutoff 후퇴를 막는다.

## 원자성

PRO-33 event 한 건을 처리할 때 다음을 같은 DB transaction에서 처리한다.

1. meeting event sequence와 previous event sequence를 검사한다.
2. aggregate별 source revision을 비교해 projection을 적용하거나 no-op으로 판정한다.
3. projection revision을 갱신한다.
4. 현재 policy와 수신자 권한으로 notification을 평가하고 dedupe row를 만든다.
5. Viewer delta는 shared delivery로 만든다. notification은 해당 사용자 feed counter를 증가한 뒤 사용자별 delivery event로 만든다.
6. consumer checkpoint를 해당 meeting event sequence로 전진한다.

오래된 aggregate event가 no-op이어도 유효한 다음 meeting event sequence라면 checkpoint를 전진한다. transaction이 실패하면 어느 단계도 남지 않는다. WebSocket 전달은 commit 뒤 outbox에서 수행한다.

## 권한과 invalidation

- 구독 시점과 outbox 전달 시점에 현재 meeting 권한을 다시 확인한다.
- user-specific notification은 recipient user ID를 반드시 가진다.
- SOURCE_DELETED, ACCESS_REVOKED, MEETING_ENDED는 무시할 수 없는 invalidation이다.
- invalidation은 Viewer item과 notification 본문을 제거하고 대기 outbox를 취소한다.
- lifecycle hook은 SOURCE_DELETED·MEETING_ENDED에서 projection tombstone과 더 높은 `ProjectionInvalidated` shared delivery를 원자적으로 만든다. source 삭제는 해당 source 표시·알림·buffer를 정리하고, 회의 종료는 Push 전체를 정리한 뒤 구독을 종료한다.
- ACCESS_REVOKED는 해당 사용자의 구독을 즉시 종료하고 사용자 대상 outbox를 취소한다. 다른 사용자의 feed는 바꾸지 않는다.
- rebuild snapshot은 현재 권한·삭제 상태와 원자 cutoff를 포함하며 삭제된 본문을 다시 만들지 않는다.
- MEETING_ENDED는 live Push projection과 알림을 정리한다. 회의 후 기록은 PRO-33 승인 항목 정본에서 읽는다.

## policy command transaction

공용 on/off command는 policy revision 검사, idempotency key·payload hash 기록, policy 갱신, shared delivery sequence 할당과 NotifierPolicyChanged outbox 생성을 한 transaction에서 처리한다. 하나라도 실패하면 policy와 outbox를 모두 적용하지 않는다.

## 재처리

| 경계 | 중복 키 | 재처리 결과 |
|---|---|---|
| source event | meeting ID·meeting event sequence, publish ID | 같은 event를 두 번 적용하지 않음 |
| aggregate projection | aggregate ID·aggregate revision | 오래된 event는 no-op, event checkpoint는 전진 |
| notification | source publish ID·policy revision·recipient user ID | 같은 강조를 두 번 만들지 않음 |
| shared delivery | supervision ID·shared delivery sequence | Viewer·policy event를 commit 뒤 재전달 |
| user notification delivery | supervision ID·user ID·notification sequence | 대상 사용자 feed에서 commit 뒤 재전달. 취소 후도 번호를 재사용하지 않음 |
| receipt | notification ID·user ID·action | 같은 사용자 행동으로 수렴 |

delivery attempt는 재시도마다 남을 수 있지만 제품 notification과 outbound event는 하나다.
