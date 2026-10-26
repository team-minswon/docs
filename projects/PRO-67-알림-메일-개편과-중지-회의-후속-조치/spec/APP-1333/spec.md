# APP-1333 — 타임라인 첫 항목 안내 말풍선

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1333](https://linear.app/minswon/issue/APP-1333/타임라인-첫-항목-안내-말풍선). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 배경

첫 사용자는 노트 스크립트 화면만 보고 타임라인 탭을 발견하지 못한다. 알림 개편과 별개의 문제라 다른 이슈와 선행 관계가 없고 따로 나가도 된다. 이 이슈가 끝나면 타임라인에 첫 항목이 생겼을 때 스크립트를 보고 있는 사람에게 탭 아래 한 줄 말풍선이 한 번 뜨고, 열어 보거나 닫으면 더 뜨지 않는다.

## 하는 것

- [ ] 진행 중인 회의에서 타임라인에 항목이 있는데 사용자가 스크립트 탭을 보고 있으면 타임라인 탭 아래에 한 줄 말풍선 「타임라인에 정리된 항목이 생겼어요」를 띄운다. 내용을 미리 보여 주지 않는다. 모달이 아니고 사라진 뒤 점이나 배지를 남기지 않는다
- [ ] 판정은 「새 이벤트가 왔다」가 아니라 「항목이 있다」는 상태로 한다(늦게 들어온 보기만 하는 사람은 이벤트를 못 받는다). 항목 수는 노트 화면이 이미 쓰는 제안 스냅샷 쿼리(`useGetProposals`)로 안다. 기록하는 사람과 보기만 하는 사람 모두에게 같은 규칙이다. 끝난 회의에서는 띄우지 않는다
- [ ] 12초 뒤 자동으로 사라진다. 창이 보이고 포커스가 있을 때만 시간을 세고 마우스를 올리면 멈춘다. ×로 닫을 수 있다
- [ ] 졸업: 타임라인 탭을 직접 열거나 말풍선을 눌러 이동하거나 ×로 닫으면 더 띄우지 않는다. 자동으로 사라진 경우 다음 회의에 한 번 더 띄운다. 졸업 기록의 위치(브라우저별 플래그)는 spec에서 정한다
- [ ] 줄바꿈은 한 줄이고 좁은 창에서만 정리한다. 오른쪽 위의 「복사」 같은 요소를 가리지 않는다
- [ ] 제품 사건 `timeline_hint_shown`·`timeline_hint_clicked`(`role`), `timeline_hint_dismissed`(`reason`)를 이 이슈에서 `AnalyticsEvent`에 등록하고 보낸다(다른 이슈의 등록을 기다리지 않는다). 효과는 기존 `note_tab_opened`(`tab=context`) 비율로 본다

## 안 하는 것

* 말풍선에 항목 내용 미리보기, 배지·점, 다른 탭 안내
* 서버 변경, 알림 모달과의 연동

## 완료 기준

- [ ] 항목이 있고 스크립트 탭을 보고 있을 때만 말풍선이 뜬다. 항목이 없거나 이미 타임라인 탭이면 뜨지 않는다. 끝난 회의에서도 뜨지 않는다(테스트)
- [ ] 기록자와 보기만 하는 사람 모두에게 뜬다(테스트)
- [ ] 12초 뒤 자동으로 사라지고, 숨은 창에서는 시간이 가지 않으며 마우스를 올리면 멈춘다(테스트)
- [ ] 타임라인 탭을 열거나 말풍선을 누르거나 ×로 닫은 뒤에는 다시 뜨지 않는다. 자동으로 사라진 경우 다음 회의에 다시 뜬다(테스트)
- [ ] 이벤트 속성에 금지된 값이 없다
- [ ] `pnpm test:run && pnpm verify`가 통과한다

## 위험과 열린 질문

* 졸업 규칙의 세부(자동으로 사라진 경우의 재표시, 기록 위치)는 PRD의 열린 결정이다.

---

* 선행: 없음
* 후속: 없음
* 트랙: 독립 · 타임라인 안내(마일스톤 없음)
* PRD: docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
* 프로젝트 문서: `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/userflow.md`(타임라인 첫 항목 안내), `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/observability.md`

Source: PRO-67-I26 · docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/issues/PRO-67-I26-web-timeline-hint.md` @ `1b02d393`
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1333",
  "uuid": "86f2bd6a-35c4-4092-9888-40931eeae6fa",
  "title": "타임라인 첫 항목 안내 말풍선",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1333/타임라인-첫-항목-안내-말풍선",
  "gitBranchName": "feature/app-1333-타임라인-첫-항목-안내-말풍선",
  "createdAt": "2026-10-21T23:36:30.127Z",
  "updatedAt": "2026-10-22T06:31:12.365Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T23:58:15.937Z",
  "startedAt": "2026-10-21T23:46:18.441Z",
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
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-21T23:36:30.127Z",
      "endedAt": "2026-10-21T23:46:18.457Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-21T23:46:18.457Z",
      "endedAt": "2026-10-21T23:58:15.960Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T23:58:15.960Z",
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
        "id": "APP-1364",
        "title": "타임라인 첫 항목 안내 말풍선 — 등장·퇴장 애니메이션, 60초 자동 닫힘과 남은 시간 막대"
      },
      {
        "id": "APP-1334",
        "title": "알림 모달 · 알림 설정 web 사건 등록"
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



#### b52194d3-00b9-4567-b077-171bad373b40


```json
{
  "id": "b52194d3-00b9-4567-b077-171bad373b40",
  "attachments": [],
  "createdAt": "2026-10-21T23:58:14.590Z",
  "updatedAt": "2026-10-21T23:58:14.569Z",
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
머지: `pro-67/timeline-hint-events` 의 `e336bd1a` (로컬, 아직 dev·운영 미반영 — push 는 server 배포 뒤 감독이 합니다)

**된 것**
- `components/notes/timeline-hint.tsx`: 상단바 「타임라인」 탭 아래 한 줄 말풍선 「타임라인에 정리된 항목이 생겼어요」 + ×. 판정 `timelineHintEligible`(진행 중·중지 + 스크립트 탭 + 항목 1개 이상), 항목 수는 `useNoteRealtime().context.cards`(제안 스냅샷 쿼리 + 실시간 후보)
- 12초 타이머는 창이 보이고(`!document.hidden`) 포커스가 있고(`hasFocus`) 마우스가 없을 때만 셉니다
- 졸업·재표시·사건 3종(③ 댓글대로). 서버 렌더에서는 그리지 않아 하이드레이션과 안 부딪힙니다
- 단위 테스트 10건(`timeline-hint.test.tsx`): 판정 표, 기록자·관전자, 타이머 정지 세 조건, 다음 회의 한 번 더, 클릭·×·탭 직접 열기 졸업, 저장소 막힘
- 렌더 확인(목 서버, 진행 중 노트 `01K0000000016`, 스크립트 탭): 1440·1024 × 전체·사이드 네 경우 모두 한 줄(높이 32), 말풍선 가운데가 탭 가운데와 같은 x, 「스크립트 복사」 버튼과 겹치지 않음, 가로 스크롤 없음
- 게이트 5종 통과(e2e `meeting-review.spec.ts:147`·`:253` 이 병렬에서만 흔들리고 `--workers=1` 단독 16건 통과. vitest 1회차에 `help/content-style.test.tsx` 정리 시점 경합 오류가 한 번 나고 재실행 통과)

**안 된 것**
- 좁은 창(sm 미만)의 두 줄 정리는 클래스만 두고 렌더로 보지 않았습니다(데스크톱 기준 규칙)
- 효과(`note_tab_opened(tab=context)` 비율)는 배포 뒤 PostHog 에서 봅니다

**설계와 달라진 것**
- ③ 댓글 참고(`workspace_id` 추가, 졸업 기록 규칙, 중지 회의 포함)
```


#### ed6ed220-ea39-4a50-b8b6-62f9e1f000fe


```json
{
  "id": "ed6ed220-ea39-4a50-b8b6-62f9e1f000fe",
  "attachments": [],
  "createdAt": "2026-10-21T23:53:46.934Z",
  "updatedAt": "2026-10-21T23:53:46.913Z",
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
**이슈 본문과 다르게 정한 것 (③)** — spec 이 없어 열린 결정을 구현에서 정했습니다.

- 사건 속성에 `workspace_id` 를 더했습니다(본문은 `role`·`reason` 만). 다른 web 사건과 같게 시험 워크스페이스 사건을 `track()` 이 걸러 내려면 필요합니다. 노트 id·내용은 싣지 않습니다
- 졸업 기록: 브라우저 `localStorage` 키 `heymoa:timeline-hint` 하나. `done`(탭 직접 열기·말풍선 클릭·×) 이면 끝, 저절로 사라지면 `auto:<noteId>` 로 그 회의에서는 안 띄우고 **다음 회의에서 한 번 더** 띄웁니다. 거기서도 저절로 사라지면 `done` 입니다
- 「진행 중인 회의」에 중지된 회의(`paused`)도 넣었습니다. 끝난 회의와 시작 전은 안 띄웁니다
- `timeline_hint_shown` 은 한 노트에서 한 번만 셉니다(다른 탭에 갔다 오며 말풍선이 다시 서도 같은 띄움)

docs 사건 목록은 docs PR #260(squash `d89f4d22`)에 반영했습니다.
```


#### 6c0c2bda-68a1-4f91-9167-5b6bbc6b32bc


```json
{
  "id": "6c0c2bda-68a1-4f91-9167-5b6bbc6b32bc",
  "attachments": [],
  "createdAt": "2026-10-21T23:46:19.615Z",
  "updatedAt": "2026-10-21T23:46:19.591Z",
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
착수합니다. 브랜치 `feature/app-1333-timeline-hint`(묶음 `pro-67/timeline-hint-events`).

1. 판정: 진행 중(`active`·`paused`) 회의 + 제안 스냅샷 항목(`useNoteRealtime().context.cards`) 1개 이상 + 스크립트 탭 + 미졸업. 역할은 이 창이 녹음 중이면 `recorder`, 아니면 `viewer`
2. 말풍선은 상단바의 「타임라인」 탭 아래에 붙이고, 12초 타이머는 창이 보이고 포커스가 있을 때만·마우스가 없을 때만 셉니다
3. 졸업 기록은 브라우저 `localStorage` 한 키입니다(탭 직접 열기·말풍선 클릭·×). 자동으로 사라지면 그 회의에서는 다시 안 띄우고 다음 회의에 한 번 더 띄웁니다
4. `timeline_hint_shown`·`clicked`·`dismissed`를 등록하고 보냅니다. 1440·1024 렌더로 줄바꿈과 「복사」 가림을 확인합니다
```
