# FAILED 아웃박스 행과 DEGRADED 회의 수 게이지

갱신: 2026-10-06

> 누적 실패 횟수와 현재 장애가 남은 대상을 구분한다.

- 이슈: [APP-881](https://linear.app/minswon/issue/APP-881)
- 프로젝트: 없음
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음
- 근거 계약·ADR: 없음
- 읽은 문서: docs `origin/main @ 8d0a37f`

## 문제

아웃박스 전송 실패 카운터는 재시도 가능한 실패까지 포함하므로 현재 격리된 행 수를 알 수 없다. 전사 업체의 DEGRADED 상태는 이벤트와 로그에만 있어 현재 영향을 받는 회의 수를 알 수 없다.

## 설계

아웃박스의 기존 관측 주기에 FAILED 행을 이벤트 종류별로 조회해 메모리 스냅샷을 갱신한다. 수집 스레드는 DB를 부르지 않는다. 등록된 디스패처 종류와 미등록 종류를 합치는 고정 unknown 계열만 내보내고, 사라진 종류의 수는 다음 스냅샷에서 0으로 돌아간다.

FAILED는 같은 DB를 읽는 인스턴스마다 동일한 집계가 노출되므로 인스턴스 합으로 읽지 않고 종류별 최댓값으로 읽는다. 아래 DEGRADED는 각 프로세스가 담당하는 갈래의 관측이라는 점에서 집계 경계가 다르다.

새 집계가 발행 완료 이력 전체를 계속 훑지 않도록 FAILED 행만 포함하는 종류별 부분 인덱스를 추가한다. 원본 스키마를 적용한 별도 PostgreSQL 표본에서 발행 완료 행이 많고 실패 행이 드문 경우 전체 순차 조회가 발생하며, 부분 인덱스 후 실패 행만 읽는 것을 확인했다. 운영 DB의 행 수나 지연은 이 표본으로 추정하지 않는다. 기동 중 인덱스 생성은 기존 저장소의 트랜잭션 방식과 잠금 대기 상한을 따르고 실행 시간도 제한한다.

전사 업체 갈래가 DEGRADED에 들어가면 회의별 소유 갈래를 등록하고 LIVE 복구 또는 갈래 종료 때 제거한다. 겹친 부착은 같은 회의를 중복 계산하지 않는다. 회의 식별자는 메모리의 중복 제거에만 사용하며 지표 태그에 넣지 않는다. 게이지는 프로세스가 담당하는 활성 갈래 기준이고 인스턴스 교체 중 회의가 겹치면 전체 인스턴스 합은 일시적으로 중복될 수 있다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 실패·복구 때 전역 정수만 증감 | 재시작한 FAILED 행을 놓치고 중복 상태나 겹친 부착이 회의를 중복 계산한다 |
| 수집 콜백에서 DB 조회 | DB 장애가 지표 수집까지 막는다 |
| 모든 저장 이벤트 종류를 태그로 사용 | 배포 중 미등록 종류나 비정상 값이 계열 수를 늘린다 |

## 범위 밖

알람·대시보드, 아웃박스 발행 트랜잭션 분리, 전사 계약·저장 상태 변경은 하지 않는다.

## 실패와 되돌리기

DB 조회가 실패하면 기존 예외를 전파하고 마지막 관측값을 유지한다. 오래된 값은 실시간 DB 상태를 보장하지 않는다. 부착 종료에서 DEGRADED 등록을 제거해 메모리와 게이지에 종료한 회의가 남지 않도록 검증한다. 인덱스 생성이 잠금 또는 실행 상한을 넘으면 트랜잭션을 롤백하고 새 태스크 기동이 실패한다. 기존 태스크는 유지되며 부하가 줄어든 뒤 다시 배포한다. 저장된 행은 바꾸지 않는다. 코드 롤백 후 인덱스는 남겨도 되고, 제거하려면 해당 인덱스만 DROP한다.

## 열린 질문

없음.

## 성공 기준

- [x] 실제 저장된 FAILED 행만 현재 수에 포함되고 PENDING 재시도 실패와 PUBLISHED 행은 제외된다.
- [x] 등록 종류는 시작 시 0으로 노출되고 미등록 종류는 고정 unknown으로 합쳐진다.
- [x] 같은 회의의 겹친 DEGRADED 갈래를 하나로 세며 마지막 갈래 복구·종료 후 0으로 돌아간다.
- [x] 실제 업체 연결 실패와 종료를 거친 테스트에서 DEGRADED 게이지가 증가하고 제거된다.
- [x] 저장소 필수 검증을 통과한다.

검증 근거: server `0ad7dea0`, 전체 2,760개·집중 39개 테스트 통과 및 독립 리뷰 지적 없음. [서버 PR #350](https://github.com/team-minswon/heymoa-server/pull/350)을 dev `4125c2f7`에 병합했다. Linear 이슈는 Done이다. 운영 지표 도착은 배포 후 확인하며 로컬 테스트로 대체하지 않는다.

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-881/failed-아웃박스-행과-degraded-회의-수-게이지)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

아웃박스는 10회 실패하면 행을 `FAILED`로 격리하고, 격리된 행은 사람이 되돌리기 전까지 다시 집히지 않습니다. 삭제 이벤트(`NOTE_DELETED`) 같은 행이 `FAILED`가 되어도 알 수 있는 지표가 없습니다. 또 업체 오류 때문에 정지한 회의(`DEGRADED`)가 몇 개인지 세는 값도 없습니다. <issue id="82d485e1-ac2a-456b-b56d-44fd7774f54e" href="https://linear.app/minswon/issue/APP-875/아웃박스-sqs-전송-호출의-시한과-정체-관측-시험-워크스페이스-목록">APP-875</issue> 가 아웃박스 지표 클래스에 PENDING 최오래 나이와 전송 지표를 새로 만들므로, 같은 파일을 건드려 충돌하지 않도록 그 뒤에 얹습니다.

## 하는 것

- [X] `FAILED` 상태 아웃박스 행 수 게이지를 추가합니다(이벤트 type 라벨은 저카디널리티).
- [X] `DEGRADED` 회의 수 게이지를 추가합니다.
- [X] 두 값이 0 이 아니게 되는 시험을 추가합니다.

## 안 하는 것

* PENDING 최오래 나이와 전송 관련 지표는 <issue id="82d485e1-ac2a-456b-b56d-44fd7774f54e" href="https://linear.app/minswon/issue/APP-875/아웃박스-sqs-전송-호출의-시한과-정체-관측-시험-워크스페이스-목록">APP-875</issue> 가 합니다.
* 알람 규칙과 되돌리기 절차는 범위 밖입니다.

## 완료 기준

- [X] 행을 FAILED 로 만든 시험에서 FAILED 게이지가 오릅니다.
- [X] DEGRADED 회의를 만든 시험에서 DEGRADED 게이지가 오릅니다.
- [X] `./gradlew spotlessCheck build`가 통과합니다.

---

* 선행: <issue id="82d485e1-ac2a-456b-b56d-44fd7774f54e" href="https://linear.app/minswon/issue/APP-875/아웃박스-sqs-전송-호출의-시한과-정체-관측-시험-워크스페이스-목록">APP-875</issue> (아웃박스 지표 클래스)
* 후속: 없음
```

### Linear 댓글 원문

#### 댓글 a7f25712-0312-41d0-a1bf-0ac89753cc90

```json
{
  "id": "a7f25712-0312-41d0-a1bf-0ac89753cc90",
  "attachments": [],
  "createdAt": "2026-10-05T16:47:35.573Z",
  "updatedAt": "2026-10-05T16:47:35.527Z",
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
APP-881 구현·검증·통합 완료입니다. minswon-official 브라우저로 PR350을 squash 병합했고 dev=4125c2f7c25bb6efb7080fa786f0af25fe1b591c, CI Build and format도 성공했습니다. https://github.com/team-minswon/heymoa-server/pull/350
전체2,760개/집중39개 테스트 및 독립리뷰 통과. FAILED 부분인덱스의 임시 PostgreSQL 마이그레이션/EXPLAIN 검증 완료. 설계·검증 근거는 docs PR170에 포함했습니다. 운영 게이지 도착/인덱스 적용은 실제 배포 후 확인 대상입니다. 코드상 구현 완료와 운영 관측 확인을 구분합니다.
```

#### 댓글 0ebcba32-b91b-40fa-9756-2fdfb4844f2d

```json
{
  "id": "0ebcba32-b91b-40fa-9756-2fdfb4844f2d",
  "attachments": [],
  "createdAt": "2026-10-05T16:44:33.625Z",
  "updatedAt": "2026-10-05T16:44:33.572Z",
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
전체 검증(2,760 tests, 실패/오류/skip 0), 집중 테스트39개, 독립 리뷰를 통과하고 minswon-official 브라우저로 서버 PR #350을 생성했습니다. https://github.com/team-minswon/heymoa-server/pull/350
설계는 docs/pro-55/specs@ca3e05a에 게시했습니다. 프로젝트 및 APP-881 문서42개 파일·앵커 링크 모두 정상입니다. 현재 CI 확인 후 병합 단계이므로 In Progress를 유지합니다. 운영 게이지 도착 여부는 실제 배포 후 별도로 확인하며, 임시 DB의 EXPLAIN 수치를 운영 실측으로 간주하지 않습니다.
```

#### 댓글 c1fc4b75-64c4-4d8c-8b06-edd7f0b9b625

```json
{
  "id": "c1fc4b75-64c4-4d8c-8b06-edd7f0b9b625",
  "attachments": [],
  "createdAt": "2026-10-05T16:39:39.605Z",
  "updatedAt": "2026-10-05T16:39:39.576Z",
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
④ 구현·검증 결과
로컬 구현 커밋 `0ad7dea0`에서 FAILED 현재 행 수(등록 종류별 + unknown)와 프로세스가 담당하는 DEGRADED 회의 수를 추가했습니다. 같은 회의의 겹친 갈래를 중복 계산하지 않고 복구·종료 때 제거합니다. FAILED 조회는 부분 인덱스로 발행 완료 이력 전체를 읽지 않도록 했습니다. 인스턴스가 같은 DB를 읽는 FAILED 값은 종류별 max로, process-local DEGRADED는 인스턴스 경계를 고려해 읽도록 spec에 명시했습니다.
집중 39개 및 최종 전체 `spotlessCheck build --max-workers=2` 2,760개(실패·오류·스킵 0)가 통과했습니다. 독립 `codex exec review --base dev` 종료 0, 명확한 결함 없음이며 리뷰어 자체 테스트는 sandbox 접근 제한으로 실행되지 않아 직접 실행한 관문 결과와 구분합니다.
spec 로컬 `1f2e1b2`, 코드 WT `feat/app-881/current-state-gauges`는 깨끗합니다. 원격 push·PR·운영 배포는 수행하지 않았고 부모 작업에서 통합할 예정입니다. 운영 지표 도착은 배포 후 확인이 필요하므로 In Progress를 유지합니다.
```

#### 댓글 00531fcd-612d-430e-a6e6-6eb1a6d2d82f

```json
{
  "id": "00531fcd-612d-430e-a6e6-6eb1a6d2d82f",
  "attachments": [],
  "createdAt": "2026-10-05T16:35:04.306Z",
  "updatedAt": "2026-10-05T16:35:04.273Z",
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
③ 설계 보완
기존 관측 주기는 기본 10초인데 FAILED 집계에 적용할 인덱스가 없어, 별도 PostgreSQL 18.4 표본에서 PUBLISHED 100,000행/FAILED 10행으로 EXPLAIN ANALYZE를 확인했습니다. 순차 조회가 PUBLISHED 전체를 훑었고 FAILED(event_type) 부분 인덱스 후 실패 행만 읽었습니다. 운영 데이터나 운영 지연 측정은 아닙니다. 계속 늘어나는 발행 이력을 주기마다 읽는 비용을 피하기 위해 최소 부분 인덱스를 포함하겠습니다. 인덱스 생성은 잠금·실행 상한 내 트랜잭션으로 수행하며 행 데이터와 API 계약은 바꾸지 않습니다. 원본 EXPLAIN은 로컬 `app881-query-cost-explain.log`에 보존했습니다.
```

#### 댓글 bd70ec30-2e07-461a-a4aa-27623e1ce75e

```json
{
  "id": "bd70ec30-2e07-461a-a4aa-27623e1ce75e",
  "attachments": [],
  "createdAt": "2026-10-05T16:28:45.924Z",
  "updatedAt": "2026-10-05T16:28:45.905Z",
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
FAILED 행은 기존 발행 관측 주기에 DB에서 종류별 집계해 게이지 스냅샷으로 내보내겠습니다. 등록 디스패처 종류 외에는 고정 unknown 계열로 합쳐 태그 증가를 막습니다. DEGRADED는 활성 업체 갈래가 회의별로 등록하고 복구·종료에서 제거하며, 겹친 부착은 회의 하나로 계산합니다. 수집 스레드의 DB 조회, 알람, 계약·저장 스키마 변경은 하지 않습니다.
spec: `docs/app-881/current-state-gauges` 로컬 `84e9cec`, `projects/_미분류/APP-881/spec.md`. 사용자 원격 제한에 따라 checkpoint push는 하지 않고 부모에게 로컬 문서 커밋을 전달합니다.
```

#### 댓글 17ee176c-d879-427a-8c01-49a0531713e4

```json
{
  "id": "17ee176c-d879-427a-8c01-49a0531713e4",
  "attachments": [],
  "createdAt": "2026-10-05T16:27:50.578Z",
  "updatedAt": "2026-10-05T16:27:50.529Z",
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
선행 APP-875는 완료됐지만 현재 FAILED 행 게이지와 DEGRADED 회의 게이지는 아직 없습니다. 별도 `feat/app-881/current-state-gauges` 워크트리에서 기존 발행 관측 및 전사 상태 전환에 최소 연결하겠습니다. 발행 실패 카운터와 현재 격리 행 수를 구분하고, 재연결·겹친 부착·종료에서 DEGRADED 수가 누적되지 않도록 검증하겠습니다. 원격 코드 push/PR은 하지 않고 부모 작업에 로컬 결과를 전달하겠습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-881",
  "uuid": "767e90d4-3376-48be-b42a-88c90f2871ed",
  "title": "FAILED 아웃박스 행과 DEGRADED 회의 수 게이지",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-881/failed-아웃박스-행과-degraded-회의-수-게이지",
  "gitBranchName": "feature/app-881-failed-아웃박스-행과-degraded-회의-수-게이지",
  "createdAt": "2026-10-05T05:51:33.831Z",
  "updatedAt": "2026-10-05T16:51:26.138Z",
  "archivedAt": null,
  "completedAt": "2026-10-05T16:47:21.987Z",
  "startedAt": "2026-10-05T07:16:12.364Z",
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
      "id": "d296b55e-f99c-4679-bd3c-a49df9605b6a",
      "title": "[APP-881] FAILED 아웃박스 행과 DEGRADED 회의 수 관측",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/350"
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
      "startedAt": "2026-10-05T05:51:33.831Z",
      "endedAt": "2026-10-05T07:16:12.378Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-05T07:16:12.378Z",
      "endedAt": "2026-10-05T16:47:22.010Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-05T16:47:22.010Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "696183c3-d16d-46db-be01-647f95ad40f6",
  "relations": {
    "blocks": [],
    "blockedBy": [
      {
        "id": "APP-875",
        "title": "아웃박스 SQS 전송 호출의 시한과 정체 관측 · 시험 워크스페이스 목록"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-883",
        "title": "AI 생존 신호로 멈춘 채팅을 감지하고 정산"
      }
    ],
    "duplicateOf": null
  }
}
```
