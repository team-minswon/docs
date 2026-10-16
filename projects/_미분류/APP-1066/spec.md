# APP-1066 — 검토 제안 카드의 「유지」가 무엇을 남기는지 읽히지 않습니다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1066/검토-제안-카드의-유지가-무엇을-남기는지-읽히지-않습니다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 배경

회의 뒤 검토 화면의 지난 회의 제안 카드 두 개는 버튼 짝이 「끝내기 / 유지」, 「반영 / 유지」입니다. 「유지」만 봐서는 새 결정을 유지하는지, 지금 상태를 유지하는지, 지난 결정을 유지하는지 알 수 없습니다. 그래서 확정을 풀려면 꼭 골라야 하는 선택인데도 「아무것도 안 함」처럼 읽힙니다. 사용자 결정으로 짝을 바꿉니다.

우선순위는 문구 정리라 Medium으로 둡니다.

## 하는 것

- [ ] 이전 결정 대체 카드: 「끝내기 / 이어가기」 (지난 결정이 계속 유효)
- [ ] 기존 할 일 변경 카드: 「반영 / 넘기기」 (이 제안을 받지 않음)
- [ ] `ChoiceToggle`의 기본값 「유지」를 없애고, 카드마다 자기 말을 넘기게 합니다
- [ ] 랜딩 주간 회의 카드 시연(`weekly-card.tsx`)과 주석도 같은 말로 맞춥니다

## 안 하는 것

* 동작 변경. 저장 값(`keep`)과 서버 계약은 그대로입니다
* 「끝내기」, 「이미 끝남」, 「이전 결정 1개 끝남」 문구는 그대로입니다

## 완료 기준

- [ ] 두 카드의 버튼이 위 짝으로 보입니다(목 환경 검토 화면에서 확인)
- [ ] `rg '"유지"' components e2e`가 검토 카드에 대해 아무것도 가리키지 않습니다
- [ ] `pnpm test:run && pnpm lint && pnpm typecheck && pnpm build && pnpm test:e2e` 통과

---

* 선행: 없음
* 관련: <issue id="57a5ead0-d136-40e6-9f1a-93cec207496b" href="https://linear.app/minswon/issue/APP-926/회의-간-연결-표시-마인드맵-두-층-충돌-검토-web">APP-926</issue> (회의 뒤 요약 화면 개편)
```

## 댓글 원문

### 댓글 63761d60-d276-44ea-815b-c622d6f98aac

```json
{
  "id": "63761d60-d276-44ea-815b-c622d6f98aac",
  "attachments": [],
  "createdAt": "2026-10-12T04:25:55.888Z",
  "updatedAt": "2026-10-12T04:25:55.860Z",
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
머지: https://github.com/team-minswon/heymoa-web/commit/71d835c (dev · main 모두 반영)

**된 것**
- 이전 결정 대체 카드는 「끝내기 / 이어가기」, 기존 할 일 변경 카드는 「반영 / 넘기기」로 보입니다. `ChoiceToggle`의 「유지」 기본값을 없애 카드마다 그대로 두는 쪽의 말을 넘깁니다. 목 환경 검토 화면과 랜딩 주간 회의 카드에서 버튼 폭이 넘치지 않는 것을 스크린샷으로 확인했습니다
- 랜딩 시연 · FAQ · 주석, vitest · e2e 선택자, `DESIGN.md` 「제안 선택」 규칙(codex P2)을 같은 말로 맞췄습니다
- 게이트: 합친 상태(APP-1058 위)로 vitest · lint · typecheck · build · e2e 통과. 부하로 인한 시간 초과(vitest 3건, e2e 5건)는 다시 돌려 통과했습니다. codex --base dev, --commit HEAD 두 번 모두 마지막은 지적 없음

**안 된 것**
- 없습니다. 저장 값(`keep`)과 서버 계약은 그대로입니다

**설계와 달라진 것**
- 없습니다

**막혔던 것(④)**
- dev 에 web-13 의 아직 push 안 한 APP-1058 커밋이 먼저 있었습니다. 혼자 push 하지 않고, web-13 이 두 커밋을 묶어 origin/dev 최신에 리베이스한 뒤 검증하고 함께 올렸습니다(5ec7926 → 71d835c)
- 합친 상태 게이트를 메인 폴더에서 돌리다 `.next` 를 지워 web-13 쪽 e2e 를 깨뜨렸습니다. 이후 검증은 워크트리에서 다른 포트로만 했습니다
```

### 댓글 c6f2c93c-36bb-4967-993f-c0a1df2a8c1a

```json
{
  "id": "c6f2c93c-36bb-4967-993f-c0a1df2a8c1a",
  "attachments": [],
  "createdAt": "2026-10-12T03:23:12.895Z",
  "updatedAt": "2026-10-12T03:23:12.842Z",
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
착수합니다. 브랜치 `feature/app-1066-review-keep-label`.

1. `ChoiceToggle`의 `keepLabel` 기본값을 없애 카드마다 말을 넘기게 합니다
2. `suggestion-row.tsx`에서 이전 결정 대체는 「이어가기」, 기존 할 일 변경은 「넘기기」를 넘깁니다
3. vitest·e2e의 「유지」 선택자와 랜딩 `weekly-card.tsx` 시연·주석을 같은 말로 맞추고 게이트를 돌립니다
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1066",
  "uuid": "b3465fb9-125f-4deb-b4a7-8e26074977c8",
  "title": "검토 제안 카드의 「유지」가 무엇을 남기는지 읽히지 않습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1066/검토-제안-카드의-유지가-무엇을-남기는지-읽히지-않습니다",
  "gitBranchName": "feature/app-1066-검토-제안-카드의-「유지」가-무엇을-남기는지-읽히지",
  "createdAt": "2026-10-12T03:22:46.116Z",
  "updatedAt": "2026-10-12T04:25:55.035Z",
  "archivedAt": null,
  "completedAt": "2026-10-12T04:25:55.009Z",
  "startedAt": "2026-10-12T03:22:46.188Z",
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
      "startedAt": "2026-10-12T03:22:46.116Z",
      "endedAt": "2026-10-12T04:25:55.028Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-12T04:25:55.028Z",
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
      },
      {
        "id": "APP-1058",
        "title": "채팅 승인 카드가 한 줄로 뭉개지고 인자 원문이 보임 (web)"
      }
    ],
    "duplicateOf": null
  }
}
```
