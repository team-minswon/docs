# APP-1033 — 할 일·요약 탭의 쓰기가 응답까지 잠기고 재조회가 화면을 흔든다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1033/할-일요약-탭의-쓰기가-응답까지-잠기고-재조회가-화면을-흔든다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
2026-10-09 코드 전수조사(`components/tasks/`, `lib/tasks/`, 요약 탭 `components/notes/review/`, `lib/notes/review/`) 결과입니다. 앱에는 `onMutate` 기반 낙관적 업데이트가 한 곳도 없고, 성공 응답을 받은 뒤 `setQueriesData` 로 패치하거나 invalidate 로 재조회합니다.

## 현상

* 할 일 완료·취소·다시 열기·담당·기한(`use-task-update.ts`): PUT 한 번과 목록 3개 키 재조회가 끝날 때까지 체크·담당·기한 칸이 잠깁니다. 느린 망에서 연속 수정이 느리고, 저장은 성공했는데 재조회가 실패하면 목록이 옛 값으로 남습니다(`invalidateQueries` 는 실패해도 resolve).
* `all-tasks.tsx` 의 `groups` memo `signature` 가 `taskId:revision:projectName` 만 봐서, 렌더 필드(상태·내용·기한·담당)를 바꾸는 캐시 패치는 화면에 안 닿습니다(낙관 도입의 선행 장애물).
* 시트에서 충돌(409) 뒤 다시 저장하면 새 `revision` 에 낡은 `draft` 세 필드가 실려 남의 변경을 조용히 덮습니다.
* 요약 탭의 항목 제외·제안 선택·담당·기한은 응답까지 보드 전체가 잠기고 스피너가 돕니다.
* 요약 탭이 요약(topic)을 기다리지 않고 순서를 그려, 요약이 늦게 오면 줄이 재배치되며 편집 중인 줄이 remount 됩니다. 이미 보이던 요약·할 일이 재조회 실패로 에러 줄에 덮이는 자리도 있습니다.

## 하는 일

1. 할 일 저장을 응답 행으로 캐시를 교체하게 하고(재조회 생략) `signature` 를 렌더 필드까지 보게 합니다.
2. 할 일 완료·취소·다시 열기·담당·기한에 낙관적 적용과 롤백(409 는 지금 분기 유지)을 더합니다.
3. 시트 충돌 뒤 재저장이 남의 변경을 덮지 않게 하고, 할 일 추가는 응답을 목록에 삽입해 불필요한 재조회를 줄입니다.
4. 요약 탭 항목 제외·제안 선택·담당·기한을 낙관적으로 적용하고, 요약 도착 전 정렬 보류·재조회 실패가 보이던 데이터를 덮는 자리를 고칩니다.

## 하지 않는 것

* 서버가 id·`revision`·정렬을 정하는 쓰기(항목 추가, 확정, 분석 요청, 「기존 할 일에 반영」)는 지금 방식이 맞아 낙관 적용하지 않습니다.
* 서버 변경 없음. web 만, PR 없이 로컬 squash.

## 완료 기준

* 위 쓰기가 응답을 기다리지 않고 화면에 반영되고, 실패하면 이전 상태로 돌아간다(롤백 시험).
* 재조회가 실패해도 이미 보이던 데이터는 남는다.
```

## 댓글 원문

### 댓글 be8d8caf-5352-436f-8987-a5500ee3797e

```json
{
  "id": "be8d8caf-5352-436f-8987-a5500ee3797e",
  "attachments": [],
  "createdAt": "2026-10-09T06:59:51.191Z",
  "updatedAt": "2026-10-09T06:59:51.156Z",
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
web `dev`·`main` 에 반영했습니다(0377487, 로컬 squash 병합).

**된 것**
- 할 일·요약 탭의 쓰기가 응답을 기다리며 잠기지 않고 낙관 갱신으로 바뀌었고, 실패하면 행 단위로 되돌립니다. 다른 저장이 끝난 뒤에만 재조회해 화면이 흔들리지 않습니다. 검토 항목은 더 새로운 판·APPLIED 행을 되돌리지 않습니다. codex 적대 리뷰 지적을 모두 반영했고 vitest·tsc·eslint 통과.

**안 된 것**
- 할 일 목록 페이지네이션과 겹치는 개수 보정은 APP-1043 에서 다룹니다.

**설계와 달라진 것**
- 없습니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1033",
  "uuid": "9d69fb68-0c64-4e9b-8a4e-865d9fcf67b4",
  "title": "할 일·요약 탭의 쓰기가 응답까지 잠기고 재조회가 화면을 흔든다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1033/할-일요약-탭의-쓰기가-응답까지-잠기고-재조회가-화면을-흔든다",
  "gitBranchName": "feature/app-1033-할-일요약-탭의-쓰기가-응답까지-잠기고-재조회가",
  "createdAt": "2026-10-09T05:08:53.446Z",
  "updatedAt": "2026-10-09T06:59:47.352Z",
  "archivedAt": null,
  "completedAt": "2026-10-09T06:59:47.327Z",
  "startedAt": "2026-10-09T05:08:53.520Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-web"
  ],
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-09T05:08:53.446Z",
      "endedAt": "2026-10-09T06:59:47.347Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-09T06:59:47.347Z",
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
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1043",
        "title": "할 일 목록에 페이지네이션이 없어 웹이 전건을 받아 필터하고, 쌓일수록 느려진다"
      }
    ],
    "duplicateOf": null
  }
}
```
