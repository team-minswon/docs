# APP-1050 — 채팅 agent의 웹 검색 도구 — OpenRouter 웹 검색 · 엔진 비교와 확정

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1050/채팅-agent의-웹-검색-도구-openrouter-웹-검색-엔진-비교와-확정)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 배경

인앱 채팅 agent는 회의·승인 지식·Linear·GitHub만 읽고 웹은 찾지 못합니다. 회의에서 나온 외부 도구·버전·표준처럼 회의 밖 사실을 물으면 「확인하지 못함」으로 끝납니다. heymoa-ai의 모델 호출은 이미 OpenRouter를 지나므로(`GATEWAY_BASE_URL`), OpenRouter의 `openrouter:web_search` 서버 도구를 오케스트레이터 도구로 붙여 필요할 때만 검색하게 합니다. <issue id="ffc2b57d-29b5-4d3b-98ca-9392e5454b30" href="https://linear.app/minswon/issue/APP-605/에이전트-채팅-lane-고도화-탐색-구조-한국어-검색-웹과-guardrail">APP-605</issue>의 남은 항목 「기존 OpenRouter Gateway로 웹 도구를 연결하고 내부 회의 사실과 외부 출처를 분리」를 이 이슈가 맡습니다.

## 하는 것

- [ ] 오케스트레이터 직결 도구 `web.search`(우리 함수 도구)를 둡니다. 도구 안에서 작은 모델 + `openrouter:web_search`로 한 번 묻고 `url_citation`만 출처로 돌려줍니다(탐색 agent를 따로 두지 않음). 웹은 사용자가 요청했거나, 이번 턴 탐색 보고가 「못 찾았고 더 찾을 곳 없음」(missing + exhausted)일 때만 코드가 엽니다(CRAG 꼴)
- [ ] 엔진·모드·결과 수·턴당 검색 수(시작값 1회·5건)·검색어 길이 상한은 정책 값으로 둡니다. 검색어에 내부 번호·참여자 이름이 있으면 코드가 막습니다. 후보는 Parallel Fast(가장 쌈)이고, 같은 표본에서 Exa와 한국어 질의 품질·지연·비용을 비교해 확정합니다
- [ ] 지시문: 웹은 회의·승인 지식에 없는 회의 밖 사실에만 쓰고, 검색어에 회의 원문·사람 이름·내부 식별자를 싣지 않습니다. 답에서 내부 회의 사실과 웹 출처를 구분해 씁니다
- [ ] 진행 줄·단계 카드 문구(「…웹에서 찾아볼게요」, 「웹 검색 · 「검색어」 · n건」, 「회의와 웹에서 모두 확인하지 못했어요」). 켜고 끄는 스위치는 두지 않습니다(사용자 결정). 되돌리는 단위는 ai 이미지입니다
- [ ] 웹 출처(`url_citation`)를 답과 턴 계측에 남기고, 비용을 턴 계측과 벤치마크 사용량에 셉니다

## 안 하는 것

* 웹 출처를 화면 카드·칩으로 보여 주는 server·web 계약과 화면: 필요하면 레포별 후속 이슈로 엽니다(<issue id="d82400f7-6405-4422-8074-01e377eb3360" href="https://linear.app/minswon/issue/APP-607/ai-lane-고도화의-화면-반영-분석검토-진행-내부외부-근거">APP-607</issue>과 겹치는지 확인)
* 페이지 전문을 읽는 reader(`web_fetch` 류)와 입출력 Guardrail 전반: 검색 결과 발췌로 충분한지 측정한 뒤 정합니다
* 탐색 agent 구조 변경

## 완료 기준

- [ ] 웹이 필요한 질문 표본에서 답이 웹 출처를 인용하고, 회의만으로 답할 수 있는 질문(기존 `chat-agent-pool-201`)에서는 검색을 부르지 않거나 드물게 부릅니다. 두 비율과 턴당 검색 비용을 측정 보고서에 남깁니다
- [ ] 엔진 비교(Parallel Fast · Exa)의 품질·지연·비용 표와 확정 근거가 정책 주석과 보고서에 남습니다
- [ ] 기존 셋의 거짓 부재와 첫 글자 지연 p95가 같은 시각 기준선보다 나빠지지 않습니다
- [ ] 검색어에 회의 원문이 실리지 않는 것을 시험이나 측정 기록으로 확인합니다
- [ ] heymoa-ai 검사 넷과 짝 검사가 통과합니다

---

* 선행: <issue id="6e5220e8-de2f-4262-a54c-12aca6df318c" href="https://linear.app/minswon/issue/APP-928/채팅-agent의-상태별-컨텍스트와-지시문-층">APP-928</issue> (도구 카탈로그 한 벌·지시문 층)
* 관련: <issue id="ffc2b57d-29b5-4d3b-98ca-9392e5454b30" href="https://linear.app/minswon/issue/APP-605/에이전트-채팅-lane-고도화-탐색-구조-한국어-검색-웹과-guardrail">APP-605</issue> (남은 웹 도구 항목), <issue id="d82400f7-6405-4422-8074-01e377eb3360" href="https://linear.app/minswon/issue/APP-607/ai-lane-고도화의-화면-반영-분석검토-진행-내부외부-근거">APP-607</issue> (내부·외부 근거 화면 표시)
* 참고: OpenRouter 웹 검색 서버 도구 [https://openrouter.ai/docs/guides/features/server-tools/web-search](<https://openrouter.ai/docs/guides/features/server-tools/web-search>)
* PRD: docs `projects/PRO-56-인앱-에이전트-도구와-컨텍스트/prd.md`
```

## 댓글 원문

### 댓글 24460f7b-a2e1-43b1-bf36-b713f21d6be4

```json
{
  "id": "24460f7b-a2e1-43b1-bf36-b713f21d6be4",
  "attachments": [],
  "createdAt": "2026-10-12T01:03:48.536Z",
  "updatedAt": "2026-10-12T01:03:48.489Z",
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
PR: https://github.com/team-minswon/heymoa-ai/pull/261 (docs #206)

**된 것**
- 웹 검색 도구가 dev에 들어갔고 운영에 배포됐습니다(ai 8c1d102f)
- 운영에서 확인: 「웹에서 LangGraph 최신 버전 찾아줘」 → 출처 링크(langgraph · PyPI)와 함께 답, 4초 2단계
- 검색어 이름 검사가 회의 화자·워크스페이스 멤버·손님까지 막고, 이름을 못 읽으면 보내지 않습니다. 출처 제목의 괄호는 링크를 끊지 못하게 바꿨습니다
- 201케이스 비교 회귀 없음(웹은 그 셋에서 불리지 않았습니다)

**안 된 것**
- 엔진 비교(parallel-fast · exa-auto)는 측정 중 AWS SSO 만료로 못 돌렸습니다. 엔진은 parallel·fast 그대로입니다
- 모델이 「사용자 요청」으로 문을 여는 위험은 받기로 한 그대로입니다

**설계와 달라진 것**
- docs spec에 반영했습니다(docs main 27a0c29)
```

### 댓글 f65eaeeb-1531-4e77-b212-22787273f337

```json
{
  "id": "f65eaeeb-1531-4e77-b212-22787273f337",
  "attachments": [],
  "createdAt": "2026-10-09T23:22:57.204Z",
  "updatedAt": "2026-10-09T23:22:57.181Z",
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
## 착수

- spec: docs `docs/app-1050/web-search` @ be3f05e
- plan: `feat/app-1050/web-search` @ 9ec0202a (PRO `59f983c3` 위로 rebase)
- 1단계 사전 확인: LangChain `bind_tools` 는 OpenRouter 서버 도구를 거부하고 `bind(tools=[…])` 로 그대로 넘기면 통과. 실제 Responses API 호출에서 `url_citation`(title·url·content) 확인. 검색 비용은 LangChain 메타데이터에 없어 1단계에서 읽는 경로를 정합니다.
```

### 댓글 2d79d557-79fe-4691-9004-b8d61abf8973

```json
{
  "id": "2d79d557-79fe-4691-9004-b8d61abf8973",
  "attachments": [],
  "createdAt": "2026-10-09T18:22:23.778Z",
  "updatedAt": "2026-10-09T18:22:23.750Z",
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
설계를 바꿨습니다. spec: docs `docs/app-1050/web-search` @ `be3f05e`

- 웹 검색은 회의 확인을 대신하지 않고 최소로 씁니다(사용자 결정). 웹을 여는 경우는 둘뿐이고 코드가 문을 지킵니다
  - 사용자가 웹 검색을 직접 요구한 질문
  - 이번 턴 탐색 보고가 `missing`을 남기고 `exhausted`였을 때(CRAG의 Incorrect). 검색어는 그 하위 질문에서 만듭니다
- 탐색 보고의 `certainty`·`missing`·`exhausted`가 CRAG의 검색 평가기 자리라 평가 모델을 따로 두지 않습니다. `partial`은 웹으로 넘기지 않습니다
- 턴당 검색 하나·결과 다섯으로 줄였습니다(처음 안 둘·열)
```

### 댓글 39a4a93e-b202-471a-a240-92d0848d12cf

```json
{
  "id": "39a4a93e-b202-471a-a240-92d0848d12cf",
  "attachments": [],
  "createdAt": "2026-10-09T18:17:23.258Z",
  "updatedAt": "2026-10-09T18:17:22.306Z",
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
설계를 확정했습니다. spec: docs `docs/app-1050/web-search` @ `6baf87f` — `projects/PRO-56-인앱-에이전트-도구와-컨텍스트/spec/APP-1050/spec.md`

**결정**
- 오케스트레이터가 직접 부르는 우리 함수 도구 `web.search`로 붙입니다. 도구 안에서 작은 모델 + OpenRouter `openrouter:web_search`를 부릅니다. 서버 도구를 오케스트레이터에 그대로 붙이면 검색 앞 문장이 답 본문으로 흐르고, 단계 카드·턴당 상한이 없고, 검색어를 검사할 수 없음을 스트리밍으로 확인했습니다
- 엔진은 Parallel(fast)로 시작합니다. 소표본(8문항)에서 Exa(auto)와 정답은 같고 비용은 약 1/4이었습니다. 새 셋(웹이 필요한 질문 약 20개)으로 확정합니다
- 턴당 검색 둘·결과 합계 열(정책 값). 켜고 끄는 스위치는 두지 않습니다(기존 스위치도 차례로 걷는 중). 되돌리는 단위는 ai 이미지입니다
- 검색어는 보내기 전에 코드가 검사합니다(내부 번호, 범위 회의 참여자 이름, 길이 상한). 1차 책임은 지시문입니다
- 화면 문장(검색 앞 진행 줄, 단계 카드, 막힘·상한·실패, 답에서 회의 사실과 웹 사실 구분, 링크)을 spec 표로 정했습니다. server·web 계약 변경은 없습니다(링크는 기존 마크다운 렌더)

**제외**
- 웹 출처 카드·칩 화면(APP-607과 겹침 확인 후 후속), 페이지 전문 읽기, 워크스페이스별 켜고 끄기, 탐색 agent의 웹 사용

**열린 질문**
- 도구 안 모델 선택, 결과에 요약 단락을 더할지, 새 셋 구성 — 구현 측정에서 정합니다
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1050",
  "uuid": "0ba77502-e5e1-435a-97be-8241ea1b5dba",
  "title": "채팅 agent의 웹 검색 도구 — OpenRouter 웹 검색 · 엔진 비교와 확정",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1050/채팅-agent의-웹-검색-도구-openrouter-웹-검색-엔진-비교와-확정",
  "gitBranchName": "feature/app-1050-채팅-agent의-웹-검색-도구-openrouter-웹-검색-엔진",
  "createdAt": "2026-10-09T18:04:38.682Z",
  "updatedAt": "2026-10-12T01:03:48.489Z",
  "archivedAt": null,
  "completedAt": "2026-10-12T00:28:51.868Z",
  "startedAt": "2026-10-09T23:22:56.287Z",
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
      "id": "2c9ea2b6-30ae-43d1-9061-6b504c4feff7",
      "title": "[PRO-56] 인앱 에이전트 도구와 컨텍스트",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/261"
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
      "startedAt": "2026-10-09T18:04:38.682Z",
      "endedAt": "2026-10-09T23:22:56.304Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-09T23:22:56.304Z",
      "endedAt": "2026-10-12T00:28:51.910Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-12T00:28:51.910Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "project": "[PRO-56] 인앱 에이전트 도구와 컨텍스트",
  "projectId": "63a78939-3f66-4ad6-a11f-084c240ba211",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [
      {
        "id": "APP-928",
        "title": "채팅 agent의 상태별 컨텍스트와 지시문 층"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-607",
        "title": "AI lane 고도화의 화면 반영 — 분석·검토 · 진행 · 내부·외부 근거"
      },
      {
        "id": "APP-605",
        "title": "에이전트 채팅 lane 고도화 — 탐색 구조 · 한국어 검색 · 웹과 Guardrail"
      }
    ],
    "duplicateOf": null
  }
}
```
