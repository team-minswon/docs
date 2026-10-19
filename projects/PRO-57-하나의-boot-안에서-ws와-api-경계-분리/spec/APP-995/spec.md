# APP-995 — 노트 토픽의 realtime 이전

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-995/노트-토픽의-realtime-이전)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

노트 토픽 구독·릴레이·인터셉터가 WebSocket 브로커를 전사와 같이 쓴다. 노트 토픽 인터셉터와 게이지가 전사의 소켓 레지스트리를 import 하고, 전사 STOMP 설정이 노트 토픽 클래스를 import 한다. 두 패키지가 서로 얽혀 있어 한쪽만 옮기면 컴파일되지 않는다.

## 하는 것

- [ ] 노트 토픽 구독·릴레이·인터셉터·지표를 realtime 모듈로 옮긴다
- [ ] 노트 토픽이 쓰는 `TranscriptionSocketRegistry` 를 함께 옮긴다. 전사 STOMP 설정은 노트 토픽 클래스를 import 하므로 조립 모듈에 남아도 컴파일된다(이 시점에 조립 모듈은 realtime 을 컴파일 의존으로 가지며, <issue id="2f76b342-8acb-4804-ab2e-bc0c33fce984" href="https://linear.app/minswon/issue/APP-1001/전사-stomp스케줄러soniox-클라이언트의-realtime-모듈-이전">APP-1001</issue> 이 `runtimeOnly` 로 바꾼다). 노트 토픽 재검증 스케줄러 풀의 정의(전사 STOMP 설정)와 사용(노트 토픽 인터셉터)이 모듈을 가로지르므로, 풀 이름이 실제 빈을 가리키는 규칙 테스트(`PackageLayoutTest`)가 두 모듈 소스를 모두 읽는지 확인한다
- [ ] `internal` 선언(`NoteSubscriptionRegistry`, `NoteTopicMetrics` 의 `gauge`·`classify`)을 쓰는 테스트에 <issue id="4d53b952-449d-4696-b450-92ad38279a96" href="https://linear.app/minswon/issue/APP-1000/빈-모듈-선언-의존-방향-설정-querydslksp-수직-절편">APP-1000</issue> 의 방침을 적용한다
- [ ] 이 초안이 바꾸는 규칙 문서를 같은 PR 에서 고친다

## 안 하는 것

* 전사 STOMP 이동(다음 초안)

## 완료 기준

- [ ] `./gradlew :realtime:build` 가 공용 계층만으로 통과한다(조립 모듈·api 클래스를 import 하지 않는다)
- [ ] WebSocket 계약 테스트와 노트 토픽 단위 테스트(`NoteTopicMetricsTest` 포함)가 기준선과 같다
- [ ] <issue id="80111786-ade6-40e4-a146-76c0ad187934" href="https://linear.app/minswon/issue/APP-993/realtime-소속-판정과-공용-커널-목록">APP-993</issue> 의 규칙 테스트 허용 목록에서 노트 토픽 파일의 항목이 모두 빠져 있다(분석·제안·프로젝트 패키지와 api 소속을 import 하지 않는다)
- [ ] <issue id="ae6da9a2-d803-4e18-8346-754e5f0a4550" href="https://linear.app/minswon/issue/APP-970/노트-토픽-메시지의-api-응답-dto-의존-제거-신구-버전-메시지-호환-유지">APP-970</issue> 의 노트 토픽 이벤트 구현체 전수 시험이 모든 모듈 소스를 읽고 통과하고, <issue id="1d0273cd-045c-4414-acc9-eeb6ad774f73" href="https://linear.app/minswon/issue/APP-944/시작-시점-기준선-테스트-결과-계약-산출물-이벤트-처리-시점">APP-944</issue> 의 컨텍스트 인벤토리 비교(`@Scheduled` 작업·이벤트 리스너·빈 이름 목록)가 기준선과 같다
- [ ] realtime 의 `@Transactional`·`@Configuration` 클래스가 프록시로 떠 단일 jar 기동이 통과한다(`kotlin-spring` 적용 점검)
- [ ] 옮긴 파일의 내용이 바뀌지 않는다(`git diff -M --stat` 에서 이름 변경만 보이고, 내용이 바뀐 줄은 가시성·빌드 설정·규칙 문서뿐이며 이유가 적혀 있다)
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 위험과 열린 질문

이 이슈가 병합된 상태에서 조립 모듈은 realtime 을 컴파일 의존으로 가지며, 노트 토픽 재검증 풀의 정의(전사 STOMP 설정)와 사용(노트 토픽 인터셉터)이 모듈을 가로지른다. 되돌리면 노트 토픽이 조립 모듈로 돌아간 상태이고 그 상태도 컴파일된다. 착수 조건(병행 브랜치와의 충돌 범위 확인)을 닫은 뒤 병합한다. 프로젝트 브랜치를 `origin/dev` 에 다시 맞추고, 병행 브랜치와 겹치는 파일을 다시 세고, 먼저 병합될 순서를 확인하고, 충돌을 푼 뒤 전체 `./gradlew spotlessCheck build` 를 통과시킨다. 병합 판정과 겹침 계산은 <issue id="b10d0e88-f084-498c-bd5a-a4947dcaaeb4" href="https://linear.app/minswon/issue/APP-973/공용-계층-이동-0-realtime-이-쓰는-커널노트-전사-워크스페이스-멤버십-공통-타입">APP-973</issue> 과 같은 squash 를 아는 점검으로 하고, realtime 소속 파일을 건드리는 로컬 보류 브랜치는 이 이슈 전에 병합하거나 폐기를 확정한다. 후속 이슈가 병합된 뒤에는 이 이슈를 단독으로 되돌리지 않고 병합의 역순으로 되돌린다.

---

* 선행: <issue id="b10d0e88-f084-498c-bd5a-a4947dcaaeb4" href="https://linear.app/minswon/issue/APP-973/공용-계층-이동-0-realtime-이-쓰는-커널노트-전사-워크스페이스-멤버십-공통-타입">APP-973</issue>, <issue id="80111786-ade6-40e4-a146-76c0ad187934" href="https://linear.app/minswon/issue/APP-993/realtime-소속-판정과-공용-커널-목록">APP-993</issue>, <issue id="2a9eeacc-ece4-4f01-a22d-28716661f282" href="https://linear.app/minswon/issue/APP-984/이벤트-타입의-공용-위치-이동">APP-984</issue>, <issue id="6e53ff26-4c0c-42ee-b1ea-1551f58c836f" href="https://linear.app/minswon/issue/APP-966/드레인-신호-타입의-공용-위치-api-sse-realtime-노트-구독이-공유하는-신호">APP-966</issue>, <issue id="ae6da9a2-d803-4e18-8346-754e5f0a4550" href="https://linear.app/minswon/issue/APP-970/노트-토픽-메시지의-api-응답-dto-의존-제거-신구-버전-메시지-호환-유지">APP-970</issue>
* 후속: <issue id="2f76b342-8acb-4804-ab2e-bc0c33fce984" href="https://linear.app/minswon/issue/APP-1001/전사-stomp스케줄러soniox-클라이언트의-realtime-모듈-이전">APP-1001</issue>
* PRD: docs `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`

Source: PRO-57-I30 · docs `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/docs/issues/PRO-57-I30-note-topic-to-realtime.md` @ `cf3a2a9`
```

### Linear 댓글 원문

#### 댓글 f8db3e6d-058c-4fd4-924b-0ae46a54f19e

```json
{
  "id": "f8db3e6d-058c-4fd4-924b-0ae46a54f19e",
  "attachments": [],
  "createdAt": "2026-10-07T17:06:13.946Z",
  "updatedAt": "2026-10-07T17:06:13.390Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
PR: https://github.com/team-minswon/heymoa-server/pull/391 (프로젝트 브랜치에 squash 병합 `bc9eb312`)

**된 것**
- 노트 토픽 파일 9개(`note/presentation/ws` 7개 + `dto` 2개)와 `TranscriptionSocketRegistry` 1개를 `git mv` 로 `realtime/src/main/kotlin/com/heymoa/…` 에 옮겼습니다. 패키지 그대로, 이동은 rename 만입니다. **realtime 모듈의 첫 실제 소스**이고 이 시점에 조립 모듈은 realtime 을 컴파일 의존으로 갖습니다(APP-1001 이 `runtimeOnly` 로 바꿈)
- `realtime/build.gradle.kts` 에 `spring-boot-starter-websocket`·`spring-boot-starter-data-redis`·`tools.jackson.core:jackson-databind`·`micrometer-core`·`jackson-annotations` 를 추가했습니다(루트가 이미 쓰던 것, 새 라이브러리 없음). `kotlin-spring` 은 `heymoa.kotlin-conventions` 가 이미 적용
- `architecture.md` 모듈 절을 core·realtime 두 모듈로 고쳤고 plan: `docs/issues/APP-995-note-topic-to-realtime-module/plan.md`
- 내용이 바뀐 이동 파일은 `NoteTopicMetrics.kt` 뿐(`classify` 의 `internal` 제거 + 주석)
- **완료 기준**: `:realtime:compileKotlin` 이 core 만으로 통과(`:realtime:build` 를 따로 돌리지는 않았고 전체 빌드의 `koverVerify` 까지 통과) / 전체 빌드 안에서 `NoteTopicWebSocketDocsTest`·`NoteTopicMetricsTest`·`NoteTopicEventCoverageTest`·`RealtimeOwnershipRuleTest`·`PackageLayoutTest`·`ContextInventoryIT`·`EventListenerTimingBaselineTest` 통과(풀 이름 규칙 테스트와 전수 시험은 `RepoLayout` 으로 모든 모듈 소스를 읽음) / 계약 해시 동일 / 테스트 목록 감소·개명 0건 / `docker build -f deploy/app/Dockerfile .` 통과, 실행 jar 에 `BOOT-INF/lib/realtime.jar`(105,003B, 이전에는 빈 모듈) 실림 / 허용 목록 변화 없음(`realtime-violations.txt` 는 이미 비어 있음, `realtime-owned.txt` 는 I31 이 철거)
- 프로젝트 브랜치 head(`85d2c72b`) 위에서 `clean spotlessCheck build` 전체 통과(3분 55초)

**안 된 것**
- 이미지 교차 기동(이전·이후 컨테이너 번갈아)은 하지 않았습니다. 기동 확인은 `ContextInventoryIT` 와 `@Transactional`·`@Configuration` 프록시가 걸린 컨텍스트가 뜨는 것으로 갈음했습니다
- `inventory.sh compare` 는 돌리지 않았고 `ContextInventoryIT` 통과로 갈음. `listeners.sh compare` 차이는 모두 형제 이슈 몫이고 노트 토픽 줄은 그대로입니다
- GitHub 쪽 500 오류로 푸시·PR 생성이 약 1시간 지연됐습니다(재시도 루프로 복구)

**설계와 달라진 것**
- 없습니다. 테스트는 이슈 지시대로 조립 모듈에 남겼습니다
- `NoteTopicMetrics.Companion.classify` 만 `internal` → 공개. 조립 모듈에 남은 `NoteTopicMetricsTest` 가 쓰기 때문이며 APP-1000 plan 의 「이동 전 테스트만 쓰는 것」 표에 이미 I30 이 열 항목으로 올라 있어 표는 안 고쳤습니다. 테스트가 realtime 으로 옮겨질 때(I35·I37) `internal` 로 되돌립니다(새 plan 에 기록). `NoteSubscriptionRegistry`·`gauge` 는 같은 모듈 안에서만 쓰여 `internal` 유지

**남은 위험**
- 충돌 가능 파일: `harness/rules/architecture.md`(APP-951 도 모듈 절을 고침), `realtime/build.gradle.kts`(I31). 이동한 10개 파일을 건드리는 형제 브랜치는 새 경로에서 작업해야 합니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-995",
  "uuid": "a18b9d02-2e70-4897-85d3-d5b46e497606",
  "title": "노트 토픽의 realtime 이전",
  "projectMilestone": {
    "id": "fd0c75e1-b1b8-405d-bc39-cf85ae22c4a7",
    "name": "2단계 · 모듈 컷과 이전"
  },
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-995/노트-토픽의-realtime-이전",
  "gitBranchName": "feature/app-995-노트-토픽의-realtime-이전",
  "createdAt": "2026-10-07T11:07:05.961Z",
  "updatedAt": "2026-10-07T17:08:18.869Z",
  "archivedAt": null,
  "completedAt": "2026-10-07T17:06:17.706Z",
  "startedAt": "2026-10-07T16:43:44.939Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-server",
    "Improvement"
  ],
  "attachments": [
    {
      "id": "35299682-1f49-4226-b1b6-85479c91e394",
      "title": "[APP-995] 노트 토픽의 realtime 이전",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/391"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-07T11:07:05.961Z",
      "endedAt": "2026-10-07T11:30:44.411Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-07T11:30:44.411Z",
      "endedAt": "2026-10-07T16:43:44.953Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-07T16:43:44.953Z",
      "endedAt": "2026-10-07T17:06:17.734Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-07T17:06:17.734Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-57] 하나의 boot 안에서 ws와 api 경계 분리",
  "projectId": "290c4b47-a059-48b5-8dfa-151068bf8133",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "696183c3-d16d-46db-be01-647f95ad40f6",
  "relations": {
    "blocks": [
      {
        "id": "APP-1001",
        "title": "전사 STOMP·스케줄러·Soniox 의 realtime 이전 (M1)"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-993",
        "title": "realtime 소속 판정과 커널 목록"
      },
      {
        "id": "APP-973",
        "title": "core 이동 0 — realtime 이 쓰는 커널"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-951",
        "title": "core 이동 1 — workspace · user · outbox · notification · auth · integration"
      },
      {
        "id": "APP-944",
        "title": "시작 시점 기준선 — 테스트 결과 · 계약 해시 · 리스너·빈 인벤토리"
      },
      {
        "id": "APP-990",
        "title": "외부 어댑터의 infra 모듈 이전"
      },
      {
        "id": "APP-958",
        "title": "core 이동 2 — note · proposal · diarization · transcription"
      }
    ],
    "duplicateOf": null
  }
}
```
