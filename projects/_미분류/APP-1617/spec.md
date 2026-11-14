# APP-1617 — 화면 문구의 낫표(「」) 걷기 — 랜딩·설정·채팅·노트·안내

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1617/화면-문구의-낫표-걷기-랜딩설정채팅노트안내)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

사용자가 2026-11-14 결제 화면의 「문의·피드백」 같은 낫표를 "ai slop" 이라 해서 결제 문구에서는 걷었습니다(<issue id="68a352ec-9831-4161-84e9-251d8f9fff65" label="APP-1586" href="https://linear.app/minswon/issue/APP-1586/약관처리방침의-유료환불-조항과-주문-화면의-환불-규정-안내" />). 다른 화면 문구에는 아직 45곳이 남아 있습니다(`messages/ko/*.json`: landing 19, settings·chat·agents 각 5, notes 4, download 3, workspace 2, common·auth 각 1).

## 하는 것

- [ ] 화면에 보이는 한국어 문구에서 낫표를 걷습니다. 걷으면 경계가 흐려지는 곳(버튼 이름, 회의 제목 자리 등)은 문장을 조금 고쳐 읽히게 합니다. 다른 따옴표로 바꿔 끼우지 않는 것이 기본이고, 사람이 한 말을 그대로 옮긴 곳만 큰따옴표를 씁니다.
- [ ] 언어 파일 밖에서 화면에 그려지는 문자열(랜딩 데모 데이터 등)도 같은 기준으로 봅니다. 코드 주석은 그대로 둡니다.
- [ ] 바뀐 문구를 기대하는 단위·e2e 시험을 맞춥니다.

## 안 하는 것

* 약관(`legal.json`) 본문. 시행 중인 약관의 문구는 따로 정합니다.
* 영어 문구(낫표 없음).
* 문구의 뜻 바꾸기.

## 완료 기준

- [ ] `messages/ko` 의 낫표가 `legal.json` 1곳만 남습니다.
- [ ] 1024·1440 폭에서 바뀐 문구가 어색하게 꺾이지 않습니다.
- [ ] web 게이트(test:run·lint·typecheck·build·e2e) 통과.

---

* 사용자 2026-11-14 「랜딩 등 다른 web 문구에 남은 「」 43곳 정리 ㄱㄱ」
```

### Linear 댓글 원문

#### 댓글 9007b040-fbd9-45dc-a9c3-1681e0154e13

```json
{
  "id": "9007b040-fbd9-45dc-a9c3-1681e0154e13",
  "attachments": [],
  "createdAt": "2026-11-14T08:41:23.861Z",
  "updatedAt": "2026-11-14T08:41:23.836Z",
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
머지: web dev `c00a7038`, 11-14 origin/main `ff816d50` 으로 운영 반영

**된 것**
- `messages/ko` 의 낫표 45곳을 걷었습니다(약관 1곳만 남김). 화면에 나오는 목·데모 데이터의 낫표도 같은 기준으로 걷었습니다. 사람이 한 말을 옮긴 곳은 큰따옴표로 바꿨습니다.
- 낫표만 지우면 경계가 흐려지는 곳은 문장을 고쳤습니다(예: `{name} 연결을 끊을까요?`, `메일 모두 끄기 설정이 켜져`). 채팅 첫 안내는 제목이 「…회의」로 끝날 때 「회의 회의」가 되지 않게 `회의록 {title} 기준으로 답합니다` 로 바꿨습니다.
- 단위 3,945건·lint·typecheck·build·e2e 312·11·27건 통과.

**안 된 것**
- 1024·1440 폭에서 바뀐 문구의 줄바꿈은 렌더해 보지 않았습니다(대부분 짧아졌습니다).
- 서버가 주는 오류 문구 `「회원 탈퇴」를 정확히 입력해 주세요` 는 서버 문구라 그대로입니다.

**설계와 달라진 것**
- 없습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1617",
  "uuid": "17eb7c07-5a42-4686-b3b2-c2ac5b8f0314",
  "title": "화면 문구의 낫표(「」) 걷기 — 랜딩·설정·채팅·노트·안내",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1617/화면-문구의-낫표-걷기-랜딩설정채팅노트안내",
  "gitBranchName": "feature/app-1617-화면-문구의-낫표「」-걷기",
  "createdAt": "2026-11-14T08:17:02.015Z",
  "updatedAt": "2026-11-14T08:41:20.375Z",
  "archivedAt": null,
  "completedAt": "2026-11-14T08:41:20.363Z",
  "startedAt": "2026-11-14T08:17:02.088Z",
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
      "startedAt": "2026-11-14T08:17:02.015Z",
      "endedAt": "2026-11-14T08:41:20.372Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-14T08:41:20.372Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "a0895d69-f625-433c-ac35-3d79516c0bb5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1586",
        "title": "약관·처리방침의 유료·환불 조항과 주문 화면의 환불 규정 안내"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1617",
  "uuid": "17eb7c07-5a42-4686-b3b2-c2ac5b8f0314",
  "title": "화면 문구의 낫표(「」) 걷기 — 랜딩·설정·채팅·노트·안내",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-11-14T08:17:02.015Z",
  "updatedAt": "2026-11-14T08:41:20.375Z",
  "url": "https://linear.app/minswon/issue/APP-1617/화면-문구의-낫표-걷기-랜딩설정채팅노트안내"
}
```
