# 아키텍처 변경 제안: heymoa-server 모듈 경계

- 관련 정본: docs `architecture/` 는 아직 `main` 에 없다. 이 문서는 `heymoa-server` 저장소 내부 구조의 변경 제안이며, 합의 뒤 반영할 정본은 이 저장소의 `harness/rules/architecture.md` 와 `AGENTS.md` 의 「어디에 무엇이 있나」다.
- 영향받는 서비스: `heymoa-server`(코드 구조·빌드·테스트). 배포 단위와 외부 계약은 바뀌지 않는다.

## 현재 책임

```mermaid
flowchart LR
    WEB["heymoa-web"] --> SERVER
    AI["heymoa-ai"] --> SERVER
    subgraph SERVER["heymoa-server · Gradle 모듈 1개 · com.heymoa.*"]
        API["presentation/api · SSE · MCP · OAuth"]
        WS["presentation/ws · 전사 스트림 계층"]
        SCH["presentation/scheduler · consumer"]
        APP["application (Service · Handler · Dao)"]
        DOM["domain (엔티티 = 규칙 + JPA 매핑)"]
        INF["infra (persistence · 외부 어댑터)"]
    end
    API --> APP
    WS --> APP
    SCH --> APP
    APP --> DOM
    APP --> INF
    DOM -.->|"도메인 간 import 로 서로 얽힘"| DOM
```

현재 `PackageLayoutTest` 가 애너테이션 위치(`@RestController` 는 `presentation/api` 등)를 지키지만, 어느 도메인이 어느 도메인을 import 할 수 있는지, api 와 ws 가 서로를 import 하는지는 아무것도 막지 않는다. 8개 도메인(`analysis`, `diarization`, `note`, `notification`, `project`, `proposal`, `transcription`, `workspace`)이 하나의 순환 덩어리이고, `note` 의 WebSocket 계층이 `analysis`·`proposal` 의 REST 응답 DTO 를 import 한다(근거: 2026-10-07 import 정적 집계).

## 바뀐 책임

```mermaid
flowchart TD
    BOOT["app-boot · bootJar 하나<br/>Application · application.yml · 구성 조립"]
    API["api<br/>REST · SSE · MCP · OAuth · 스케줄러 · 큐 소비자"]
    RT["realtime<br/>STOMP · 노트 토픽 · 전사 스트림 · 드레인"]
    PERSIST["persistence<br/>JPA 엔티티 · 매핑 · Repository/Dao 구현 · Flyway"]
    INFRA["infra<br/>두 모듈 이상이 쓰는 외부 어댑터<br/>S3 · SQS · SES · ai · ECS"]
    CORE["core<br/>도메인 모델·서비스 · 유스케이스 · 포트 · 이벤트 · 예외"]
    BOOT --> API
    BOOT --> RT
    BOOT --> PERSIST
    BOOT --> INFRA
    API --> CORE
    RT --> CORE
    PERSIST --> CORE
    INFRA --> CORE
    API -. "금지" .-> RT
    RT -. "금지" .-> API
    CORE -. "금지" .-> PERSIST
```

의존은 위에서 아래로만 흐른다. `api` 와 `realtime` 은 `core` 의 포트(인터페이스)만 알고, 구현(`persistence`, `infra`)은 `app-boot` 가 조립한다. 그래서 `api` 가 `realtime` 의 클래스를 import 하거나 그 반대는 컴파일되지 않는다.

## 경계와 불변식

| 경계 | 책임 주체 | 반드시 지킬 것 |
|---|---|---|
| `api` ↔ `realtime` | 없음(서로 모름) | 서로를 의존하지 않는다. 공유가 필요한 것은 `core` 로 내린다 |
| `core` → 구현 | `core` | `persistence`·`infra`·`api`·`realtime` 을 의존하지 않는다. JPA·Querydsl 어노테이션이 `core` 에 새로 들어오지 않는다 |
| 어댑터 위치 | 사용하는 모듈 | 한 모듈만 쓰는 외부 어댑터는 그 모듈 안에 둔다(예: Soniox 클라이언트는 `realtime`). 둘 이상이 쓰면 `infra` 로 둔다(예: 오디오 저장소) |
| 영속 | `persistence` | `@Entity` 와 Spring Data·Querydsl 은 `persistence` 안에만 있다. `core` 의 포트가 도메인 모델을 주고받고, 매핑은 `persistence` 가 한다 |
| 트랜잭션 | 유스케이스(`core` application) | 한 트랜잭션에서 함께 바뀌는 것은 같은 애그리거트 경계 안이다. 다른 애그리거트는 식별자로만 참조한다 |
| 이벤트 | 발행하는 쪽이 타입 소유 | 이벤트 타입은 `core` 에 두고 리스너는 반응하는 쪽이 둔다. 동기(같은 트랜잭션) 리스너는 의미를 그대로 유지한다 |
| 계약 산출물 | 기존과 동일 | `openapi3.yml`·`asyncapi.yml` 이 변경 전후 같다 |

## api 와 realtime 의 소속

PRD 가 정한 범위는 「WebSocket·전사 런타임(노트 토픽 포함)만 realtime, 나머지는 api」다. 도메인 하나 안에서도 소속이 갈리므로(`note` 의 REST 와 WebSocket) 패키지 단위가 아니라 인바운드 어댑터 종류로 가른다.

| 소속 | 들어가는 것 | 근거 |
|---|---|---|
| realtime | STOMP 설정·컨트롤러·소켓 레지스트리, 노트 토픽 구독·릴레이·인터셉터, 전사 스트림 계층(부착, 청크 라우팅, 핸드오버, 정본 오디오 쓰기), Soniox 클라이언트, 리스 갱신·드레인·노트 토픽 재검증 스케줄러 | 한 소켓의 브로커를 녹음자 큐와 관전자 토픽이 같이 쓰고, 부착의 메모리 상태를 이 스케줄러들이 읽는다 |
| api | REST 컨트롤러, SSE(채팅 스트림 펌프 포함), MCP·OAuth, 큐 소비자, 나머지 스케줄러(정산·만료·화자 분리·분석·아웃박스 발행·정리), 보안 체인 | SSE 는 커서로 복구되고 종료 전에 DB 정산을 하므로 realtime 의 DB 접근 범위에 넣지 않는다 |
| 공용(`core`/`infra`) | 두 쪽이 모두 쓰는 포트·이벤트 타입·예외, 오디오 저장소, 드레인 감시(ECS·ALB 상태 조회) | 드레인 신호의 소비자가 api(SSE 선제 종료)와 realtime(노트 구독 종료)에 모두 있다 |

`common` 은 해체해 이름 그대로 두지 않는다. 예외 기반 타입과 불변식 유틸은 `core`, 영속 설정은 `persistence`, 프레젠테이션 공용(응답 봉투, 전역 예외 핸들러, 보안)은 `api`, 설정 조립은 `app-boot` 로 간다.

### realtime 이 api 의 응답 DTO 를 쓰지 못하는 문제

`note` 의 WebSocket 계층이 `analysis`·`proposal` 의 REST 응답 DTO 를 노트 토픽 메시지 변환에 쓴다. `realtime` 은 `api` 를 의존할 수 없으므로 다음 중 하나로 푼다.

- 이벤트가 담는 값(도메인 값)을 `core` 의 이벤트 payload 로 두고, `realtime` 이 WebSocket 메시지로 변환한다. WebSocket 메시지 형태는 `asyncapi.yml` 과 같아야 한다.
- 두 쪽이 정말 같은 와이어 형태를 공유해야 하면 와이어 DTO 를 `core` 의 중립 패키지로 옮긴다.

기본은 첫째이고, 둘째는 `asyncapi.yml` 과 `openapi3.yml` 의 스키마가 같은 클래스에서 나오는 경우에만 쓴다. 어느 쪽인지는 해당 이슈의 spec 이 이벤트별로 정한다.

## 도메인 의존을 푸는 네 가지 방법

각 호출 관계를 아래 순서로 판정한다. 먼저 해당하는 것을 쓴다.

| 순서 | 판정 | 방법 | 예 |
|---|---|---|---|
| 1 | 타입이 엉뚱한 도메인에 있다 | 타입을 `core` 의 알맞은 위치로 이동한다 | 예외, enum, 값 객체, 이벤트 타입, 설정 Properties |
| 2 | 사후·비동기로 반응하면 된다 | 이벤트로 푼다. 발행하는 쪽은 반응하는 쪽을 모른다 | 알림, 화면 갱신(노트 토픽), 분석 요청 |
| 3 | 결과가 즉시 필요한 동기 호출이다 | `core` 에 포트를 두고 호출 측은 포트만 안다 | 접근 권한 확인, 상위 도메인 조회 |
| 4 | 한 트랜잭션에서 함께 바뀌어야 한다 | 같은 애그리거트 경계 또는 같은 유스케이스 서비스로 묶는다 | 회의 종료와 녹음 봉인 |

**이벤트로 바꾸면 안 되는 것.** 같은 트랜잭션 안에서 도는 동기 리스너는 이벤트 타입의 위치만 옮기고 동기로 유지한다. 코드의 KDoc 이 같은 트랜잭션 의미를 명시한 이벤트가 이에 해당한다(회의 종료·오디오 봉인 → 화자 분리 잡 생성, 멤버십 종료 → 위임·도구 연결 회수, 관계 변경 → 프로젝트 지식 반영). `AFTER_COMMIT` 으로 바꾸면 탈퇴와 권한 회수 사이에 창이 생기는 식의 조용한 정합성 사고가 난다. 이 목록의 확정은 이슈 초안의 첫 선행 작업이다.

### 도메인 층 순서와 끊을 후방 간선

최소 절단 계산(후방 간선 파일 수가 최소인 순서)으로 얻은 층 순서다. 아래가 하위이고 하위는 상위를 import 하지 않는다.

`workspace` < `note` < `proposal` < `transcription` < `diarization` < `analysis` < `project`

후방 간선과 끊는 방법은 다음과 같다.

| 후방 간선 | 끊는 방법 |
|---|---|
| `analysis` → `project` | 검토본 확정이 프로젝트 지식 쓰기를 포함한다. 확정 유스케이스와 검토본 데이터의 소속을 한 곳으로 정한다(spec 에서 결정) |
| `note` → `analysis`(노트 삭제) | 이미 있는 삭제 가드 패턴과 같은 포트(삭제 기여자)로 푼다 |
| `note` → `project` | 프로젝트 조회 포트 |
| `note` → `transcription`(오디오 삭제) | 오디오 저장소 포트를 `core` 로 |
| `transcription` → `diarization`(전사 조회 합성) | 조회 합성을 상위(`api`)로 올린다 |
| `transcription` → `project`(트래픽 분류) | 분류 포트 |
| `workspace` → `note`·`diarization`(게스트 연동) | 유스케이스를 상위로 올린다 |

`note` 와 `transcription` 은 한 트랜잭션에서 두 쪽을 함께 바꾸고 락 순서(노트 → 세션)가 도메인 계약이라서 포트나 이벤트로 가르지 않는다. 같은 모듈 안의 한 회의 생애주기 경계로 둔다.

## 영속 분리 방식

- `core` 의 도메인 모델은 JPA 를 모른다. 불변식과 상태 전이는 도메인 모델과 도메인 서비스가 갖는다.
- `persistence` 의 JPA 엔티티는 매핑과 영속 의미만 갖는다. 조건부 UPDATE, `insertable=false` 컬럼, 비관적 락, `@DynamicUpdate`, 부분 유니크처럼 코드 밖(SQL·DB 제약)에 있는 의미는 `persistence` 에 그대로 두고 통합 테스트로 고정한다.
- 이전은 애그리거트 묶음 단위로 한다. 한 번에 전부 옮기지 않는다. 먼저 옮기는 대상과 순서는 spec 이 정한다.
- SQL 과 Kotlin 에 같은 규칙이 복제된 곳(리스 판정, 회의 축 길이)은 `core` 로 규칙을 올릴 때 동치성 테스트를 같이 둔다.

## 테스트 배치

- 순수 도메인·서비스 테스트는 대상 코드와 같은 모듈에 둔다.
- 영속 계층 테스트는 `persistence`, REST 문서화·MVC 슬라이스는 `api`, WebSocket 단위는 `realtime` 에 둔다.
- 서버 전체가 필요한 서비스 통합·API·인수 테스트는 `app-boot` 에서 한 컨텍스트를 나눠 쓴다. 새 컨텍스트를 늘리지 않는다는 기존 규칙(`harness/rules/testing.md`)을 유지한다.
- 모듈 사이에서 공유하는 지원 코드(fixture, 컨테이너 초기화, STOMP 클라이언트)는 `java-test-fixtures` 로 공유한다.
- 모듈 경계 규칙은 소스 import 를 읽는 빠른 단위 테스트로 지킨다. 새 의존성(ArchUnit 등)은 추가하지 않는다.

## 선택한 이유

| 대안 | 선택하지 않은 이유 |
|---|---|
| 처음부터 realtime 을 별도 부트·서비스로 분리 | 같은 jar 안의 경계가 증명되기 전에 배포를 나누면 회귀 원인을 가를 수 없고, 같은 트랜잭션 의미를 가진 동기 리스너 때문에 아웃박스 전환이 같이 필요해진다 |
| 모듈 4개(`core`, `api`, `realtime`, `app-boot`)만 두고 JPA 는 `core` 에 유지 | 영속 분리 요구를 충족하지 못한다. 순수 규칙이 엔티티에 섞여 SQL 과 복제된 규칙을 지킬 수 없다 |
| 모듈 6분할(`core`, `runtime`, `persistence`, `audio-storage`, `auth-verifier`, `outbox`) 이상으로 세분 | 모듈마다 빌드 설정·테스트 fixture·순환 관리 비용이 생기고 변경이 퍼진다. 필요가 증명될 때 `core` 안 패키지를 모듈로 올린다 |
| ArchUnit 등 아키텍처 검증 도구 도입 | 이 레포가 이미 소스 텍스트를 읽는 규칙 테스트(`PackageLayoutTest`)로 같은 일을 하고, 새 의존성을 들이지 않기로 한 결정이 있다 |
| 전 엔티티의 도메인·JPA 분리를 한 번에 | 영속 의미가 코드 밖에 있는 엔티티가 많아 회귀 위험이 한 번에 몰린다. 애그리거트 묶음 단위로 점진 이전한다 |

## 영향과 정본 반영

- 영향받는 것: `heymoa-server` 의 모든 패키지 위치(대량 이동), 루트 `build.gradle.kts` 설정(컴파일러 플래그·테스트 환경·kover·restdocs·spotless), 상대 경로로 소스를 읽는 테스트, `PackageLayoutTest`, 이미지를 만드는 CI 의 jar 경로.
- 확인하지 못한 것(`미확인`): 투영 DTO(`@QueryProjection`)를 `core` 밖으로 어떻게 둘지, 모듈 사이 `allopen`·Hibernate 프록시 동작, 컴포넌트 스캔 경계. 첫 구현 이슈들이 작은 범위로 먼저 검증한다.
- [ ] 합의 뒤 갱신할 정본: `harness/rules/architecture.md`(엔티티가 스스로를 지킨다, 서비스·Handler 규칙, 새 모듈 규칙), `AGENTS.md`(경로 표), `PackageLayoutTest` 의 규칙.
