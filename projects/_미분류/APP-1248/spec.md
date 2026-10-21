# APP-1248 — 녹음 독 위 안내 문구가 끝맺음 없이 잘려 있고 독을 가리키는 말풍선 모양이 아닙니다

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1248/녹음-독-위-안내-문구가-끝맺음-없이-잘려-있고-독을-가리키는-말풍선-모양이-아닙니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 현상

브라우저에서 시작 전 회의의 녹음 독 위에 「상대방 소리까지 기록하려면 데스크톱 앱」 알약이 뜹니다. 문장이 끝맺음 없이 잘려 어색하고, 독을 가리키는 말풍선 모양이 아닙니다.

## 하는 것

* 문구를 「상대방 소리까지 기록하려면 데스크톱 앱을 설치하세요」로 고침 (링크는 「데스크톱 앱」만, /download 새 탭 유지)
* 독 바로 위에 붙은 말풍선으로 바꾸고 독 중앙을 가리키는 작은 화살표를 닮 (회의 종료 안내 말풍선 EndNudge 의 화살표 방식 재사용)
* 등장은 약 200ms 페이드+4px 이동, reduced-motion 이면 즉시

## 안 하는 것

* 표시 조건(브라우저·NOT_STARTED·미녹음) 변경, 모바일, 다른 화면 문구 수정

## 완료 기준

* 새 문구·링크 속성·화살표(aria-hidden)·표시 조건 단위 시험 통과
* 1440 캡처 확인, 게이트(test:run·lint·typecheck·build) 통과
```

### Linear 댓글 원문

#### 댓글 bab7c380-6376-41df-95ce-38fa6273c424

```json
{
  "id": "bab7c380-6376-41df-95ce-38fa6273c424",
  "attachments": [],
  "createdAt": "2026-10-19T01:18:03.570Z",
  "updatedAt": "2026-10-19T01:18:03.540Z",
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
완료. 말풍선 문구 「화상회의 녹음은 데스크톱 앱으로」(링크는 「데스크톱 앱」만), EndNudge 방식의 화살표, 가이드·OG 의 「상대방 소리」 표기를 「화상회의 녹음」·「상대방 목소리」로 정리. Vercel 일일 한도 때문에 push 는 보류했고 로컬 dev 에만 squash 되어 있습니다(코디네이터가 main 에 한 번 push 예정).
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1248",
  "uuid": "349bd2c6-85dd-4b39-8426-e5f9749f6895",
  "title": "녹음 독 위 안내 문구가 끝맺음 없이 잘려 있고 독을 가리키는 말풍선 모양이 아닙니다",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1248/녹음-독-위-안내-문구가-끝맺음-없이-잘려-있고-독을-가리키는-말풍선-모양이-아닙니다",
  "gitBranchName": "feature/app-1248-녹음-독-위-안내-문구가-끝맺음-없이-잘려-있고",
  "createdAt": "2026-10-19T01:12:37.839Z",
  "updatedAt": "2026-10-19T01:18:05.921Z",
  "archivedAt": null,
  "completedAt": "2026-10-19T01:18:05.898Z",
  "startedAt": "2026-10-19T01:12:38.045Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-web",
    "Improvement"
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
      "startedAt": "2026-10-19T01:12:37.839Z",
      "endedAt": "2026-10-19T01:18:05.916Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-19T01:18:05.916Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
