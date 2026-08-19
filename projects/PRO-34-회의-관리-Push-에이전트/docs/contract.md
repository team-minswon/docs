# 계약 변경 제안

갱신: 2026-08-19

- 관련 정본: `contracts/specs/asyncapi-web-server.yml`, `contracts/specs/openapi3-server.yml`
- 구현 원본: `heymoa-server/asyncapi.yml`, server Controller·DTO·DocsTest
- 발행자: ai, server
- 소비자: server, web, 회의 후 분석

[`asyncapi.yml`](asyncapi.yml)과 [`openapi3.yml`](openapi3.yml)은 이 프로젝트가 제안하는 기계 판독 초안이다. 현재 구현을 증명하지 않으며, 구현 합의 뒤 각 정본의 생성·미러 절차로 옮긴다.

## 바뀌는 약속

| 방향 | 경로·이벤트 | 변경 | 호환성 |
|---|---|---|---|
| web → server | `GET /v1/notes/{noteId}/meeting-supervision` | 공동 Viewer, Notifier 설정, 활성 강조와 마지막 revision의 전체 스냅숏 조회 | 신규 경로라 기존 web과 호환 |
| web → server | `PUT /v1/notes/{noteId}/meeting-supervision/notifier` | 회의 시작자가 공용 on/off를 `expectedRevision`과 함께 변경 | 신규 경로. 시작자가 아닌 사용자는 변경 불가 |
| web → server | `PUT /v1/notes/{noteId}/meeting-supervision/notifications/{notificationId}/receipt` | 현재 사용자의 `VIEWED`·`DISMISSED` 처리를 멱등 저장 | 신규 경로. 공용 상태와 분리 |
| server → web | `meeting.supervision.viewer.updated` | revision이 붙은 항목 upsert·remove와 처리 실패 범위를 기존 노트 토픽으로 Push | 기존 소비자는 새 `type`을 무시할 수 있어 호환 |
| server → web | `meeting.supervision.notifier.changed` | 공용 Notifier 설정 변화 Push | 기존 소비자와 호환 |
| server → web | `meeting.supervision.notification.raised` | 게이트를 통과한 강조 한 건과 근거 참조 Push | 발행 게이트가 닫힌 동안 이벤트 없음 |
| ai → server | 사건 변화 제안 | PRO-33 사건·근거 계약을 소비하며 Push 표시 여부를 직접 결정하지 않음 | PRO-33 계약 확정 필요 |
| server → 회의 후 분석 | 종료 인계 | 마지막 revision, Viewer 항목, 사람 수정, 강조·실패 범위를 전달 | 기존 분석 입력의 확장 방식 미확인 |

## AsyncAPI 경계

- 새 Push는 기존 STOMP `/topic/notes/{noteId}`에 추가한다. 별도 브로커·소켓·토픽을 만들지 않는다.
- payload 공통 필드는 `type`, `eventId`, `noteId`, `supervisionId`, `revision`, `occurredAt`이다.
- `revision`은 한 `supervisionId` 안에서 단조 증가한다. web은 현재 revision보다 작거나 같은 이벤트를 무시하고, 정확히 다음 revision만 적용한다.
- revision이 하나라도 비면 이후 delta를 적용하지 않고 REST 전체 스냅숏을 읽는다. 스냅숏의 `revision`을 새 기준으로 삼은 뒤 Push를 다시 적용한다.
- `viewer.updated`는 전체 스냅숏이 아니라 `upserts`와 `removedItemIds` delta다. 두 목록이 모두 비어 있으면 발행하지 않는다.
- `notification.raised`의 `dedupeKey`는 server 내부 중복 방지 키다. web이 생성하거나 의미를 해석하지 않는다.
- `AGENDA_DRIFT`는 이벤트 이유 값에 없다. 실시간 이탈과 안건 전환을 구분할 근거가 확보되기 전에는 계약에 추가하지 않는다.

## OpenAPI 경계

- 세 경로 모두 `access_token` HttpOnly cookie를 사용하고 성공·실패는 기존 `AppResponse` 봉투를 따른다.
- 접근할 수 없는 노트·알림은 존재를 숨기기 위해 `404 NOTE_NOT_FOUND`로 수렴한다.
- 스냅숏 조회는 현재 회의가 없을 때 `200`과 `data: null`을 반환한다. 회의가 없다는 사실은 오류가 아니다.
- Notifier 변경은 회의 시작자만 할 수 있다. 다른 참석자는 `403 MEETING_STARTER_REQUIRED`, 종료된 회의는 `409 MEETING_NOT_ACTIVE`다.
- `expectedRevision`이 현재와 다르면 `409 SUPERVISION_REVISION_CONFLICT`와 현재 revision을 반환한다. web은 스냅숏을 다시 읽고 사용자의 명시 행동만 재시도한다.
- receipt PUT은 `(notificationId, currentUserId)` 기준 멱등이다. 같은 action 반복은 같은 결과를 돌려주고 다른 사용자의 receipt를 바꾸지 않는다.

## 정상·실패 순서

```mermaid
sequenceDiagram
    participant AI as ai
    participant Server as server
    participant Topic as note STOMP topic
    participant Web as web
    participant Post as 회의 후 분석

    Web->>Server: GET supervision snapshot
    Server-->>Web: revision=20, items, notifier, notifications
    AI->>Server: 근거가 있는 사건 변화 제안
    Server->>Server: 권한·기준 revision·사람 수정·중복 확인
    alt 적용 성공
        Server->>Server: revision=21 불변 기록
        Server-->>Topic: viewer.updated(revision=21)
        Topic-->>Web: delta
        Web->>Web: 현재 revision=20일 때만 적용
    else 분석 또는 저장 실패
        Server->>Server: ProcessingGap 보존
        Server-->>Topic: viewer.updated(gap, revision=21)
    end
    alt web이 revision=23을 먼저 받음
        Web->>Server: GET supervision snapshot
        Server-->>Web: 최신 전체 snapshot(revision=23)
    end
    Web->>Server: PUT notifier(expectedRevision=23, enabled=false)
    Server-->>Topic: notifier.changed(revision=24)
    Note over Server,Topic: Viewer 갱신은 계속하고 강조만 멈춤
    Server-->>Post: 종료 인계(lastRevision, gaps, items)
```

## 경계 조건

- 도메인 식별자는 기존 규약의 13자리 TSID 문자열을 쓴다. STOMP 연결 식별자 등 기존 예외는 이 계약에서 새 도메인 ID로 재사용하지 않는다.
- `eventId`는 이벤트 전달의 멱등 키, `supervisionId`는 revision 범위, `itemId`와 `notificationId`는 도메인 수명 식별자다.
- 시간은 RFC 3339 UTC 문자열로 직렬화한다. 화면 표시 시간대는 계약 범위가 아니다.
- 같은 `eventId` 재전달과 같은 `dedupeKey` 재평가는 새 항목·알림을 만들지 않는다.
- 늦은 ai 결과가 현재보다 오래된 `baseRevision`을 가리키면 사람 수정과 병합하지 않고 새 후보 또는 gap으로 남긴다.
- payload의 필드 누락은 삭제를 뜻하지 않는다. 항목 제거는 `removedItemIds`, 알림 닫기는 receipt action처럼 명시 계약으로만 표현한다.
- Notifier off, Push 실패, 일부 Viewer 파싱 실패는 회의 기록·전사·사건 추출·회의 종료를 막지 않는다.
- Push payload에는 근거 본문 전체를 반복하지 않는다. 현재 권한에서 열 수 있는 근거 식별자와 표시용 최소 요약만 포함하고 원문은 소유 경로에서 읽는다.

## 연계 검색 경계

- 검색은 ai DB의 재생성 가능한 투영에서 `pg_bigm` 키워드 검색과 `pgvector` 의미 검색을 수행하고, 애플리케이션이 RRF로 순위를 결합하는 안을 사용한다. 이 안은 BM25 점수를 제공하지 않는다.
- 전사 원본·권한·삭제의 정본은 server DB에 남는다. ai DB의 텍스트 스냅숏과 인덱스는 소스 revision으로 멱등 갱신하고 삭제 tombstone으로 폐기할 수 있어야 한다.
- Push Agent는 검색 인덱스나 검색 API를 소유하지 않는다. 검색 후보를 Viewer·Notifier 근거로 쓰기 전에 server가 현재 권한과 삭제 상태를 다시 확인한다.
- 검색 투영의 물리 스키마·인덱스 정의·품질 루브릭은 PRO-35와 ai 구현 문서에서 확정한다.

## 배포 순서와 정본 반영

```mermaid
flowchart LR
    C1["web · 알 수 없는 type 무시<br/>revision gap이면 REST 복구"] --> R["server · REST snapshot 먼저 제공"]
    R --> P["server · STOMP 새 type 발행"]
    P --> A["ai · 사건 제안 연결"]
    A --> G["품질 게이트 통과한 강조만 개방"]
```

소비자인 web을 먼저 배포해 알 수 없는 이벤트 무시와 REST 복구를 준비한다. 다음으로 server의 스냅숏 경로를 열고, 마지막에 STOMP 발행을 켠다. ai 연결과 강조 게이트는 Viewer 경로가 복구 가능한 뒤 연다. 발행자를 먼저 배포하면 구 web의 수기 파서가 새 `type`을 어떻게 처리하는지 미확인이므로 채택하지 않는다.

- 되돌림은 새 STOMP 발행을 먼저 끄고, web은 REST 스냅숏 조회를 유지한다.
- 이미 저장한 사람 수정과 Viewer 이력은 되돌림 때 삭제하지 않는다.
- [ ] server Controller·DTO·DocsTest 구현 뒤 `contracts/specs/openapi3-server.yml`을 생성한다.
- [ ] server의 `asyncapi.yml`과 WebSocketDocsTest를 갱신한 뒤 `contracts/specs/asyncapi-web-server.yml` STOMP 구간에 복사한다.
- [ ] public REST 정본에서 `/internal/**`을 제거하는 기존 절차로 `heymoa-web/openapi3.yml`을 갱신하고 생성 클라이언트를 다시 만든다.
