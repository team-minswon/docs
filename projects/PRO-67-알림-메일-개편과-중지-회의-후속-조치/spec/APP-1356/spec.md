# APP-1356 — 탭·단계·화면을 오갈 때 컨테이너 크기가 달라지는 곳 전수조사와 고정

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1356](https://linear.app/minswon/issue/APP-1356/탭단계화면을-오갈-때-컨테이너-크기가-달라지는-곳-전수조사와-고정). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
사용자 요청: 「이동할 때 크기 달라지는거 전수조사해서 같이 처리」.

## 범위

* Dialog·Sheet·Popover 안의 탭/단계 전환 (설정 다이얼로그 탭, 문의·피드백, 사용 가이드, 워크스페이스 만들기·초대·공유·내보내기 등 단계형 모달, 회의 종료 확인 등)
* 페이지 안 탭(노트 요약/전사/정보 등)에서 탭 바가 밀리는 것
* 로딩 → 데이터·빈 상태 전환 때 다이얼로그가 튀는 것
* 알림 모달은 별도 작업 중이라 제외

## 할 일

1. Dialog/Tabs/단계 상태를 쓰는 곳 목록화 → 로컬 dev(MSW)에서 1440·1024 로 전환 전후 컨테이너 크기 실측표
2. 차이가 있는 곳 고정(다이얼로그 고정 크기 또는 최대 높이 + 내부 스크롤, 탭 바 위치 고정, 로딩·빈 상태 같은 높이). 의도적으로 바뀌는 곳은 이유 기록
3. e2e 안정성 검사 확장(대표 전환마다 크기 동일 단언)
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1356",
  "uuid": "8b191fee-cf17-4029-a12d-9bfacf777a3c",
  "title": "탭·단계·화면을 오갈 때 컨테이너 크기가 달라지는 곳 전수조사와 고정",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1356/탭단계화면을-오갈-때-컨테이너-크기가-달라지는-곳-전수조사와-고정",
  "gitBranchName": "feature/app-1356-탭단계화면을-오갈-때-컨테이너-크기가-달라지는-곳",
  "createdAt": "2026-10-22T04:17:28.365Z",
  "updatedAt": "2026-10-22T04:55:21.333Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T04:55:21.303Z",
  "startedAt": "2026-10-22T04:17:28.458Z",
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
      "startedAt": "2026-10-22T04:17:28.365Z",
      "endedAt": "2026-10-22T04:55:21.325Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T04:55:21.325Z",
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
        "id": "APP-1355",
        "title": "알림 모달·사이드바 「알림」 디자인 다듬기 — 포커스 링·탭·행 위계·고정 크기"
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



#### 8cf62f0f-b3d7-419a-848b-d8c2f9600daf


```json
{
  "id": "8cf62f0f-b3d7-419a-848b-d8c2f9600daf",
  "attachments": [],
  "createdAt": "2026-10-22T04:55:19.615Z",
  "updatedAt": "2026-10-22T04:55:19.551Z",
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
머지: 로컬 `dev` `115198ef` (push 안 함, 운영 미반영)

**조사 결과(1440·1024, MSW 목, 전환 전후 그릇 크기)**

| 곳 | 전환 | 전 → 후 | 조치 |
|---|---|---|---|
| 설정 9개 탭 | 탭 이동 | 창 1024×780 고정 / 본문 폭 672 ↔ 690(왼쪽 9px 흔들림) | 폭 상한 720 하나로, `scrollbar-gutter: stable` |
| 회의록 보내기 | 쓰기 → 보낸 결과 | 높이 664 → 241 | 높이 고정(`min(720px, 100dvh-3rem)`), 본문 스크롤 |
| 회의록 PDF | 미리보기 뒤 녹취록 전환 | 896×725 → 384×327 | 미리보기 연 동안 폭·틀 유지, 틀 안에 「다시 확인」 |
| 가이드 검색(⌘K) | 주제 · 결과 · 결과 없음 | 217 ↔ 525 | 목록 높이 `52vh` 고정 |
| 가이드 본문 탭(Mac·Windows) | 탭 이동 | 상자 393/421 ↔ 321 | 패널을 한 칸에 겹쳐 가장 긴 높이로 |
| 내 MCP 연결 안내 | 앱 탭 이동 | 717 ~ 757 | 같은 방식(`keepMounted` + `data-keep-size`) |
| 노트 상단바 | 로딩 → 도착 | 탭 줄 x 702 → 658 | 노트 메뉴 자리 skeleton |
| 문의·피드백 · 데스크톱 앱 안내 · 개인 챗봇 · 할 일 상태 · 노트 탭 · 랜딩 탭 | 각 전환 | 차이 0 | 그대로 |

**된 것**
- 위 7곳 고정. `e2e/transition-geometry.spec.ts` 가 1440·1024 에서 전환마다 크기 같음을 단언(수정 전 코드에서는 14건 모두 실패 확인)
- 게이트: vitest 3042 통과, lint·typecheck·build 통과, e2e 전체 실행에서 깨진 파일은 `--workers=1` 로 모두 통과

**안 된 것(일부러 남김)**
- 임시 참여자 계정 연동 창: 멤버 고르기 → 확인 → 결과가 259/279/317/305/273. 단계마다 내용(멤버 목록·바뀌는 회의록 목록)이 데이터 크기라 고정하면 빈칸이 커져 남겼습니다
- 회의록 PDF 미리보기를 처음 누를 때 384 → 896 으로 넓어지는 것: A4 미리보기를 보여 주는 의도된 모드 전환입니다
- 회의 종료 확인 창의 차단 안내: 실패 뒤에 나타나는 경고라 늘어나는 것이 맞습니다
- 노트 상단바의 「회의 종료」 제어: 진행 중 노트에서만 서는데 노트가 오기 전에는 상태를 몰라 자리를 못 잡습니다
- 알림 모달은 APP-1355 몫이라 건드리지 않았습니다

**④ 병렬 흔들림**: 전체 실행에서 `download.spec.ts:19`, `help-en.spec.ts:11·43`, `meeting-review.spec.ts:147`, `skeleton-geometry.spec.ts:159`(1024 workspaceAgents) 가 깨졌다가 단독 실행에서 통과. vitest `lib/transcription/audio-inputs.test.ts` 도 부하 때만 실패

**설계와 달라진 것**
- 없습니다
```


#### 5831b349-d80d-4e30-8ece-dc664678e2bd


```json
{
  "id": "5831b349-d80d-4e30-8ece-dc664678e2bd",
  "attachments": [],
  "createdAt": "2026-10-22T04:17:37.306Z",
  "updatedAt": "2026-10-22T04:17:37.285Z",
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
착수합니다. 순서는 이렇습니다.
1. `Dialog`·`Sheet`·`Tabs`·단계 상태를 쓰는 곳을 grep 으로 목록화
2. MSW 목 dev 서버에서 1440·1024 로 전환마다 컨테이너 크기를 재 표로 정리(기존 `helpers-dialog-stability.ts`·`skeleton-geometry.spec.ts` 활용)
3. 차이 나는 곳 고정, 의도적인 곳은 이유 기록
4. e2e 에 전환별 크기 동일 단언 추가
알림 모달은 다른 작업이 고치는 중이라 건드리지 않습니다.
```
