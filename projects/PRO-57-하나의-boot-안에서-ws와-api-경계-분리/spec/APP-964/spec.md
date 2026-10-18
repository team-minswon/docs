# APP-964 — 경계 규칙 테스트 — 후방 import · 순환 · 새 엔티티 금지

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-964/경계-규칙-테스트-후방-import-순환-새-엔티티-금지)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

경계가 선언만 있고 도메인 사이 후방 import 와 순환은 컴파일로 막을 수 없다. 이 저장소는 소스 import 를 읽는 단위 테스트로 규칙을 지키는 방식(`PackageLayoutTest`)을 이미 쓴다.

## 하는 것

- [ ] 도메인 층 순서(`docs/architecture.md`)를 거스르는 import 와 도메인 사이 순환을 소스 import 로 판정하는 단위 테스트를 둔다(소스는 <issue id="5521f9a0-e99a-4366-a9bf-e0057697f103" href="https://linear.app/minswon/issue/APP-946/경로에-독립적인-테스트-소스설정계약-파일을-읽는-테스트">APP-946</issue> 의 helper 로 읽는다). 판정 범위를 테스트 안에 명시한다: 층 순서에 없는 도메인, presentation(api·realtime 소속), 영속 구현의 Querydsl Q 클래스 교차 조인. import 줄을 그대로 읽으므로 본문에서 쓰이지 않는 import(KDoc 에서만 쓰는 것 포함)도 위반으로 센다. 컴파일은 쓰이지 않는 import 도 해석해야 하므로 공용 계층 컷에서 같은 위반이 컴파일 오류가 된다. 그런 import 는 허용 목록에 넣지 않고 지운다(동작 변경 없음)
- [ ] 현재 위반을 파일·import 단위 허용 목록으로 두고 새 위반은 실패시킨다. Q 클래스 교차 조인은 따로 구분해 표시하고 처리는 영속 구현을 영속 모듈로 옮기는 이슈(<issue id="764bfd4a-6283-40bd-844e-80fbda138272" href="https://linear.app/minswon/issue/APP-989/영속-구현의-영속-모듈-이전">APP-989</issue>)가 정한다
- [ ] 새 엔티티 선언(`@Entity`·`@MappedSuperclass`·`@Embeddable`)은 현재 존재하는 파일 목록 밖에서 실패시킨다. 목록은 줄이기만 하며, 모듈이 생기기 전에는 「공용 계층 쪽 위치」가 없어 위치가 아니라 파일 목록으로 판정한다
- [ ] `harness/rules/architecture.md` 의 「감지기는 리뷰뿐」 서술을, `PackageLayoutTest`(Service → Service 주입)와 이 테스트(도메인 방향)가 이미 잡는 현재 사실에 맞게 고친다
- [ ] 새 의존성은 추가하지 않는다

## 안 하는 것

* 허용 목록 항목의 해소(후속 초안)
* 물리 모듈 경계 규칙(모듈이 생긴 뒤)

## 완료 기준

- [ ] 규칙을 어기는 import 를 일부러 넣으면 테스트가 위반 파일과 규칙 이름을 출력하며 실패한다
- [ ] 도메인 사이 순환을 만드는 import 를 넣으면 실패한다
- [ ] 허용 목록 밖에 새 엔티티 선언 파일을 추가하면 파일 이름과 규칙 이름을 출력하며 실패한다
- [ ] 허용 목록의 모든 항목이 실제로 존재하는 import 이고, 없어진 import 는 목록에서도 지워야 테스트가 통과한다
- [ ] Spring 컨텍스트와 컨테이너 없이 단독으로 통과한다(`./gradlew test --tests` 로 이 테스트만 실행)

## 위험과 열린 질문

새 엔티티를 필요로 하는 병행 작업은 영속 모듈이 생기기 전까지 이 규칙과 충돌한다. 허용 목록은 늘리지 않으므로 그 경우 새 엔티티를 어디에 두는지는 이 초안의 spec 이 정한다. 아직 병합되지 않은 병행 브랜치가 새 엔티티 선언이나 후방 import 를 더하고 있으면 허용 목록을 만들기 전에 병합 순서(어느 쪽이 먼저 들어가 목록을 맞추는지)를 정한다. 이 테스트는 import 줄을 읽으므로 import 없이 타입 추론으로만 생기는 의존(호출한 메서드가 돌려주는 타입 등)은 보지 못한다. 그런 의존은 공용 계층 컷(<issue id="b10d0e88-f084-498c-bd5a-a4947dcaaeb4" href="https://linear.app/minswon/issue/APP-973/공용-계층-이동-0-realtime-이-쓰는-커널노트-전사-워크스페이스-멤버십-공통-타입">APP-973</issue> 이후)의 단독 컴파일이 잡는다.

---

* 선행: <issue id="5521f9a0-e99a-4366-a9bf-e0057697f103" href="https://linear.app/minswon/issue/APP-946/경로에-독립적인-테스트-소스설정계약-파일을-읽는-테스트">APP-946</issue>
* 후속: <issue id="ba779cfd-10b1-4e08-a701-bc60ae950e6d" href="https://linear.app/minswon/issue/APP-981/공용-타입의-소속-정리-예외-열거형-값-객체-설정-타입">APP-981</issue>, <issue id="ca60956c-1716-4bf8-b73a-128ce7741a03" href="https://linear.app/minswon/issue/APP-945/모듈-경계-규칙-테스트-같은-모듈-안-허용되지-않는-import">APP-945</issue>, <issue id="80111786-ade6-40e4-a146-76c0ad187934" href="https://linear.app/minswon/issue/APP-993/realtime-소속-판정과-공용-커널-목록">APP-993</issue>
* PRD: docs `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`

Source: PRO-57-I04 · docs `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/docs/issues/PRO-57-I04-boundary-rule-tests.md` @ `cf3a2a9`
```

### Linear 댓글 원문

#### 댓글 2a18266c-2fa5-4f48-9059-82ef50628ad4

```json
{
  "id": "2a18266c-2fa5-4f48-9059-82ef50628ad4",
  "attachments": [],
  "createdAt": "2026-10-07T12:13:34.933Z",
  "updatedAt": "2026-10-07T12:13:34.768Z",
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
프로젝트 브랜치에 squash 했습니다: e3941d31

**된 것**
- `BoundaryRuleTest`(Kotest 단위, Spring·컨테이너 없이 0.1초)가 소스 import 로 도메인 후방 import·도메인 순환·층 순서에 없는 도메인·새 엔티티 선언·낡은 허용 목록 항목을 판정합니다. 허용 목록은 후방 import 68줄(파일 35개, Querydsl Q 교차 조인 12줄은 `q-join` 으로 구분)과 엔티티 선언 파일 60개입니다. main 소스는 바꾸지 않았습니다.
- 일부러 위반을 넣어 실패 출력을 직접 확인하고 되돌렸습니다: 후방 import(`note` → `analysis`), 순환, 목록 밖 새 엔티티, 소스에 없는 낡은 항목(각각 파일·규칙 이름 출력).
- `harness/rules/architecture.md` 의 「감지기는 리뷰뿐」을 `PackageLayoutTest`(Service→Service)와 이 테스트가 이미 잡는 사실로 고쳤습니다.
- 기준선 대조: 계약·리스너·인벤토리 동일, 테스트는 새 시험만 증가. 전체 `./gradlew spotlessCheck build` 통과(2941건 실패 0, 4분 10초), APP-946·953 위에서 다시 맞춘 뒤 규칙 테스트 재통과.

**설계와 달라진 것(③)**
- 이슈 문장의 「presentation(api·realtime 소속)」 제외를 `common/presentation/` 4파일(여러 도메인을 아는 조립 지점, APP-986 이 정할 일)로만 좁혀 해석했습니다. 문서가 후방 간선으로 올린 presentation(노트 ws → analysis·proposal DTO, integration → auth)은 판정에 넣었습니다.
- 층 순서는 문서의 표와 import 방향으로 다시 정했습니다(표에 없는 도메인 사이는 import 방향 기준).

**남은 위험**: import 줄만 읽어 타입 추론·전체 이름 표기만으로 생기는 의존은 못 봅니다(단독 컴파일이 잡음). 병행 브랜치가 후방 import·엔티티 선언을 더하면 목록과 어긋나 빨개지고, 늦게 병합하는 쪽이 목록을 맞춰야 합니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-964",
  "uuid": "5bd3b775-41d3-4852-969e-a7e8efe9a79c",
  "title": "경계 규칙 테스트 — 후방 import · 순환 · 새 엔티티 금지",
  "projectMilestone": {
    "id": "8e122129-2845-418a-af2e-a25103c5a59a",
    "name": "1단계 · 단일 모듈 안 의존 해체와 준비"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-964/경계-규칙-테스트-후방-import-순환-새-엔티티-금지",
  "gitBranchName": "feature/app-964-경계-규칙-테스트-후방-import-순환-새-엔티티-금지",
  "createdAt": "2026-10-07T11:06:17.767Z",
  "updatedAt": "2026-10-07T15:50:38.128Z",
  "archivedAt": null,
  "completedAt": "2026-10-07T12:13:36.872Z",
  "startedAt": "2026-10-07T11:53:53.229Z",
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
      "id": "b56c5388-a43a-4fd5-b0ee-0a1db36a0a7e",
      "title": "[APP-964] 경계 규칙 테스트 — 후방 import · 순환 · 새 엔티티 금지",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/364"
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
      "startedAt": "2026-10-07T11:06:17.767Z",
      "endedAt": "2026-10-07T11:30:30.180Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-07T11:30:30.180Z",
      "endedAt": "2026-10-07T11:53:53.249Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-07T11:53:53.249Z",
      "endedAt": "2026-10-07T12:13:36.900Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-07T12:13:36.900Z",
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
        "id": "APP-993",
        "title": "realtime 소속 판정과 커널 목록"
      },
      {
        "id": "APP-945",
        "title": "모듈 경계 규칙 테스트"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-989",
        "title": "영속 구현의 persistence 모듈 이전"
      },
      {
        "id": "APP-973",
        "title": "core 이동 0 — realtime 이 쓰는 커널"
      },
      {
        "id": "APP-963",
        "title": "core 이동 3 — analysis · project · agent 도메인"
      },
      {
        "id": "APP-951",
        "title": "core 이동 1 — workspace · user · outbox · notification · auth · integration"
      }
    ],
    "duplicateOf": null
  }
}
```
