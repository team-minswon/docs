# APP-1289 — Soniox 언어 힌트를 한국어만 보내기

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1289/soniox-언어-힌트를-한국어만-보내기)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

실시간 전사 시작 메시지가 `language_hints: ["ko", "en"]`을 보냅니다(`application.yml`의 `SONIOX_LANGUAGE_HINTS` 기본값, `TranscriptionProperties.Soniox.languageHints`). 회의 첫 발화가 영어면 그 뒤 한국어 발화까지 영어로 죽 적히는 문제가 있었습니다(사용자 관찰, 2026-10-21). 힌트에 `en`이 같은 무게로 들어 있어 첫 발화 언어로 쏠리는 것으로 보고, 힌트를 `ko` 하나로 줄입니다. strict 는 켜지 않습니다(사용자 결정).

## 하는 것

- [ ] 기본 언어 힌트를 `ko`로 바꿉니다. `language_hints_strict`는 켜지 않습니다. 힌트는 인식을 한국어 쪽으로 기울일 뿐이라, 회의 중 섞여 나오는 영어 용어는 언어 식별(`enable_language_identification`)로 계속 받아 적습니다

## 안 하는 것

* 사용자·회의별 언어에 따른 힌트(영어 회의 지원): PRO-66 국제화에서 계정 언어가 생긴 뒤 따로 판단합니다

## 완료 기준

- [ ] 기본 시작 메시지 스냅숏이 `"language_hints":["ko"]`이고 테스트가 통과합니다
- [X] 운영 환경에 `SONIOX_LANGUAGE_HINTS`를 따로 설정하지 않았음을 확인했습니다(사용자 확인). 코드 기본값만 바꾸면 됩니다
- [ ] 배포 뒤 영어로 시작해 한국어로 이어지는 회의를 한 번 녹음해, 한국어 발화가 한국어로 적히는지 확인합니다

우선순위는 판단 근거가 없어 기본값(Medium)입니다.
```

### Linear 댓글 원문

#### 댓글 60587139-10d6-4678-96f7-afc2b1e9683b

```json
{
  "id": "60587139-10d6-4678-96f7-afc2b1e9683b",
  "attachments": [],
  "createdAt": "2026-10-21T13:26:03.686Z",
  "updatedAt": "2026-10-21T13:26:26.462Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/494 (dev `6a99f027`, 2026-10-21)

**된 것**
- Soniox 기본 `language_hints`가 `["ko"]`입니다(strict 아님)

**안 된 것**
- 배포 뒤 영어로 시작해 한국어로 이어지는 회의를 녹음해 실제로 쏠림이 사라졌는지 확인해야 합니다

**설계와 달라진 것**
- 없습니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1289",
  "uuid": "f09b4882-89b5-4e26-8f1b-c92dfa7bd769",
  "title": "Soniox 언어 힌트를 한국어만 보내기",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1289/soniox-언어-힌트를-한국어만-보내기",
  "gitBranchName": "feature/app-1289-soniox-언어-힌트를-한국어만-보내기",
  "createdAt": "2026-10-21T12:31:21.325Z",
  "updatedAt": "2026-10-21T15:13:44.842Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T13:26:05.376Z",
  "startedAt": "2026-10-21T12:31:21.414Z",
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
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-21T12:31:21.325Z",
      "endedAt": "2026-10-21T13:26:05.433Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T13:26:05.433Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1299",
        "title": "heymoa-ai 요청에 사용자 언어 싣기 — 채팅 헤더 · 회의 언어 고정 · 분석 본문"
      },
      {
        "id": "APP-1298",
        "title": "요청 언어에 맞춘 프롬프트 선택 — 채팅 · 회의 분석 · 실시간 · 프로젝트 분석"
      }
    ],
    "duplicateOf": null
  }
}
```
