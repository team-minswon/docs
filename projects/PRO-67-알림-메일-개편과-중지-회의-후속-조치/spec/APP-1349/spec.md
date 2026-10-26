# APP-1349 — 알림 설정 스위치를 낙관적 업데이트로 — 누르는 즉시 바뀌고 실패하면 되돌린다

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1349](https://linear.app/minswon/issue/APP-1349/알림-설정-스위치를-낙관적-업데이트로-누르는-즉시-바뀌고-실패하면-되돌린다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 배경

설정 > 알림 탭의 스위치가 서버 응답을 받은 뒤에야 움직여 끌 때 버벅인다(사용자 보고).

## 하는 것

- [ ] 모두 끄기 두 개·종류별 웹/메일 스위치를 `onMutate` 로 캐시를 먼저 고치는 낙관적 업데이트로. 실패하면 이전 값으로 되돌리고 전역 토스트만(중복 토스트 금지), `onSettled` 에서 invalidate
- [ ] 연타 때 요청 순서가 뒤집혀도 마지막 값이 남게 진행 중 조회를 취소(`cancelQueries`)하고 마지막 요청만 서버 값으로 맞춘다
- [ ] 확인 모달을 거치는 「모두 끄기 켜기」는 확인을 누른 순간 반영
- [ ] 다른 버벅임 원인(응답 뒤 표가 skeleton 으로 덮이는지 등) 확인

## 완료 기준

- [ ] 실패 시 되돌림, 연타 시 최종값 테스트와 게이트 5종
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1349",
  "uuid": "09fab306-07aa-477d-9c16-ad30cafd693a",
  "title": "알림 설정 스위치를 낙관적 업데이트로 — 누르는 즉시 바뀌고 실패하면 되돌린다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1349/알림-설정-스위치를-낙관적-업데이트로-누르는-즉시-바뀌고-실패하면-되돌린다",
  "gitBranchName": "feature/app-1349-알림-설정-스위치를-낙관적-업데이트로-누르는-즉시",
  "createdAt": "2026-10-22T01:25:58.909Z",
  "updatedAt": "2026-10-22T02:47:11.362Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T01:36:26.144Z",
  "startedAt": "2026-10-22T01:25:58.989Z",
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
      "startedAt": "2026-10-22T01:25:58.909Z",
      "endedAt": "2026-10-22T01:36:26.195Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T01:36:26.195Z",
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
        "id": "APP-1348",
        "title": "설정 > 알림 탭에서 「검토할 결과 준비」 행 이름이 비고, 「메일 받는 주소」 카드를 걷는다"
      },
      {
        "id": "APP-1341",
        "title": "설정 > 계정 > 알림 탭과 메일 푸터용 리다이렉트 라우트"
      },
      {
        "id": "APP-1352",
        "title": "알림 설정 「모두 끄기」를 채널별로 — 인앱 알림 모두 끄기 · 메일 모두 끄기"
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



#### a730e7ca-9f02-495f-8f6c-8d5283b3d21e


```json
{
  "id": "a730e7ca-9f02-495f-8f6c-8d5283b3d21e",
  "attachments": [],
  "createdAt": "2026-10-22T01:36:23.552Z",
  "updatedAt": "2026-10-22T01:36:23.542Z",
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
로컬 dev 병합: `7706500a`. 아직 운영에 안 나갔습니다.

**된 것**
- 모두 끄기 두 개·종류별 웹/메일 스위치가 누르는 즉시 바뀝니다: `onMutate` 에서 `cancelQueries` → 캐시 선반영, 실패 시 누르기 전 값으로 되돌림(토스트는 전역 훅 하나). 같은 표식(`mutationKey`)의 쓰기가 모두 끝난 뒤 한 번만 invalidate 해 응답 순서가 뒤집혀도 마지막 값이 남습니다
- 버벅임 원인: 요청마다 탭 전체 스위치를 `disabled` 로 묶고 응답을 기다린 것. 이제 비활성은 「기본값으로 되돌리기」 진행 중만. 응답 뒤 refetch 가 skeleton 으로 덮지는 않았습니다(suspense 는 이미 그린 데이터를 유지)
- 「모두 끄기」 확인 창은 확인을 누른 순간 반영하고 닫힘
- 테스트: 실패 되돌림, 연타 3회(첫 응답이 가장 늦게 옴) 최종값

**안 된 것**
- 스위치 로딩 스피너는 두지 않았습니다 — 낙관 반영이라 기다리는 순간이 화면에 없습니다
- 「모두 끄기」 구조 변경은 사용자 답을 기다리는 중이라 손대지 않았습니다

**설계와 달라진 것**
- 없습니다
```
