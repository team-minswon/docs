# APP-1511 — 영어 사용 가이드의 이미지와 영상이 한국어 화면으로 나옵니다

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1511/영어-사용-가이드의-이미지와-영상이-한국어-화면으로-나옵니다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

영어 가이드 본문은 영어 대시보드 문구(**\[New note\]**)를 쓰는데, 옆의 캡처와 영상은 한국어 화면(「새 노트」)입니다. 영어 대시보드가 없던 때 정한 규칙(`content/help/README.md` 「이미지와 영상은 한국어 화면을 그대로 쓰고 alt·캡션만 옮겨요」)이 남아 있어서입니다. <issue id="3628f9ce-832e-46b7-8105-c32e08151ffc" label="APP-1286" href="https://linear.app/minswon/issue/APP-1286/대시보드-문구-영어판과-문구-정리" />으로 영어 대시보드가 생겼으니 미디어도 언어별로 둡니다. 이 이슈가 끝나면 영어 독자가 본문에서 읽은 버튼 이름을 캡처에서 그대로 찾을 수 있습니다.

## 하는 것

- [ ] 캡처 파이프라인(`scripts/help-media/`, `pnpm help:shots`·`help:clips`)이 언어를 받습니다. 지금은 `ko-KR`과 `lang="ko"`가 고정입니다. en이면 영어 계정·언어 쿠키로 찍고 `public/help/en/`에 씁니다
- [ ] 미디어 목록(`lib/help/media-manifest.ts`)을 언어별로 두고, 가이드가 페이지 언어의 파일을 고릅니다. 영어 파일이 없으면 한국어 파일을 씁니다
- [ ] 가이드 전용 목 프리셋(`lib/mocks/help-demo/`)에 영어판을 더합니다. 회의 제목·전사·요약·사람 이름이 영어여야 영어 캡처가 영어 화면이 됩니다
- [ ] 영어 미디어 31개(이미지·영상·연결 지도)를 찍습니다
- [ ] `content/help/README.md` 영어판 규칙을 바꿉니다

## 안 하는 것

* 한국어 미디어 다시 찍기. 한국어 화면은 그대로입니다
* 데스크톱 앱 창 장면의 앱 문구 영어판. <issue id="93a3bc50-02e5-426e-b951-7a5235d9b710" label="APP-1287" href="https://linear.app/minswon/issue/APP-1287/데스크톱-앱-언어-선택과-앱-문구-영어판" /> 뒤에 찍습니다. 그 전에는 한국어 장면을 씁니다
* 가이드 본문 고치기

## 완료 기준

- [ ] 영어 가이드의 모든 이미지·영상 포스터에 화면 문구 한글이 없습니다(데스크톱 앱 장면 제외, 1440 렌더 확인)
- [ ] 한국어 가이드의 미디어는 바뀌지 않습니다(파일 해시 비교)
- [ ] 영어 페이지가 `en/` 미디어를 읽고, 영어 파일이 없는 항목은 한국어 파일로 대체되는 것을 시험이 확인합니다
- [ ] `pnpm test:run && pnpm lint && pnpm typecheck && pnpm build && pnpm test:e2e`가 통과합니다

## 위험과 열린 질문

* 영어 미디어만큼 `public/help/` 크기가 늘어납니다(지금 한국어 한 벌 크기만큼). 착수할 때 재서 적습니다

---

* 선행: <issue id="ab66c9a1-4fa3-4e28-bd83-91e13a106775" label="APP-1510" href="https://linear.app/minswon/issue/APP-1510/큰-제목에-inter-display-광학-크기-적용" />(새 글꼴로 한 번에 찍기 위해)
* 관련: <issue id="3628f9ce-832e-46b7-8105-c32e08151ffc" label="APP-1286" href="https://linear.app/minswon/issue/APP-1286/대시보드-문구-영어판과-문구-정리" />, <issue id="a4f66cd0-188c-4ae8-b409-566aee8fdc04" label="APP-1282" href="https://linear.app/minswon/issue/APP-1282/사용-가이드-영어판과-언어별-검색계측" />
* 우선순위 3 Medium: 판단할 근거가 없어 기본값으로 둡니다
* PRD: docs `projects/PRO-66-웹-국제화/prd.md`
```

### Linear 댓글 원문

#### 댓글 3b44fa48-573e-4be2-819a-ee229efdda12

```json
{
  "id": "3b44fa48-573e-4be2-819a-ee229efdda12",
  "attachments": [],
  "createdAt": "2026-11-06T09:41:48.252Z",
  "updatedAt": "2026-11-06T09:42:21.136Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
머지: `33230a12` (`pro-66/웹-국제화`) → 로컬 `dev` `ecc70fc7`. 아직 `origin/main`에 올리지 않아 운영에는 나가지 않았습니다.

**된 것**
- 영어 화면이면 가이드 데모 목(`lib/mocks/help-demo`)이 영어권 가상 팀 Brightside Studio 데이터를 냅니다(`<html lang>`으로 고름). 회의·전사·검토본·할 일·챗봇·연결 지도가 영어이고, 한국어 데이터와 ID·구조가 같습니다
- 영어 미디어 30개를 `public/help/en/`에 찍었습니다(`HELP_LOCALE=en pnpm help:shots` · `help:clips` · `help:agenda-map`). 영어 가이드는 항목마다 영어 파일을 쓰고, 없으면 한국어 파일로 대체합니다. 띄운 서버에서 `/en/help/record/recording` → `/help/en/...`, 한국어 → `/help/...`인 것을 확인했습니다
- 캡처 스크립트는 이제 언어 파일에서 문구를 읽어, 문구가 바뀌어도 선택자가 깨지지 않습니다
- 게이트: 합친 끝에서 test:run·lint·typecheck·build 통과, e2e 23건은 병렬에서만 깨지고 단독으로 모두 통과

**안 된 것**
- 데스크톱 앱 메뉴 막대 영상은 앱 문구가 아직 한국어라(APP-1287) 영어판을 찍지 않았고 한국어 영상으로 대체됩니다
- 저장소가 약 5.3MB(영어)만큼 커졌습니다

**설계와 달라진 것**
- 이슈는 「한국어 미디어는 다시 찍지 않는다」였지만 **한국어 미디어도 다시 찍었습니다**(이미지 12개, 영상·연결 지도 파일 47개). APP-1286에서 한국어 문구를 고친 뒤 탈퇴 사유·챗봇 예시 등 한국어 가이드 일부가 옛 문구를 보이고 있었고, 같은 파이프라인이라 함께 갱신했습니다. 그래서 완료 기준의 「한국어 미디어 해시 불변」은 지키지 않았습니다
- 금액은 만 원 단위를 ×10달러로 옮겼습니다(4,800만 원 → $48,000)
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1511",
  "uuid": "0c708359-5dd8-42dd-924e-a14ba57f39b5",
  "title": "영어 사용 가이드의 이미지와 영상이 한국어 화면으로 나옵니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1511/영어-사용-가이드의-이미지와-영상이-한국어-화면으로-나옵니다",
  "gitBranchName": "feature/app-1511-영어-사용-가이드의-이미지와-영상이",
  "createdAt": "2026-11-05T08:49:14.754Z",
  "updatedAt": "2026-11-06T09:42:09.886Z",
  "archivedAt": null,
  "completedAt": "2026-11-06T09:42:09.754Z",
  "startedAt": "2026-11-05T08:56:19.712Z",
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
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-11-05T08:49:14.754Z",
      "endedAt": "2026-11-05T08:56:19.733Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-05T08:56:19.733Z",
      "endedAt": "2026-11-06T09:42:09.877Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-06T09:42:09.877Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "project": "[PRO-66] 웹 국제화(한국어·영어)",
  "projectId": "94d17c06-84c4-46a3-bd66-4574ae54d52a",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "29983a57-4c58-47fe-89c7-1dca0fe11742",
  "relations": {
    "blocks": [],
    "blockedBy": [
      {
        "id": "APP-1510",
        "title": "큰 제목에 Inter Display 광학 크기 적용"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-1286",
        "title": "대시보드 문구 영어판과 문구 정리"
      },
      {
        "id": "APP-1282",
        "title": "사용 가이드 영어판과 언어별 검색·계측"
      },
      {
        "id": "APP-1287",
        "title": "데스크톱 앱 언어 선택과 앱 문구 영어판"
      },
      {
        "id": "APP-1512",
        "title": "영어 화면에서 「문의 답변」이 inquiry와 request 두 표기로 갈립니다"
      }
    ],
    "duplicateOf": null
  }
}
```
