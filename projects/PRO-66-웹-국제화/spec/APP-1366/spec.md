# APP-1366 — 안건 확정 경고 로그의 모델 출력 원문 제거

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1366/안건-확정-경고-로그의-모델-출력-원문-제거)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

<issue id="6442fa47-8354-41c8-9d0d-48072b9126ad" label="APP-1358" href="https://linear.app/minswon/issue/APP-1358/실시간-안건-확정에서-없는-명제-번호의-소속만-깎기" /> 이 안건 확정(`infrastructure/agent/agendas/settler.py`)에 「없는 명제 번호」 경고 로그를 더했습니다. 이 로그는 모델이 명제 번호(`p`) 자리에 쓴 문자열의 앞 12자를 그대로 남깁니다. <issue id="6442fa47-8354-41c8-9d0d-48072b9126ad" label="APP-1358" href="https://linear.app/minswon/issue/APP-1358/실시간-안건-확정에서-없는-명제-번호의-소속만-깎기" /> 의 원인이 바로 모델이 그 자리에 요약 본문을 적은 것이었으므로, 회의 내용 일부가 운영 로그에 남을 수 있습니다. 자동 보안 리뷰가 찾았습니다.

## 하는 것

- [ ] 번호 모양(`P` 뒤에 숫자)인 값만 로그에 그대로 남기고, 나머지는 길이만 남깁니다. 개수도 함께 남깁니다

## 완료 기준

- [ ] 본문이 섞인 출력을 넣었을 때 경고 로그에 그 본문이 나오지 않습니다(단위 테스트)

---

* 연관: <issue id="6442fa47-8354-41c8-9d0d-48072b9126ad" label="APP-1358" href="https://linear.app/minswon/issue/APP-1358/실시간-안건-확정에서-없는-명제-번호의-소속만-깎기" />
```

### Linear 댓글 원문

#### 댓글 848589be-9bb7-42f1-96d5-6e437921f6d6

```json
{
  "id": "848589be-9bb7-42f1-96d5-6e437921f6d6",
  "attachments": [],
  "createdAt": "2026-10-22T08:31:14.656Z",
  "updatedAt": "2026-10-22T08:31:14.615Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
반영: `pro-66/웹-국제화`의 squash 커밋 `98c54e67`

**된 것**
- 안건 확정의 「없는 명제 번호」 경고 로그에 `P` 뒤에 숫자가 오는 모양만 그대로 남기고, 그 밖의 값은 길이(`<N자>`)만 남깁니다. 개수도 함께 남깁니다. 번호 자리에 본문을 넣은 단위 테스트로 확인했고, 이 테스트는 고치기 전 코드에서 실패합니다
- `merge-worktree.sh`의 검사에서 5301개가 통과했습니다

**안 된 것**
- 없습니다. `dev`에는 `pro-66/웹-국제화`가 `dev`로 들어갈 때 함께 들어갑니다

**설계와 달라진 것**
- 없습니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1366",
  "uuid": "730fab36-3235-4819-b481-fefaacafe4df",
  "title": "안건 확정 경고 로그의 모델 출력 원문 제거",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1366/안건-확정-경고-로그의-모델-출력-원문-제거",
  "gitBranchName": "feature/app-1366-안건-확정-경고-로그의-모델-출력",
  "createdAt": "2026-10-22T07:58:38.622Z",
  "updatedAt": "2026-10-22T08:31:16.396Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T08:31:16.349Z",
  "startedAt": "2026-10-22T07:58:38.676Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-ai",
    "Bug"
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
      "startedAt": "2026-10-22T07:58:38.622Z",
      "endedAt": "2026-10-22T08:31:16.387Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T08:31:16.387Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "project": "[PRO-66] 웹 국제화(한국어·영어)",
  "projectId": "94d17c06-84c4-46a3-bd66-4574ae54d52a",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1358",
        "title": "실시간 안건 확정에서 없는 명제 번호의 소속만 깎기"
      }
    ],
    "duplicateOf": null
  }
}
```
