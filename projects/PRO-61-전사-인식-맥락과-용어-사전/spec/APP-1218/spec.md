# APP-1218 — 전사 맥락이 길어지면 Soniox 가 연결을 거절할 수 있습니다

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1218](https://linear.app/minswon/issue/APP-1218/전사-맥락이-길어지면-soniox-가-연결을-거절할-수-있습니다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
Soniox 는 맥락 전체가 8,000 토큰을 넘으면 연결 시작을 거절합니다. 지금 `TranscriptionContext.capped()` 는 terms 글자 합계(5,000자)만 제한해서 주제·배경·안건·이름을 합친 전체 길이는 안전하지 않습니다.

**할 일**

1. 전체 길이 상한: general·text·terms 를 합친 총 글자 수 기준(`soniox.context.max-chars`, 기본 4000). 자르는 순서는 안건 → terms 뒤쪽(워크스페이스 용어부터) → 배경 끝. project·meeting_title·topic·participants 는 유지. 줄였다는 사실은 값만 로그로 남김.
2. 맥락을 실은 첫 연결이 시작 단계에서 거절되면 맥락 없이 한 번만 재연결(WARN, statusCode·errorCode 만).

lab 시험은 하지 않고 코드·단위 시험으로 고정합니다. 플래그 `soniox.context.meeting-enabled` 는 켜지 않습니다.
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1218",
  "uuid": "5b46a7b9-c558-4a0c-9277-b2bc6238a6f8",
  "title": "전사 맥락이 길어지면 Soniox 가 연결을 거절할 수 있습니다",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1218/전사-맥락이-길어지면-soniox-가-연결을-거절할-수-있습니다",
  "gitBranchName": "feature/app-1218-전사-맥락이-길어지면-soniox-가-연결을-거절할-수",
  "createdAt": "2026-10-18T09:49:34.062Z",
  "updatedAt": "2026-10-18T10:28:42.657Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T10:05:56.497Z",
  "startedAt": "2026-10-18T09:49:34.114Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-server",
    "Improvement"
  ],
  "attachments": [
    {
      "id": "9f982257-ac93-41df-ad50-4b8265aa9ac8",
      "title": "[APP-1218] 전사 맥락 전체 길이 상한과 맥락 거절 시 재연결",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/478"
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
      "startedAt": "2026-10-18T09:49:34.062Z",
      "endedAt": "2026-10-18T10:05:56.514Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T10:05:56.514Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-61] 전사 인식 맥락과 용어 사전",
  "projectId": "eac85311-3cd6-43df-8342-117cf425c9ae",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  },
  "projectSnapshot": {
    "id": "P-APP-69",
    "uuid": "eac85311-3cd6-43df-8342-117cf425c9ae",
    "name": "[PRO-61] 전사 인식 맥락과 용어 사전",
    "status": {
      "id": "cc05a1f2-ffbc-4963-ab6d-6ed84107ae61",
      "name": "Completed",
      "type": "completed"
    },
    "completedAt": "2026-10-23T09:50:04.977Z",
    "url": "https://linear.app/minswon/project/pro-61-전사-인식-맥락과-용어-사전-2c37c46d4c87"
  }
}
```


### 댓글



#### a49bf797-783b-4de1-b71c-930092cd6a02


```json
{
  "id": "a49bf797-783b-4de1-b71c-930092cd6a02",
  "attachments": [],
  "createdAt": "2026-10-18T10:28:42.765Z",
  "updatedAt": "2026-10-18T10:28:42.657Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/478 (pro-61 병합), https://github.com/team-minswon/heymoa-server/pull/483 (pro-61 → dev, rebase 병합)

**된 것**
- 맥락 전체(general·text·terms, 전역 힌트 포함) 글자 합계 상한 `soniox.context.max-chars`(기본 4000). 순서: 안건 → 용어 뒤쪽 → 배경 끝. 줄이면 `전사 맥락 상한 적용` WARN(값만).
- 회의 맥락을 싣은 스트림이 토큰 응답 전에 400 을 받으면 장애·백오프 없이 맥락 없이 한 번 재연결(`전사 맥락 때문에 연결 거절`). 단위 시험으로 고정, `spotlessCheck build` 통과, codex 적대적 리뷰 P2 4건 반영.

**안 된 것**
- lab·운영 시험은 하지 않았습니다. 맥락 때문이라고 단정할 `error_type` 는 확인하지 못해 「응답 전 400」을 신호로 씁니다(추정).
- 전역 `SONIOX_CONTEXT_*` 가 원인인 거절은 맥락 없이 재연결해도 그대로 전송됩니다.

**설계와 달라진 것**
- 없습니다.
```
