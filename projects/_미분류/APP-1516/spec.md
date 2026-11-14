# 영어 랜딩 시연의 범례 쪽지와 손글씨 겹침 정정

> 영어 랜딩 히어로 시연의 열린 질문 장면에서 창 왼쪽 쪽지 둘이 겹쳤다. 배치는 두고 영어 문구 두 개를 한국어와 같은 줄 수로 줄였다.

- 이슈: [APP-1516](https://linear.app/minswon/issue/APP-1516)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음
- 구현: heymoa-web `f3e852c9` (dev·main 반영)
- 읽은 문서: docs `origin/main @ c8ab309`, web `origin/dev @ b958e9de`

## 문제

히어로 시연(`components/heymoa/landing/hero-stage.tsx`)의 열린 질문 장면에서 창 왼쪽에 쪽지 둘이 같은 자리에 선다. 범례 쪽지(A)는 `top: var(--a)` 로 위에서부터, 01:48 의 말에 붙는 손글씨와 회의실 말풍선 묶음(B)은 `bottom: 96px` 로 아래에서부터 자리를 잡는다. 두 쪽지 사이 간격은 문구 길이로만 정해진다.

한국어는 범례 제목 1줄, 손글씨 2줄이라 32~39px 이 빈다. 영어는 범례 제목 「Sorted like this」가 2줄, 손글씨 「Not every remark becomes an item」이 3줄로 접혀 약 40px 길어졌고, 1280×720 에서 6px 겹치고 1440×900 · 1920×1080 에서 맞닿았다.

## 고친 방식

`messages/en/landing.json` 두 키만 바꿔 한국어와 같은 줄 수로 맞췄다.

| 키 | 전 | 후 |
|---|---|---|
| `notes.legend` | Sorted like this | Sorted into |
| `notes.idle` | Not every remark becomes an item | Not every line is an item |

헤드리스 Chromium 으로 같은 장면의 간격을 쟀다. 1280×720 34px, 1440×900 41px, 1536×864 83px, 1920×1080 41px 이다.

## 안 한 것

- 쪽지 배치 코드는 바꾸지 않았다. 한국어판은 지금도 겹치지 않고, 영어 문구만 길이가 어긋났다.
- 범례 안 필터 이름 「Open questions」는 앱 필터 이름과 같아야 하므로 그대로 두었다.

## 배포 뒤 확인할 것

- `/en` 히어로 시연이 열린 질문 장면(01:48)에 왔을 때 범례 쪽지와 손글씨가 떨어져 있는지 본다.

---

## Linear 원문 보존 (2026-11-14)

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1516/영어-랜딩-시연의-범례-쪽지와-손글씨-겹침-정정)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 제품 결과

영어 랜딩(`/en`)의 히어로 시연에서 열린 질문 장면이 돌 때, 창 왼쪽의 범례 쪽지(「Sorted like this」)와 「항목이 되지 않는 말」 손글씨가 겹치지 않고 따로 읽힙니다.

## 왜 필요한가

두 쪽지는 `components/heymoa/landing/hero-stage.tsx` 에서 같은 왼쪽 자리에 섭니다. 범례 쪽지는 위에서부터(`top: var(--a)`), 손글씨와 회의실 말풍선 묶음은 아래에서부터(`bottom: 96px`) 자리를 잡습니다. 한국어 문구는 두 쪽지 사이가 32\~39px 비지만, 영어 문구는 범례 제목이 2줄, 손글씨가 3줄로 접혀 약 40px 길어집니다. 그래서 1280×720 에서는 6px 겹치고, 1440×900 에서는 두 쪽지가 맞닿습니다.

## 하는 것

- [ ] `messages/en/landing.json` 의 `notes.legend` 를 「Sorted into」로, `notes.idle` 을 「Not every line is an item」으로 줄여 한국어와 같은 줄 수(1줄·2줄)로 맞춥니다

## 안 하는 것

* 한국어 문구와 쪽지 배치(`hero-stage.tsx`)는 바꾸지 않습니다. 한국어판은 지금도 겹치지 않습니다
* 범례 안의 필터 이름 「Open questions」는 앱 필터 이름과 같아야 하므로 그대로 둡니다

## 완료 기준

- [ ] 1280×720 · 1440×900 · 1536×864 · 1920×1080 에서 열린 질문 장면의 두 쪽지 간격이 30px 이상입니다(로컬 헤드리스 측정: 34 · 41 · 83 · 41px)
- [ ] `pnpm verify` 가 통과합니다

## 의존 관계

* 선행: 없음
* 후속: 없음

## 관련 문서

* 영어 랜딩 문구를 처음 쓴 이슈: <issue id="e0cae22b-916d-419f-9245-32b8931701d2" label="APP-1280" href="https://linear.app/minswon/issue/APP-1280/랜딩-영어판과-한국어-문구-정리" />

설계: docs `projects/_미분류/APP-1516/spec.md`
```

### Linear 댓글 원문

#### 댓글 ed3a7428-a145-45c0-b56c-f471f85b052c

```json
{
  "id": "ed3a7428-a145-45c0-b56c-f471f85b052c",
  "attachments": [],
  "createdAt": "2026-11-07T05:36:42.443Z",
  "updatedAt": "2026-11-07T05:36:42.418Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

```markdown
dev·main 에 반영했습니다. heymoa-web `f3e852c9`

- 바꾼 것: `messages/en/landing.json` 의 `notes.legend`(Sorted like this → Sorted into), `notes.idle`(Not every remark becomes an item → Not every line is an item)
- 열린 질문 장면의 두 쪽지 간격(origin/main 위, 헤드리스 Chromium): 1280×720 34px · 1440×900 41px · 1536×864 83px · 1920×1080 41px. 수정 전은 −6 · 0.7 · 43 · 0.7px 였습니다
- 게이트: `pnpm test:run` 3517개, lint(경고 2, 이번 변경과 무관), typecheck, build 통과
- `pnpm test:e2e`: 전체 실행에서 7건 실패, 실패한 5개 파일(`agent-panel.spec.ts:132`, `download.spec.ts:19`, `help-en.spec.ts:11`, `notification-modal.spec.ts:249`, `skeleton-geometry.spec.ts:159`)을 `--workers=1` 로 다시 돌려 68개 모두 통과했습니다. 병렬 실행에서만 흔들립니다
- `app/[lang]/help/content-style.test.tsx` 가 한 번 jsdom 정리 뒤 `window is not defined` 를 냈습니다. 단독 3회·전체 재실행에서는 재현되지 않았습니다
- spec: docs `projects/_미분류/APP-1516/spec.md`
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1516",
  "uuid": "b73f618d-4b4e-4cc7-9f39-69b8d1fd7b93",
  "title": "영어 랜딩 시연의 범례 쪽지와 손글씨 겹침 정정",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1516/영어-랜딩-시연의-범례-쪽지와-손글씨-겹침-정정",
  "gitBranchName": "feature/app-1516-영어-랜딩-시연의-범례-쪽지와-손글씨",
  "createdAt": "2026-11-07T04:52:28.210Z",
  "updatedAt": "2026-11-07T05:36:43.536Z",
  "archivedAt": null,
  "completedAt": "2026-11-07T04:59:45.022Z",
  "startedAt": "2026-11-07T04:52:28.288Z",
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
      "id": "5ca6e4c2-22ee-40fd-86fa-f5f7e98ffe18",
      "title": "[APP-1516] 영어 랜딩 시연의 범례 쪽지와 손글씨 겹침 정정",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/321"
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
      "startedAt": "2026-11-07T04:52:28.210Z",
      "endedAt": "2026-11-07T04:59:45.022Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-07T04:59:45.022Z",
      "endedAt": "2026-11-07T05:00:12.782Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-07T05:00:12.782Z",
      "endedAt": "2026-11-07T05:36:43.532Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-07T05:36:43.532Z",
      "endedAt": null
    }
  ],
  "createdBy": "한지원",
  "createdById": "9fc83db1-4485-4e07-8473-a56682c5e20e",
  "assignee": "한지원",
  "assigneeId": "9fc83db1-4485-4e07-8473-a56682c5e20e",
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
  "id": "APP-1516",
  "uuid": "b73f618d-4b4e-4cc7-9f39-69b8d1fd7b93",
  "title": "영어 랜딩 시연의 범례 쪽지와 손글씨 겹침 정정",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-11-07T04:52:28.210Z",
  "updatedAt": "2026-11-07T05:36:43.536Z",
  "url": "https://linear.app/minswon/issue/APP-1516/영어-랜딩-시연의-범례-쪽지와-손글씨-겹침-정정"
}
```
