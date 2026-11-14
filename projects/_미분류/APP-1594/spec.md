# APP-1594 — 하네스 규칙의 낡은 사실·서로 어긋나는 지시 정리 — 코드에 없는 이름 · TDD 지시 충돌 · 경위 서술

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1594/하네스-규칙의-낡은-사실서로-어긋나는-지시-정리-코드에-없는-이름-tdd-지시-충돌-경위-서술)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

`CLAUDE.md` 와 `harness/v005-2026-08-19` 의 규칙·에이전트·스킬을 Anthropic 의 프롬프트 점검 절차(prompt-audit)와 Claude Fable 5.2 안내에 맞춰 점검했습니다. 새 모델은 규칙을 글자 그대로 따릅니다. `writing-code.md` 는 지금 코드에 없는 이름을 아홉 개 넘게 사실처럼 적고 있고, 구현 흐름의 규칙은 TDD 를 쓰지 않는다고 하는데 그 흐름이 띄우는 `tester` 는 TDD 스킬을 미리 싣습니다. 발견은 31건이고 이 이슈는 확신이 높음·중간인 것을 고칩니다.

## 하는 것

- [ ] 코드에 없는 이름을 지금 있는 이름으로 바꾸거나 뺍니다: `sections.yml`, `TranscriptAnalyzer`·`LangGraphAnalyzer`, `ProposalChangeFeed`·`PgProposalIndex`, `is_terminal`·`next_retry_count`·`_CycleOutcome`, `candidate_feed.max_concurrency`·`_RETRIES_BEFORE_ABANDON`, docs `pm/github/README.md`.
- [ ] 서로 어긋나는 지시를 새 쪽으로 맞춥니다: `tester` 의 TDD 스킬 미리 싣기, `implementer` 의 「테스트를 먼저」 문장, 계약 링크가 워킹 트리를 가리키는 표.
- [ ] 하네스 README 의 심링크 설명과 「17장」 같은 개수를 실제에 맞춥니다.
- [ ] 규칙 본문의 경위 서술(이슈 번호, 「\~했다가 되돌렸다」, 지운 검사 이야기)을 덜어 내고, 규칙이 정하는 행동과 이유는 현재형으로 남깁니다.
- [ ] 교차 리뷰를 「애매하면 부릅니다」라고 권하는 문장을 같은 절의 판정 기준 하나로 맞춥니다.

## 안 하는 것

* 규칙이 정하는 행동 자체는 바꾸지 않습니다. 의도된 멈춤과 승인 규칙은 그대로 둡니다.
* DTO 이름에 `Dto` 접미사를 관례로 인정할지, 커밋 제목에 이슈 번호를 넣을지, 자식 이슈 병합에 PR 을 여는지(moa 레지스트리와 다름), 검사 명령 넷과 레지스트리의 차이는 사용자가 정할 일이라 고치지 않습니다.
* `writing-code.md` 에 경로 조건(`paths:`)을 다는 것과 `.codex/skills` 심링크 삭제는 하지 않습니다.

## 완료 기준

- [ ] 고친 줄이 이름으로 가리키는 클래스·함수·파일·설정 키가 이 브랜치의 `src/` 와 저장소에 실제로 있습니다(grep 으로 확인).
- [ ] 고친 문장마다 규칙의 행동과 이유가 남아 있습니다(diff 를 줄 단위로 대조).
- [ ] 저장소의 검사 명령이 통과합니다.

---

* 선행: 없음
* 후속: `Dto` 접미사 관례, 커밋 이슈 번호, moa 레지스트리와의 차이 결정
* 근거: 로컬 `heymoa/하네스-점검/ai-docs-moa.md` 1절(발견 표와 제안 diff). 프로젝트에 속하지 않는 정비 작업이라 project 는 비웠습니다. 우선순위는 급하지 않아 Medium 입니다.
```

### Linear 댓글 원문

#### 댓글 7d02c30b-dc24-48cf-9576-3893c659a04f

```json
{
  "id": "7d02c30b-dc24-48cf-9576-3893c659a04f",
  "attachments": [],
  "createdAt": "2026-11-12T03:15:05.814Z",
  "updatedAt": "2026-11-12T03:15:05.776Z",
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
dev 에 병합했습니다. PR #313, squash 커밋 `f80e3afef`.

**된 것**
- 규칙 글 9개 파일에서 코드에 없는 이름을 지금 이름으로 바꿨습니다(`TranscriptAnalyzer` → `LiveRuns`/`HttpLiveClient`, `Utterance` → `UtteranceDto` 등).
- tester 가 TDD 스킬을 미리 싣지 않고, implementer 는 테스트를 구현 뒤에 plan 이 요구한 것만 씁니다.
- code-review 의 교차 리뷰 기준에서 「애매하면 부릅니다」를 뺐습니다.
- `CLAUDE.md`·`writing-code` 의 경위 서술을 현재형으로 줄였습니다.

**안 된 것 (어느 쪽으로 정할지가 먼저)**
- 「안쪽 타입은 접미사 없이」 규칙 문장과 실제 `…Dto` 이름의 어긋남
- 커밋 제목에 이슈 번호를 넣는지(`CLAUDE.md`·`committing` 은 선택, `step.md` 는 넣지 않음)
- `rules/langgraph.md` 의 `sections.yml` 문단
- `scripts/check-conventions.sh` 주석의 `pm/github` 경로
- `flow.md` 의 워크트리 경로(`../heymoa-ai-app-<번호>`)와 실제 사용(`.worktrees/`)의 어긋남

**확인**
- ruff check·format, mypy 1,522개 파일, lint-imports 12 kept, pytest 5,718 passed / 1 xfailed (eval·pair·benchmark 제외)
- `src/` 변경 없음. 병합 뒤 수동으로 할 일 없음.

아티팩트는 파일(`docs/issues/APP-1594-harness-rule-refresh/artifact.html`)과 URL 을 둘 다 첨부했습니다. URL 은 비공개 상태입니다.
```

#### 댓글 47cbe5d5-0bb2-4b67-82ea-d831b1012996

```json
{
  "id": "47cbe5d5-0bb2-4b67-82ea-d831b1012996",
  "attachments": [],
  "createdAt": "2026-11-12T01:32:57.804Z",
  "updatedAt": "2026-11-12T01:32:57.784Z",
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
착수와 함께 로컬 브랜치에 고친 내용을 올렸습니다. push 와 PR 은 아직 하지 않았습니다.

- 브랜치 `docs/app-1594/harness-rule-refresh`(워크트리 `../heymoa-ai-app-1594`), 커밋 `66bd21c8b`
- 고친 것: 코드에 없는 이름을 지금 이름으로(`LiveRuns`·`HttpLiveClient`, `UtteranceDto`·`ProposalDto`·`LiveSnapshotDto`, `AttemptStatus.is_open`, `LiveLanePolicy.max_concurrency`) 바꾸거나 뺐고, `tester` 의 TDD 스킬 미리 싣기와 `implementer` 의 「테스트를 먼저」 문장을 구현 흐름 규칙에 맞췄습니다. 교차 리뷰의 「애매하면 부릅니다」를 빼고 판정 기준 한 줄로 읽히게 했습니다. 경위 서술 여섯 곳을 현재형으로 고쳤습니다.
- 같은 낡은 문장이 `rules/di.md`, `rules/langgraph.md` 에도 있어 함께 고쳤습니다.
- 남은 것: `rules/langgraph.md` 의 `infrastructure/policies/sections.yml` 문단(실제 확장 방식을 확인하지 못함), `scripts/check-conventions.sh` 주석의 `pm/github` 경로, 「안쪽 타입은 접미사 없이」 규칙과 실제 `…Dto` 이름의 어긋남(어느 쪽을 관례로 할지 결정 필요).
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1594",
  "uuid": "99f294f0-95f7-458d-b0e2-aa65ed7e848d",
  "title": "하네스 규칙의 낡은 사실·서로 어긋나는 지시 정리 — 코드에 없는 이름 · TDD 지시 충돌 · 경위 서술",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1594/하네스-규칙의-낡은-사실서로-어긋나는-지시-정리-코드에-없는-이름-tdd-지시-충돌-경위-서술",
  "gitBranchName": "feature/app-1594-하네스-규칙의-낡은-사실서로-어긋나는",
  "createdAt": "2026-11-12T01:28:18.753Z",
  "updatedAt": "2026-11-12T03:14:16.587Z",
  "archivedAt": null,
  "completedAt": "2026-11-12T03:14:16.561Z",
  "startedAt": "2026-11-12T01:28:18.803Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-ai",
    "Improvement"
  ],
  "attachments": [
    {
      "id": "f5bc0e9d-d410-49b5-ac52-d937b5c1baa5",
      "title": "하네스 규칙 정정 아티팩트 (URL, 비공개 — 공유 전환 필요)",
      "subtitle": "Try out Artifacts created by Claude users",
      "url": "https://claude.ai/artifact/V2hSUFh3tri5ZSqBdFHoQs"
    },
    {
      "id": "91343fe5-2fba-49c7-bd27-0ada751e3d6d",
      "title": "하네스 규칙 정정 아티팩트 (파일)",
      "subtitle": "docs/issues/APP-1594-harness-rule-refresh/artifact.html",
      "url": "https://uploads.linear.app/55cc7f65-2255-4795-9c50-a83811630c40/6d14e448-f2b7-49cc-9a1b-6ec9b25946ae/192efde2-97d7-4706-8d5c-c825e47892d2?signature=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJwYXRoIjoiLzU1Y2M3ZjY1LTIyNTUtNDc5NS05YzUwLWE4MzgxMTYzMGM0MC82ZDE0ZTQ0OC1mMmI3LTQ5Y2MtOWExYi02ZWM5YjI1OTQ2YWUvMTkyZWZkZTItOTdkNy00NzA2LThkNWMtYzgyNWU0Nzg5MmQyIiwiaWF0IjoxNzk0NjY1ODE2LCJleHAiOjE3OTQ2NjYxMTZ9.-lU9TM_1LxhOCpDNs9pND7_x-QePYWfFmPqGfIEL3Yo"
    },
    {
      "id": "f83a7dd0-deeb-43d4-86a7-8eb8f939e699",
      "title": "[APP-1594] 하네스 규칙 문서의 낡은 이름과 어긋난 지시 정정",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/313"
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
      "startedAt": "2026-11-12T01:28:18.753Z",
      "endedAt": "2026-11-12T03:14:16.581Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-12T03:14:16.581Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "a0895d69-f625-433c-ac35-3d79516c0bb5",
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
  "id": "APP-1594",
  "uuid": "99f294f0-95f7-458d-b0e2-aa65ed7e848d",
  "title": "하네스 규칙의 낡은 사실·서로 어긋나는 지시 정리 — 코드에 없는 이름 · TDD 지시 충돌 · 경위 서술",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-11-12T01:28:18.753Z",
  "updatedAt": "2026-11-12T03:14:16.587Z",
  "url": "https://linear.app/minswon/issue/APP-1594/하네스-규칙의-낡은-사실서로-어긋나는-지시-정리-코드에-없는-이름-tdd-지시-충돌-경위-서술"
}
```
