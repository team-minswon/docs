# APP-1350 — 설정 다이얼로그 모든 탭의 로딩 skeleton 을 실제 기하와 맞춘다

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1350](https://linear.app/minswon/issue/APP-1350/설정-다이얼로그-모든-탭의-로딩-skeleton-을-실제-기하와-맞춘다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 배경

사용자 지시: 「설정 탭에 대해서 전체적으로 스켈레톤을 잘 만들어봐. 잘 안되면 스피너로 통일해도 좋고. 화면이 잘 안깨지게」. 알림 탭은 <issue id="75367b75-bf88-4f26-919b-4452fe26cdd6" href="https://linear.app/minswon/issue/APP-1348/설정-알림-탭에서-검토할-결과-준비-행-이름이-비고-메일-받는-주소-카드를-걷는다">APP-1348</issue> 뒤 행이 2개가 되어 skeleton(표 110px)과 실제 높이가 어긋날 수 있다.

## 하는 것

- [ ] 설정 다이얼로그 모든 탭(일반·멤버·임시 참여자·용어 사전·연동·MCP 연결·내 계정·알림·내 MCP 연결)의 로딩 상태를 harness `rules/error-loading.md` 기준으로 정리: 조회 데이터는 최종 기하와 같은 Skeleton(라벨·머리글·정적 문구는 그대로, 값만 막대, 흔한 행 수, padding·gap 동일), refetch 에는 아무것도 안 그림, 확정 전후 높이·폭 시프트 0 목표
- [ ] 탭 전환 시 다이얼로그 크기·왼쪽 탭 목록이 흔들리지 않게
- [ ] 탭마다 skeleton vs 실제 높이를 1440·1024 에서 `getBoundingClientRect` 로 재어 표로 남기고, 기하를 예측할 수 없는 곳만 컨테이너 중앙 spinner + 고정 최소 높이
- [ ] skeleton 과 실제 화면이 공용 wrapper 를 써서 같은 구조를 공유
- [ ] `e2e/skeleton-geometry.spec.ts` 를 설정 탭들로 확장

## 완료 기준

- [ ] 측정 표(완료 댓글), e2e 기하 검사, 게이트 5종
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1350",
  "uuid": "77828380-7092-42ac-8102-6a4311951636",
  "title": "설정 다이얼로그 모든 탭의 로딩 skeleton 을 실제 기하와 맞춘다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1350/설정-다이얼로그-모든-탭의-로딩-skeleton-을-실제-기하와-맞춘다",
  "gitBranchName": "feature/app-1350-설정-다이얼로그-모든-탭의-로딩-skeleton-을-실제",
  "createdAt": "2026-10-22T01:37:30.641Z",
  "updatedAt": "2026-10-22T02:11:19.731Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T02:11:19.709Z",
  "startedAt": "2026-10-22T01:37:30.725Z",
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
      "startedAt": "2026-10-22T01:37:30.641Z",
      "endedAt": "2026-10-22T02:11:19.727Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T02:11:19.727Z",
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



#### 09911e23-6836-4142-aedf-bb0d517de56a


```json
{
  "id": "09911e23-6836-4142-aedf-bb0d517de56a",
  "attachments": [],
  "createdAt": "2026-10-22T02:11:18.207Z",
  "updatedAt": "2026-10-22T02:11:18.109Z",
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
로컬 dev 병합: `c5d1c795`. 아직 운영에 안 나갔습니다.

**된 것**
- 공용 뼈대 `components/settings/settings-layout.tsx`(탭 머리글·목록/행/카드 틀·한 줄 높이 막대)를 실제 화면과 skeleton 이 같이 씁니다. 아홉 탭 머리글 모두 이것을 씁니다. 알림 탭은 종류 표 틀(`TypeTable`)을 공유합니다
- spinner 로 바꾼 곳은 없습니다 — 모든 탭을 skeleton 으로 맞췄습니다
- `e2e/skeleton-geometry.spec.ts` 에 설정 탭 7개 × 1440·1024 기하 검사 추가(허용 8px). 알림은 행 높이·첫 행 위치 비교

측정(탭 전체 높이 px, skeleton → 실제, 1440·1024 같음)

| 탭 | 전 | 후 |
|---|---|---|
| 일반 | 362 → 362 | 358 → 358 |
| 멤버 | 415 → 612 (+197) | 612 → 612 |
| 임시 참여자 | 208 → 418 (+210) | 418 → 418 |
| 용어 사전 | 531 → 531 | 531 → 531 |
| 연동 | 300 → 256 (−44) | 256 → 256 |
| MCP 연결 | 410 → 450 (+40) | 450 → 450 |
| 내 계정 | 492 → 492 | 488 → 488 |
| 알림 | 436 → 447 (+11) | 506 → 443 (−63, 목이 1행이라 한 행 차이. 행 높이 63 동일, 운영 2행이면 0) |
| 내 MCP 연결 | 304 → 280 (−24) | 280 → 280 |

탭 전환 시 왼쪽 목록 폭 220·다이얼로그 폭은 모든 탭에서 같았습니다. 게이트: vitest 3014 · lint · typecheck · build 통과, e2e 220 통과 · `meeting-review.spec.ts:147` 4건은 `--workers=1` 단독 통과(병렬 흔들림).

**안 된 것**
- 멤버·MCP 연결 탭은 역할 확인 전에도 관리자 영역 자리를 잡습니다 — 관리자는 안 밀리고, MEMBER 에게는 그 자리가 걷히며 당겨집니다(판단 필요)
- 행 수(멤버 2·임시 참여자 5·열린 연결 2·내 연결 1)와 내 MCP 연결 날짜 줄 꺾임은 목 기준입니다
- 내 MCP 연결 새 연결 폼 안 워크스페이스 선택 skeleton(`h-9`)은 재지 않았습니다

**설계와 달라진 것**
- 없습니다
```
