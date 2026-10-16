# APP-1054 — 실시간 안건 주기 확정과 회의 뒤 소속 기반 확정 (ai)

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1054/실시간-안건-주기-확정과-회의-뒤-소속-기반-확정-ai)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `No priority`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

````markdown
## 배경

지금은 실시간 안건을 명제마다 하나씩 붙입니다. 같은 회의에서도 회차에 따라 정확도가 16\~93%로 흔들렸습니다. 회의 뒤 확정과 같은 지시문을 회의 중에 주기적으로 돌리면, 운영 모델(luna)로도 짧은 회의는 판정자 상한의 92\~93%, 긴 운영 회의는 약 80%에 이릅니다. 같은 회의를 두 번 돌렸을 때 점수 차는 0.02였습니다. 결과는 관계 원장에 직전 확정과의 차이만 쓰고, 실시간 관계 연결과 같은 경로로 보냅니다(10-10 결정).

## 흐름

```mermaid
flowchart LR
    A[① 추출·② 정밀<br/>지금 그대로] --> B[(명제 원장)]
    B --> C[주기 확정 일꾼<br/>8묶음마다·cycle 밖]
    C --> D[(관계 원장<br/>AGENDA·BELONGS_TO 차이)]
    E[회의 끝] --> F[회의 뒤 확정<br/>같은 지시문]
    F --> D
```

## 할 일

| \# | 무엇 | 자리 |
| -- | -- | -- |
| 1 | 주기 확정 일꾼. 8묶음마다 luna medium 한 호출. 명제가 60개 미만이면 출발점 없이 전부로 새로 확정합니다. 60개 이상이면 서버 원장의 직전 안건·소속을 출발점으로 두고, 안건마다 최근 소속 명제 3개(근거 발화 한 줄), 새 명제, 안 붙은 명제 최근 10개를 넣습니다. 합쳐진 안건의 나머지 명제는 대표가 옮겨 간 안건을 따라갑니다 | `infrastructure/container/live_lanes.py`(관계 일꾼 옆) |
| 2 | BELONGS_TO 차이 쓰기(추가 ASSERTED·철회 WITHDRAWN) | `infrastructure/server/relation_ledger.py` `save_all` |
| 3 | 실시간 판정의 BELONGS_TO 후보 끄기(이중으로 쓰지 않게) | `application/services/relations/live.py` |
| 4 | AGENDA 명제 생성·이름 수정 어댑터, 쓴 자리에서 임베딩 저장 | 서버 답에 따라 새 경로 |
| 5 | 회의 뒤 안건 경계 호출을 소속 기반 확정으로 교체 | `agent/analysis/agenda_graph.py`·`agenda.py`·`meeting_analysis/agenda/agendas.py` |
| 6 | 빈 답은 실패로 보고 최대 3번 재시도. 그래도 비면 직전 결과 유지. 「안건 없음」은 정상 답 | `agent/analysis/meeting.py` |
| 7 | 명제 1개짜리 안건은 안 붙은 명제로 | 5의 소속 묶기 |
| 8 | 정책 값: 주기 8·새로 확정 문턱 60·대표 3·안 붙은 상한 10·재시도 3 | `heymoa.yml`·`policies/runtime.py` |
| 9 | 지시문 `settle.md`를 실시간·회의 뒤가 함께 쓰는 키 하나로 | `prompts.yml` |

## 먼저 확인할 것 (server 짝 검사)

1. cycle 밖에서 AGENDA 명제를 생성·수정하는 경로가 있는가
2. relation-events 가 BELONGS_TO 의 WITHDRAWN 을 받는가, 철회 뒤 다시 ASSERTED 해도 되는가
3. 안건 완료 상태를 어디에 담는가
4. 회의 뒤 sections 와 실시간 원장이 어떻게 맞물리는가
5. 안건에 안 붙은 명제를 sections 밖에 둬도 되는가

server 몫은 <issue id="abdb1811-7284-46c0-86ab-f26822d5289c" href="https://linear.app/minswon/issue/APP-925/회의-간-연결-받기표시-api-server">APP-925</issue>가 받습니다.

## 맞물리는 곳

5번을 바꾸면 회의 간 안건 「이어짐」(<issue id="7c0a9c4c-ee8b-49c5-b74b-ae82f6b15e1c" href="https://linear.app/minswon/issue/APP-827/회의-간-연결-판정-안건-간-연결-최종-요약-teacher-student-반복-개선-ai">APP-827</issue>)의 입력 sections 도 소속 기반 확정 결과가 됩니다. 안건에 안 붙은 명제는 안건 단위 연결에서 빠지고, 항목 단위 연결에는 영향이 없습니다.

## 되돌리는 조건

운영 계측(입력·출력 토큰, 빈 답 횟수, 지연)에서 빈 답 실패가 잦거나 호출 지연 95번째 백분위가 60초를 넘으면 주기 확정을 끄고 회의 뒤 확정만 남깁니다.

근거: 실험 브랜치 `exp/live-agenda` 13fc9bcb · 보드 `70-실시간-안건/08-최종-리포트.md`
````

## 댓글 원문

### 댓글 0f4d0275-95d5-4e96-8265-acf0eaa152c6

```json
{
  "id": "0f4d0275-95d5-4e96-8265-acf0eaa152c6",
  "attachments": [],
  "createdAt": "2026-10-12T06:17:45.707Z",
  "updatedAt": "2026-10-12T06:17:45.666Z",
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
반영: heymoa-ai `dev` 1f0a092d (https://github.com/team-minswon/heymoa-ai/pull/266) · docs `main` 263203d

**된 것**
- 안건의 정본을 server 노트 안건 행 하나로 두었습니다. ai 일꾼이 회의 중 묶음 8개마다 주제를 정해 PUT 으로 교체하고, 안건 제목을 검색 색인에 넣습니다. 실시간 분류기는 AGENDA·BELONGS_TO 를 더 만들지 않습니다.
- 회의 뒤 요약은 회의 중과 같은 규칙·같은 호출로 남은 명제만 붙여 마지막으로 정하고, `SUMMARY` 의 sections(agendaId|ref·title·completed·proposalIds·문장)와 `asOfSequence` 로 보냅니다.
- 채팅의 안건 쓰기 도구 셋과 옛 읽기 도구를 지우고, 안건 제목 검색 도구를 더했습니다.
- 검증: 검사 넷 통과(pytest 통합 포함 4,766개), server dev(e944ab24)와 짝 검사 81개 통과, Codex 교차 리뷰 10회차(남은 P1·P2 0건).

**안 된 것**
- docs 계약 README 상태 줄과 승인 카드 예시(안건 쓰기 카드 셋 제거)는 하네스 쓰기 경계 밖이라 docs#210 으로 올렸습니다. 들어가기 전까지는 ai 의 승인 카드 예시 검사가 docs main 기준으로 실패합니다.
- 짝 검사의 개념 요약 테스트 둘은 server 가 생성을 멈춰서 실패합니다. APP-827 에서 지웁니다.
- 긴 회의에서 회의 뒤 처음부터 확정과 증분 확정의 품질 차이는 아직 맞대 보지 못했습니다. 운영 지시문 재측정에서 판정합니다(spec 열린 질문).
- 최종 요약 개선(회의 한 문장 + 안건 한 줄)과 명제가 많은 긴 회의의 요약 실행 기한은 다음 ai 작업으로 넘겼습니다.
- 운영 배포는 하지 않았습니다. server ① → ai → web → server ② 순서로 APP-827 과 함께 합니다.

**설계와 달라진 것**
- 회의 뒤 확정을 「전사 전체로 처음부터 다시」에서 「회의 중과 같은 증분 호출로 남은 명제만 붙이기」로 바꿨습니다(사용자 결정). 무거운 호출을 300초 실행 기한 안에 해석·대조와 함께 넣을 수 없었기 때문입니다. spec 의 설계·검토한 다른 안·열린 질문에 반영했습니다.
- 회의 중 일꾼의 실패 처리를 표 한 장의 규칙으로 정했습니다(ai `docs/design/agent-graphs.md`).
- 확정한 적이 없는 회의에서 확정이 실패하면, 개수로 자른 안건을 새 안건(`ref: split-N`)으로 저장합니다.
```

### 댓글 5095ce23-3531-42bd-ba4c-d39cf25a0f34

```json
{
  "id": "5095ce23-3531-42bd-ba4c-d39cf25a0f34",
  "attachments": [],
  "createdAt": "2026-10-12T01:18:54.448Z",
  "updatedAt": "2026-10-12T01:18:54.413Z",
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
착수했습니다. plan: `feat/app-1054/live-agenda-settle` @ 50e67176 의 `docs/issues/APP-1054-live-agenda-settle/plan.md`

- 구조: 안건 확정을 LangGraph 하위 그래프 하나로 표준화하고, 회의 중 확정 일꾼 그래프와 회의 뒤 요약 그래프가 같은 모듈을 부릅니다.
- 순서
  1. 순수 함수
  2. 확정 하위 그래프·정책·지시문
  3. 서버 안건 클라이언트
  4. 안건 색인 테이블(0029)·검색 도구
  5. 회의 중 일꾼
  6. 회의 뒤 확정·sections 새 모양
  7. 옛 안건 경로 삭제
  8. tester·짝 검사
- 기본값으로 둔 것
  - 출발점 없이 확정할 때도 사람이 적은 안건(`planned`)의 제목을 넣습니다.
  - 회의 뒤 확정은 실험대로 전사 전체를 입력으로 씁니다.
- 브랜치는 최신 dev(6a838cc2) 위에 있습니다. PRO 브랜치 `pro-36/회의-간-연결`은 아직 4cbed6c0이라 dev로 맞춰야 합니다.
```

### 댓글 23037652-bc0d-4837-a337-7454b6924b5c

```json
{
  "id": "23037652-bc0d-4837-a337-7454b6924b5c",
  "attachments": [],
  "createdAt": "2026-10-12T00:59:02.318Z",
  "updatedAt": "2026-10-12T00:59:02.295Z",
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
server 검토를 반영해 spec을 갱신했습니다. `docs/app-1054/live-agenda-settle` @ 3a2fb78

- **sections:** 지금 칸을 그대로 둡니다. 안건 참조는 `agendaId`|`ref`로, members는 `proposalIds`로 바꾸고, `completed`와 `asOfSequence`를 추가하며, ordinal은 뺍니다.
- **안건 행:** 설명·결론·열린 항목 문장과 그 근거 명제까지 안건 행이 정본입니다. 문장의 근거는 그 안건의 명제 안에서만 나옵니다.
- **요약 DTO 완화:** 소속 0개 안건과 「이 노트의 명제」 기준 결정 문장을 받도록 ai 요약 DTO를 풉니다.
- **배포 순서:** server ① → ai → web → server ②입니다.
  - ①에서 하는 일: 안건 리소스, 옛·새 sections 수용, 옛 데이터 이관, 개념 요약 생성 중단
  - ②에서 하는 일: 지우기만 합니다.
  - ai는 server ①보다 먼저 나가지 않습니다.
```

### 댓글 fba339df-2cda-4494-8b54-8f6e51bb860a

```json
{
  "id": "fba339df-2cda-4494-8b54-8f6e51bb860a",
  "attachments": [],
  "createdAt": "2026-10-12T00:54:33.247Z",
  "updatedAt": "2026-10-12T00:54:33.225Z",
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
server 사용자 결정에 따라 이름을 「안건」 하나로 통일했습니다. `docs/app-1054/live-agenda-settle` @ 4d90814

- 바뀐 이름
  - 경로: `topics` → `agendas`
  - 필드: `topicId` → `agendaId`
  - 메시지: `NOTE_TOPICS_CHANGED` → `NOTE_AGENDAS_CHANGED`
- 사전 안건 CRUD를 지우는 같은 릴리스에서 `/v1/notes/{noteId}/agendas`를 새 모양으로 바꿉니다.
- 모양과 규칙은 그대로입니다. REST 명사 열린 질문은 닫았습니다.
```

### 댓글 ea4348ea-86b4-4ed4-a7ed-89d69d80fb09

```json
{
  "id": "ea4348ea-86b4-4ed4-a7ed-89d69d80fb09",
  "attachments": [],
  "createdAt": "2026-10-12T00:52:04.176Z",
  "updatedAt": "2026-10-12T00:52:04.152Z",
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
spec 문장 하나를 정정했습니다. `docs/app-1054/live-agenda-settle` @ ff5dd64

APP-827은 이번 노트의 주제를 보통 같은 요청 sections의 topicId나 ref로 가리킵니다. `GET topics`는 확정의 출발점을 읽을 때와, `RELATIONS_RETRY`처럼 확정을 다시 하지 않는 요청에서만 씁니다. 설계는 바뀌지 않았습니다.
```

### 댓글 03830f63-e016-4673-968a-63cbc9e77888

```json
{
  "id": "03830f63-e016-4673-968a-63cbc9e77888",
  "attachments": [],
  "createdAt": "2026-10-12T00:51:37.075Z",
  "updatedAt": "2026-10-12T00:51:37.053Z",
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
설계를 확정했습니다. spec: `docs/app-1054/live-agenda-settle` @ 05bf797

**정한 것**
- 노트의 안건 정본은 server의 topics 행 하나입니다(노트당 한 행을 덮어씀).
  - 회의 중에는 확정 일꾼이 `PUT /internal/v1/notes/{noteId}/topics`로 통째로 교체합니다.
  - 회의 뒤에는 분석의 첫 단계인 회의 뒤 확정이 callback `SUMMARY.sections`로 교체합니다.
  - 요약은 설명과 결론만 붙이고, 새 주제를 만들지 않습니다.
- 회의 뒤 확정은 처음부터 다시 확정한 뒤, 기존 주제와 소속 명제가 겹치는 정도로 맞대어 topicId를 잇습니다.
  - 쪼개거나 합칠 때는 겹침이 가장 큰 쪽이 원래 id를 이어받습니다.
  - 확정 결과에는 `asOfSequence`를 싣습니다.
- 작성자는 ai 하나입니다.
  - 실시간 분류기의 `AGENDA` 출력과 BELONGS_TO 후보를 지웁니다.
  - 채팅의 안건 쓰기 도구 셋과 `inputs.agendas`를 지웁니다.
  - 사전 안건은 topics로 합칩니다. 사람이 적은 안건은 `planned`로 지켜서, 개수 규칙으로 지우지 않습니다.
- 안건은 스코프입니다. 웹 띠, 검토 화면, 최종 출력이 모두 주제 단위로 묶어 보이고, 소속 없는 명제는 따로 묶어 보입니다.
- 검증은 server의 두 가지(이 노트의 명제인지, 명제마다 주제가 최대 하나인지)와 회의가 끝난 노트에 오는 ai PUT 409뿐입니다. ai 마이그레이션은 없습니다.

**일부러 안 한 것**
- 확정 이력과 경쟁 제어(baseId·멱등 id)
- 회의 뒤 PUT
- 확정 일꾼 스위치
- 옛 노트 일괄 재확정
- 확정 품질 개선(긴 운영 회의 약 80%): 인터페이스를 고정하고 병렬 개발한 뒤 성능 개선 때 합니다.

**남은 결정**
- 주제 제목을 검색 색인에 넣을지(APP-827과 함께 정합니다)
- 되돌리는 조건의 문턱(운영 계측이 쌓인 뒤 정합니다)
- REST 명사를 `topics`로 할지 `agendas`로 할지(server 사용자 결정 대기)
- 사람이 적은 안건을 출발점으로 쓴 효과(성능 개선 단계에서 잽니다)

다음은 `/moa:plan APP-1054`입니다. 구현 브랜치 `feat/app-1054/live-agenda-settle`이 이미 있습니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1054",
  "uuid": "6f0f9819-4274-4a7f-9a78-d967f51f7969",
  "title": "실시간 안건 주기 확정과 회의 뒤 소속 기반 확정 (ai)",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1054/실시간-안건-주기-확정과-회의-뒤-소속-기반-확정-ai",
  "gitBranchName": "feature/app-1054-실시간-안건-주기-확정과-회의-뒤-소속-기반-확정-ai",
  "createdAt": "2026-10-10T13:34:54.561Z",
  "updatedAt": "2026-10-13T04:52:03.044Z",
  "archivedAt": null,
  "completedAt": "2026-10-12T06:17:46.799Z",
  "startedAt": "2026-10-12T01:18:53.449Z",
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
    "Feature"
  ],
  "attachments": [
    {
      "id": "f40bb728-d553-464a-9aef-dcb52fe07374",
      "title": "[APP-1054] 승인 카드 예시 사본 동기화",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/454"
    },
    {
      "id": "83d1ceff-d478-45a4-a0e9-426eb2a31542",
      "title": "[APP-1054] 계약 README 상태 줄과 승인 카드 예시 정리",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/210"
    },
    {
      "id": "a2df4ae0-3fb7-431d-b319-ee45912907ba",
      "title": "[APP-1054] 실시간 안건 주기 확정과 회의 뒤 소속 기반 확정",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/266"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-10T13:34:54.561Z",
      "endedAt": "2026-10-12T01:18:53.471Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-12T01:18:53.471Z",
      "endedAt": "2026-10-12T06:17:46.817Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-12T06:17:46.817Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "project": "[PRO-36] 회의 간 연결",
  "projectId": "0cd72f77-95d1-4e57-bbdf-e08d7eba6ef4",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [
      {
        "id": "APP-926",
        "title": "회의 간 연결 표시 — 마인드맵 두 층 · 충돌 검토 (web)"
      },
      {
        "id": "APP-827",
        "title": "회의 간 연결 — 후보·검증 2단계 · 닫음/바꿈/이어짐 · 안건 이어짐 (ai)"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-924",
        "title": "실시간 안건·관계 연결을 회의당 thread 둘로 — 4묶음마다 확정 · 도착마다 판정 삭제 (ai)"
      },
      {
        "id": "APP-925",
        "title": "안건 정본과 회의 간 연결을 서버가 받거나 보여 줄 자리가 없습니다 (server)"
      }
    ],
    "duplicateOf": null
  }
}
```
