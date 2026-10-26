# APP-1361 — 알림 모달을 주소에 남기고(뒤로 가기·새로고침) 목록의 구분감 높이기, MSW 로 시험 가능하게

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1361](https://linear.app/minswon/issue/APP-1361/알림-모달을-주소에-남기고뒤로-가기새로고침-목록의-구분감-높이기-msw-로-시험-가능하게). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 배경

<issue id="7fa61c61-8954-4a13-9629-21c62d391d0a" href="https://linear.app/minswon/issue/APP-1340/사이드바-알림-모달-초대-처리-서버-필터-60초-개수-폴링">APP-1340</issue>·1355 뒤에도 두 가지가 남았습니다.

* 알림 모달은 흰 바탕에 헤더·탭·날짜 머리글·행이 모두 같은 흰색이라 덩어리가 안 보입니다.
* 모달과 탭이 주소에 없어 뒤로 가기로 닫히지 않고, 새로고침하면 사라집니다.

## 할 일

1. **주소 상태**: 설정 창(`lib/workspace/settings-url.ts`)과 같은 방식으로 `?notifications=all|unread|action` 을 둡니다. 열기는 `pushState` 한 칸(뒤로 가기 한 번에 닫힘), 탭 전환 방식은 검토해 정하고, 새로고침·딥링크로 같은 탭이 열립니다. `router.push` 를 쓰지 않습니다(rule `architecture`). 행을 눌러 노트로 갈 때는 모달 파라미터를 지우고 이동합니다. 설정 창과 동시에 열리지 않습니다. 사이드바·노트 헤더 진입점은 같은 함수를 씁니다.
2. **구분감·디자인**: 헤더/탭 영역과 목록 영역의 배경 대비, 날짜 머리글 sticky, 행 hover, 안 읽은 행 옅은 강조 + 점, 초대 결과 칩, 행 사이 hairline 일관, 짧은 목록의 하단 처리. 보라 금지, 무채색 토큰만.
3. **MSW**: 여러 날짜에 걸친 고정 시드(초대 대기·수락·거절·원본 없음, 검토할 결과 일반·자동 종료, 읽음/안 읽음, 스크롤이 생길 만큼). 개수·모두 읽음·필터·수락/거절·설정이 목 상태를 바꾸고, 이벤트 스트림 목의 `notifications.changed` 힌트로 개수 갱신을 확인할 수 있게 합니다.

## 완료 조건

* e2e: 열기→뒤로=닫힘, 탭 이동→뒤로, 새로고침 유지
* 1440·1024 에서 왼쪽 글 기준선·오른쪽 열 끝(474/966 @1440) 유지
* 게이트 5종 통과
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1361",
  "uuid": "b4cf52fe-37ac-4aee-bd12-292b6c580b39",
  "title": "알림 모달을 주소에 남기고(뒤로 가기·새로고침) 목록의 구분감 높이기, MSW 로 시험 가능하게",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1361/알림-모달을-주소에-남기고뒤로-가기새로고침-목록의-구분감-높이기-msw-로-시험-가능하게",
  "gitBranchName": "feature/app-1361-알림-모달을-주소에-남기고뒤로-가기새로고침-목록의",
  "createdAt": "2026-10-22T06:03:23.144Z",
  "updatedAt": "2026-10-22T06:26:06.044Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T06:18:36.383Z",
  "startedAt": "2026-10-22T06:03:23.248Z",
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
      "startedAt": "2026-10-22T06:03:23.144Z",
      "endedAt": "2026-10-22T06:18:36.400Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T06:18:36.400Z",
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
        "id": "APP-1340",
        "title": "사이드바 알림 모달 — 초대 처리 · 서버 필터 · 60초 개수 폴링"
      },
      {
        "id": "APP-1363",
        "title": "알림 → 알림 설정 → 뒤로 가기가 알림으로 돌아오게, 알림 목록 스크롤바가 토막나는 문제 고치기"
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



#### 9ab1e966-988c-4545-ab18-7d5723cc4914


```json
{
  "id": "9ab1e966-988c-4545-ab18-7d5723cc4914",
  "attachments": [],
  "createdAt": "2026-10-22T06:18:35.061Z",
  "updatedAt": "2026-10-22T06:18:35.017Z",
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
머지: 로컬 `dev` `291c548a` (push 안 함 — 운영 미반영)

**된 것**
- 주소 `?notifications=all|unread|action`. 열기와 **탭 전환 모두 `pushState`** 입니다. 설정 창은 탭을 replace 하지만, 알림 세 탭은 메일함 폴더처럼 오가는 목록이고 사용자가 탭 이동을 뒤로 가기로 되돌리길 기대해 push 로 골랐습니다. 대신 닫기·노트 이동·「알림 설정」은 쌓은 칸을 `history.go(-n)` 로 한 번에 걷은 뒤 해서, 닫은 뒤 뒤로 가기가 지난 탭을 다시 열지 않습니다. 딥링크·새로고침은 같은 탭으로 열리고 닫으면 쿼리만 지웁니다. `?settings=` 가 같이 있으면 알림은 안 열립니다. `router.push` 없음(e2e 에서 `_rsc` 요청 0건)
- 디자인: 머리(제목·탭·동작)는 흰 면, 목록은 회색 캔버스 위 날짜 묶음별 흰 카드(행 사이 `divide-y` hairline), 날짜 머리글은 sticky 캔버스 띠, 안 읽음은 옅은 회색 바탕 + 점, 초대 결과는 회색 칩, 마지막으로 누른 행은 왼쪽 띠. 24px 기준선 유지(1440 에서 글 474 · 오른쪽 끝 966, e2e 가 잼). 보라 없음, 새 색 없음. DESIGN.md 에 「알림 모달」 절 추가
- MSW: 여러 날짜 고정 시드 15건(대기 초대 둘·수락·거절·취소·만료·원본 없음, 일반·자동 종료·권한 없는 결과, 읽음/안 읽음). 읽음·모두 읽음·수락/거절마다 `notifications.changed` 힌트, 콘솔 `heymoaMock.notify()` 로 새 알림 도착(개수 갱신). 수락하면 초대의 워크스페이스 이름으로 합류
- 게이트 5종: test:run 3045 · lint 0 error · typecheck · build 통과. e2e 252 중 250 통과, 2건은 아래처럼 단독 재실행에서 통과

**안 된 것**
- 앞으로 가기는 쌓은 칸 수에 반영하지 않습니다(드묾, 코드에 `ponytail:` 표시). 그 뒤 닫으면 한두 칸 덜 걷힐 뿐 주소는 맞습니다

**④ 병렬에서만 흔들린 e2e**
- `meeting-review.spec.ts:147`, `skeleton-geometry.spec.ts:159`(guests 1024) — `--workers=1` 단독 통과

**설계와 달라진 것**
- 탭은 replace 가 아니라 push 입니다(위 이유)
```
