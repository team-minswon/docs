# APP-1005 — realtime을 별도 프로세스·ECS 서비스로 분리할 수 없다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1005/realtime을-별도-프로세스ecs-서비스로-분리할-수-없다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Backlog`, 우선순위 `Low`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
PRO-57 이후 후속입니다. PRO-57 PRD가 「안 하는 것」으로 못 박았고, 프로젝트 종료 시 PRO 후보로 올리기로 한 항목입니다. 시기는 미정입니다.

## 현상

* api·realtime은 Gradle 모듈로 나뉘었지만 jar 하나, 프로세스 하나, ECS 서비스 하나입니다. realtime만 따로 배포·확장·재시작할 수 없습니다.
* 배포 때마다 진행 중인 녹음이 핸드오버됩니다.

## 먼저 결정할 것: 인증 방식 (A/B/C)

* A. 같은 이미지로 ECS 서비스를 하나 더 두고 ALB `/ws/*` 경로만 라우팅합니다. 인증·web·ai 변경이 없습니다. 워크플로에 `service` 입력이 필요하고, `app.role=all|api|realtime` 분기는 이후 단계입니다.
* B. 앱별 bootJar로 분리합니다. 인증 검증(`auth-verifier`)을 발급과 가릅니다.
* C. 다른 호스트로 분리합니다. web 연결 주소와 쿠키·CORS가 바뀌고 티켓·토큰 전달이 필요할 수 있습니다.
* 참고: 통합/realtime-split-auth-findings.md, 통합/realtime-split-design.md

## 판단 근거로 먼저 볼 것

* 배포 후 관측, 태스크당 녹음 수 시험, 뷰어 팬아웃 시험(관련 이슈 참조).
* core가 바뀔 때 realtime 재배포가 필요한 비율은 최근 102커밋 기준 약 59%였고, 33%는 건너뛸 수 있었습니다.

## 하지 않는 것

* 이번 이슈는 결정과 설계까지입니다. 1단계 값 조정(stopTimeout 30→75, dereg 60→90)만으로 끝내는 것도 유효한 결과입니다.
```

## 댓글 원문

조회된 댓글 없음.

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1005",
  "uuid": "fd03509f-311e-43ad-9650-8a465d786188",
  "title": "realtime을 별도 프로세스·ECS 서비스로 분리할 수 없다",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1005/realtime을-별도-프로세스ecs-서비스로-분리할-수-없다",
  "gitBranchName": "feature/app-1005-realtime을-별도-프로세스ecs-서비스로-분리할-수-없다",
  "createdAt": "2026-10-08T05:20:42.412Z",
  "updatedAt": "2026-10-09T04:59:59.709Z",
  "archivedAt": null,
  "completedAt": null,
  "startedAt": null,
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Backlog",
  "statusType": "backlog",
  "labels": [
    "heymoa-server"
  ],
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-08T05:20:42.412Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1006",
        "title": "이벤트 리스너가 동기·커밋 후로 섞여 있고 아웃박스가 없다"
      }
    ],
    "duplicateOf": null
  }
}
```
