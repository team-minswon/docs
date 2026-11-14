# APP-925 — 안건 정본과 회의 간 연결을 서버가 받거나 보여 줄 자리가 없습니다 (server)

갱신: 2026-11-14

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-925/안건-정본과-회의-간-연결을-서버가-받거나-보여-줄-자리가-없습니다-server)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

PRO-36 의 server 몫입니다. 계약은 ai 쪽 spec 두 개가 원본이고, 10-12 server·ai·web 세션 합의와 사용자 확정을 반영했습니다.

* <issue id="6f0f9819-4274-4a7f-9a78-d967f51f7969" label="APP-1054" href="https://linear.app/minswon/issue/APP-1054/%EC%8B%A4%EC%8B%9C%EA%B0%84-%EC%95%88%EA%B1%B4-%EC%A3%BC%EA%B8%B0-%ED%99%95%EC%A0%95%EA%B3%BC-%ED%9A%8C%EC%9D%98-%EB%92%A4-%EC%86%8C%EC%86%8D-%EA%B8%B0%EB%B0%98-%ED%99%95%EC%A0%95-ai" /> 실시간 안건: `docs/app-1054/live-agenda-settle` 최신 판(plan 머리에 SHA)
* <issue id="7c0a9c4c-ee8b-49c5-b74b-ae82f6b15e1c" label="APP-827" href="https://linear.app/minswon/issue/APP-827/%ED%9A%8C%EC%9D%98-%EA%B0%84-%EC%97%B0%EA%B2%B0-%ED%9B%84%EB%B3%B4%EA%B2%80%EC%A6%9D-2%EB%8B%A8%EA%B3%84-%EB%8B%AB%EC%9D%8C%EB%B0%94%EA%BF%88%EC%9D%B4%EC%96%B4%EC%A7%90-%EC%95%88%EA%B1%B4-%EC%9D%B4%EC%96%B4%EC%A7%90-ai" /> 회의 간 연결: `docs/app-827/cross-meeting-links` 최신 판(plan 머리에 SHA)

지금 안건은 세 벌입니다(사전 안건 `note_agendas`, 실시간 `AGENDA` 명제와 BELONGS_TO, 회의 뒤 요약 sections). 화면·검토·회의 간 연결이 같은 안건을 가리키지 못합니다. 회의 간 연결은 callback 에 실려 와도 받을 자리가 없고, 지금 범위 검사가 callback 전체를 거절합니다.

## 하는 것 — server ① (더하기·채우기, ai 보다 먼저 배포)

- [ ] 노트 안건 목록(사전 안건 테이블을 정본으로 키움)과 `GET·PUT /internal/v1/notes/{noteId}/agendas`, `GET /v1/notes/{noteId}/agendas`
  * 검증: 이 노트의 명제인가, 명제당 한 안건. 회의가 끝난 노트의 ai PUT 은 409(노트 잠금 아래에서 판정)
  * ref → agendaId 해석(같은 요청은 같은 id), 순서는 server 가 생성 때 고정, 철회 명제는 읽을 때 뺌, `asOfSequence`
  * 노트 토픽 메시지 `agendas.changed`(PUT·callback 교체 모두)
- [ ] callback `SUMMARY.sections` 새 모양으로 안건 목록 교체(옛 모양도 받음). 검토 요약에 새 필드(`agendas`·`agendaId`)를 옛 필드 옆에 함께 싣기. 안건 행이 없는 옛 노트는 옛 sections 로 만들고 agendaId 는 null
- [ ] 분석 요청 `inputs.priorNotes`(RELATIONS_RETRY 포함), callback `RELATIONS.meetingLinks`·`agendaLinks` 받기(범위 검사에서 빼고 source 만 기존 규칙)
- [ ] `GET /v1/projects/{projectId}/meeting-links` 와 내부 같은 경로(최근 노트 N 개, 끝점은 같은 프로젝트에서만)
- [ ] 개념 요약 생성 중단(리스너 삭제)

## 하는 것 — server ② (지우기만, web 배포 뒤)

- [ ] 검토 요약 옛 필드, `ProposalKind.AGENDA` 와 옛 명제 행 처리, 사전 안건 CRUD와 에이전트 안건 도구, 개념 요약 되묻기·callback·조회 코드

## 안 하는 것

* 연결 전용 테이블·연결 단위 거절·되돌리기 기록(10-12 사용자 결정으로 뺌)
* 안건 이력, 멱등 키, base 불일치 409
* 사람이 안건을 쓰는 경로와 `planned`(사전 안건 화면이 생기면 더함), 옛 노트 안건 이관
* 안건 제목 검색 색인(ai 가 자기 DB 에 둠)

## 완료 기준

- [ ] 짝 검사에서 ai PUT·callback 이 안건 행을 교체하고 `agendas.changed` 뒤 GET 이 같은 모양으로 낸다
- [ ] 회의가 끝난 노트의 ai PUT 은 409 이고 행이 바뀌지 않는다
- [ ] 재분석해도 이어지는 안건의 agendaId 가 유지된다
- [ ] callback 의 연결이 meeting-links 조회에 끝점 본문과 함께 나오고, 다른 프로젝트를 가리키는 연결은 나오지 않는다
- [ ] 배포 순서 server ① → ai → web → server ② 의 각 간격에서 옛 상대가 깨지지 않는다
```

### Linear 댓글 원문

#### 댓글 985ff13b-548a-47d9-b320-08d875baffed

```json
{
  "id": "985ff13b-548a-47d9-b320-08d875baffed",
  "attachments": [],
  "createdAt": "2026-10-12T05:44:59.157Z",
  "updatedAt": "2026-10-12T05:44:59.125Z",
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
최종 짝 검사 결과를 덧붙입니다. server 95db528f(dev e944ab24 와 같은 내용)와 ai #266 e0eff6e4 로 돌렸고 81 passed, 2 failed 입니다. 실패 둘은 `test_meeting_analysis_lane.py` 의 개념 요약 테스트입니다. server 가 의도적으로 생성을 멈춘 결과이고, 그 테스트는 APP-827 이 지웁니다. 새 안건 짝 검사(안건 행 쓰기·읽기, 다른 회의 명제 거절, 회의 종료 409)와 회의 뒤 분석·실시간 lane 짝 검사는 모두 통과했습니다. server 쪽 후속 수정은 없습니다.
```

#### 댓글 63015caf-0897-471c-b364-bc2c53642aab

```json
{
  "id": "63015caf-0897-471c-b364-bc2c53642aab",
  "attachments": [],
  "createdAt": "2026-10-12T05:38:08.191Z",
  "updatedAt": "2026-10-12T05:38:08.150Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/453 (dev `e944ab24`)
계약 미러: docs `37d389e` (`openapi3-server.yml` 122경로, `asyncapi-web-server.yml` 노트 토픽 `agendas.changed`, `contracts/README.md`)

**된 것**
- 노트 안건 정본: `note_agendas` 를 정본으로 키웠습니다(완료·순서·출처·소속 명제·설명/결론/남은 일 문장). 확정 규칙은 순수 함수 `AgendaSettlement` 가 정합니다
- 안건 API: 내부 `GET·PUT /internal/v1/notes/{noteId}/agendas`(회의 중 확정, 끝난 회의 409, 규칙 위반 400, `agendaId`·`ref` 함께면 400), 공개 `GET /v1/notes/{noteId}/agendas`. 바뀌면 노트 토픽 `agendas.changed` 를 냅니다(옛 사전 안건 CRUD 도 냄)
- 회의 뒤 SUMMARY callback: 새 모양이면 같은 트랜잭션에서 안건을 교체합니다. 노트 잠금 뒤에 최신 요청인지 다시 봐서 늦게 온 옛 callback 이 덮지 않습니다. 빈 섹션 허용, 섹션은 `agendaId`·`ref` 정확히 하나, 제목 1000자. 검토 요약 주제에 `agendaId`·`completed`·`description`·`conclusions`·`openItems`
- 회의 뒤 분석 입력 `inputs.agendas` 가 정본 안건 전부를 싣습니다
- 회의 간 연결: 요청에 앞선 노트(`priorNotes`, 운영 기본 0 → ai 배포 뒤 30, 근거는 지금 판 인용만), RELATIONS 의 `meetingLinks`·`agendaLinks` 를 `GET /v1/projects/{projectId}/meeting-links` 와 에이전트용 `/internal/v1/…`(`@AgentRead`, `requestedBy`·`turnId`)로 냅니다. RELATIONS 가 성공한 최신 callback 에서 읽고(대기·실패면 직전 성공분 유지), 앞선 회의로 향하는 연결만 냅니다. 노트 수와 상관없이 표마다 한 번씩 읽습니다
- 검토 카드 대상(`replacements[].target`·`taskChanges[].target`)에 `originalProposalRef` (web 요청)
- 개념 요약 생성 중단: 지식 변경 계기·이벤트·재요청 스케줄러 삭제. #452 의 디바운스는 merge 때 삭제 쪽으로 정리
- 검증: `spotlessCheck build` 1825 중 3 실패(`AgentDelegationRepositoryIT` 2·`NotificationRepositoryImplIT` 1, dev 에서도 같은 실패를 확인), `clean openapi3`, asyncapi validate. 리뷰 7회차(codex + subagent 3), 기록은 PR 코멘트. ai #266 과 짝 검사 8c4049e8 로 81 passed(실패 둘은 의도적으로 멈춘 개념 요약 테스트)

**안 된 것**
- server ②(지우기): 검토 요약 옛 필드, `ProposalKind.AGENDA`·옛 명제 행, 사전 안건 CRUD·에이전트 안건 도구(`AGENDA_CREATE·UPDATE·DELETE`, `turnId` 옛 읽기), `inputs.agendas`, 개념 요약 코드. ai #266·web 배포 뒤에 합니다. 별도 이슈는 아직 만들지 않았습니다
- `analysis.prior-notes` 를 30 으로 켜는 것은 ai 배포 뒤입니다
- 최종 head(95db528f)의 짝 검사는 ff 가 진행 중입니다
- 회의 중 확정 PUT 과 옛 CRUD 사이의 lost update(GET~PUT 사이에 만든 안건이 지워질 수 있음)는 ② 까지의 과도기라 받아들였습니다

**설계와 달라진 것**
- 회의 간 연결은 처음엔 「가장 최근 RELATIONS 요청」이었으나 「RELATIONS 가 성공한 최신 callback」으로 바꿨습니다(재분석 실패가 멀쩡한 연결을 지우지 않게, ai 09 합의)
- 옛 `turnId` 안건 GET 은 운영 ai 가 써서 동작은 유지하되, 같은 operation 으로 합쳐지는 탓에 계약 문서에서 뺐습니다
- plan 의 「sections 없이 온 agendaLinks 버리기」는 「ref 는 그 요청의 안건 출처로만 풀기」로 고쳤습니다
```

#### 댓글 6b68e9fc-b410-45a4-8cde-6715c5bc91b7

```json
{
  "id": "6b68e9fc-b410-45a4-8cde-6715c5bc91b7",
  "attachments": [],
  "createdAt": "2026-10-12T01:59:25.830Z",
  "updatedAt": "2026-10-12T01:59:25.809Z",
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
③ 범위를 줄였습니다(사용자 검토, `a5b29fec`)

큰 그림 점검에서 쓰는 사람이 없는 경로가 보여 뺐습니다. ai·web 세션에 알렸고, APP-827 spec 은 반영했습니다(`9477060`).

- **사람이 안건을 쓰는 경로와 `planned` 를 뺐습니다.** 웹 PUT /v1/notes/{id}/agendas, 회의 시작 뒤 409, `planned` 칸입니다. 사전 안건을 쓰는 제품 화면이 없고, 지금 유일한 쓰기 길인 에이전트 안건 도구도 이번에 지웁니다. 화면이 생기면 다시 더합니다.
- **옛 노트 이관을 뺐습니다.** 안건 행이 없는 옛 노트는 검토 요약이 옛 sections 로 안건을 만들고 agendaId 는 null 입니다. web 은 key 를 `agendaId ?? 순서 번호` 로 둡니다(heymoa-web 확인).
- 노트 토픽 메시지 이름은 이 레포 규약대로 `agendas.changed` 입니다.
```

#### 댓글 5a34e646-62ef-467f-aef6-74242f6dc496

```json
{
  "id": "5a34e646-62ef-467f-aef6-74242f6dc496",
  "attachments": [],
  "createdAt": "2026-10-12T01:42:58.361Z",
  "updatedAt": "2026-10-12T01:42:58.339Z",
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
③ plan 과 다르게 간 것 — 안건 저장 구조

plan 처음 판은 새 테이블 `note_agenda_sets` 에 노트당 JSON 한 행을 두는 안이었습니다. 사용자 검토에서 「JPA 와 함수형을 적극적으로」로 바꿨습니다(`7ede2d27`).

- 새 테이블 대신 **사전 안건 테이블 `note_agendas` 를 정본으로 키웠습니다.** 기존 사전 안건 행이 그대로 `planned` 안건이 되므로 사전 안건 이관이 사라졌습니다.
- 소속 명제·문장은 JPA 컬렉션(`@OrderColumn`, `SUBSELECT`)입니다. 같은 요청의 ref 는 안건 행의 출처 열(`source_request_id`·`source_ref`)로 풉니다. 확정 기준점은 `notes.agenda_as_of_sequence` 입니다.
- 확정은 순수 함수 `AgendaSettlement.settle` 이 새 목록이나 깨진 규칙 목록을 돌려줍니다. 규칙 이름은 로그용이고 응답은 모두 같은 400 입니다.
- ai·web 계약은 바뀌지 않습니다.
- 옛 사전 안건 CRUD 와 에이전트 안건 도구는 ② 까지 같은 행을 쓰되 작성자가 있는 행만 읽습니다.

plan: `docs/issues/APP-925-agendas-and-meeting-links/plan.md` (`23c691fc`)
```

#### 댓글 a63fe2d3-48e5-4f36-90ec-134fadae48e6

```json
{
  "id": "a63fe2d3-48e5-4f36-90ec-134fadae48e6",
  "attachments": [],
  "createdAt": "2026-10-12T01:02:06.581Z",
  "updatedAt": "2026-10-12T01:02:06.538Z",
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

````markdown
착수합니다. 브랜치 `feature/app-925-agendas-and-meeting-links`(워크트리 `.worktrees/app-925`, dev @ 9a90749a)에서 server ① 부터 갑니다.

본문은 10-12 server·ai·web 세션 합의로 다시 썼습니다. 원래 본문의 연결 단위 거절·되돌리기·AGENDA 명제 경로는 사용자 결정으로 빠졌습니다. 계약 원본은 ai spec 두 개(APP-1054 @ 3a2fb78, APP-827 @ bbb158f)이고 server spec 은 따로 두지 않습니다. 서버 안에서만 정하는 것(테이블 모양, 옛 데이터 이관, 옛 명제 행 처리)은 plan 에 둡니다.

순서:
1. plan(`docs/issues/APP-925-.../plan.md`). 파일이 여러 모듈에 걸치고 배포 단계가 둘이라 씁니다
2. 안건 행과 API·메시지 → ai 짝 검사용으로 먼저 push
3. callback sections 새·옛 모양 수용과 검토 요약 새 필드
4. 옛 데이터 이관
5. priorNotes·연결 받기·meeting-links, 개념 요약 생성 중단

```mermaid
flowchart LR
  S1[server ①<br/>더하기·채우기] --> AI[ai] --> W[web] --> S2[server ②<br/>지우기]
```
````

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-925",
  "uuid": "abdb1811-7284-46c0-86ab-f26822d5289c",
  "title": "안건 정본과 회의 간 연결을 서버가 받거나 보여 줄 자리가 없습니다 (server)",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-925/안건-정본과-회의-간-연결을-서버가-받거나-보여-줄-자리가-없습니다-server",
  "gitBranchName": "feature/app-925-안건-정본과-회의-간-연결을-서버가",
  "createdAt": "2026-10-06T10:31:08.009Z",
  "updatedAt": "2026-11-10T02:11:00.014Z",
  "archivedAt": null,
  "completedAt": "2026-10-12T05:37:45.013Z",
  "startedAt": "2026-10-12T01:02:05.610Z",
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
    "Feature"
  ],
  "attachments": [
    {
      "id": "9a6e9fa5-ba9b-4b19-92ef-e7f62adef4ad",
      "title": "[APP-925] 노트 안건 정본과 회의 간 연결 (server ①)",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/453"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-06T10:31:08.009Z",
      "endedAt": "2026-10-12T01:02:05.624Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-12T01:02:05.624Z",
      "endedAt": "2026-10-12T05:37:45.032Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-12T05:37:45.032Z",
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
        "id": "APP-827",
        "title": "회의 간 연결 — 후보·검증 2단계 · 닫음/바꿈/이어짐 · 안건 이어짐 (ai)"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-604",
        "title": "회의 뒤 최종 요약 재구성 — 제목감 헤드라인 · 회의록 정리 · 안건 요약 간소화 · 회의 안 안건 연결 · 화자 분리 뒤 충돌 판정 · 병렬 구조"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-925",
  "uuid": "abdb1811-7284-46c0-86ab-f26822d5289c",
  "title": "안건 정본과 회의 간 연결을 서버가 받거나 보여 줄 자리가 없습니다 (server)",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-36] 회의 간 연결",
  "projectId": "0cd72f77-95d1-4e57-bbdf-e08d7eba6ef4",
  "parentId": null,
  "createdAt": "2026-10-06T10:31:08.009Z",
  "updatedAt": "2026-11-10T02:11:00.014Z",
  "url": "https://linear.app/minswon/issue/APP-925/안건-정본과-회의-간-연결을-서버가-받거나-보여-줄-자리가-없습니다-server"
}
```
