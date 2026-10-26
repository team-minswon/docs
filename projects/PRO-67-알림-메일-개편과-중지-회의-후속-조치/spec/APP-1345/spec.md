# APP-1345 — 알림 목록의 검토 결과 준비 행과 자동 읽음

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1345](https://linear.app/minswon/issue/APP-1345/알림-목록의-검토-결과-준비-행과-자동-읽음). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 배경

알림 모달(I09)은 종류별 렌더러 표를 갖지만 새 종류 `ANALYSIS_READY`(I22)를 그릴 행이 없다. 이 알림은 이동만 하고 실행 버튼이 없으며, 읽음은 결과가 화면에 실제로 표시됐을 때만 처리해야 한다. 이 이슈가 끝나면 알림 목록이 검토 결과 준비를 그리고 해당 노트의 검토 화면으로 이동시키며, 결과를 본 사람의 알림은 자동으로 읽음이 된다. 트랙 B에 속한다.

## 하는 것

- [ ] 렌더러 표에 `ANALYSIS_READY`를 더한다. 문구는 값(노트 제목, 자동 종료 여부, 중지 영업일 수)으로 web의 문구 파일이 만든다: 「**스프린트 회고**의 검토할 결과가 준비되었습니다」(제목은 따옴표 없이 굵게), 자동 종료분은 같은 첫 줄에 보조 줄 「마지막 중지 후 N영업일이 지나 자동으로 종료했습니다.」 한 줄. 이동 버튼은 「검토하기」다.
- [ ] 행을 누르면 해당 노트의 요약·검토 화면으로 이동한다. 원본이 없거나 권한이 없으면 「삭제되었거나 볼 권한이 없는 회의입니다」를 보이고 이동만 비활성이다
- [ ] 자동 읽음: 그 알림의 결과가 요약·검토 화면에 정상으로 표시된 경우에만 읽음 처리한다. 다른 탭을 보거나 창이 숨겨졌거나 불러오기에 실패한 경우에는 하지 않는다. 이미 그 화면을 보고 있는 중에 결과가 오면 토스트나 알림 없이 결과를 표시하고 읽음 처리한다
- [ ] 같은 회의의 중복 완료는 한 건이다. 「모두 읽음」은 이 알림을 읽음으로 바꾼다(처리 필요 항목이 아니므로 「처리 필요」 탭에는 넣지 않는다)

## 안 하는 것

* 서버의 알림 생성: I22. 모달 틀과 초대 렌더링: I09
* 이어서 녹음·종료 같은 실행 버튼, 분석 실패 알림
* 노트 상단 안내: I20

## 완료 기준

- [ ] 일반 종료분과 자동 종료분이 각각 맞는 문구로 그려진다(테스트)
- [ ] 행을 누르면 검토 화면으로 가고 읽음 처리된다. 원본이 없는 알림은 행이 남고 이동만 비활성이다(테스트)
- [ ] 결과가 화면에 표시되면 해당 알림이 읽음 처리되고, 다른 탭을 보고 있거나 창이 숨겨진 동안에는 처리되지 않는다(테스트)
- [ ] 이미 검토 화면을 보고 있는 중에 결과가 오면 토스트가 뜨지 않는다
- [ ] `pnpm test:run && pnpm verify`가 통과한다

---

* 선행: <issue id="7fa61c61-8954-4a13-9629-21c62d391d0a" href="https://linear.app/minswon/issue/APP-1340/사이드바-알림-모달-초대-처리-서버-필터-60초-개수-폴링">APP-1340</issue> (PRO-67-I09), <issue id="e2f989e4-39e9-48c0-9e05-36636eaefd69" href="https://linear.app/minswon/issue/APP-1342/검토할-결과가-준비되었습니다-웹-알림-생성">APP-1342</issue> (PRO-67-I22)
* 후속: 없음
* 트랙(마일스톤): B · 알림 개편
* PRD: docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
* 프로젝트 문서: `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/userflow.md`(알림 목록, 읽음과 처리됨), `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/erd.md`(payload)

Source: PRO-67-I23 · docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/issues/PRO-67-I23-web-analysis-ready-row.md` @ `1b02d393`
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1345",
  "uuid": "f211d0e2-f559-47da-a10d-5ec8833788aa",
  "title": "알림 목록의 검토 결과 준비 행과 자동 읽음",
  "projectMilestone": {
    "id": "e9e80485-0796-4c78-80c9-9a327c562cb1",
    "name": "B · 알림 개편"
  },
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1345/알림-목록의-검토-결과-준비-행과-자동-읽음",
  "gitBranchName": "feature/app-1345-알림-목록의-검토-결과-준비-행과-자동-읽음",
  "createdAt": "2026-10-21T23:40:03.038Z",
  "updatedAt": "2026-10-22T02:45:50.721Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T02:44:32.367Z",
  "startedAt": "2026-10-22T02:34:24.176Z",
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
      "startedAt": "2026-10-21T23:40:03.038Z",
      "endedAt": "2026-10-22T02:34:24.200Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-22T02:34:24.200Z",
      "endedAt": "2026-10-22T02:44:32.398Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T02:44:32.398Z",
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
        "id": "APP-1342",
        "title": "「검토할 결과가 준비되었습니다」 웹 알림 생성"
      },
      {
        "id": "APP-1340",
        "title": "사이드바 알림 모달 — 초대 처리 · 서버 필터 · 60초 개수 폴링"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-1335",
        "title": "web 이벤트 스트림 provider — 힌트별 쿼리 무효화 · 숨은 탭 모으기 · 폴링 복귀"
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



#### feaff409-acae-400f-ad1c-eecbf341c41b


```json
{
  "id": "feaff409-acae-400f-ad1c-eecbf341c41b",
  "attachments": [],
  "createdAt": "2026-10-22T02:44:30.268Z",
  "updatedAt": "2026-10-22T02:44:30.250Z",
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
로컬 dev 병합: `97947fea`(병합 커밋 `d597bac7`). 아직 운영에 안 나갔습니다.

**된 것**
- 렌더러 표 `ANALYSIS_READY`: 「**제목**의 검토할 결과가 준비되었습니다」, 자동 종료분 보조 줄 「마지막 중지 후 N영업일이 지나 자동으로 종료했습니다.」, 오른쪽 「검토하기 →」. 1440·1024 에서 첫 줄 한 줄·오른쪽 열 위치 모든 행 동일
- 행을 누르면 모달을 닫고 `?view=full&tab=summary&source=notification` 으로 이동. payload 의 워크스페이스·노트가 없거나 내 워크스페이스 목록에 없으면 「삭제되었거나 볼 권한이 없는 회의입니다」, 이동 비활성
- 자동 읽음 `useReadAnalysisReadyOnView`(요약 탭 `ReviewTab`): 흐름이 검토 가능·확정이고 조회 실패가 없고 창이 보일 때만, 그 노트의 안 읽은 결과 알림을 읽음. 안 읽은 개수가 바뀌면 다시 확인(보는 중에 결과가 와도 토스트 없음). 개수가 0이거나 셸 밖이면 요청 없음
- 「처리 필요」 탭에는 서버 필터가 넣지 않고, 「모두 읽음」은 이 알림도 읽음
- 테스트: 문구 두 갈래, 이동 URL·이동 때 읽지 않음, 권한 없는 워크스페이스 이동 막힘, 보이는 창에서 그 노트 것만 읽음, 숨은 창·미표시면 안 읽음(vitest). e2e: 행 클릭 → 검토 화면 → `PUT …/read`
- 게이트: vitest 3020·lint·typecheck·build 통과, e2e 225 통과 · `meeting-review.spec.ts:147`·`skeleton-geometry.spec.ts:159(guests 1440)` 은 `--workers=1` 단독 통과

**안 된 것**
- 노트가 지워졌는지는 이동 전에 알 수 없습니다(payload 와 내 워크스페이스 목록으로만 판정). 지워진 노트로 가면 노트 화면의 404 가 맡고, 결과를 그리지 못하니 읽음도 되지 않습니다
- 첫 줄 버튼의 접근 이름에 제목과 「의」 사이 공백이 하나 들어갑니다(inline-block 말줄임 때문, 보이는 글에는 없음)

**설계와 달라진 것**
- 없습니다
```


#### ac4e1763-d327-4851-b0de-53ed204147f5


```json
{
  "id": "ac4e1763-d327-4851-b0de-53ed204147f5",
  "attachments": [],
  "createdAt": "2026-10-22T02:34:25.325Z",
  "updatedAt": "2026-10-22T02:34:25.285Z",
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
착수합니다(브랜치 `pro-67/notification-modal`, APP-1340 위).

1. 렌더러 표에 `ANALYSIS_READY`: 「**제목**의 검토할 결과가 준비되었습니다」, 자동 종료분 보조 줄, 오른쪽 「검토하기 →」. 워크스페이스·노트 id 가 없거나 내 워크스페이스 목록에 없으면 이동 비활성 + 「삭제되었거나 볼 권한이 없는 회의입니다」
2. 행을 누르면 모달을 닫고 `?view=full&tab=summary&source=notification` 으로 이동
3. 자동 읽음: 요약·검토 화면이 검토 가능·확정 결과를 그렸고 창이 보일 때만, 그 노트의 안 읽은 결과 알림을 읽음(개수가 바뀌면 다시 확인). 토스트 없음
```
