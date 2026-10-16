# APP-1064 — 타임라인 줄 시각 요소 공용화 — 유형 글자색 · 제목 무게 · 줄 격자 · 「논의 중」 칩

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1064/타임라인-줄-시각-요소-공용화-유형-글자색-제목-무게-줄-격자-논의-중-칩)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 배경

노트 타임라인 탭(`components/notes/note-timeline.tsx`)과 랜딩 시연(`components/heymoa/landing/`)이 같은 타임라인 줄을 그리는데, 랜딩이 앱 값을 "그대로" 베껴 둔 복사본이 여럿입니다. 유형 글자색(`TONE_TEXT` ↔ `ROLE_TEXT`), 줄 제목의 무게·색(`TONE_TITLE`), 줄 격자 `grid-cols-[44px_40px_minmax(0,1fr)]`(앱 3곳·랜딩 2곳), 「논의 중」 칩(앱 안건 머리 ↔ 랜딩 `LiveChip`)입니다. 한쪽만 고치면 앱과 랜딩이 어긋납니다. 실시간 안건(PRO-36) 작업이 이 줄과 안건 머리를 다시 손대기 전에 한 곳으로 모읍니다.

유형 아이콘은 이미 `timeline-tone-icon.tsx`로 공용화돼 있고, 랜딩이 타임라인 화면 모듈 전체를 끌어오지 않도록 따로 둔 선례를 따릅니다.

우선순위는 사용자 영향이 없는 정리라 Medium으로 둡니다.

## 하는 것

- [ ] 타임라인 줄의 시각 상수(유형 글자색, 제목 무게·색, 줄 격자)와 「논의 중」 칩을 가벼운 공용 모듈 하나로 옮깁니다
- [ ] `note-timeline.tsx`와 랜딩(`tokens.ts`, `app.tsx`, `hero-note.tsx`)이 그 모듈을 씁니다. 복사본은 지웁니다

## 안 하는 것

* 안건 머리 전체의 공용화. 앱 머리는 시간 구간(근거로 이동)과 접기 두 버튼이고 랜딩은 그림이라 상호작용이 다릅니다. 실시간 안건 작업에서 머리 모양이 바뀔 때 다시 봅니다
* 색 값 변경. 화면에 보이는 값은 그대로입니다

## 완료 기준

- [ ] 위 값이 레포에 한 번만 정의됩니다(`rg "#1d5fa8|grid-cols-\[44px_40px"`가 공용 모듈만 가리킴)
- [ ] 앱 타임라인 탭과 랜딩 시연의 픽셀 결과가 바뀌지 않습니다(목 환경 스크린샷 비교)
- [ ] `pnpm test:run && pnpm lint && pnpm typecheck && pnpm build && pnpm test:e2e` 통과

---

* 선행: 없음
* 관련: <issue id="57a5ead0-d136-40e6-9f1a-93cec207496b" href="https://linear.app/minswon/issue/APP-926/회의-간-연결-표시-마인드맵-두-층-충돌-검토-web">APP-926</issue> (회의 간 연결 표시 web)
```

## 댓글 원문

### 댓글 94d146fd-8cf2-427f-bd0d-3f44d675f69a

```json
{
  "id": "94d146fd-8cf2-427f-bd0d-3f44d675f69a",
  "attachments": [],
  "createdAt": "2026-10-12T03:15:34.056Z",
  "updatedAt": "2026-10-12T03:15:33.919Z",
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
머지: https://github.com/team-minswon/heymoa-web/commit/9e2a02a

**된 것**
- 유형 글자색(`TONE_TEXT`) · 제목 무게(`TONE_TITLE`) · 줄 격자(`TIMELINE_ROW_GRID`) · 「논의 중」 칩(`LiveChip`)을 `components/notes/timeline-visual.tsx` 하나로 모았습니다. 앱 타임라인과 랜딩(`tokens.ts` · `app.tsx` · `hero-note.tsx`)의 복사본은 지웠고, `rg "#1d5fa8|grid-cols-\[44px_40px"`는 공용 모듈만 가리킵니다
- 화면은 그대로입니다. 목 환경에서 변경 전 dev와 나란히 띄워 타임라인 탭·랜딩을 찍었고 PNG가 바이트까지 같았습니다
- 게이트: vitest 2220 통과, lint 오류 0(기존 경고 1), typecheck·build 통과, e2e 92건 통과. codex review 지적 없음

**안 된 것**
- 주제(안건) 머리 전체의 공용화는 하지 않았습니다. 앱은 근거 이동·접기 두 버튼, 랜딩은 그림이라 상호작용이 다릅니다. APP-926에서 머리 모양이 바뀔 때 다시 봅니다
- 랜딩 세 파일은 dev에서도 prettier 미정렬 상태였고 이번에 손대지 않았습니다

**설계와 달라진 것**
- 없습니다

**막혔던 것(④)**
- e2e 첫 회차가 70건 실패했습니다. 다른 세션이 포트 3100에 띄운 서버를 재사용하다 그 서버가 내려가 `ERR_CONNECTION_REFUSED`가 났습니다. `CI=1`로 전용 서버를 띄우고, 부하로 깨진 25건을 `--last-failed --workers=2`로 다시 돌려 전부 통과했습니다
```

### 댓글 251a91cf-f1f1-436b-aee5-9a658ce0debd

```json
{
  "id": "251a91cf-f1f1-436b-aee5-9a658ce0debd",
  "attachments": [],
  "createdAt": "2026-10-12T02:42:25.479Z",
  "updatedAt": "2026-10-12T02:42:25.453Z",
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
착수합니다. 브랜치 `feature/app-1064-timeline-visual-shared`.

1. `rg`로 앱(`note-timeline.tsx`)과 랜딩(`landing/tokens.ts`·`app.tsx`·`hero-note.tsx`)의 복사본 위치를 확정합니다
2. 공용 모듈 하나(`components/notes/timeline-visual.tsx`)에 유형 글자색 · 제목 무게 · 줄 격자 · 「논의 중」 칩을 옮기고, 랜딩이 쓰는 깜빡임은 prop으로 둡니다
3. 양쪽 import를 바꾸고 복사본을 지운 뒤, 목 환경에서 타임라인 탭과 랜딩 스크린샷을 전후 비교합니다
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1064",
  "uuid": "74084310-d51c-446e-a1b8-988c61676187",
  "title": "타임라인 줄 시각 요소 공용화 — 유형 글자색 · 제목 무게 · 줄 격자 · 「논의 중」 칩",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1064/타임라인-줄-시각-요소-공용화-유형-글자색-제목-무게-줄-격자-논의-중-칩",
  "gitBranchName": "feature/app-1064-타임라인-줄-시각-요소-공용화-유형-글자색-제목-무게",
  "createdAt": "2026-10-12T02:42:07.292Z",
  "updatedAt": "2026-10-12T03:15:31.659Z",
  "archivedAt": null,
  "completedAt": "2026-10-12T03:15:31.629Z",
  "startedAt": "2026-10-12T02:42:24.479Z",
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
      "startedAt": "2026-10-12T02:42:07.292Z",
      "endedAt": "2026-10-12T02:42:24.497Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-12T02:42:24.497Z",
      "endedAt": "2026-10-12T03:15:31.647Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-12T03:15:31.647Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-926",
        "title": "회의 간 연결 표시 — 마인드맵 두 층 · 충돌 검토 (web)"
      }
    ],
    "duplicateOf": null
  }
}
```
