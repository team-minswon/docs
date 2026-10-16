# PRO-57 프로젝트 문서

> PRD: [`../prd.md`](../prd.md)

## 문서

| 문서 | 답하는 질문 |
|---|---|
| [`architecture.md`](architecture.md) | 모듈이 어떻게 나뉘고, api·realtime 의 소속과 도메인 의존을 어떻게 푸는가 |
| [`risks.md`](risks.md) | 무엇이 조용히 깨질 수 있고, 아직 정하지 않은 것은 무엇인가 |
| [`qa.md`](qa.md) | 여러 이슈가 공유하는 기준선과 검증 시나리오는 무엇인가 |
| [`issue-map.md`](issue-map.md) | 이슈 초안이 어떤 순서로 이어지는가 |

이 문서들이 쓰는 이슈 번호(`I01` 형태)는 `issue-map.md` 의 번호다.

만들지 않은 문서와 이유: 계약(계약 산출물이 변하지 않는 것이 목표), ERD·마이그레이션(테이블·관계·스키마가 바뀌지 않음), 출시(배포 절차 불변), 관측(로그·지표 이름 불변), 상태·데이터 흐름(바뀌는 상태·흐름 없음), 보안·연동(권한·외부 연동 경계 불변), 사용자 흐름(화면 흐름 불변).

## 3단계 구성

그림의 **M1** 은 첫 마일스톤이다. realtime 이동 이슈(`I31`)가 병합되는 시점으로, 이때 조립 모듈에 남은 코드가 realtime 을 컴파일에서 보지 못하고 realtime 은 공용 계층(`core`)만 본다. 최종 시점은 api 모듈 이전(`I33`)이 끝난 때다.

```mermaid
flowchart LR
    subgraph S1["1단계 · 단일 모듈 안 준비 (I01~I20, I48~I51)"]
        direction TB
        A1["기준선(테스트·계약·이벤트 시점·컨텍스트 인벤토리) · 빌드 공통화"] --> A2["경계 규칙 · 이벤트 기준선 · 영속 동작 고정 테스트"]
        A2 --> A3["타입 · 포트 · 이벤트로 도메인 의존 해체 · application 의 infra 직접 의존 끊기"]
    end
    subgraph S2["2단계 · 모듈 컷 (I21~I33, I52~I55, I60)"]
        direction TB
        B1["루트 프로젝트를 조립 모듈로 고정 · 빈 모듈"] --> B2["realtime 소속 판정 · realtime 이 쓰는 커널 먼저 core 로"]
        B2 --> B3["노트 토픽 · 전사 런타임 realtime 이전<br/>M1: 조립 모듈 잔여분↔realtime 컴파일 차단"]
        B3 --> B4["나머지 도메인 core 이동 · 영속·어댑터 모듈 이전 · api 모듈 이전<br/>최종: api↔realtime 컴파일 차단"]
    end
    subgraph S3["3단계 · 테스트 재배치와 영속 분리 (I34~I47, I56~I59, I61)"]
        direction TB
        C1["테스트 지원 · 테스트 이동"] --> C2["영속 분리 규약 증명 후 도메인 모델과 JPA 매핑 분리"]
        C2 --> C3["core 의 JPA 임시 허용 제거 · 팀 구현 규칙 반영 · 최종 점검 · 배포 점검"]
    end
    S1 --> S2 --> S3
```

2단계의 순서는 커널 우선이다. 도메인 전체를 `core` 로 옮기기 전에, realtime 이 실제로 쓰는 코드(realtime 소속 판정 `I29`, 커널 이동 `I60`)만 먼저 옮겨 realtime 이동(`I30`, `I31`)을 앞당긴다. 조립 모듈은 새 폴더가 아니라 지금의 루트 프로젝트다(`I21`).

첫 마일스톤 M1 은 realtime 이동 이슈(`I31`)가 병합되는 시점이다. 이때 조립 모듈에 남은 코드(아직 api 로 옮기지 않은 코드)는 realtime 을 `runtimeOnly` 로만 의존해 컴파일에서 못 보고 realtime 은 `core` 만 본다. PRD 의 최종 기준(api 와 realtime 이 서로를 컴파일에서 못 봄)은 api 모듈 이전(`I33`)이 끝난 시점에 성립한다. 영속 분리(3단계)는 그 선행 조건이 아니다.

## 관계

```mermaid
flowchart LR
    PRD["PRD · 제품 범위"] --> ARCH["architecture · 모듈과 의존 규칙"]
    PRD --> RISKS["risks · 위험과 열린 결정"]
    PRD --> QA["qa · 기준선과 검증"]
    ARCH --> MAP["issue-map · 구현 순서"]
    RISKS --> MAP
    QA --> MAP
```

## 아직 정하지 않은 것

[`risks.md`](risks.md) 의 「열린 결정」에 있다. 이슈별 설계는 `spec/APP-N/` 에서 정한다.
