# APP-1039 — 임시 참여자 전체 수가 읽은 수보다 작게 나올 수 있다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1039/임시-참여자-전체-수가-읽은-수보다-작게-나올-수-있다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Low`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
<issue id="f1fcacf6-0078-415b-b2fd-a3ef92ebfcfe" href="https://linear.app/minswon/issue/APP-1032/임시-참여자-목록이-페이지-없이-전건을-돌려줘-임시-참여자가-쌓일수록-설정-화면과-응답이-커진다">APP-1032</issue> 의 codex 적대적 리뷰(2026-10-09, P2)에서 나왔습니다.

## 현상

임시 참여자 목록은 목록 SELECT 와 전체 수 count SELECT 두 번으로 응답을 만듭니다. 기본 `READ COMMITTED` 에서 그 사이 다른 트랜잭션이 참여자를 지우고 커밋하면 **목록 2명·**`hasMore=true`**·**`totalCount=0` 처럼 응답이 스스로 모순됩니다.

## 하는 일

* `totalCount` 를 읽은 수 밑으로 내리지 않게 합니다(`maxOf(count, 읽은 수)`).
* 같은 이름의 참여자가 쪽 경계를 가르는 입력(이름 다·다, `limit=3`)을 IT 로 고정합니다(기존 시험은 경계가 이름 사이에 떨어져 동률 분기 결함을 못 잡았습니다).

## 하지 않는 것

* 읽기 전용 트랜잭션 격리 수준 변경(두 SELECT 를 한 스냅샷으로 묶는 것)은 오버헤드가 커서 안 합니다.

## 리뷰의 나머지 지적 처리

* P1(인덱스 교체의 락): 이미 운영에 적용됐고 두 테이블이 작아 문제가 없었습니다. 다음 인덱스 교체부터는 큰 테이블이면 `CREATE INDEX CONCURRENTLY`(트랜잭션 밖)와 `lock_timeout` 을 쓰는 것을 규칙으로 삼습니다.
* P2(채팅 커서가 가변 정렬 키라 페이지 사이에 위로 올라온 대화는 이어 읽기에서 건너뜀): 위로 올라온 대화는 첫 쪽 맨 위에 보이므로 목록에서 사라지지 않고, web 은 첫 쪽 끝이 움직이면 이어 읽기를 처음부터 다시 합니다.
```

## 댓글 원문

조회된 댓글 없음.

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1039",
  "uuid": "2ef022a2-079a-4aee-abba-a30d3d861f8f",
  "title": "임시 참여자 전체 수가 읽은 수보다 작게 나올 수 있다",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1039/임시-참여자-전체-수가-읽은-수보다-작게-나올-수-있다",
  "gitBranchName": "feature/app-1039-임시-참여자-전체-수가-읽은-수보다-작게-나올-수-있다",
  "createdAt": "2026-10-09T05:43:44.412Z",
  "updatedAt": "2026-10-09T05:52:28.787Z",
  "archivedAt": null,
  "completedAt": "2026-10-09T05:52:28.763Z",
  "startedAt": "2026-10-09T05:43:44.482Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-server"
  ],
  "attachments": [
    {
      "id": "dde5ab58-83a1-40f3-b4dc-331baf31d01a",
      "title": "[APP-1039] 임시 참여자 전체 수가 읽은 수보다 작게 나올 수 있는 것을 고칩니다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/439"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-09T05:43:44.412Z",
      "endedAt": "2026-10-09T05:52:28.782Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-09T05:52:28.782Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "parentId": "APP-1032",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "696183c3-d16d-46db-be01-647f95ad40f6",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
