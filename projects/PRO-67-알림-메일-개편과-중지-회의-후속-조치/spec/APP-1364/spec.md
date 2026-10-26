# APP-1364 — 타임라인 첫 항목 안내 말풍선 — 등장·퇴장 애니메이션, 60초 자동 닫힘과 남은 시간 막대

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1364](https://linear.app/minswon/issue/APP-1364/타임라인-첫-항목-안내-말풍선-등장퇴장-애니메이션-60초-자동-닫힘과-남은-시간-막대). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
<issue id="86f2bd6a-35c4-4092-9888-40931eeae6fa" href="https://linear.app/minswon/issue/APP-1333/타임라인-첫-항목-안내-말풍선">APP-1333</issue> 으로 운영에 나간 타임라인 첫 항목 안내 말풍선을 다듬습니다.

## 할 일

* 나타날 때·사라질 때 애니메이션. 회의 중지 뒤 「종료할까요」 안내(`EndNudge`, `meeting-controls.tsx`)와 같은 움직임·같은 부품을 씁니다. 퇴장은 애니메이션이 끝난 뒤 DOM 에서 빠지고, 퇴장 중 다시 서는 경우도 이어집니다. 움직임 줄이기 설정이면 즉시 바뀝니다
* 자동 닫힘 12초 → 60초. 말풍선 아래에 남은 시간 막대(종료 안내와 같은 2px 막대)를 둡니다
* 마우스를 올렸거나 포커스가 안에 있는 동안, 창이 숨었거나 포커스가 없을 때는 타이머와 막대가 함께 멈춥니다
* 졸업 규칙(열어 보거나 ×로 닫으면 끝, 저절로 사라지면 다음 회의에 한 번 더)은 그대로입니다
* docs PRO-67 I26·userflow·prd 의 「12초」 문장을 「60초」로 고칩니다

## 완료 조건

* 가짜 타이머로 60초 닫힘·멈춤, reduced-motion 분기, 퇴장 뒤 언마운트 시험
* 게이트 5종, 1440·1024 렌더 확인
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1364",
  "uuid": "55e8ef70-5964-4268-af8a-b65379dbf930",
  "title": "타임라인 첫 항목 안내 말풍선 — 등장·퇴장 애니메이션, 60초 자동 닫힘과 남은 시간 막대",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1364/타임라인-첫-항목-안내-말풍선-등장퇴장-애니메이션-60초-자동-닫힘과-남은-시간-막대",
  "gitBranchName": "feature/app-1364-타임라인-첫-항목-안내-말풍선-등장퇴장",
  "createdAt": "2026-10-22T06:31:12.072Z",
  "updatedAt": "2026-10-22T07:09:16.536Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T06:38:48.708Z",
  "startedAt": "2026-10-22T06:31:12.158Z",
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
  "attachments": [
    {
      "id": "633f9d5f-b0e8-428f-a876-5ff212279131",
      "title": "[APP-1364] PRO-67 타임라인 첫 항목 안내 자동 닫힘 12초 → 60초",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/267"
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
      "startedAt": "2026-10-22T06:31:12.072Z",
      "endedAt": "2026-10-22T06:38:48.733Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T06:38:48.733Z",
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
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1333",
        "title": "타임라인 첫 항목 안내 말풍선"
      }
    ],
    "duplicateOf": null
  },
  "projectSnapshot": {
    "id": "P-APP-75",
    "uuid": "e674d366-83d9-404f-84d9-c9182df53b11",
    "name": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
    "status": {
      "id": "ec53fb0d-6101-4681-a6dc-d6b80eb59fba",
      "name": "Backlog",
      "type": "backlog"
    },
    "completedAt": null,
    "url": "https://linear.app/minswon/project/pro-67-알림메일-개편과-중지-회의-후속-조치-1a88112faf34"
  }
}
```


### 댓글



#### 3dd992b1-0226-4981-82da-b7d2ab2ff77c


```json
{
  "id": "3dd992b1-0226-4981-82da-b7d2ab2ff77c",
  "attachments": [],
  "createdAt": "2026-10-22T07:09:16.556Z",
  "updatedAt": "2026-10-22T07:09:16.536Z",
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
머지: 로컬 dev `2c3945ef` (push 안 함 — 아직 운영 미반영). docs: team-minswon/docs#267 squash 병합(`21fafb68`).

**된 것**
- 등장·퇴장: 회의 중지 뒤 종료 안내(`EndNudge`)와 같은 값. 등장 220ms easeOut(opacity 0→1, y −8→0px, scale 0.96→1), 퇴장 150ms(opacity →0, y →−6px, scale →0.97). 둘 다 꼬리 쪽(위)에서 펴지고 접힙니다. 값과 막대는 `components/notes/nudge-bubble.tsx`(`useNudgeMotion`·`CountdownBar`)로 뽑아 두 말풍선이 같이 씁니다
- 퇴장은 `AnimatePresence` 로 애니메이션이 끝난 뒤 DOM 에서 빠지고, 그동안 `inert` 입니다. 퇴장 중 다시 자격이 생기면 같은 말풍선이 되돌아옵니다(띄움 사건은 한 번)
- 움직임 줄이기 설정이면 등장·퇴장 모두 즉시이고 막대를 그리지 않습니다(종료 안내도 이제 같은 규칙 — 전에는 퇴장만 움직였습니다)
- 자동 닫힘 12초 → 60초, 아래에 2px 남은 시간 막대. 마우스·키보드 포커스가 말풍선 안에 있거나 창이 숨었거나 포커스가 없으면 타이머와 막대가 함께 멈춥니다(WCAG 2.2.1). 졸업 규칙은 그대로
- 시험: 가짜 타이머로 60초 닫힘·멈춤·막대 멈춤, 퇴장 동안 남아 있다 빠짐, 퇴장 중 재등장, reduced-motion 즉시 제거(vitest 14건)
- 렌더 확인 1440·1024(목 서버, 진행 중 회의): 말풍선 가운데가 「타임라인」 탭 가운데와 같고, 한 줄(24px)이며 가로 스크롤이 없습니다. 막대가 줄어들고 마우스를 올리면 멈추며, ×를 누르면 접힌 뒤 빠집니다

**안 된 것**
- 종료 안내(`EndNudge`)의 15초 타이머는 마우스를 올려도 멈추지 않는 그대로입니다. 부품만 같이 쓰고 동작은 바꾸지 않았습니다
- e2e: 병렬 실행에서만 깨지고 `--workers=1` 로는 통과 — `meeting-review.spec.ts:147`, `skeleton-geometry.spec.ts:81`, `transition-geometry.spec.ts:118`. `download.spec.ts:198` 은 포트 3100 을 하드코딩해 둬서 깨졌습니다 — 다른 워크트리(app-1363b)가 3100 에서 e2e 를 돌리고 있어 이번에는 3101 에서 돌렸습니다

**설계와 달라진 것**
- 처음에는 30초였는데 사용자가 60초와 남은 시간 막대로 바꿨습니다
```


#### 90f8a3dd-34f1-4426-81ce-7373b03af66f


```json
{
  "id": "90f8a3dd-34f1-4426-81ce-7373b03af66f",
  "attachments": [],
  "createdAt": "2026-10-22T06:31:29.602Z",
  "updatedAt": "2026-10-22T06:31:29.567Z",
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
착수합니다. 브랜치 `feature/app-1364-hint-motion`(dev 291c548a 기준).

1. 회의 중지 뒤 종료 안내(`EndNudge`)의 등장·퇴장 값과 남은 시간 막대를 공용 부품으로 뽑아 두 말풍선이 같이 씁니다
2. `timeline-hint.tsx` 를 60초로 바꾸고, 멈춤(마우스·포커스·숨은 창) 때 막대도 같이 멈추게 합니다
3. 가짜 타이머 시험 → 게이트 5종 → 1440·1024 렌더 확인 → docs 「12초」 문장 PR
```
