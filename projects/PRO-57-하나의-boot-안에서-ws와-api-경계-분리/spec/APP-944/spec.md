# APP-944 — 시작 시점 기준선 — 테스트 결과 · 계약 해시 · 리스너·빈 인벤토리

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-944/시작-시점-기준선-테스트-결과-계약-해시-리스너빈-인벤토리)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

모듈로 나누기 전에는 「이동 전과 같은 동작」을 판정할 기준이 없다. 테스트 결과, 계약 산출물, 이벤트 리스너 처리 시점이 기록돼 있지 않다. 이 초안이 끝나면 이후 모든 이슈가 같은 기준선과 같은 비교 명령으로 대조할 수 있다.

## 하는 것

- [ ] 전체 테스트 결과(통과·실패 목록, 기존 불안정 테스트 표시), REST 계약 산출물과 루트 `asyncapi.yml` 의 해시, 이벤트 리스너별 처리 시점 목록을 계획 폴더(`docs/issues/APP-N-<slug>/`)에 남기고 각각을 다시 만드는 명령을 같은 곳에 적는다. 리스너 목록은 <issue id="2f807ad2-fcb9-4e80-ace0-47807e5c2b10" href="https://linear.app/minswon/issue/APP-969/이벤트-처리-시점-기준선-테스트-동기-커밋-뒤-비동기-직접-aftercommit">APP-969</issue> 가 테스트로 승격하는 입력이다
- [ ] 계약 산출물 비교는 같은 `dev` 커밋 X 에서 이동 전(X 의 워크트리)과 이동 후(X 를 병합한 프로젝트 브랜치)를 각각 `./gradlew clean openapi3` 로 빌드해 해시를 맞대는 명령으로 정의한다. 프로젝트 브랜치가 `dev` 를 따라갈 때마다 X 를 바꿔 다시 돌리는 절차와 갱신 기록 위치를 같은 곳에 적는다
- [ ] 기동한 서버 컨텍스트의 인벤토리(REST·STOMP 매핑, 빈 클래스에 선언된 `@Scheduled` 작업과 실행기 풀 이름, 큐 리스너, 이벤트 리스너, 빈 이름 목록, `@Profile`·`@Conditional*` 이 걸린 설정 클래스와 조건부 빈의 등록 여부)를 파일로 남기고 다시 만드는 명령을 같은 곳에 적는다. 검사 프로파일에는 `@Scheduled` 처리기가 없어 처리기가 돌려주는 등록 목록은 비어 나오므로 스케줄 작업은 빈 클래스의 어노테이션을 반사로 읽어 만든다. 모듈로 나눈 뒤 빈이나 엔드포인트가 조용히 빠지는 것을 판정하는 기준이다

## 안 하는 것

* 모듈 분할
* 기준선과 다른 테스트의 수정이나 삭제

## 완료 기준

- [ ] 세 기준선(테스트 결과·계약 해시·리스너 목록)과 각각의 재생성 명령이 계획 폴더에 있고, 다시 실행하면 같은 해시와 같은 목록이 나온다
- [ ] 같은 `dev` 커밋의 이동 전·후 산출물이 같으면 비교 명령이 차이 없음을 출력하고 종료 코드 0 으로 끝난다
- [ ] `asyncapi.yml` 에서 한 글자를 일부러 바꾸면 비교 명령이 다른 파일 이름을 출력하고 0 이 아닌 종료 코드로 끝난다
- [ ] 인벤토리를 다시 만들면 같은 목록이 나오고 스케줄 작업 목록이 비어 있지 않으며, 빈 하나를 일부러 컴포넌트 스캔 범위 밖으로 빼면 비교 명령이 빠진 이름을 출력하고 0 이 아닌 종료 코드로 끝난다

## 위험과 열린 질문

계약이 합법적으로 바뀌는 병행 브랜치가 병합되면 기준선이 달라진다. 이때는 기준 커밋을 갱신하고 이 사실을 기록한다.

---

* 선행: 없음
* 후속: <issue id="5521f9a0-e99a-4366-a9bf-e0057697f103" href="https://linear.app/minswon/issue/APP-946/경로에-독립적인-테스트-소스설정계약-파일을-읽는-테스트">APP-946</issue>, <issue id="21c125d3-f591-4617-a492-e13c89443206" href="https://linear.app/minswon/issue/APP-953/빌드-공통-설정-추출-build-logic-규약-플러그인-버전-카탈로그">APP-953</issue>, <issue id="2f807ad2-fcb9-4e80-ace0-47807e5c2b10" href="https://linear.app/minswon/issue/APP-969/이벤트-처리-시점-기준선-테스트-동기-커밋-뒤-비동기-직접-aftercommit">APP-969</issue>, <issue id="bb30e34a-ffb1-4a4b-a295-62fe5172e3f3" href="https://linear.app/minswon/issue/APP-971/영속-동작-고정-테스트-전사-세션-전사-발화-노트">APP-971</issue>, <issue id="46c4172b-eb52-4a2a-9338-8f26a8d1946a" href="https://linear.app/minswon/issue/APP-975/영속-동작-고정-테스트-아웃박스-임대-채팅-턴">APP-975</issue>, <issue id="f216c3c3-6a08-4f39-9281-29428941e9ac" href="https://linear.app/minswon/issue/APP-961/영속-동작-고정-테스트-회의-검토본">APP-961</issue>
* PRD: docs `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`

Source: PRO-57-I01 · docs `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/docs/issues/PRO-57-I01-baseline-test-contract-listener-timing.md` @ `cf3a2a9`
```

### Linear 댓글 원문

#### 댓글 e3a712e9-55ca-402e-905b-847c1dd4ab90

```json
{
  "id": "e3a712e9-55ca-402e-905b-847c1dd4ab90",
  "attachments": [],
  "createdAt": "2026-10-07T11:40:38.610Z",
  "updatedAt": "2026-10-07T11:40:38.583Z",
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
프로젝트 브랜치(`pro-57/하나의-boot-안에서-ws와-api-경계-분리`)에 squash 했습니다: e0ee79ef

**된 것**
- 기준선 4종(테스트 결과 2924건·계약 해시·리스너 목록 63줄·컨텍스트 인벤토리)과 재생성·비교 스크립트가 `docs/issues/APP-944-baseline-test-contract-listener-timing/` 에 있습니다. 같으면 종료 코드 0, 다르면 1.
- 완료 기준 4개를 직접 시험했습니다: 재생성 시 같은 해시·목록, 같은 커밋 이동 전·후 비교 0 종료, `asyncapi.yml` 한 글자 변경 시 비 0 종료(되돌림 확인), 스케줄 작업 13건 인벤토리에서 빈 하나를 빼면 빠진 이름을 출력하고 비 0 종료.
- `./gradlew spotlessCheck build` 통과(2분 48초, 2924건 실패 0). 기준 커밋 `c0c98a8a` 단독 대비 차이는 새 `ContextInventoryIT` 한 건뿐입니다.

**안 된 것·남은 위험**
- 기준은 커밋 X(`c0c98a8a`)에 묶여 있어 병행 브랜치가 계약·이벤트·스케줄을 바꿔 `dev` 로 들어오면 `plan.md` 절차대로 기준을 함께 갱신해야 합니다.
- 리스너 목록은 정규식으로 소스를 읽어 변수·메서드 참조로 넘긴 이벤트 타입은 풀지 못합니다.
- `@Order` 가 있는 리스너가 없어 같은 이벤트의 순서는 빈 등록 순서가 정합니다(`ContextClosedEvent`: 채팅 스트림 펌프가 먼저, 드레인 스케줄러가 나중). 모듈 분리 때 바뀔 수 있어 `plan.md` 에 입력으로 적었습니다.
- 인벤토리는 검사 프로파일 기준이고 비교에 Docker 와 약 20초가 듭니다.

**설계와 달라진 것**: 없습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-944",
  "uuid": "1d0273cd-045c-4414-acc9-eeb6ad774f73",
  "title": "시작 시점 기준선 — 테스트 결과 · 계약 해시 · 리스너·빈 인벤토리",
  "projectMilestone": {
    "id": "8e122129-2845-418a-af2e-a25103c5a59a",
    "name": "1단계 · 단일 모듈 안 의존 해체와 준비"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-944/시작-시점-기준선-테스트-결과-계약-해시-리스너빈-인벤토리",
  "gitBranchName": "feature/app-944-시작-시점-기준선-테스트-결과-계약-해시-리스너빈",
  "createdAt": "2026-10-07T11:05:47.446Z",
  "updatedAt": "2026-10-07T19:56:43.142Z",
  "archivedAt": null,
  "completedAt": "2026-10-07T11:40:39.930Z",
  "startedAt": "2026-10-07T11:11:14.671Z",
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
      "id": "e791f37f-044c-4f4d-81cb-886b4e9139e7",
      "title": "[APP-944] 시작 시점 기준선 — 테스트 결과 · 계약 해시 · 리스너·빈 인벤토리",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/361"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-07T11:05:47.446Z",
      "endedAt": "2026-10-07T11:11:14.693Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-07T11:11:14.693Z",
      "endedAt": "2026-10-07T11:40:39.951Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-07T11:40:39.951Z",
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
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1001",
        "title": "전사 STOMP·스케줄러·Soniox 의 realtime 이전 (M1)"
      },
      {
        "id": "APP-995",
        "title": "노트 토픽의 realtime 이전"
      },
      {
        "id": "APP-973",
        "title": "core 이동 0 — realtime 이 쓰는 커널"
      }
    ],
    "duplicateOf": null
  }
}
```
