# PRO-34 회의 관리 Push Agent

갱신: 2026-08-19

> PRO-33이 저장·발행한 회의 중 변화를 모든 참석자의 공동 화면으로 수렴시키고, 허용된 변화만 방해가 적은 알림으로 전달한다.

- 영향받는 제품: 회의 지원, 회의 기록
- 영향받는 서비스: heymoa-server, heymoa-web
- 입력 의존성: PRO-33의 커밋된 발행 event와 권한 확인 snapshot
- 관련 결정: [회의 감독자는 진행 상태와 이전 프로젝트 맥락을 계속 정리한다](../../product/ledger/decisions.md#push-모델)

## 사용자 상황과 원하는 결과

회의 중 줄이 바뀌어도 참가자마다 다른 시점의 화면을 보면 같은 회의를 다르게 이해한다. 모든 변화를 알림으로 올리면 회의를 방해하고, 전달 실패를 분석 실패로 묶으면 기록까지 흔들린다.

사용자는 다음 결과를 얻어야 한다.

- 모든 참가자가 같은 커밋된 최신 화면을 본다.
- 연결이 끊겨도 snapshot과 발행 순서로 최신 상태에 다시 합류한다.
- 일반 변화는 화면에서 조용히 갱신되고, 허용된 강조만 한 번 알림으로 본다.
- 알림을 끄거나 닫아도 분석·공동 화면·회의 기록은 계속된다.
- 알림을 보거나 닫은 행동이 후보 확인이나 지식 승인으로 오해되지 않는다.

## 제품 흐름

~~~mermaid
flowchart LR
    P33["PRO-33<br/>커밋된 발행 event"] --> PROJ["Push projection<br/>순서·중복·snapshot"]
    PROJ --> VIEW["공동 Viewer<br/>같은 최신 상태"]
    PROJ --> GATE{"Notifier 허용?"}
    GATE -->|"아니오"| QUIET["조용한 화면 갱신"]
    GATE -->|"예"| NOTIFY["한 번 강조"]
    NOTIFY --> RECEIPT["사용자별 열람·닫기"]
    RECEIPT -. "승인과 무관" .-> VIEW
~~~

## 책임 경계

~~~mermaid
flowchart LR
    subgraph P33["PRO-33 · 정본"]
        LEDGER[("후보·전이·근거<br/>발행 원장")]
    end
    subgraph P34["PRO-34 · server projection"]
        CHECK["consumer checkpoint"]
        PROJ[("공동 Viewer projection")]
        POLICY[("Notifier 설정·정책")]
        DELIVERY[("알림·receipt·전달 결과")]
        CHECK --> PROJ
        PROJ --> POLICY --> DELIVERY
    end
    WEB["heymoa-web<br/>Viewer·Notifier"]

    LEDGER -->|"snapshot cutoff 다음 meeting event sequence"| CHECK
    PROJ --> WEB
    DELIVERY --> WEB

    classDef source fill:#dbeafe,stroke:#2563eb,color:#172554,stroke-width:2px
    classDef push fill:#dcfce7,stroke:#16a34a,color:#14532d,stroke-width:2px
    classDef web fill:#f3f4f6,stroke:#6b7280,color:#111827,stroke-width:2px
    class LEDGER source
    class CHECK,PROJ,POLICY,DELIVERY push
    class WEB web
    style P33 fill:#eff6ff,stroke:#2563eb,stroke-width:2px
    style P34 fill:#f0fdf4,stroke:#16a34a,stroke-width:2px
~~~

PRO-34는 server의 heymoa DB 안에 재구축 가능한 projection과 사용자 전달 상태를 둔다. heymoa_ai DB, 검색 index, 후보 지식, 관계 그래프를 소유하지 않는다.

## 범위

### 공동 Viewer projection

- PRO-33의 커밋된 event만 meeting event sequence 순서로 재생한다.
- snapshot의 원자 cutoff 다음 sequence부터 재생하며, 이전 sequence 불일치로 gap을 검출한다.
- aggregate revision은 aggregate별로 비교하고, 오래된 no-op event도 consumer checkpoint는 안전하게 전진한다.
- event payload를 화면 표현으로 투영하되 원 후보·근거의 새 정본을 만들지 않는다.
- 최초 연결과 순서 누락은 권한 확인 snapshot으로 복구한다.
- PRO-33 source revision과 마지막 적용 meeting event sequence를 보존해 projection을 다시 만들 수 있게 한다.

### Notifier

- 공용 on/off와 사용자별 열람·닫기를 분리한다.
- off는 새 알림만 막고 event 소비와 Viewer projection을 멈추지 않는다.
- 알림은 허용 목록, PRO-33 severity hint, 공용 policy와 현재 수신자 권한을 함께 통과한 경우에만 만든다.
- 같은 source event·policy revision·수신자에 같은 알림을 반복하지 않는다.
- projection·checkpoint·알림·outbox 생성을 한 transaction에서 처리하고 실제 전달은 commit 뒤에 한다.
- 품질 근거가 없는 이탈·충돌·시간 임계값을 만들지 않는다.

### 전달과 복구

- web은 공용 delivery sequence와 사용자별 notification sequence를 각각 이어서 적용한다. projection·policy revision은 각 상태의 동시성 기준으로 따로 쓴다.
- 어느 sequence든 끊기면 두 feed를 모두 멈추고 후속 message를 buffer한다. 원자 REST snapshot을 적용한 뒤 cutoff 이하를 버리고 초과분을 재생한다.
- 전달 실패는 projection과 PRO-33 발행 원장을 되돌리지 않는다.
- 구독과 전송 시점에 현재 meeting 권한을 확인한다. lifecycle hook은 권한 상실이면 해당 사용자 연결을 종료한다. source 삭제는 `ProjectionInvalidated(SOURCE)`로 해당 표시·알림·buffer를 비우고, 회의 종료는 `ProjectionInvalidated(MEETING)`으로 Push 전체를 비운 뒤 구독을 종료한다.
- 전달 로그에 회의 본문을 복제하지 않는다.

## 범위 밖

- 발화 분류·추출·줄 생성·전이 계산
- 후보·근거·사람 confirmation·승인 회의 항목 저장
- heymoa_ai 검색 투영과 Retriever
- 지식 관계 생성·recursive CTE 조회
- 실시간 이탈 알림
- 알림 열람·닫기를 승인으로 변환
- 새로운 broker 또는 별도 Push 인프라 도입

## 완료 판단

- [ ] 동일 meeting event sequence를 적용한 참가자가 같은 projection revision과 항목을 본다.
- [ ] 중복·역순·재연결 뒤 projection과 알림이 중복되지 않는다.
- [ ] source event·공용 delivery·사용자 notification sequence 누락은 feed별 원자 cutoff가 있는 snapshot으로 수렴한다.
- [ ] Notifier off와 사용자별 닫기가 Viewer·분석·기록·다른 사용자 상태를 바꾸지 않는다.
- [ ] PRO-34 장애가 PRO-33 저장·전사·회의 종료를 막지 않는다.
- [ ] 권한 상실과 삭제 뒤 새 Push·snapshot·오류에서 내용과 존재가 노출되지 않는다.
- [ ] projection commit 직후 process가 중단돼도 outbox 재전달로 마지막 Viewer delta와 알림이 유실되지 않는다.
- [ ] 알림 처리만으로 후보나 승인 지식 상태가 변하지 않는다.
- [ ] 허용 gate가 없는 이탈·충돌·시간 알림은 발행되지 않는다.

## 열린 결정

| 질문 | 현재 상태 | 닫는 조건 |
|---|---|---|
| 어떤 event type을 Notifier 허용 목록에 넣을까 | 미확인 | 실제 방해 비용과 사용자 행동 자료 |
| 공용 on/off를 회의 시작자만 바꿀까 | 제품 결정 확인 필요 | 회의 권한 정책과 사용자 검증 |
| projection 보존 기간은 얼마인가 | 미확인 | 재접속·감사 요구와 삭제 정책 |
| 기존 노트 WebSocket이 부하를 감당하는가 | 미확인 | 현재 구현의 연결·queue·fan-out 실측 |

## 프로젝트 문서

- [프로젝트 문서 안내](docs/README.md)
- [ERD](docs/erd.md)
- [계약](docs/contract.md)
- [OpenAPI](docs/openapi3.yml)
- [AsyncAPI](docs/asyncapi.yml)
- [이슈 지도](docs/issue-map.md)
