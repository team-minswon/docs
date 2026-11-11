# APP-1527 — 첫 가입 안내 메일 두 언어 본문

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1527/첫-가입-안내-메일-두-언어-본문)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

안내 메일의 본문은 지금 운영 스크립트가 만든 HTML 파일로만 있어 서버가 보낼 수 없다. 이 작업이 끝나면 서버가 한국어와 영어 본문을 가진다.

## 하는 것

- [ ] 첫 가입 안내 메일을 `MailKind`의 한 종류로 추가하고 기존 메일 발송 포트가 보낼 수 있게 한다.
- [ ] 한국어와 영어 본문·제목을 서버 리소스로 둔다. 제목은 한국어 `[HeyMoa] HeyMoa를 소개합니다`, 영어 `[HeyMoa] Meet HeyMoa`다.
- [ ] 수신자 언어가 `en`이면 영어, 그 외와 값이 없으면 한국어를 고르는 판정을 둔다.
- [ ] 모든 링크에 유입 추적 값(`utm_source=heymoa`, `utm_medium=email`, `utm_campaign=first-meeting-guide`, `utm_content=<위치>`)을 붙인다. 영어 본문은 영어 경로를 가리킨다.

## 안 하는 것

* 발송 시점·대상 판단: 후속 이슈(자동 발송)가 맡는다.
* 영어 이미지 교체: 이번에는 한국어 화면이 든 이미지를 그대로 쓴다.
* 광고·혜택 문구: 넣지 않는다. 정보성 안내만 담는다.

## 완료 기준

- [ ] 언어별 렌더링 시험이 `en`·`ko`·값 없음에 대해 올바른 제목과 본문을 반환한다.
- [ ] 영어 본문에 한글이 남아 있지 않고, 모든 링크가 추적 값을 가진다.
- [ ] 영어 본문의 링크가 모두 HTTP 200을 반환한다.

## 위험과 열린 질문

* 우선순위는 판단 근거가 없어 `3 Medium`으로 뒀다.

---

* 선행: 없음
* 후속: 시각 도래 시 안내 메일 자동 발송
* PRD: docs `projects/PRO-73-첫-가입-안내-메일-자동-발송/prd.md`

Source: PRO-73-I02 · docs `projects/PRO-73-첫-가입-안내-메일-자동-발송/docs/issues/PRO-73-I02-mail-content.md` @ `3aef38fd`
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1527",
  "uuid": "9de5651f-e7da-49ec-b4a8-00208edeac42",
  "title": "첫 가입 안내 메일 두 언어 본문",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1527/첫-가입-안내-메일-두-언어-본문",
  "gitBranchName": "feature/app-1527-첫-가입-안내-메일-두-언어-본문",
  "createdAt": "2026-11-09T23:21:33.304Z",
  "updatedAt": "2026-11-09T23:50:32.457Z",
  "archivedAt": null,
  "completedAt": "2026-11-09T23:50:32.414Z",
  "startedAt": null,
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
    "Feature"
  ],
  "attachments": [
    {
      "id": "bb9c8340-3abd-4dba-87ad-582f527e814a",
      "title": "heymoa-server PR #560",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/560"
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
      "startedAt": "2026-11-09T23:21:33.304Z",
      "endedAt": "2026-11-09T23:50:32.453Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-09T23:50:32.453Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-73] 첫 가입 안내 메일 자동 발송",
  "projectId": "575e1fe1-901c-4545-b959-80c4208bb0c9",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "a0895d69-f625-433c-ac35-3d79516c0bb5",
  "relations": {
    "blocks": [
      {
        "id": "APP-1528",
        "title": "예약 시각 도래 시 안내 메일 자동 발송"
      }
    ],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
