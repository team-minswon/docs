# 소진된 요약 접수의 재요청

> 요약 접수가 경합으로 소진되거나 큐가 거부해도, 변경이 멈춘 뒤 요약이 스스로 최신 판으로 따라간다.

- 이슈: [APP-833](https://linear.app/minswon/issue/APP-833)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음
- 근거 계약·ADR: 없음
- 읽은 문서: docs `origin/main @ 64aa2c2` · server `dev @ 70d24678`
- 구현: heymoa-server PR #330 (`dev` 병합 후 `13f54d06`)
- 선행: [APP-831](../APP-831/spec.md) — 접수 재시도를 늘리고 소진을 WARN으로 낮췄다. 거기서 받아들인 위험을 이 문서가 닫는다

## 문제

APP-831 뒤에도 접수가 끝내 실패하는 경로가 둘 있다. 둘 다 실패한 접수를 다시 시도할 계기가 없다.

- 접수 재시도가 상한까지 락 경합에 진다(`RequestProjectSummaryOnKnowledgeChanged.request`의 `ConcurrencyFailureException` 분기).
- 분석 dispatch executor의 큐가 차서 접수를 넘기지 못한다(`on`의 `TaskRejectedException` 분기).

운영에서 할 일 23건을 약 12초에 완료했을 때는 소진이 없었다(2026-10-02 10:10 KST, 로그 확인). lab에서 할 일 60개를 동시 12로 완료하자 소진 WARN이 9건 났다. 마지막 변경의 접수가 소진되면, 그 뒤 변경이 없는 한 요약은 앞선 판으로 `SUCCEEDED`에 `stale`로 남고 알람도 없다. 이 경우를 APP-831은 받아들인 위험으로 적었는데, 고칠 수 있는 것을 남긴 판단이어서 이 이슈로 닫는다.

닫을 수 있는 이유는 `RequestProjectSummaryHandler.request`의 성질이다. 이 메서드는 이벤트가 아니라 **실행 시점의 프로젝트 판**을 읽고, 이미 그 판으로 요청했으면(`requested == current`) 아무것도 하지 않는다. 같은 이벤트로 몇 번을 불러도 결과가 같다.

## 설계

실패한 접수를 시간을 두고 다시 부른다. 이벤트를 다시 만들지 않고 같은 이벤트로 `handler.request`를 다시 실행한다.

- 리스너가 두 실패(경합 소진, 큐 거부)를 같은 `retryLater` 한 곳으로 모은다. 지금까지 몇 번째 재요청인지(`round`)를 들고 있다.
- `retryLater`는 `round`가 상한 미만이면 따로 둔 스케줄러에 "간격 뒤에 `dispatch(event, round + 1)`"을 예약하고 WARN을 남긴다. 상한을 넘으면 재요청을 포기했다고 WARN으로 남기고 끝낸다.
- 간격과 상한은 `AnalysisProperties`로 받는다(`summaryRedispatchDelay`, `summaryRedispatchRounds`). 기다리는 시간을 코드에 박지 않는다는 이 레포의 규칙이고, 시험은 스케줄러를 가짜로 바꿔 대기를 건너뛴다. 값은 코드와 `application.yml`이 정본이다.
- 기다리는 일은 스레드 하나짜리 전용 스케줄러(`ThreadPoolTaskScheduler`)가 맡고, 때가 되면 `dispatch`가 접수를 기존 dispatch executor에 넘긴다. 접수를 하는 스레드가 쉬지 않으므로 APP-831의 시도 사이 대기와 달리 dispatch 스레드를 점유하지 않는다.
- 같은 프로젝트의 소진이 여럿 나도 재요청은 서로를 막지 않는다. 먼저 도는 재요청이 최신 판으로 접수하면 나머지는 `requested == current`로 아무것도 하지 않는다. 그래서 옛 이벤트의 재요청이 몇 번을 지든 마지막 변경 하나의 재요청만 살아남으면 요약은 최신으로 간다.
- 접수 안의 시도 사이 대기와 재시도(APP-831)는 그대로 둔다. 이 설계는 그 위에 한 겹을 더한다.
- 종료 중인 스케줄러가 예약을 거부하면(`TaskRejectedException`) 예외를 내보내지 않고 "예약하지 못했습니다" WARN으로 끝낸다. 호출 스레드가 모르는 실패가 되지 않게 하려는 것이고 구현 검토(codex)에서 확정했다. 값은 간격 2초·횟수 3으로 정했고 정본은 `AnalysisProperties`와 `application.yml`이다.

검증은 시험을 먼저 쓴다.

- 단위(`RequestProjectSummaryOnKnowledgeChangedTest`): 가짜 스케줄러가 예약한 일을 모아 두고 시험이 직접 돌린다. 소진과 큐 거부 모두 재요청이 예약되는 것, 예약된 일이 돌면 `handler.request`를 다시 부르는 것, 상한을 넘으면 더 예약하지 않고 포기 WARN을 남기는 것, 성공하면 아무것도 예약하지 않는 것을 확인한다.
- lab: 같은 연속 완료 시험(할 일 60개, 동시 12)에서 요약이 승인 판과 같은 판의 `SUCCEEDED`로 끝나는 것을 DB로 본다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 접수 재시도 상한을 더 키운다 | 대기 동안 dispatch 스레드(둘)를 잡고, 버스트가 길면 어떤 상한도 모자랄 수 있다. 또 큐 거부는 못 푼다 |
| 요약을 읽을 때 낡았으면 그 자리에서 재요청한다 | 읽는 쪽(내부 에이전트 조회)에 쓰기가 생기고, 아무도 읽지 않는 요약은 낡은 채 남는다 |
| 주기적으로 낡은 요약을 훑는 스위퍼를 둔다 | 새 스케줄러·쿼리·락이 필요하고 인스턴스가 둘이라 중복 요청을 막아야 한다. 이 문제는 소진을 낸 그 프로세스가 직접 다시 부르면 풀린다 |
| 같은 프로젝트의 접수를 직렬화하거나 합친다 | 구조 변경이다. APP-831에서도 후속으로 미뤘고, 재요청이 소진의 결과를 닫으므로 급하지 않다 |
| 소진을 ERROR로 되돌려 사람이 부른다 | 재요청이 닫을 수 있는 일에 사람을 부르게 된다. 알람 소음이라는 APP-831의 문제로 돌아간다 |

## 범위 밖

- 같은 프로젝트의 접수 직렬화·합치기.
- 재요청 간격의 지수 증가. 간격은 고정이고 횟수로 상한을 둔다.
- 소진 WARN의 알람화. 재요청이 소진을 닫으므로 포기 WARN만 남는 드문 경우가 관측되면 그때 다룬다.
- 재배포로 프로세스가 죽는 경우. 예약된 재요청은 메모리에 있어 사라진다. 이는 접수 executor의 기존 한계(`AnalysisDispatchExecutorConfig`의 종료 정책)와 같고, 다음 변경 계기나 읽을 때 stale 표시로 남는다.

## 실패와 되돌리기

- 감지: WARN `개념 요약 접수를 다시 요청합니다`(예약)와 `재요청을 포기했습니다`(소진)의 빈도. 포기 WARN이 실제로 나오면 상한이 모자란 것이다.
- 재요청이 몰려 접수 큐를 더 채울 수 있다. 재요청은 최신 판 하나로 합쳐지는 멱등 호출이고 상한이 있어 증폭이 제한된다. 큐가 또 차면 같은 경로로 다시 예약된다.
- 전용 스케줄러의 예약 작업은 프로세스 메모리에 있다. 종료 시 버려지고 데이터는 바뀌지 않는다.
- 구현 검토가 이 한계를 다시 짚었다. 변경이 막 끝난 직후 마지막 접수가 소진되고 2초 안에 그 태스크가 교체되면 재요청이 사라지고, 그 뒤 변경이 없으면 요약은 낡은 채 남는다. 받아들이는 위험이고 `stale` 표시가 받친다. 영속이 필요해지면 검토한 다른 안의 스위퍼를 후속으로 다룬다.
- 같은 검토가 두 태스크의 동시 재요청이 요청 행을 둘 만들 수 있다고 지적했다. `RequestProjectSummaryHandler`가 잠금 없이 판단하는 기존 성질(코드 주석에 적혀 있다)이고 이 변경이 악화시키지 않아 범위 밖이다. 큐 포화가 이어질 때 재요청이 큐를 다시 압박한다는 지적은 횟수 상한이 있고 운영 큐 체류 자료가 없어 추정으로 둔다.
- 되돌리기: 코드만 바뀌고 데이터·스키마·계약 변경이 없다. 직전 이미지 태그로 ECS 태스크 정의를 되돌리면 끝난다. 못 되돌리는 지점은 없다.

## 열린 질문

없음. 간격과 횟수의 값은 구현에서 정하고 정본은 `AnalysisProperties`와 `application.yml`이다.

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-833/연속-완료로-요약-접수-재시도가-소진되면-요약이-다시-요청되지-않아-낡은-채-남습니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

[APP-831](<https://linear.app/minswon/issue/APP-831>) 은 요약 접수의 락 경합 재시도를 3회로 늘리고 소진을 WARN 으로 낮췄습니다. 운영에서 할 일 23건을 12초 안에 완료했을 때 ERROR 0건·요약 `SUCCEEDED` 로 끝났습니다(2026-10-02 10:10 KST). 그러나 lab 에서 동시 12로 60개를 완료하면 소진이 9건 나왔고, 마지막 변경의 접수가 3번 모두 지면 그 뒤 변경이 없는 한 요약을 다시 요청할 계기가 없어 요약이 낡은 채 남습니다. 소진은 WARN 이라 사람도 모릅니다. 큐가 차서 `TaskRejectedException` 으로 접수를 못 넘기는 기존 경로(`RequestProjectSummaryOnKnowledgeChanged.on`)도 같습니다.

요약 요청(`RequestProjectSummaryHandler.request`)은 실행 시점의 최신 판을 읽고 이미 그 판으로 요청했으면 아무것도 하지 않는 멱등 동작입니다. 그래서 소진된 뒤 잠깐 있다가 다시 요청해도 안전합니다. 끝나면 마지막 변경의 요약은 접수 경합이나 큐 거부가 있었어도 변경이 멈춘 뒤 스스로 최신으로 따라갑니다.

## 하는 것

- [ ] 접수가 경합으로 소진되거나 큐가 거부하면 짧은 간격을 두고 정해진 횟수까지 다시 요청합니다. 간격과 횟수는 `AnalysisProperties` 에서 받습니다
- [ ] 횟수를 다 쓰고도 못 하면 재요청을 포기했다고 WARN 으로 남깁니다
- [ ] 다시 요청하는 일은 접수 executor 가 아니라 따로 둔 스케줄러가 때를 재서 executor 에 넘깁니다. 기다리는 동안 dispatch 스레드를 잡지 않습니다
- [ ] 시험을 먼저 씁니다. 리스너 단위 시험(소진·큐 거부 시 재요청이 예약되고, 예약된 일이 돌면 다시 요청하며, 횟수를 넘으면 포기)과 lab 연속 완료 시험으로 최종 요약 판이 승인 판과 같음을 봅니다

## 안 하는 것

* 같은 프로젝트 접수의 직렬화·합치기
* 소진 WARN 의 알람화(재요청이 소진을 닫으므로)
* 재요청 간격 지수 증가

## 완료 기준

- [ ] 소진·큐 거부 때 재요청이 예약되고 횟수 제한을 지키는 시험이 통과합니다
- [ ] `./gradlew spotlessCheck build` 가 통과합니다
- [ ] lab 연속 완료 시험(할 일 60개 동시 12)에서 요약이 승인 판과 같은 판의 `SUCCEEDED` 로 끝납니다

우선순위는 3 Medium 입니다. 사용자에게 보이는 것은 낡은 요약이고 드물게만 일어나지만 사람이 모르는 상태라 낮추지 않았습니다.

---

* 선행: 없음
* 후속: 없음
* 관련: [APP-831](<https://linear.app/minswon/issue/APP-831>)
```

### Linear 댓글 원문

#### 댓글 1333bd59-13b8-4558-a9ff-ac80d64a5fb2

```json
{
  "id": "1333bd59-13b8-4558-a9ff-ac80d64a5fb2",
  "attachments": [],
  "createdAt": "2026-10-02T01:49:05.569Z",
  "updatedAt": "2026-10-02T01:49:05.529Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/330 (dev `13f54d06`, 운영 td:70)

**된 것**
- 요약 접수가 경합 재시도(APP-831)를 다 쓰고도 지거나, 분석 큐가 가득 차 거부되면 2초 간격으로 최대 3번 다시 요청합니다. 요청 핸들러는 멱등이라(같은 승인 판이면 접수하지 않음) 다시 불러도 최신 판 하나로 수렴합니다.
- 간격·횟수는 `analysis.summary-redispatch-delay`·`summary-redispatch-rounds`(기본 2초·3회)로 받고, 예약 전용 스레드 하나짜리 스케줄러 빈을 새로 뒀습니다.
- 검증: 단위 시험 먼저 작성해 빨간 것을 확인한 뒤 구현했고 `./gradlew spotlessCheck build` 전체 통과(2,567건). IT 는 접수 3건 동시 실행 시 요약이 GENERATING 에서 SUCCEEDED 로 따라가는 것을 봅니다.
- codex 적대 검토 반영: 스케줄러가 예약을 거부하는 경우도 ERROR 없이 WARN 으로 끝나게 했습니다.
- 운영 관측(td:70, 시험 워크스페이스 프로젝트 하나, 할 일 60개 완료): 최근 30분 Loki 에서 「접수를 다시 요청합니다」 WARN 21건, 「포기」·「예약하지 못했습니다」 0건, ERROR 0건. 마지막 프로젝트 요약 생명주기 로그는 `summaryStatus=SUCCEEDED`였습니다.

**안 된 것**
- 계획의 완료 기준이던 lab 연속 완료 시험은 하지 않았습니다. 운영에서 시험하지 말라는 지시가 있어 lab 도 올리지 않았습니다. 위 운영 관측 한 번이 유일한 실환경 근거이고, 재요청 21건이 각각 최신 판까지 도달했는지는 건별로 추적하지 않았습니다.
- 예약된 재요청은 프로세스 메모리라 약 2초 안에 그 태스크가 교체·종료되면 사라집니다(이 경우 APP-831 이전과 같은 상태로 돌아가며 다음 변경이 오면 수렴). 같은 승인 판에 접수 행이 중복되는 것은 기존 성질 그대로입니다.
- 큐 압박(거부 경로)이 실제로 나는지는 관측하지 못했습니다. 코드와 단위 시험으로만 확인했습니다.

**설계와 달라진 것**
- 없습니다. (스케줄러 거부 처리는 spec 의 「큐 거부도 같은 경로」 안에서 보강한 것입니다.)
```

#### 댓글 8b6f667f-8ebb-4495-9853-e0cd32561227

```json
{
  "id": "8b6f667f-8ebb-4495-9853-e0cd32561227",
  "attachments": [],
  "createdAt": "2026-10-02T01:15:13.789Z",
  "updatedAt": "2026-10-02T01:15:13.771Z",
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
① 착수

브랜치 `fix/app-833/summary-redispatch` ← `dev`, plan 은 `docs/issues/APP-833-summary-redispatch/plan.md` 입니다.

작업 순서
1. 가짜 스케줄러로 소진·큐 거부 시 재요청 예약, 예약된 일의 재실행, 횟수 초과 시 포기를 확인하는 시험을 먼저 쓰고 빨간 것을 본 뒤 리스너·Properties·전용 스케줄러를 구현합니다.
2. `./gradlew spotlessCheck build` 와 lab 연속 완료 시험(할 일 60개·동시 12)으로 요약 판이 승인 판과 같은지 DB 로 봅니다.

마지막 관문은 `./gradlew spotlessCheck build` 입니다. 병합과 운영 배포는 이 이슈에서 따로 확인받고 진행합니다.
```

#### 댓글 6a88b5b5-4435-428f-9de5-1657978c2b01

```json
{
  "id": "6a88b5b5-4435-428f-9de5-1657978c2b01",
  "attachments": [],
  "createdAt": "2026-10-02T01:14:43.402Z",
  "updatedAt": "2026-10-02T01:14:43.375Z",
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
② 설계 확정

**정한 것**
- 접수가 경합으로 소진되거나 큐가 거부하면 같은 이벤트로 `handler.request` 를 시간을 두고 다시 부릅니다. 이 메서드는 실행 시점의 최신 판을 읽고 이미 그 판으로 요청했으면 아무것도 안 하는 멱등 동작이라, 옛 이벤트의 재요청이 몇 번을 지든 마지막 변경 하나의 재요청만 살아남으면 요약은 최신으로 갑니다.
- 두 실패를 `retryLater` 한 곳으로 모읍니다. 횟수 상한 미만이면 전용 스케줄러(스레드 하나)에 간격 뒤 재요청을 예약하고 WARN, 상한을 넘으면 포기 WARN 입니다. 간격·횟수는 `AnalysisProperties` 로 받고, 기다리는 동안 dispatch 스레드를 잡지 않습니다.
- 시험을 먼저 씁니다. 가짜 스케줄러로 예약·실행·포기를 확인하고, lab 연속 완료 시험으로 최종 요약 판이 승인 판과 같은지 봅니다.

**일부러 안 한 것**
- 같은 프로젝트 접수의 직렬화·합치기, 간격 지수 증가, 소진 WARN 의 알람화.
- 읽을 때 재요청, 낡은 요약 스위퍼(쓰기가 읽기 경로로 번지거나 중복 요청을 막아야 해서).

**받아들인 위험**
- 예약된 재요청은 프로세스 메모리에 있어 재배포로 사라집니다. 접수 executor 의 기존 한계와 같고, 이후 변경이나 `stale` 표시로 남습니다. APP-831 에서 "받아들인 위험"으로 남겼던 마지막 접수 소진은 이 이슈로 닫습니다.

spec: docs 브랜치 `docs/app-833/summary-redispatch` @ `62f2720`
`projects/_미분류/APP-833/spec.md`
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-833",
  "uuid": "89b6f1ea-a3e2-45be-9b8e-38a677b1190b",
  "title": "연속 완료로 요약 접수 재시도가 소진되면 요약이 다시 요청되지 않아 낡은 채 남습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-833/연속-완료로-요약-접수-재시도가-소진되면-요약이-다시-요청되지-않아-낡은-채-남습니다",
  "gitBranchName": "feature/app-833-연속-완료로-요약-접수-재시도가-소진되면-요약이-다시",
  "createdAt": "2026-10-02T01:14:00.826Z",
  "updatedAt": "2026-10-02T01:49:05.529Z",
  "archivedAt": null,
  "completedAt": "2026-10-02T01:29:15.126Z",
  "startedAt": "2026-10-02T01:14:45.907Z",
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
    "Bug"
  ],
  "attachments": [
    {
      "id": "ef238da5-3f7f-4ccb-835d-f496a8001807",
      "title": "[APP-833] 연속 완료로 요약 접수 재시도가 소진되면 요약이 다시 요청되지 않아 낡은 채 남습니다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/330"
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
      "startedAt": "2026-10-02T01:14:00.826Z",
      "endedAt": "2026-10-02T01:14:45.932Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-02T01:14:45.932Z",
      "endedAt": "2026-10-02T01:29:15.156Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-02T01:29:15.156Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f7d3137b-2703-4c4e-bee9-dcf68d952b97",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-831",
        "title": "할 일 완료를 빠르게 연달아 누르면 프로젝트 요약 접수의 락 경합이 ERROR 알람이 됩니다"
      }
    ],
    "duplicateOf": null
  }
}
```
