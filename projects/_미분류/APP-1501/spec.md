# APP-1501 — 최종보고서 벤치마크 현행화와 채팅 지시문 개선 반영

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1501/최종보고서-벤치마크-현행화와-채팅-지시문-개선-반영)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

````markdown
## 배경

최종보고서용 벤치마크를 운영 회의로 다시 돌리면서, 측정이 제품과 어긋난 곳을 여러 개 찾았습니다. 이 결함들을 고치고 holdout에서 유의하게 개선된 채팅 지시문 한 줄을 운영에 반영합니다. 실험 기록은 `exp/final-report` 브랜치에 있습니다.

```mermaid
flowchart LR
    A[벤치마크 결함 수정] --> B[holdout 재측정]
    B --> C{두 회차 같은 방향이고 유의한가}
    C -->|예| D[운영 지시문 반영]
    C -->|아니오| E[보고서에 미채택으로 기록]
```

## 무엇을 바꾸나

| 구분 | 내용 | 근거 |
| -- | -- | -- |
| 벤치마크 | 채팅 회의 요약 대역이 늘 "요약 없음"을 주던 것 | 케이스의 분석이 에이전트에 안 닿음 |
| 벤치마크 | 지워진 개념 요약 도구 기대 제거, 거절 핵심어 수동형 추가 | 맞는 답을 위반으로 셈 |
| 벤치마크 | 정답 추출 지시문이 회의 언어로 쓰게 | 한국어 회의 정답의 40%가 영어였음 |
| 벤치마크 | 회의 간 연결 제품 경로 실행기, 화자 없는 회의·요약 정답 카드 | 제품 경로를 재지 않았음 |
| 운영 지시문 | 채팅 `chat/scoped`·`explorers/knowledge`에 관계 종류 7개 중에서만 고르라는 한 줄 | holdout 4회차, 같은 턴끼리 18승 4패, p=0.004, 근거 없는 명제 증가 없음 |

## 완료 조건

* 검사 넷 통과
* dev 병합과 배포 뒤 운영 경로로 다시 재서 보고서에 적기
````

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1501",
  "uuid": "fb1162c9-7c01-4ec9-861b-fdac11837d94",
  "title": "최종보고서 벤치마크 현행화와 채팅 지시문 개선 반영",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1501/최종보고서-벤치마크-현행화와-채팅-지시문-개선-반영",
  "gitBranchName": "feature/app-1501-최종보고서-벤치마크-현행화와-채팅",
  "createdAt": "2026-11-04T11:58:18.455Z",
  "updatedAt": "2026-11-13T17:46:47.029Z",
  "archivedAt": null,
  "completedAt": "2026-11-08T02:01:22.846Z",
  "startedAt": "2026-11-04T16:28:42.299Z",
  "canceledAt": null,
  "dueDate": "2026-11-09",
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-ai"
  ],
  "attachments": [
    {
      "id": "f5485653-33dd-48c6-a431-52a4a7c7ec7b",
      "title": "[APP-1501] 영역 보고서의 실험별 상세와 추가 실험 결과",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/316"
    },
    {
      "id": "39e40bb5-edcd-4e8c-9006-80139a6c1f48",
      "title": "docs: [APP-1501] 구조 변경 이력과 루브릭 등급 기준선 추가",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/315"
    },
    {
      "id": "59e28236-4461-41a6-9808-854300d89e99",
      "title": "docs: [APP-1501] 최종보고서 벤치마크 영역별 종합 보고서 추가",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/314"
    },
    {
      "id": "78cdfd82-ee3a-4136-9b8a-0ef8b0643fb8",
      "title": "[APP-1501] 검토 화면 명제 연결의 같은 대상 기준",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/312"
    },
    {
      "id": "f0f3b27e-dd9c-4e66-bff5-eb9d6b5b0ae1",
      "title": "[APP-1501] 최종보고서 벤치마크 보고서 추가",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/310"
    },
    {
      "id": "6193d530-d4ec-4e50-ae6c-5673917835a2",
      "title": "[APP-1501] 연결 지도 안건 연결 측정과 agenda-chain 기준 구체화",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/308"
    },
    {
      "id": "4ba399e1-f6a2-48f1-9ac2-8f540e11a367",
      "title": "[APP-1501] 공개 회의록 id 의 / 를 샘플 파일 이름에서 %2F 로",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/307"
    },
    {
      "id": "987d07c1-7141-468b-9b49-cd41244049b7",
      "title": "[APP-1501] 최종보고서 벤치마크 보고서",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/306"
    },
    {
      "id": "4e2bde37-2929-47c3-bbc8-55564e84986e",
      "title": "최종보고서 초안",
      "subtitle": "Sign in to Claude to continue.",
      "url": "https://claude.ai/artifact/PJaRUBioYap2bNmTvnPHka"
    },
    {
      "id": "f4ec01a5-5192-4d8f-9915-55c540b28ac7",
      "title": "[APP-1501] 실시간 벤치마크의 실패 배치 재시도",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/304"
    },
    {
      "id": "a440328c-d590-4a51-ace5-f4c460939928",
      "title": "APP-1501 아티팩트 (원본: docs/issues/APP-1501-benchmark-currency/artifact.html)",
      "subtitle": "Try out Artifacts created by Claude users",
      "url": "https://claude.ai/artifact/74omBazwrztJSoxP8irc4h"
    },
    {
      "id": "d99b897a-65fa-4105-8fd8-2a5f55d60c22",
      "title": "[APP-1501] 최종보고서 벤치마크 현행화와 채팅 관계 종류 한정",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/302"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-11-04T11:58:18.455Z",
      "endedAt": "2026-11-04T16:28:42.311Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-04T16:28:42.311Z",
      "endedAt": "2026-11-04T16:56:22.254Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-04T16:56:22.254Z",
      "endedAt": "2026-11-04T16:56:30.836Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-04T16:56:30.836Z",
      "endedAt": "2026-11-08T02:01:22.862Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-08T02:01:22.862Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "29983a57-4c58-47fe-89c7-1dca0fe11742",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1501",
  "uuid": "fb1162c9-7c01-4ec9-861b-fdac11837d94",
  "title": "최종보고서 벤치마크 현행화와 채팅 지시문 개선 반영",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-11-04T11:58:18.455Z",
  "updatedAt": "2026-11-13T17:46:47.029Z",
  "url": "https://linear.app/minswon/issue/APP-1501/최종보고서-벤치마크-현행화와-채팅-지시문-개선-반영"
}
```
