# APP-1510 — 큰 제목에 Inter Display 광학 크기 적용

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1510/큰-제목에-inter-display-광학-크기-적용)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

영어 화면은 본문부터 큰 제목까지 Inter 하나로 그립니다. DESIGN.md는 큰 제목을 가는 굵기(300)와 음수 자간으로 정했지만, Inter의 본문용 모양을 그대로 키우면 획과 자간이 헐거워 디자인 시스템이 노리는 정돈된 편집 느낌이 덜합니다. Inter Variable은 광학 크기(opsz) 축이 있어, 큰 글자에서는 Display 모양(가는 획, 좁은 자간)으로 바뀝니다. 이미 설치된 `@fontsource-variable/inter`의 `opsz.css`로 켤 수 있습니다. 이 이슈가 끝나면 영어 큰 제목이 같은 글꼴 안에서 더 정돈돼 보입니다.

## 하는 것

- [ ] Inter를 광학 크기 축이 있는 판(`opsz.css`)으로 불러오고, 글자 크기에 따라 opsz가 자동으로 바뀌게 합니다
- [ ] DESIGN.md 디스플레이 단계(24px 이상)의 자간을 Display 모양에 맞게 다시 잽니다
- [ ] DESIGN.md 「Font Family」에 광학 크기를 쓴다고 적습니다

## 안 하는 것

* 세리프 제목 되살리기. <issue id="042bce26-77f6-457b-8b84-1a4e0fdfdf2e" label="APP-1161" href="https://linear.app/minswon/issue/APP-1161/제목-글꼴을-eb-garamondnoto-serif-kr-세리프에서-사이트-기본-산세리프로-통일합니다" />에서 화면 틀과 제목의 글꼴이 섞여 보여 걷어냈습니다
* 한글 글꼴 변경(지금은 시스템 고딕). 필요하면 따로 다룹니다
* 본문 글꼴 교체

## 완료 기준

- [ ] 1440·1024에서 영어 랜딩·노트 목록·설정 제목이 넘치거나 줄바꿈 위치가 나빠지지 않습니다(렌더 확인)
- [ ] 첫 방문 글꼴 전송량 증가를 재고, 늘어난 양을 이슈에 적습니다
- [ ] `pnpm test:run && pnpm lint && pnpm typecheck && pnpm build && pnpm test:e2e`가 통과합니다(기하 e2e 포함)

---

* 선행: 없음
* 후속: 영어 사용 가이드 캡처 이슈(새 글꼴로 한 번에 찍기 위해)
* 우선순위 3 Medium: 판단할 근거가 없어 기본값으로 둡니다
* PRD: docs `projects/PRO-66-웹-국제화/prd.md`
```

### Linear 댓글 원문

#### 댓글 bb81c852-a8c2-4705-8b63-ac5d5fadac67

```json
{
  "id": "bb81c852-a8c2-4705-8b63-ac5d5fadac67",
  "attachments": [],
  "createdAt": "2026-11-06T09:41:47.485Z",
  "updatedAt": "2026-11-06T09:41:47.426Z",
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
머지: `1f8f55d9` (`pro-66/웹-국제화`) → 로컬 `dev` `ecc70fc7`. 아직 `origin/main`에 올리지 않아 운영에는 나가지 않았습니다.

**된 것**
- 영어 화면의 h1–h3만 Inter Display(optical size auto, 자간 -0.015em)로 그립니다. 본문과 UI 틀은 본문용 모양(opsz 끔)을 유지합니다. 1440에서 영어 랜딩·가이드·대시보드를 보고 확인했습니다
- 한국어 제목은 폭이 바뀌지 않습니다. `:lang(en)`으로만 걸어서 한국어 제목 안의 Inter 공백·쉼표 폭도 그대로인 것을 실측했습니다
- `DESIGN.md`에 영어 제목 규칙을 적었습니다
- 게이트: test:run·lint·typecheck·build 통과. e2e는 APP-1511·1512와 합친 끝에서 돌려 303건 중 23건이 병렬에서만 깨졌고, 23건 모두 단독(`--workers=1`)으로 통과했습니다

**안 된 것**
- 라틴 글꼴 파일이 48KB → 72KB로 커졌습니다(opsz 축). 줄일 방법은 따로 보지 않았습니다

**설계와 달라진 것**
- 처음에는 전역으로 opsz를 켰다가 본문이 좁아지고 제목 낱말 간격이 붙어서, 영어 제목에만 거는 것으로 좁혔습니다
```

#### 댓글 da95e91f-0912-4cb3-8f12-4b98910978b4

```json
{
  "id": "da95e91f-0912-4cb3-8f12-4b98910978b4",
  "attachments": [],
  "createdAt": "2026-11-05T08:49:43.422Z",
  "updatedAt": "2026-11-05T08:49:43.401Z",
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
착수했습니다. 브랜치 `feature/app-1510/inter-display`(로컬 `dev` @ `01387ed6`).

Inter를 `@fontsource-variable/inter/opsz.css`로 불러오면 브라우저 기본값(`font-optical-sizing: auto`)이 글자 크기에 맞춰 광학 크기를 고릅니다. 라틴 파일은 48KB → 72KB입니다. 먼저 바꾼 화면을 지금 화면과 나란히 1440·1024로 비교하고, 큰 제목의 음수 자간이 너무 조여 보이면 디스플레이 단계 자간만 다시 잽니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1510",
  "uuid": "ab66c9a1-4fa3-4e28-bd83-91e13a106775",
  "title": "큰 제목에 Inter Display 광학 크기 적용",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1510/큰-제목에-inter-display-광학-크기-적용",
  "gitBranchName": "feature/app-1510-큰-제목에-inter-display-광학-크기",
  "createdAt": "2026-11-05T08:48:59.736Z",
  "updatedAt": "2026-11-06T09:42:08.604Z",
  "archivedAt": null,
  "completedAt": "2026-11-06T09:42:08.586Z",
  "startedAt": "2026-11-05T08:49:24.896Z",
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
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-11-05T08:48:59.736Z",
      "endedAt": "2026-11-05T08:49:24.907Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-05T08:49:24.907Z",
      "endedAt": "2026-11-06T09:42:08.599Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-06T09:42:08.599Z",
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
    "blocks": [
      {
        "id": "APP-1511",
        "title": "영어 사용 가이드의 이미지와 영상이 한국어 화면으로 나옵니다"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1286",
        "title": "대시보드 문구 영어판과 문구 정리"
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
