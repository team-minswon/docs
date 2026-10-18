# APP-945 — 모듈 경계 규칙 테스트

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-945/모듈-경계-규칙-테스트)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

모듈 의존은 컴파일이 막지만 같은 모듈 안 패키지 규칙과 임시 규칙은 막지 못한다.

## 하는 것

- [ ] <issue id="5521f9a0-e99a-4366-a9bf-e0057697f103" href="https://linear.app/minswon/issue/APP-946/경로에-독립적인-테스트-소스설정계약-파일을-읽는-테스트">APP-946</issue> 의 소스 루트 helper 가 설정의 모듈 선언에서 얻은 모듈 폴더 목록을 돌려주게 연결하고, 소스를 읽는 규칙 테스트가 모두 그 helper 를 거치게 한다. 소스가 0개이면 실패한다. 다른 모듈의 소스를 함께 읽어야 하는 규칙(`@Scheduled` 의 풀 이름이 실제 빈을 가리키는지)은 모든 모듈을 한꺼번에 읽는다. helper 가 돌려준 main 소스 수가 모듈별 `src/main/kotlin` 의 추적 파일 수(`git ls-files`)의 합과 같음을 단언해 한 모듈이 빠져 입력이 줄어든 채 통과하는 것을 막는다
- [ ] 모듈이 컴파일로 못 막는 규칙을 둔다: `domain`·`application` 이 `presentation` 을 import 하지 않는다, `presentation` 이 `infra` 를 import 하는 것은 허용 목록(<issue id="b501cd5f-b7f0-42c5-8339-b358e80a5678" href="https://linear.app/minswon/issue/APP-980/presentation-의-infra-직접-의존-정리-모듈-경계를-넘는-것만-끊기">APP-980</issue> 가 같은 모듈의 어댑터로 표시한 항목 등)에 있는 것뿐이다, 공용 계층의 `domain`·`application` 이 `infra` 패키지를 import 하는 것은 허용 목록(<issue id="411671d0-ad0f-4e1c-b8d1-83520bc0d549" href="https://linear.app/minswon/issue/APP-950/공용-계층의-jpa-임시-허용-제거와-경계-허용-목록-비우기">APP-950</issue> 까지 남는 감사 기반 타입 등)에 있는 것뿐이다
- [ ] <issue id="5bd3b775-41d3-4852-969e-a7e8efe9a79c" href="https://linear.app/minswon/issue/APP-964/경계-규칙-테스트-도메인-후방-import-순환-임시-규칙">APP-964</issue> 의 새 엔티티 선언 규칙(현재 파일 목록 기준)을 공용 계층 소스 기준으로 바꾼다: 공용 계층에 허용 목록 밖의 엔티티 선언을 추가하면 실패하고, 영속 모듈에 새 엔티티를 두는 것(<issue id="c0c4e62d-9d91-432d-9638-3cec6b7bfe62" href="https://linear.app/minswon/issue/APP-949/영속-분리-기반-감사-기반-클래스-식별자-부여-조회-투영-규약-알림으로-증명">APP-949</issue> 이후의 영속 분리)은 막지 않는다
- [ ] 허용 목록을 모듈 구조에 맞게 갱신한다
- [ ] 이 초안이 바꾸는 규칙 문서를 같은 PR 에서 고친다

## 안 하는 것

* 허용 목록 항목 해소

## 완료 기준

- [ ] 규칙을 어기는 import 를 어느 모듈 소스에 넣어도 위반 파일과 규칙 이름이 출력되며 실패한다
- [ ] 모듈 소스 폴더를 비워 두면(소스 0개) 규칙 테스트가 실패한다(빈 입력으로 조용히 통과하지 않는다)
- [ ] 공용 계층 소스에 허용 목록 밖의 엔티티 선언을 넣으면 파일 이름과 규칙 이름을 출력하며 실패하고, 영속 모듈 소스에 같은 선언을 넣으면 통과한다
- [ ] 모듈 목록에서 하나를 일부러 빼면 소스 수 단언이 실패한다(규칙 테스트가 줄어든 입력으로 조용히 통과하지 않는다)
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

---

* 선행: <issue id="4d53b952-449d-4696-b450-92ad38279a96" href="https://linear.app/minswon/issue/APP-1000/빈-모듈-선언-의존-방향-설정-querydslksp-수직-절편">APP-1000</issue>, <issue id="5bd3b775-41d3-4852-969e-a7e8efe9a79c" href="https://linear.app/minswon/issue/APP-964/경계-규칙-테스트-도메인-후방-import-순환-임시-규칙">APP-964</issue>
* 후속: <issue id="411671d0-ad0f-4e1c-b8d1-83520bc0d549" href="https://linear.app/minswon/issue/APP-950/공용-계층의-jpa-임시-허용-제거와-경계-허용-목록-비우기">APP-950</issue>, <issue id="b032e49a-ab65-4676-8c7c-46e78d7bf483" href="https://linear.app/minswon/issue/APP-982/api-모듈-이전-응답-봉투-전역-예외-핸들러-보안-체인-인증-컨트롤러">APP-982</issue>, <issue id="b10d0e88-f084-498c-bd5a-a4947dcaaeb4" href="https://linear.app/minswon/issue/APP-973/공용-계층-이동-0-realtime-이-쓰는-커널노트-전사-워크스페이스-멤버십-공통-타입">APP-973</issue>
* PRD: docs `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`

Source: PRO-57-I23 · docs `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/docs/issues/PRO-57-I23-module-boundary-rule-tests.md` @ `cf3a2a9`
```

### Linear 댓글 원문

#### 댓글 b5b0cb77-0e2d-4aa9-9528-99b6df31d2e5

```json
{
  "id": "b5b0cb77-0e2d-4aa9-9528-99b6df31d2e5",
  "attachments": [],
  "createdAt": "2026-10-07T14:56:06.478Z",
  "updatedAt": "2026-10-07T14:56:06.351Z",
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
커밋: 프로젝트 브랜치 `d21e35c3`

**된 것**
- `RepoLayout` 이 읽을 모듈을 폴더 탐색이 아니라 `settings.gradle.kts` 의 `include(...)` 선언에서 얻습니다(주석·`includeBuild` 제외, 조립 모듈 `root` 가 맨 앞). `moduleSources()` 가 파일과 소속 모듈을 함께 돌려주고, 빈 모듈 폴더는 건너뛰되 소스가 전부 없으면 실패합니다. 소스를 읽는 규칙 테스트는 이미 전부 `RepoLayout.current` 를 거치고 있어 호출부는 바꾸지 않았고 `@Scheduled` 풀 이름 대조도 모든 모듈을 한꺼번에 읽습니다
- `RepoLayoutTest`: helper 가 돌려준 main 소스 수 == 모듈별 `git ls-files` 합 단언, 모듈 목록에서 `api` 를 빼면 단언이 실패하는 시험(임시 git 저장소)
- 새 `ModuleBoundaryRuleTest` 규칙 셋: **계층 역방향 import**(domain·application → presentation 금지, 모든 모듈, 허용 목록 없음, 현재 위반 0) / **presentation 의 infra import**(허용 목록 `presentation-infra-imports.txt` 35줄, 항목마다 끊는 이슈를 적고 낡은 줄은 실패로 센다) / **공용 계층의 infra import**(`core` 의 domain·application → infra 금지, 허용 목록 `core-infra-imports.txt` 는 `AuditableEntity`(APP-950) 한 줄)
- `BoundaryRuleTest` 의 새 엔티티 선언 규칙을 영속 모듈(`persistence`) 밖 소스 기준으로 바꿨습니다: 공용 계층(core)에 허용 목록 밖 엔티티를 더하면 실패하고 영속 모듈에 두는 것은 통과합니다
- 음성 시험(임시 변경 후 원복): 위반 import 는 `[계층 역방향 import] …/zx/application/A.kt (모듈 api): …` 처럼 파일 경로와 규칙 이름을 찍으며 실패 / core 의 엔티티는 `[새 엔티티 선언]` 으로 실패하고 persistence 에 둔 같은 선언은 통과 / 모듈 하나를 빼면 소스 수 단언이 `AssertionError`
- `harness/rules/architecture.md` 갱신, 기록은 `docs/issues/APP-945-module-boundary-rule-test/plan.md`
- `./gradlew spotlessCheck build` 전체 통과(3분 32초, 프로젝트 브랜치 `ce527638` 위). 이후 `985f44ae`(APP-961, 테스트 파일 추가뿐) 위로 다시 rebase 해 규칙·경계 테스트 묶음(`ModuleBoundaryRuleTest`·`RepoLayoutTest`·`BoundaryRuleTest`·`RealtimeOwnershipRuleTest`·`PackageLayoutTest`)을 재실행해 통과했고 전체 빌드는 다시 돌리지 않았습니다. 기존 테스트 이름의 삭제·변경은 없고 추가만 있습니다(diff 로 확인)

**안 된 것**
- 「소스 0개 실패」는 저장소 전체를 비우는 실제 시험을 못 돌렸습니다(main 컴파일이 먼저 깨짐). 단위 시험(`RepoLayoutTest`)으로만 확인했습니다
- 계약·리스너·인벤토리 대조는 따로 돌리지 않았습니다. `git diff HEAD -- src/main` 이 비어 main 소스·계약을 건드리지 않았습니다
- 허용 목록 항목 해소는 범위 밖입니다

**설계와 달라진 것**
1. **공용 계층 규칙은 루트(조립 모듈) 소스를 안 봅니다.** 이동 전 루트에는 같은 도메인의 `application → infra` import 가 약 150줄 있어 규칙에 담으면 허용 목록이 이동 이슈마다 수백 줄씩 갱신되고, 그 import 는 파일이 모듈로 갈릴 때 컴파일이 막습니다. 규칙은 `core` 에 소스가 들어오는 순간부터 걸립니다
2. **`core-infra-imports.txt` 는 낡은 줄 검사를 하지 않습니다**(core 가 비어 있어 줄이 0건을 가리키는 것이 정상이고 강제하면 이동 순서가 묶임). 「줄이기만」 원칙의 예외입니다
3. **`shared` 의 `infra` 는 규칙이 세지 않습니다.** 첫 빌드가 APP-974(Properties·실행기 이름을 `shared/infra` 로 이동) 병합 뒤에 실패해(옛 Properties 5줄이 낡음, 새 `shared.infra.*` import 5곳이 걸림) 허용 목록의 옛 5줄을 지우고 `shared` 대상을 규칙에서 제외했습니다. `shared` 는 모든 도메인이 쓰는 공용 계층이라 presentation 이 그 설정 타입을 읽는 것은 막을 대상이 아닙니다. 자체 시험에 이 경우를 더했습니다
4. 끊는 이슈 번호는 기존 허용 목록과 같은 docs 초안 번호(I19=APP-980, I20=APP-986, I46=APP-950)로 적었고 헤더에 APP 번호를 병기했습니다

**남은 위험**
- `architecture.md`, `boundary/*.txt`, `BoundaryRuleTest.kt`, `RepoLayout.kt` 는 I19 와 이동 이슈들이 병렬로 건드릴 수 있어 충돌 가능성이 있습니다
- presentation 규칙은 같은 모듈에 남는 어댑터와 모듈을 넘는 의존을 구분하지 못합니다. APP-980 이 줄을 지우거나 근거를 적어야 합니다
- gradle 실행 중 KSP 증분 캐시 오류가 한 번 났고 `build/kspCaches` 를 지워 풀었습니다(코드 문제 아님)
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-945",
  "uuid": "ca60956c-1716-4bf8-b73a-128ce7741a03",
  "title": "모듈 경계 규칙 테스트",
  "projectMilestone": {
    "id": "fd0c75e1-b1b8-405d-bc39-cf85ae22c4a7",
    "name": "2단계 · 모듈 컷과 이전"
  },
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-945/모듈-경계-규칙-테스트",
  "gitBranchName": "feature/app-945-모듈-경계-규칙-테스트",
  "createdAt": "2026-10-07T11:05:51.122Z",
  "updatedAt": "2026-10-07T15:54:13.657Z",
  "archivedAt": null,
  "completedAt": "2026-10-07T14:56:26.310Z",
  "startedAt": "2026-10-07T14:27:04.854Z",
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
      "id": "6f753d05-96aa-493d-b35a-7cf69747af1f",
      "title": "[APP-945] 모듈 경계 규칙 테스트",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/381"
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
      "startedAt": "2026-10-07T11:05:51.122Z",
      "endedAt": "2026-10-07T11:30:43.959Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-07T11:30:43.959Z",
      "endedAt": "2026-10-07T14:27:04.875Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-07T14:27:04.875Z",
      "endedAt": "2026-10-07T14:56:26.328Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-07T14:56:26.328Z",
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
        "id": "APP-973",
        "title": "core 이동 0 — realtime 이 쓰는 커널"
      },
      {
        "id": "APP-950",
        "title": "core 의 JPA 임시 허용 제거"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-964",
        "title": "경계 규칙 테스트 — 후방 import · 순환 · 새 엔티티 금지"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-949",
        "title": "영속 분리 기반 — 감사 기반 · 식별자 · 투영 규약"
      },
      {
        "id": "APP-1001",
        "title": "전사 STOMP·스케줄러·Soniox 의 realtime 이전 (M1)"
      }
    ],
    "duplicateOf": null
  }
}
```
