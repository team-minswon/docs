# APP-1455 — 프로젝트 연결 지도 — 회의 열과 안건 줄기 (web)

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1455/프로젝트-연결-지도-회의-열과-안건-줄기-web)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

회의를 넘어 안건이 어떻게 이어졌는지는 노트 검토 탭의 「\~에서 이어짐」 한 줄로만 보였습니다. 프로젝트 단위로 이 흐름을 한눈에 볼 화면이 없었습니다. 이 작업으로 프로젝트 화면에서 회의마다 다룬 안건과, 그 안건이 다른 회의로 어떻게 이어지고 갈라졌는지를 지도로 봅니다.

처음 설계(회의 원판 + 원판 사이 화살표, `react-force-graph-2d`)는 시안 검토 끝에 버리고, **회의 열 × 안건 줄기** 구조로 바꿨습니다. 아래는 지금 구현된 상태입니다.

## 된 것

- [X] 프로젝트 화면 「노트 / 연결 지도」 탭. 주소는 `?tab=` (`history` 로 전환, RSC 왕복 없음). 사이드바 프로젝트 메뉴와 노트 검토 헤드의 「연결 지도 ↗」에서도 들어갑니다
- [X] 가로 = 회의(날짜순 열), 세로 = 줄기(이어진 안건 묶음). 줄기마다 안건 N · 회의 M, 갈라짐·접힌 안건(+N)·다루지 않은 회의 구간 표시
- [X] 회의 날짜를 누르면 그 열이 펼쳐져 안건 제목이 보입니다. 왼쪽 가장자리 고정, 오른쪽으로 열고 왼쪽으로 닫힘
- [X] 안건을 올리면 미리보기, 누르면 오른쪽 패널(안건 | 흐름 탭). 「회의록에서 보기」로 노트 요약의 그 안건으로 이동
- [X] 「이 줄기 크게 보기」 → 줄기 포커스 화면(`?topic=`): 미니맵, 같은 회의에서 만난 줄기, 회의별 안건 카드
- [X] 조작: 드래그 이동(지도·포커스), 키보드 방향키·Esc, ‹ › 버튼(스크롤 따라 고정), 날짜 머리글 고정, 점 선택 이력(뒤로 가기) 복원
- [X] 데이터는 기존 `GET /v1/projects/{projectId}/meeting-links` 하나. server 변경 없음
- [X] 사용 가이드 「연결 지도」(ko/en) + 이미지 4장(`pnpm help:agenda-map`로 재생성). 촬영용 가짜 데이터는 mock 프리셋(`lib/mocks/guide-agenda-map.ts`)
- [X] Codex 검토 반영(이력 복원·스크롤 위치 등 8건 수정, 2건은 재현 안 돼 기각)
- 확인: typecheck 통과, lint 오류 0

## 안 하는 것 / 남은 것

* 승인된 관계만 그리기: 제품 원장은 사람이 승인한 관계만 간선으로 쓰라고 하지만, 이번에는 ai 후보 `agendaLinks`를 그대로 시각화합니다. 원장과의 정합은 후속
* 후속 후보: 선이 줄기 이름을 가로지르는 경우, 포커스 진입 시 요약 prefetch 제한, 오른쪽 끝 스크롤 clamp, 열 펼침 렌더 비용(150회의에서 v6 대비 약 1.2\~1.3배 느림, dev 서버 기준), `BOARD_MAX_H`가 상단 오프셋을 반영하지 않음, 제품 안 첫 안내·새 기능 표시, 폰트 서브셋·영상 용량, 다크 모드(앱에 토큰 없음)
* overview 이미지에서 첫 열 머리글 앞 글자가 왼쪽 가장자리에 걸려 보이는 점 확인 필요
* 마지막 vitest·겹침 매트릭스(데이터 4종 × 1440·1024)·`pnpm build`·e2e는 머지 전에 한 번 더 돌립니다

## 완료 기준

- [ ] `pnpm test:run && pnpm lint && pnpm typecheck && pnpm build && pnpm test:e2e` 통과
- [ ] 로컬 squash 머지 `[APP-1455] …` (web은 PR 없음, push는 main만 모아서)

우선순위는 Medium.

---

* 선행: 없음
* 후속: 없음
```

### Linear 댓글 원문

#### 댓글 14b657e3-2cd8-4443-84b7-e445b84beb36

```json
{
  "id": "14b657e3-2cd8-4443-84b7-e445b84beb36",
  "attachments": [],
  "createdAt": "2026-10-29T14:07:00.941Z",
  "updatedAt": "2026-10-29T14:07:00.913Z",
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
머지: `ba539200` — dev, main에 push했습니다(배포 대상).

**된 것**
- 연결 지도(회의 열 × 안건 줄기), 패널, 줄기 포커스, 열 펼침, 드래그·키보드·이력 복원, 사용 가이드(ko/en, 이미지 5장 — 열 펼친 모습 추가).
- 검증: vitest 275파일 3376개 통과, lint 오류 0, typecheck 통과, build 통과, e2e 288 통과·1 skipped. 마지막 실행의 실패 1건(`help-en.spec.ts:11`)은 dev 서버 재컴파일로 이동이 끊긴 것이고 `--workers=1` 단독에서 통과했습니다.

**안 된 것**
- 후속 후보: 선↔줄기 이름 교차, 포커스 진입 시 요약 prefetch 제한, 오른쪽 끝 스크롤 clamp, 열 펼침 렌더 비용, 다크 모드, 제품 안 첫 안내, 폰트 서브셋·영상 용량. 이슈로는 아직 만들지 않았습니다.
- overview 가이드 이미지에서 첫 열 머리글 앞 글자가 가장자리에 걸려 보이는 점은 확인만 하고 고치지 않았습니다.
- 개발자 로컬 시드(`public/mock-local/projects.json`, gitignore)가 있는 작업트리에서는 e2e 2건(`smoke.spec.ts` 스타터 아바타·노트 행 스피너)이 깨집니다. 시드를 치우면 통과합니다.

**설계와 달라진 것**
- 앞선 댓글과 같습니다(원판 그래프 → 열×줄기 지도).
```

#### 댓글 33d7d9fe-4c72-4ae4-a45f-12a92490e61d

```json
{
  "id": "33d7d9fe-4c72-4ae4-a45f-12a92490e61d",
  "attachments": [],
  "createdAt": "2026-10-29T13:33:07.513Z",
  "updatedAt": "2026-10-29T13:33:07.482Z",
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
**설계와 달라진 것 (③) / 진행 상황**

- 처음 설계(회의 원판 + 화살표 그래프)에서 **회의 열 × 안건 줄기 지도**로 바꿨습니다. 시안 7개를 비교한 뒤 6번(패널·줄기 포커스) 기반으로 확정했고, 띠·점 옆 카드안은 거절했습니다. 그래서 `react-force-graph-2d`는 쓰지 않습니다.
- 열 펼침은 왼쪽 고정, 오른쪽으로 열고 왼쪽으로 닫힙니다. 머리글 떨림은 머리글을 같은 스크롤 상자 안의 sticky로 옮겨 구조적으로 해결했습니다.
- 사용 가이드와 이미지 4장을 추가했습니다(가짜 데이터 프리셋).
- Codex 검토 10건 중 8건 수정, 2건은 재현 안 돼 기각했습니다.

**미해결** (이슈 설명 「남은 것」 참고): 선↔줄기 이름 교차, 열 펼침 렌더 비용, 포커스 요약 prefetch, 오른쪽 끝 clamp, 다크 모드, overview 이미지 첫 열 머리글 잘림 의심.

다음: vitest·겹침 검사·build·e2e 최종 실행 후 로컬 squash 머지.
```

#### 댓글 29c1d237-86e9-433e-bbae-7573f6fd7a25

```json
{
  "id": "29c1d237-86e9-433e-bbae-7573f6fd7a25",
  "attachments": [],
  "createdAt": "2026-10-26T07:50:57.037Z",
  "updatedAt": "2026-10-26T07:50:56.979Z",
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
그래프를 접고 **주제 타임라인(표)**으로 방향을 바꿨습니다.

**무엇이 달라졌나**
- 열 = 안건이 있는 회의(날짜 순서), 행 = 이어진 안건 한 줄기, 칸 = 안건 제목(누르면 노트 요약의 그 안건으로 이동)
- 한 안건을 뒤 안건 여럿이 이어받으면 가장 길게 이어지는 갈래가 같은 행을 잇고, 나머지는 바로 아래 행에 「…에서 갈라짐」을 달고 섭니다 (`topicRows`)
- 같은 회의 안 이어짐은 한 칸에 쌓고, 줄기가 회의를 건너가면 빈 칸에 가는 선을 잇습니다
- 이어짐 없는 안건은 아래 「이어지지 않은 안건」에 접어 둡니다
- 좁은 화면(md 미만)은 줄기마다 회의 순서대로 내려가는 목록입니다
- 안건이 없는 회의(안건 정본 APP-925 이전)는 열로 세우지 않고 개수만 머리글에 적습니다

**왜**
- 회의록 요약 그래프 모듈(force graph)로 시간축·흐름을 표현하려다 보니 힘을 대부분 끄고 캔버스에 선택 prop을 다섯 개까지 붙였고, 정작 안건 제목은 겹치거나 잘려 읽히지 않았습니다
- 실제 「멘토링」 프로젝트(안건 있는 회의 5개, 안건 41개, 이어짐 21개)로 띄워 보니 표가 훨씬 잘 읽혔습니다
- 기존 흐름 묶기(연결 요소)는 갈라진 서로 다른 주제를 한 흐름(안건 11개)으로 뭉쳤습니다 — 가지별 행으로 고쳤습니다

**되돌린 것**
- 회의록 요약 그래프 캔버스(`review-graph-canvas.tsx`)에 붙였던 prop은 모두 되돌려 원래대로입니다. 이 화면은 그 모듈을 쓰지 않습니다

**이슈 본문과 달라진 것**
- 「회의 원판 그래프」, 「그래프 엔진은 react-force-graph-2d」 항목은 이 표로 대체됐습니다
```

#### 댓글 67b691af-9b1e-45a2-b360-d1da4dab9f59

```json
{
  "id": "67b691af-9b1e-45a2-b360-d1da4dab9f59",
  "attachments": [],
  "createdAt": "2026-10-26T06:24:08.790Z",
  "updatedAt": "2026-10-26T06:24:08.767Z",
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
처음 계획과 그리는 방식이 달라졌습니다.

- **계획**: 전용 캔버스로 회의를 원판으로, 안건을 원판 둘레의 점으로 그리고, 같은 회의 안 이어짐은 원 안의 곡선으로 그리려 했습니다.
- **바꾼 것**: 회의록 요약의 그래프 모듈을 그대로 씁니다(`ReviewGraphCanvas` · `toForceGraph`). 모듈 코드는 고치지 않았습니다.
  - 회의는 주제 허브입니다. 번호는 시간 순서입니다.
  - 안건은 그 허브에 매달린 속 빈 점입니다.
  - 회의 사이 이어짐은 허브끼리의 「안건 이어짐」 화살표입니다.
- **이유**: 회의록 요약과 같은 모듈을 쓰자는 요청이 있었습니다.
  - 처음에는 안건과 안건을 바로 이었는데, 모듈의 이어짐 줄이 길어서(거리 160) 안건이 자기 회의 곁에서 끌려 나가며 판이 엉켰습니다.
  - 그래서 회의록 요약 그래프가 주제 허브끼리 잇는 것과 같은 방식으로 맞췄습니다.
- **잃은 것**:
  - 같은 회의 안 이어짐과 안건 단위의 이어짐 선은 그래프에서 보이지 않습니다. 안건을 고르면 그 흐름의 안건이 밝아지고, 오른쪽 목록에 회의 순서대로 나옵니다.
  - 완료와 열림은 그래프에서 같은 모양입니다. 목록과 툴팁에서만 나뉩니다.
  - 안건 이름은 2.4배 이상 확대해야 보입니다. 모듈의 `LABEL_ZOOM` 값입니다.
```

#### 댓글 824d48dc-b24c-40d3-a4e6-d256369e4964

```json
{
  "id": "824d48dc-b24c-40d3-a4e6-d256369e4964",
  "attachments": [],
  "createdAt": "2026-10-26T06:10:21.248Z",
  "updatedAt": "2026-10-26T06:10:21.200Z",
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
착수합니다. 브랜치 `feature/app-1455/project-agenda-graph`.

1. `meeting-links` 응답을 회의 원판·안건·이어짐 모델로 바꾸는 순수 selector를 먼저 만들고 vitest로 고정합니다 (흐름 묶기는 `agendaLinks` 연결 요소)
2. 검토 그래프의 `react-force-graph-2d` 위에 원판 캔버스를 얹습니다. 검토 그래프 코드는 건드리지 않습니다
3. `/w/[workspaceId]/projects/[projectId]` 화면과 흐름 목록, MSW 목 데이터를 붙이고 e2e로 한 번 엽니다

시각 기준은 목업 https://claude.ai/artifact/4LJV5MYy5k7rBKVQ5E36W8 의 「회의 중심」 보기입니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1455",
  "uuid": "f1457ff2-605b-4ee4-a179-fbb31e0bbf45",
  "title": "프로젝트 연결 지도 — 회의 열과 안건 줄기 (web)",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1455/프로젝트-연결-지도-회의-열과-안건-줄기-web",
  "gitBranchName": "feature/app-1455-프로젝트-연결-지도-회의-열과-안건",
  "createdAt": "2026-10-26T06:09:34.663Z",
  "updatedAt": "2026-10-29T14:15:56.481Z",
  "archivedAt": null,
  "completedAt": "2026-10-29T14:06:57.546Z",
  "startedAt": "2026-10-26T06:09:41.298Z",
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
    "Feature"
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
      "startedAt": "2026-10-26T06:09:34.663Z",
      "endedAt": "2026-10-26T06:09:41.316Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-26T06:09:41.316Z",
      "endedAt": "2026-10-29T14:06:57.570Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-29T14:06:57.570Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-36] 회의 간 연결",
  "projectId": "0cd72f77-95d1-4e57-bbdf-e08d7eba6ef4",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "06b3aa48-7203-4d2b-8bcc-a165d490a987",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-925",
        "title": "안건 정본과 회의 간 연결을 서버가 받거나 보여 줄 자리가 없습니다 (server)"
      },
      {
        "id": "APP-1466",
        "title": "연결 지도 분석 이벤트 추가 — 열기·열 펼침·안건 선택·줄기 포커스·회의록 이동 (web)"
      }
    ],
    "duplicateOf": null
  }
}
```
