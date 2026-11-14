# APP-1319 — 노트 상단의 자동 종료 예정 · 자동 종료됨 안내

갱신: 2026-11-14

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1319/노트-상단의-자동-종료-예정-자동-종료됨-안내)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

자동 종료되면 노트는 일반 종료와 똑같이 보여 사유와 시각이 사라지고, 재개할 수 없는 이유와 분석 상태도 알 수 없다. 중지 중인 노트에는 자동 종료 일정이 보이지 않아 메일을 받지 못한 사람은 예고를 볼 길이 없다. 이 이슈가 끝나면 중지 중인 노트에 자동 종료 예정 일시가, 자동 종료된 노트에 사유·시각·재개 불가·분석 상태가 탭을 바꿔도 보인다.

## 하는 것

- [ ] 중지 중인 노트의 상단바 아래 한 줄 띠에 「계속 중지 상태라면 10월 23일(금) 오후 4시 20분 이후 자동 종료될 예정입니다」를 보인다. 응답에 예정 일시가 있을 때만 보인다(없으면 약속하지 않고 「3일째 중지 상태입니다」처럼 중지 일수만 보인다). 띠에는 버튼을 두지 않는다(재개는 레코더 독, 종료는 상단바 「회의 종료」).
- [ ] 자동 종료된 노트의 상단에 탭을 바꿔도 보이는 안내를 둔다: 「회의를 자동으로 종료했습니다」, 사유(「마지막 중지 후 3영업일이 지나 종료했습니다」. 시각은 바로 아래 노트 정보 줄에 있으므로 되풀이하지 않는다), 「이 회의에는 이어서 녹음할 수 없습니다」, 분석 상태(분석 중입니다 / 검토할 결과가 준비되었습니다 / 분석하지 못했습니다). 확인한 뒤 접을 수 있되 사유와 시각은 노트 정보에 남긴다
- [ ] 분석 상태는 분석 흐름 쿼리를 쓴다. 화자 나누기·담당·기한 보강 같은 내부 처리 순서는 안내에 쓰지 않는다
- [ ] 자동 종료 뒤 재개를 시도하면 「자동으로 종료되었습니다」로 안내하는지 거절 문구를 확인하고 필요하면 고친다
- [ ] 중지 직후 말풍선과 요약 탭 안내(PRO-64)는 바꾸지 않고, 새 안내와 겹치지 않게 배치한다
- [ ] 메일 링크 착지(I21)의 「자동 종료됨」 상태를 맞게 보이게 한다: 요약 탭으로 이동하고 사유·시각·분석 상태를 보인다

## 안 하는 것

* 메일 링크로 도착한 사람의 상태별 착지 화면 본체: I21
* 알림 행: I23
* 자동 종료 취소, 서버 응답 변경(I19)

## 완료 기준

- [ ] 응답에 예정 일시가 있으면 중지 중 노트에 보이고, 없으면 보이지 않는다(테스트)
- [ ] 자동 종료된 노트에서 탭을 바꿔도 안내가 보이고, 접어도 사유와 시각은 노트 정보에서 볼 수 있다(테스트)
- [ ] 분석 중·검토 가능·분석 못 함이 각각 맞는 문구로 보인다(테스트)
- [ ] 사람이 종료한 노트와 옛 노트에는 새 안내가 보이지 않는다
- [ ] 자동 종료 뒤 재개 시도의 안내 문구가 「자동으로 종료되었습니다」 의미로 읽힌다
- [ ] `pnpm test:run && pnpm verify`가 통과한다

---

* 선행: <issue id="28292683-aae8-453e-8251-f3b942f9a306" label="APP-1317" href="https://linear.app/minswon/issue/APP-1317/노트-응답의-자동-종료-예정-일시-종료-주체-사유" /> (PRO-67-I19)
* 후속: 없음
* 트랙(마일스톤): A-2 · 중지 회의 자동 종료
* PRD: docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
* 프로젝트 문서: `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/userflow.md`(자동 종료된 노트의 고정 안내), `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/contract.md`
* 관련 프로젝트: `projects/PRO-64-회의-종료-유도/prd.md`

Source: PRO-67-I20 · docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/issues/PRO-67-I20-web-note-pause-banner.md` @ `98bd48cb`
```

### Linear 댓글 원문

#### 댓글 95aa7159-7ecd-4285-952d-b8b79e533e85

```json
{
  "id": "95aa7159-7ecd-4285-952d-b8b79e533e85",
  "attachments": [],
  "createdAt": "2026-10-21T18:40:00.218Z",
  "updatedAt": "2026-10-21T18:40:00.177Z",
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
머지: 로컬 dev `468f48a7`(PRO-67 merge commit) · 이슈 커밋 `17fb3d0e`. **아직 push 하지 않았고 운영에 나가지 않았습니다.**

**된 것**
- 중지 노트: `autoEnd.scheduledAt` 이 있을 때만 상단 띠 「계속 중지 상태라면 10월 23일(금) 오후 4시 20분 이후 자동 종료될 예정입니다.」, 없으면 중지 일수(노트 응답 `pausedAt` 우선, 목록 캐시 예비). 버튼 없음
- 자동 종료 노트(`endedBy=SYSTEM`): 탭과 무관한 고정 안내 + 분석 흐름 상태(분석 중 / 검토할 결과가 준비되었습니다 / 분석하지 못했습니다). 접으면 첫 문장만 남고, 정보 탭 「회의 정보」에 「종료 · 시각 · 자동 종료(마지막 중지 후 N영업일)」 줄
- 메일 링크로 연 자동 종료 노트는 요약 탭에서 이 안내를 보입니다(일반 종료 문구 대신)
- 사람이 종료한 노트·옛 노트(autoEnd null)는 안내 없음
- vitest(띠 15건) + e2e `auto-end.spec.ts` 3건, 1440·1024 렌더로 줄바꿈 확인(띠 아이콘을 첫 줄에 붙이고 text-pretty)
- 목 시드: 0040 예고된 중지, 0026 자동 종료+분석 실패

**안 된 것**
- 재개 거절 문구는 서버의 「이미 종료된 회의입니다.」 그대로입니다. web 은 거절 뒤 노트를 다시 읽어 자동 종료 안내가 서게만 했습니다. 문구 자체를 「자동으로 종료되었습니다」로 바꾸려면 서버가 자동 종료일 때 다른 메시지를 내야 합니다
- 접은 상태는 저장하지 않습니다(다시 열면 펼쳐진 채)

**설계와 달라진 것**
- 없습니다
```

#### 댓글 923d86eb-d10a-4cb2-8957-ef0f6531222f

```json
{
  "id": "923d86eb-d10a-4cb2-8957-ef0f6531222f",
  "attachments": [],
  "createdAt": "2026-10-21T18:21:53.389Z",
  "updatedAt": "2026-10-21T18:21:53.247Z",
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
착수합니다. 브랜치 `pro-67/unsub-autoend`(APP-1314 와 같이 묶음).

1. 노트 응답의 `autoEnd`·`pausedAt`(APP-1317 미러)으로 상단 띠를 바꿉니다: 예정 시각이 있으면 「계속 중지 상태라면 … 이후 자동 종료될 예정입니다」, 없으면 지금처럼 중지 일수
2. 자동 종료된 노트(`endedBy=SYSTEM`)에 탭과 무관한 접을 수 있는 안내 + 분석 흐름 상태, 정보 탭 「회의 정보」에 종료 사유·시각
3. 메일 착지(APP-1312)의 종료 분기가 자동 종료면 새 안내로 대신하고, 재개 거절 뒤 노트를 다시 읽어 안내가 서게 합니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1319",
  "uuid": "ae62f438-179c-4a14-89c6-022faf9cf7ea",
  "title": "노트 상단의 자동 종료 예정 · 자동 종료됨 안내",
  "projectMilestone": {
    "id": "58d3bb0d-4d09-462e-986d-773f3ae4095e",
    "name": "A-2 · 중지 회의 자동 종료"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1319/노트-상단의-자동-종료-예정-자동-종료됨-안내",
  "gitBranchName": "feature/app-1319-노트-상단의-자동-종료-예정-자동",
  "createdAt": "2026-10-21T15:44:41.338Z",
  "updatedAt": "2026-10-21T18:40:05.003Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T18:40:04.942Z",
  "startedAt": "2026-10-21T18:21:50.252Z",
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
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-21T15:44:41.338Z",
      "endedAt": "2026-10-21T18:21:50.271Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-21T18:21:50.271Z",
      "endedAt": "2026-10-21T18:40:04.985Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T18:40:04.985Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
  "projectId": "e674d366-83d9-404f-84d9-c9182df53b11",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [
      {
        "id": "APP-1317",
        "title": "노트 응답의 자동 종료 예정 일시 · 종료 주체 · 사유"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-1312",
        "title": "메일 링크 착지 상태별 안내와 `note_opened` 출처 계측"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1319",
  "uuid": "ae62f438-179c-4a14-89c6-022faf9cf7ea",
  "title": "노트 상단의 자동 종료 예정 · 자동 종료됨 안내",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
  "projectId": "e674d366-83d9-404f-84d9-c9182df53b11",
  "parentId": null,
  "createdAt": "2026-10-21T15:44:41.338Z",
  "updatedAt": "2026-10-21T18:40:05.003Z",
  "url": "https://linear.app/minswon/issue/APP-1319/노트-상단의-자동-종료-예정-자동-종료됨-안내"
}
```
