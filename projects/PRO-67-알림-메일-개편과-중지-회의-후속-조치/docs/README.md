# PRO-67 프로젝트 문서

> PRD: [`../prd.md`](../prd.md)

## 문서

| 문서 | 답하는 질문 |
|---|---|
| [`userflow.md`](userflow.md) | 중지한 회의가 메일·자동 종료·알림을 거쳐 어떻게 정리되고, 메일 링크로 도착한 사람과 알림 모달·설정·수신거부·타임라인 안내를 쓰는 사람이 무엇을 보는가 |
| [`architecture.md`](architecture.md) | 사용자 단위 이벤트 스트림, 알림·메일 생성, 중지 회의 후속 조치가 서버와 web의 어디에 어떤 책임으로 놓이는가. web의 현재 폴링 현황은 어떠한가 |
| [`erd.md`](erd.md) | 알림 테이블 확장, 알림 설정, 후속 행, DB 운영 플래그, 하루 메일 카운터가 어떤 열과 제약을 갖고 누가 만들고 지우는가 |
| [`state.md`](state.md) | 후속 행(리마인더·자동 종료·안내 메일)의 상태와 전이, 닫기·보류·이월의 구분, 재개·종료·재중지와 겹칠 때의 규칙, 안전 규칙 열다섯 가지 |
| [`contract.md`](contract.md) | `GET /v1/events`, 알림 목록·읽음·설정, 수신거부, 노트 응답의 자동 종료 정보, 메일 헤더·링크가 어떻게 바뀌는가 |
| [`security.md`](security.md) | 알림 스냅샷, 로그인 없는 수신거부 링크, 시스템 종료 권한, 스트림 인가, 분석 도구로 나가는 정보를 어떻게 지키는가 |
| [`migration.md`](migration.md) | 기존 알림 행을 어떤 순서로 새 구조로 옮기고 롤링 배포 중 무엇이 호환되는가 |
| [`integration.md`](integration.md) | SES 발송 경로의 실패 정책, 메일 추적 세 층, 운영 준비 항목 |
| [`rollout.md`](rollout.md) | 트랙 A-1·A-2·B·C를 어떤 게이트와 순서로 켜고, DB 플래그로 어떻게 끄는가 |
| [`observability.md`](observability.md) | 어떤 지표·로그·제품 사건으로 성공과 실패를 보는가 |
| [`qa.md`](qa.md) | 여러 이슈가 함께 완성해야 하는 흐름을 어떻게 검증하는가 |
| [`risks.md`](risks.md) | 위험과 새로 드러난 열린 결정은 무엇인가 |
| [`issue-map.md`](issue-map.md) | 이슈가 어느 트랙(마일스톤)에 속하고 어떤 선행 관계를 갖는가 |

만들지 않은 문서: 데이터 흐름(생성·보관·삭제는 `erd.md`의 「생성·변경·삭제」와 `security.md`의 「동의·보존·삭제」에 있다).

## 관계

```mermaid
flowchart LR
    PRD["PRD · 제품 범위"] --> UF["userflow.md · 사용자가 보는 것"]
    PRD --> ARCH["architecture.md · 책임과 경계"]
    ARCH --> ERD["erd.md · 데이터"]
    ARCH --> STATE["state.md · 후속 행 상태"]
    ARCH --> CON["contract.md · API · 스트림 · 메일 헤더"]
    ERD --> MIG["migration.md · 알림 이전"]
    STATE --> ROLL["rollout.md · 켜는 순서"]
    CON --> ROLL
    MIG --> ROLL
    ARCH --> SEC["security.md"]
    ARCH --> INT["integration.md · SES"]
    INT --> ROLL
    ROLL --> OBS["observability.md"]
    OBS --> QA["qa.md"]
    SEC --> RISK["risks.md"]
    ROLL --> RISK
    RISK --> ISSUES["issue-map.md · 구현 순서"]
    QA --> ISSUES
```

## 근거와 한계

- 코드 근거는 2026-10-21에 읽은 `heymoa-server` `dev`(`6a99f0278`)와 `heymoa-web` `dev`(`f5a73c43`)다. 운영 값(중지 회의 12개, SES 한도, 큐 속성 등)은 같은 날 읽기 전용으로 확인한 것이고 이 문서가 다시 측정하지 않았다.
- 확인하지 못한 값은 `미확인`으로 표시했고, 이름·경로·열 이름은 구현 이슈의 spec이 확정하는 제안이다.
- 이 PR은 `product/`·`architecture/`·`contracts/`·`adr/` 정본을 고치지 않는다. 고칠 항목은 `architecture.md`와 `contract.md` 맨 아래 체크리스트에 있다.

## 아직 정하지 않은 것

PRD의 「열린 결정」과 [`risks.md`](risks.md)의 「열린 결정」에 있다. 이슈 착수 전에 닫아야 할 것은 `issue-map.md`의 「착수 조건」에 모았다.
