# APP-1348 — 설정 > 알림 탭에서 「검토할 결과 준비」 행 이름이 비고, 「메일 받는 주소」 카드를 걷는다

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1348](https://linear.app/minswon/issue/APP-1348/설정-알림-탭에서-검토할-결과-준비-행-이름이-비고-메일-받는-주소-카드를-걷는다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 배경

운영 [heymoa.app](<http://heymoa.app>) 설정 > 계정 > 알림 탭의 종류 표 첫 행 이름이 비어 있다. server(td:123)가 `ANALYSIS_READY` 종류를 내려 주는데 web 표시 이름 표(`TYPE_LABELS`)에 그 종류가 없다. 또 사용자 결정으로 「메일 받는 주소」 카드는 뺀다.

## 하는 것

- [ ] `ANALYSIS_READY` 이름 「검토할 결과 준비」, 보조 줄 「회의 분석이 끝나 결과를 검토할 수 있을 때」
- [ ] 이름을 모르는 종류는 빈 행이 아니라 행을 숨긴다
- [ ] 행 순서: 「중지된 회의」 다음 「검토할 결과 준비」(docs 시안 순서)
- [ ] 「메일 받는 주소」 카드를 걷는다. docs I10·userflow 의 해당 문장 정리는 docs 쪽에서

## 완료 기준

- [ ] 단위 테스트(새 종류 이름·순서, 모르는 종류 숨김, 주소 카드 없음)와 게이트 5종 통과
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1348",
  "uuid": "75367b75-bf88-4f26-919b-4452fe26cdd6",
  "title": "설정 > 알림 탭에서 「검토할 결과 준비」 행 이름이 비고, 「메일 받는 주소」 카드를 걷는다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1348/설정-알림-탭에서-검토할-결과-준비-행-이름이-비고-메일-받는-주소-카드를-걷는다",
  "gitBranchName": "feature/app-1348-설정-알림-탭에서-「검토할-결과-준비」-행-이름이",
  "createdAt": "2026-10-22T01:22:07.844Z",
  "updatedAt": "2026-10-22T02:47:11.363Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T01:36:19.640Z",
  "startedAt": "2026-10-22T01:22:07.916Z",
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
    "Bug"
  ],
  "attachments": [
    {
      "id": "2cb10638-c49b-4637-b9c6-352629cf16b4",
      "title": "[APP-1348] 알림 설정 탭: 메일 주소 카드·필수 알림 안내 제거, 중지된 회의 도움말",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/264"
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
      "startedAt": "2026-10-22T01:22:07.844Z",
      "endedAt": "2026-10-22T01:36:19.674Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T01:36:19.674Z",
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
        "id": "APP-1341",
        "title": "설정 > 계정 > 알림 탭과 메일 푸터용 리다이렉트 라우트"
      },
      {
        "id": "APP-1342",
        "title": "「검토할 결과가 준비되었습니다」 웹 알림 생성"
      },
      {
        "id": "APP-1352",
        "title": "알림 설정 「모두 끄기」를 채널별로 — 인앱 알림 모두 끄기 · 메일 모두 끄기"
      },
      {
        "id": "APP-1350",
        "title": "설정 다이얼로그 모든 탭의 로딩 skeleton 을 실제 기하와 맞춘다"
      },
      {
        "id": "APP-1349",
        "title": "알림 설정 스위치를 낙관적 업데이트로 — 누르는 즉시 바뀌고 실패하면 되돌린다"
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



#### d9e716c8-0697-43e6-bf6a-568356b9050e


```json
{
  "id": "d9e716c8-0697-43e6-bf6a-568356b9050e",
  "attachments": [],
  "createdAt": "2026-10-22T01:36:17.539Z",
  "updatedAt": "2026-10-22T01:36:17.521Z",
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
로컬 dev 병합: `24f2e17d`(이름·숨김·주소 카드·필수 알림 문장), `a92082b1`(「중지된 회의」 ? 도움말). 아직 운영에 안 나갔습니다(push 는 감독).

**된 것**
- `ANALYSIS_READY` 이름 「검토할 결과 준비」·보조 줄 「회의 분석이 끝나 결과를 검토할 수 있을 때」, 순서는 중지된 회의 → 검토할 결과 준비(서버 순서와 무관)
- 이름 표에 없는 종류는 숨김(빈 행 없음). 이름 표는 문자열 키라 계약 미러보다 서버가 먼저 낸 종류도 이름으로 받는다
- 「메일 받는 주소」 카드, 「워크스페이스 초대 같은 필수 알림은…」 문장 제거(기본값 되돌리기 모달에는 필수 알림 언급이 원래 없음)
- 「중지된 회의」 옆 `HelpTip`(? · 키보드 포커스 · 「도움말: 중지된 회의 알림 안내」). 1440·1024 렌더에서 첫 줄 1줄, 둘째 줄은 「분석을 / 시작한 뒤, …」에서 한 번만 꺾임
- 게이트: vitest 3014 · lint 0 오류 · typecheck · build 통과. e2e 206 통과, `meeting-review.spec.ts:147` 2건은 `--workers=1` 단독 통과(병렬 흔들림). `notification-settings.spec.ts` 는 「알림」 버튼 이름이 도움말과 겹쳐 `exact: true` 로 고침

**안 된 것**
- docs I10·userflow 문장 정리는 docs 로컬 브랜치 `app-1348/settings-tab-cleanup`(`ac122d8f`)에 커밋만 했고 push·PR 은 감독에게 넘깁니다
- 알림 탭 skeleton 높이(표 110px)는 행이 2개로 늘어 실제와 어긋날 수 있음 — 설정 탭 skeleton 정리 이슈에서 맞춥니다

**설계와 달라진 것**
- 필수 알림 안내 한 줄·메일 받는 주소(I10 원안)를 사용자 결정으로 뺐습니다
```
