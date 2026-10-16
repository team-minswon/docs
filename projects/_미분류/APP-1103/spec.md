# APP-1103 — 회의 종료 직후 요약 탭의 분석 요청 임시 숨김 제거

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1103/회의-종료-직후-요약-탭의-분석-요청-임시-숨김-제거)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 배경

<issue id="9a792462-1db8-450e-a7a1-06f4acf125a5" href="https://linear.app/minswon/issue/APP-1099/회의를-종료하자마자-요약-탭에-분석-요청-버튼이-잠깐-눌리게-보입니다">APP-1099</issue> 는 종료 직후 흐름 상태가 `NOT_REQUESTED` 로 오는 동안 「분석 요청」 버튼을 10초 숨기는 web 임시 처리였습니다. 원인은 server 가 종료 뒤 분석 자동 요청을 비동기로 만들어 그 사이 요청 행이 없는 것이었고, <issue id="c947948b-11b5-4b61-8aec-191cbf73f60b" href="https://linear.app/minswon/issue/APP-1100/회의-종료-직후-분석-흐름-상태가-자동-요청-전에-not-requested-로-보입니다-server">APP-1100</issue> 이 server 에서 그 대기 구간을 `ANALYZING` 으로 응답하게 고칩니다.

<issue id="c947948b-11b5-4b61-8aec-191cbf73f60b" href="https://linear.app/minswon/issue/APP-1100/회의-종료-직후-분석-흐름-상태가-자동-요청-전에-not-requested-로-보입니다-server">APP-1100</issue> 이 배포되면 `NOT_REQUESTED` 는 자동 요청이 실제로 만들어지지 않은 경우에만 옵니다. 이때도 web 이 10초를 더 기다리면 직접 요청 버튼이 그만큼 늦게 나옵니다.

## 하는 것

- [ ] `FlowNotice` 의 처음 본 시각 기반 10초 숨김(`REQUEST_GRACE_MS`, 회의별 시각 맵)을 걷어 냅니다
- [ ] `NOT_REQUESTED` 에서는 버튼이 바로 보이고, `ANALYZING` 에서는 진행 표시만 보임을 테스트로 고정합니다

## 안 하는 것

* server 상태 구분. <issue id="c947948b-11b5-4b61-8aec-191cbf73f60b" href="https://linear.app/minswon/issue/APP-1100/회의-종료-직후-분석-흐름-상태가-자동-요청-전에-not-requested-로-보입니다-server">APP-1100</issue> 에서 합니다

## 완료 기준

- [ ] `flow-notice.test.tsx` 가 새 동작(NOT_REQUESTED 즉시 버튼, ANALYZING 진행 표시)을 검증
- [ ] <issue id="c947948b-11b5-4b61-8aec-191cbf73f60b" href="https://linear.app/minswon/issue/APP-1100/회의-종료-직후-분석-흐름-상태가-자동-요청-전에-not-requested-로-보입니다-server">APP-1100</issue> 이 운영에 배포된 뒤에 머지
- [ ] `pnpm test:run && pnpm lint && pnpm typecheck && pnpm build && pnpm test:e2e` 통과

---

* 선행: <issue id="c947948b-11b5-4b61-8aec-191cbf73f60b" href="https://linear.app/minswon/issue/APP-1100/회의-종료-직후-분석-흐름-상태가-자동-요청-전에-not-requested-로-보입니다-server">APP-1100</issue>
* 후속: 없음
* 관련: <issue id="9a792462-1db8-450e-a7a1-06f4acf125a5" href="https://linear.app/minswon/issue/APP-1099/회의를-종료하자마자-요약-탭에-분석-요청-버튼이-잠깐-눌리게-보입니다">APP-1099</issue>
```

## 댓글 원문

### 댓글 8116bd16-c4a1-4fb0-89e9-4995a74fe74f

```json
{
  "id": "8116bd16-c4a1-4fb0-89e9-4995a74fe74f",
  "attachments": [],
  "createdAt": "2026-10-15T06:32:08.502Z",
  "updatedAt": "2026-10-15T06:32:08.459Z",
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
머지: https://github.com/team-minswon/heymoa-web/commit/82cfd09 (dev 로컬 squash → main ff) · Vercel 운영 배포 성공. 선행 APP-1100 은 운영에 먼저 배포됐습니다(`heymoa-server:103`).

**된 것**
- `FlowNotice` 의 처음 본 시각 기반 10초 숨김(`REQUEST_GRACE_MS`, 회의별 시각 맵)을 걷어 냈습니다. APP-1099 직전 파일과 동일하게 복원됐고, 그 사이 다른 수정은 없었습니다.
- 이제 `NOT_REQUESTED` 는 바로 「분석 요청」, `ANALYZING` 은 진행 표시만, `ANALYSIS_FAILED` 는 「다시 분석」, `DIARIZING` 은 버튼 없음입니다. `flow-notice.test.tsx` 4건으로 고정했습니다.
- 검증: vitest · lint · typecheck · build 통과, e2e 97 통과(첫 실행에서 화자 지정·스켈레톤 기하 e2e 가 부하로 흔들렸고 같은 코드로 다시 돌려 통과).

**codex 리뷰 (gpt-6.1-sol, 1회차)**
- P2 구버전 서버 응답이나 캐시된 옛 `NOT_REQUESTED` 를 받으면 버튼이 다시 보임 → **기각**. 서버(APP-1100)를 먼저 운영에 배포한 뒤 머지했고, 옛 응답은 3초 폴링으로 곧 갱신됩니다. 종료 직후의 옛 응답이 캐시에 남는 실제 경로는 찾지 못했습니다.
- P3 테스트가 상태별 첫 렌더만 봄 → 미반영. 삭제한 10초 타이머 테스트는 사라진 요구사항이라 복구하지 않았습니다.

**안 된 것**
- 운영 화면에서 종료 → 요약 탭을 직접 눌러 확인하지는 않았습니다.

**설계와 달라진 것**
- 없습니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1103",
  "uuid": "7f9578c5-f072-498a-abbf-c8c77bb4409c",
  "title": "회의 종료 직후 요약 탭의 분석 요청 임시 숨김 제거",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1103/회의-종료-직후-요약-탭의-분석-요청-임시-숨김-제거",
  "gitBranchName": "feature/app-1103-회의-종료-직후-요약-탭의-분석-요청-임시-숨김-제거",
  "createdAt": "2026-10-15T05:42:26.635Z",
  "updatedAt": "2026-10-15T06:32:04.638Z",
  "archivedAt": null,
  "completedAt": "2026-10-15T06:32:04.609Z",
  "startedAt": "2026-10-15T06:09:47.170Z",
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
      "startedAt": "2026-10-15T05:42:26.635Z",
      "endedAt": "2026-10-15T06:09:47.190Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-15T06:09:47.190Z",
      "endedAt": "2026-10-15T06:32:04.629Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-15T06:32:04.629Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [
      {
        "id": "APP-1100",
        "title": "회의 종료 직후 분석 흐름 상태가 자동 요청 전에 NOT_REQUESTED 로 보입니다 (server)"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-1099",
        "title": "회의를 종료하자마자 요약 탭에 분석 요청 버튼이 잠깐 눌리게 보입니다"
      }
    ],
    "duplicateOf": null
  }
}
```
