# PRO-34 서비스 계약

갱신: 2026-08-19

## 계약 표

| 방향 | 계약 | PRO-34 책임 |
|---|---|---|
| PRO-33 → PRO-34 | CandidateChangePublished | meeting event sequence·previous event sequence·aggregate revision 검증 |
| PRO-34 → PRO-33 | context snapshot | 현재 권한 snapshot과 원자 cutoff event sequence 소비 |
| PRO-34 → web | shared delivery feed | meeting-scoped sequence로 Viewer·policy 전달 |
| PRO-34 → web | user notification feed | meeting·user-scoped sequence로 해당 사용자 알림 전달 |
| web → PRO-34 | projection snapshot | 전체 화면과 두 delivery feed cutoff 복구 |
| web → PRO-34 | notifier policy command | 권한·expected policy revision·멱등 검사 |
| web → PRO-34 | notification receipt command | 사용자별 열람·닫기 저장. 승인과 무관 |

PRO-33이 source event·snapshot·service delivery feed의 정본이다. PRO-34 AsyncAPI는 web delivery feed만 정의하며 PRO-33 입력 계약을 복제하지 않는다.

## source event log 재생

~~~mermaid
sequenceDiagram
    participant P33 as PRO-33
    participant Push as PRO-34
    participant DB as heymoa DB
    participant Outbox as outbound worker
    participant Web as web

    Push->>P33: 권한 확인 snapshot 요청
    P33-->>Push: snapshot·cutoff event sequence
    Push->>DB: projection·checkpoint 원자 commit
    loop cutoff 다음 source event
        P33-->>Push: meeting event sequence·previous event sequence·aggregate revision
        Push->>Push: gap·aggregate별 중복·권한 검사
        Push->>DB: projection·notification·outbox·checkpoint 원자 commit
        Outbox->>DB: 미전달 outbound 조회
        Outbox-->>Web: shared 또는 user-scoped sequence
    end
~~~

- 같은 meeting event sequence나 publish ID는 한 번만 적용한다.
- meeting event sequence는 회의 안에서 단조 증가하며 previous event sequence가 마지막 checkpoint와 같아야 한다.
- aggregate revision은 aggregate별로 비교한다. 오래된 aggregate event가 no-op이어도 유효한 다음 event sequence면 checkpoint는 전진한다.
- gap이면 이후 source event를 보류하고 원자 cutoff가 있는 snapshot으로 다시 수렴한다.
- projection, notification, outbound, checkpoint 가운데 하나라도 실패하면 transaction 전체를 적용하지 않는다.
- PRO-34 실패를 PRO-33 rollback이나 AI 재분석으로 전파하지 않는다.

## web delivery feed 수렴

~~~mermaid
sequenceDiagram
    participant Push as PRO-34 outbox
    participant Web as web

    Push-->>Web: shared 또는 user sequence N
    alt 해당 feed current = N-1
        Web->>Web: message type별 revision 검사 후 적용
    else 중복·역순
        Web->>Web: 무시
    else delivery gap
        Web->>Web: 두 feed 모두 일시 중지·후속 message buffer
        Web->>Push: projection snapshot
        Push-->>Web: 원자 items·policy·active notifications·feed별 cutoff
        Web->>Web: snapshot 교체·cutoff 이하 폐기·cutoff 초과 buffer 순서 재생
    end
~~~

- shared delivery sequence는 모든 참가자가 받는 Viewer·policy gap을 검출한다.
- user notification sequence는 해당 사용자 알림 gap만 검출한다. 다른 사용자의 알림은 빈 번호를 만들지 않는다.
- 사용자별 notification sequence는 notification·outbox와 같은 transaction에서 할당한다. 취소된 번호도 high-water mark에 남기고 재사용하지 않는다.
- snapshot의 user notification cutoff는 마지막 전달 번호가 아니라 현재 사용자에게 할당한 high-water mark다.
- 어느 feed에서든 gap이 나면 web은 두 feed를 모두 멈추고 후속 message를 buffer한다. 원자 snapshot을 적용한 뒤 feed별 cutoff 이하를 버리고 cutoff 초과분을 각 feed 순서로 재생한 뒤 둘 다 재개한다.
- projection revision과 policy revision은 각 상태의 동시성 기준이다.
- notification은 required projection revision보다 앞서 표시하지 않는다.
- outbox row는 commit 뒤 전달하며 실패하면 같은 delivery event를 재전달한다.
- 구독 address는 meeting-scoped이며 subscribe와 send 시점에 현재 권한을 검사한다.
- user-specific notification은 recipient user ID가 일치하는 connection에만 보낸다.
- `ProjectionInvalidated`는 shared delivery sequence를 사용한다. `SOURCE` tombstone revision은 source aggregate revision이다. web은 해당 aggregate의 tombstone 이하 Viewer·notification·buffer를 제거하고, 뒤늦은 `NotificationRaised` 역시 `sourceAggregateId`·`sourceAggregateRevision`으로 폐기한다. `MEETING` tombstone은 회의 Push 전체를 비운 뒤 구독을 종료하고, 그 meeting의 두 feed 후속 message를 모두 무시한다.

policy command는 idempotency key·payload hash 검사, policy revision 갱신, shared delivery sequence 할당과 outbox 생성을 한 transaction에서 처리한다. policy만 커밋하고 outbox를 잃는 상태를 허용하지 않는다.

## Notifier

- 허용 목록에 없는 source event는 Viewer만 갱신한다.
- severity hint는 입력이며 알림 명령이 아니다.
- policy enabled, 허용 type, current aggregate revision, 사용자 권한, dedupe를 모두 통과해야 notification을 만든다.
- 공용 off는 새 notification 생성만 막고 source 소비·projection·checkpoint를 멈추지 않는다.
- receipt는 사용자별 VIEWED 또는 DISMISSED다. notification, Viewer item, PRO-33 confirmation을 바꾸지 않는다.
- 이탈·충돌·종료 임박은 별도 품질 gate가 없으면 허용 목록에 넣지 않는다.

## invalidation과 호환성

| source event | 처리 |
|---|---|
| SOURCE_DELETED | lifecycle hook이 tombstone·더 높은 `ProjectionInvalidated(SOURCE)`를 commit하고 해당 source의 표시·알림·buffer·대기 outbox를 정리. meeting 구독은 유지 |
| ACCESS_REVOKED | lifecycle hook이 해당 사용자 구독을 즉시 종료하고 snapshot·대기 delivery를 차단. 다른 사용자 feed는 유지 |
| MEETING_ENDED | lifecycle hook이 전체 tombstone·더 높은 `ProjectionInvalidated(MEETING)`을 commit한 뒤 client가 Push 전체를 비우고 구독을 종료. 회의 후 기록은 PRO-33 정본에서 조회 |
| 알 수 없는 MAY_IGNORE | 격리 기록 뒤 checkpoint 전진. 표시 상태는 바꾸지 않음 |
| 알 수 없는 MUST_APPLY | 해당 회의 event 재생을 멈추고 snapshot·계약 갱신. 삭제·권한 hook은 별도로 즉시 적용 |

eventVersion을 지원하지 않으면 payload를 추측해 적용하지 않는다. 삭제와 권한 상실은 service feed consumer 하나에만 의존하지 않는다. lifecycle hook은 consumer가 멈춘 상태에서도 저장 투영과 이미 열린 client 표시를 즉시 무효화한다.
top-level meeting ID와 scope meeting ID가 다르면 event 전체를 거부하고 checkpoint를 전진하지 않는다.

## 재처리와 멱등성

| 경계 | 키 | 결과 |
|---|---|---|
| source event apply | meeting ID·meeting event sequence | projection transaction 한 번 |
| projection apply | aggregate ID·aggregate revision | 최신 aggregate만 현재값 |
| notification create | publish ID·policy revision·recipient | notification 한 건 |
| shared delivery | supervision ID·shared delivery sequence | Viewer·policy at-least-once 전달 |
| user notification delivery | supervision ID·user ID·notification sequence | 사용자별 delivery feed에 at-least-once 전달 |
| policy command | actor·idempotency key | 같은 policy revision 반환 |
| receipt command | notification ID·user ID·idempotency key | 같은 receipt 반환 |
| invalidation | source ID·source revision | 늦은 낮은 revision이 복구하지 못함 |

## 오류

| code | 뜻 | 처리 |
|---|---|---|
| STALE_POLICY | expected policy revision 불일치 | current policy revision 반환 |
| SOURCE_EVENT_GAP | source event sequence 누락 | source event 보류, snapshot 재동기화 |
| DELIVERY_GAP | shared 또는 user delivery sequence 누락 | projection snapshot의 해당 cutoff 재조회 |
| SOURCE_DELETED | source 삭제 중·완료 | item·notification·delivery 제거 |
| ACCESS_REVOKED | 현재 권한 없음 | 구독 종료, 새 snapshot·본문 차단 |
| POLICY_FORBIDDEN | 설정 변경 권한 없음 | 공용 상태 변경 없음 |
| DELIVERY_FAILED | web 전달 실패 | outbox 유지, 재연결 뒤 재전달 |
| UNSUPPORTED_REQUIRED_EVENT | 알 수 없는 MUST_APPLY | meeting event replay 격리, lifecycle hook 유지 |

## 혼합 버전

1. source envelope의 eventVersion과 compatibility를 먼저 배포한다.
2. PRO-34 projection·checkpoint·outbox schema를 배포한다.
3. web이 delivery sequence gap을 snapshot으로 복구하게 한다.
4. PRO-33 source event log 재생과 Viewer delta를 연다.
5. 실제 품질 gate가 있는 Notifier type만 별도로 연다.

되돌릴 때는 notification 발행을 먼저 닫고 Viewer delivery를 멈춘다. PRO-33 저장·발행 원장과 PRO-34 checkpoint는 삭제하지 않는다.
