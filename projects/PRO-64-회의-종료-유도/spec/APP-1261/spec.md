# APP-1261 — 중지 안내 말풍선에서 회의를 종료해도 요약 탭으로 이동하지 않습니다

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1261](https://linear.app/minswon/issue/APP-1261/중지-안내-말풍선에서-회의를-종료해도-요약-탭으로-이동하지-않습니다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 현상

사용자가 녹음 중지 직후 뜨는 말풍선의 '지금 종료' 경로에서 회의를 종료했지만 요약 탭으로 이동하지 않았다고 재현을 요청했습니다. 기존 공통 콜백 연결과 일반 종료 테스트만으로는 해당 전체 경로를 보장하지 못했습니다.

## 하는 것

- [ ] 로컬 MSW 브라우저에서 녹음 시작→중지→말풍선 지금 종료→확인창 종료 전체 경로를 재현합니다.
- [ ] 종료 성공 후 같은 회의의 요약 탭이 유지되도록 원인을 고치고 side/full을 보존합니다.
- [ ] 실패·취소·나중에는 이동하지 않는 회귀 검사를 유지합니다.

## 완료 기준

실제 말풍선 클릭을 포함한 재현에서 실패를 확인하고 수정 후 통과합니다. URL과 표시된 요약 탭을 함께 검증합니다.

## 범위 밖

3시간 자동 종료, 서버 계약 변경, 운영 녹음·PostHog 테스트 전송.

관련: <issue id="7d44f426-b246-4ca2-a41c-c04e7f02007c" href="https://linear.app/minswon/issue/APP-1172/회의를-중지한-뒤-종료로-이어지지-않습니다-종료-안내-말풍선과-종료-전-요약-탭-안내가-없습니다">APP-1172</issue>·<issue id="07047450-45ef-4eae-b85e-a52f7eb04064" href="https://linear.app/minswon/issue/APP-1175/회의-종료-안내-말풍선의-화살표버튼-순서위치와-종료-전-요약-탭-안내-디자인을-다듬습니다">APP-1175</issue>. 사용자 사용 흐름을 막는 버그이므로 High.
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1261",
  "uuid": "1f76a497-e1f1-477d-8f2b-d284307d50d0",
  "title": "중지 안내 말풍선에서 회의를 종료해도 요약 탭으로 이동하지 않습니다",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1261/중지-안내-말풍선에서-회의를-종료해도-요약-탭으로-이동하지-않습니다",
  "gitBranchName": "feature/app-1261-중지-안내-말풍선에서-회의를-종료해도-요약-탭으로",
  "createdAt": "2026-10-19T09:48:33.424Z",
  "updatedAt": "2026-10-19T09:56:54.837Z",
  "archivedAt": null,
  "completedAt": "2026-10-19T09:56:54.811Z",
  "startedAt": "2026-10-19T09:48:33.538Z",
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
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-19T09:48:33.424Z",
      "endedAt": "2026-10-19T09:56:54.831Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-19T09:56:54.831Z",
      "endedAt": null
    }
  ],
  "createdBy": "minswon",
  "createdById": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "assignee": "minswon",
  "assigneeId": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "project": "[PRO-64] 회의 종료 유도",
  "projectId": "9c6b5649-e0c0-4e25-8eaf-cf4924acad46",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1172",
        "title": "회의를 중지한 뒤 종료로 이어지지 않습니다 — 종료 안내 말풍선과 종료 전 요약 탭 안내가 없습니다"
      },
      {
        "id": "APP-1175",
        "title": "회의 종료 안내 말풍선의 화살표·버튼 순서·위치와 종료 전 요약 탭 안내 디자인을 다듬습니다"
      }
    ],
    "duplicateOf": null
  },
  "projectSnapshot": {
    "id": "P-APP-72",
    "uuid": "9c6b5649-e0c0-4e25-8eaf-cf4924acad46",
    "name": "[PRO-64] 회의 종료 유도",
    "status": {
      "id": "cc05a1f2-ffbc-4963-ab6d-6ed84107ae61",
      "name": "Completed",
      "type": "completed"
    },
    "completedAt": "2026-10-23T09:49:16.117Z",
    "url": "https://linear.app/minswon/project/pro-64-회의-종료-유도-1dd7cbd7a421"
  }
}
```


### 댓글



#### efdb3f95-e36f-42d4-8a39-b1e06660daa4


```json
{
  "id": "efdb3f95-e36f-42d4-8a39-b1e06660daa4",
  "attachments": [],
  "createdAt": "2026-10-19T09:56:52.913Z",
  "updatedAt": "2026-10-19T09:56:52.881Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
    "name": "minswon"
  },
  "onBehalfOf": null
}
```

```markdown
dev 및 main 반영: https://github.com/team-minswon/heymoa-web/commit/d0079978ae553fdbd0b3dd681074eb118df87b29

**된 것**
- meeting.ended 실시간 이벤트가 HTTP 종료 응답보다 먼저 도착해 제어가 언마운트되면 mutate 호출별 onSuccess가 생략되는 경합을 재현했습니다. 수정 전 onEnded 0회로 실패했습니다.
- 성공·실패 처리를 hook 수준 mutation callback으로 옮겼습니다. 노트 이탈·같은 인스턴스의 noteId 교체 뒤 늦은 응답이 이전 노트로 되돌리지 않도록 보호합니다.
- 실제 중지 말풍선 지금 종료→확인창 회의 종료→요약 선택·URL 확인 full/side E2E 2개 통과. 언마운트·노트 이탈·노트 교체 회귀 통과.
- 전체 E2E 151개 중 143개 초회 통과, 기존 8개 시간 초과/가시성 실패는 workers=2 재검증에서 모두 통과했습니다.
- 전체 Vitest 235파일 2754개 초기 통과. 추가 guard 뒤 병렬 실행 중 기존 help/review 6개 시간 초과가 발생했고, 해당 파일과 관련 테스트 88개 재검증 통과. 최종 관련 40개도 리뷰에서 통과했습니다.
- typecheck·build 통과. lint는 E2E 임시파일 삭제 경합 이후 재실행 0 errors/기존 2 warnings. codex review 새 결함 없음.
- dev squash push 후 main fast-forward push 완료. 두 원격 브랜치는 d0079978입니다.

**안 된 것**
- 운영 브라우저 실사용 녹음·PostHog 합성 테스트는 보내지 않았습니다. 운영 배포 성공 여부는 별도 확인입니다.

**검증 한계**
- 전체 게이트를 병렬 실행해 부하와 임시파일 경합을 만들었습니다. 실패 항목을 낮은 병렬로 재검증한 결과와 전체 초회 결과를 구분합니다.
```
