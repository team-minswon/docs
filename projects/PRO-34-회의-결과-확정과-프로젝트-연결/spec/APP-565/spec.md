# APP-565 — 승인 지식 후속 — 다단계 읽기 Graph Retriever와 프로젝트 간 연결·정제 제안

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-565/승인-지식-후속-다단계-읽기-graph-retriever와-프로젝트-간-연결정제-제안)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

<issue id="995b79c1-f069-47e6-8bd2-d297ca8a5b16" href="https://linear.app/minswon/issue/APP-461/프로젝트-명제-연결개념-요약과-agent-맥락-조회">APP-461</issue>은 승인 항목 목록과 항목 하나의 직접 관계·근거를 읽는 도구, 프로젝트 비교와 개념 요약까지 연결했습니다. 승인 뒤의 지식을 더 쓰는 두 가지가 남았습니다. 하나는 "이 작업은 왜 생겼나요?"에 답하려고 작업 → 결정 → 배경 이슈 → 근거를 여러 단계 읽는 것이고, 지금은 모델이 상세 도구를 항목마다 되풀이 호출해야 하며 방문·깊이·예산 관리가 없습니다. 다른 하나는 프로젝트 사이의 후속·의존·관련 제안, 다음 프로젝트 제안, 검색·화면용 정제 산출물이고 아직 아무도 만들지 않습니다. 변경 대상은 heymoa-ai이고 서버 제공자 계약은 <issue id="4fdd276d-87b3-42bd-a49e-69195b0691a1" href="https://linear.app/minswon/issue/APP-563/승인-지식-일괄-확장-조회-frontier-항목-묶음의-직접-관계끝점-reader">APP-563</issue>입니다.

## 하는 것

다단계 읽기(Graph Retriever)

- [ ] 탐색 요청 값(scope·승인 판·시작 항목·방향·깊이·예산)과 결과 값(항목·원래 방향의 관계 집합·부분 결과 여부·종료 사유)을 application에 두고, frontier 항목 여러 개의 직접 관계와 양 끝점을 묶어 읽는 port를 정의합니다. SQL·Cypher·실행 코드를 모델 출력으로 받지 않습니다.
- [ ] 같은 승인 판에서 frontier를 순차 확장합니다. 항목 ID/revision을 방문 키, 관계 ID를 중복 제거 키로 쓰고 순환·합류 관계는 지우지 않습니다. 정상 빈 관계·완료·깊이 제한·예산 소진·실패·취소를 구분하고, 판이 바뀌면 부분 집합과 합치지 않고 충돌로 끝냅니다.
- [ ] 깊이·항목·관계·조회 횟수·본문·시간 예산을 정책 파일에서 주입합니다.
- [ ] <issue id="4fdd276d-87b3-42bd-a49e-69195b0691a1" href="https://linear.app/minswon/issue/APP-563/승인-지식-일괄-확장-조회-frontier-항목-묶음의-직접-관계끝점-reader">APP-563</issue>의 일괄 확장 계약이 checkpoint되면 HTTP 어댑터를 붙이고 기존 승인 목록 기반 시작 항목 선택, agent 도구, 근거 읽기, 문맥 예산을 연결합니다. 내부 단계 보고는 기존 observer로 잇고 공개 retrieval 이벤트는 AsyncAPI 소비자 검토 뒤에만 노출합니다.

프로젝트 간 연결·정제 제안

- [ ] 기존 단일 목적 실행(접수·소유권·보관·callback)에 목적을 더해 제안을 생성합니다. 새 실행 기계·worker·outbox는 만들지 않습니다.
- [ ] 입력은 사용자가 고르거나 권한이 검증된 각 프로젝트의 설명·승인본·기준 버전입니다. 프로젝트마다 판을 따로 고정하고, 읽는 중 어느 판이 바뀌거나 권한이 거절되면 완전한 성공으로 반환하지 않습니다.
- [ ] 기존 프로젝트 사이의 후속·의존·관련 제안은 실제 프로젝트 ID와 승인 근거를 참조하고, 다음 프로젝트 제안(제목·목적·범위)은 미승인 제안 식별자만 씁니다. 관계마다 이유·조건·근거 ID를 남깁니다.
- [ ] 그래프 정제(검색용 단문·개념 표현·중복 후보·클러스터·관계 후보)는 원본 출처에 연결하고 승인항목 식별자를 대체하지 않으며 근거 없이 후보를 합치지 않습니다.

## 안 하는 것

* 서버의 일괄 읽기 구현과 제안 저장·조회·승인·프로젝트 생성은 <issue id="4fdd276d-87b3-42bd-a49e-69195b0691a1" href="https://linear.app/minswon/issue/APP-563/승인-지식-일괄-확장-조회-frontier-항목-묶음의-직접-관계끝점-reader">APP-563</issue>과 승인 API가 맡습니다. AI는 자동 연결·자동 생성을 하지 않습니다.
* 임시 SQL·LLM 생성 query, 새 벡터 저장소·그래프 DB, 사용자가 고르지 않은 프로젝트의 자동 탐색은 없습니다.
* 회의 제목·요약·정리 영역은 회의 분석 쪽 후속이며 화면(<issue id="76c576d3-e0c7-4a6b-ad62-81865c1c4334" href="https://linear.app/minswon/issue/APP-464/명제-기반-analysis-회의-평가관계-검토확정-화면">APP-464</issue>)이 요구할 때 별도로 냅니다.
* 서버 제공자와 agent 연결 전에는 완료로 보고하지 않습니다.

## 완료 기준

- [ ] 합성 Reader로 작업 → 결정 → 이슈, 순환·합류, 페이지와 판 변경, 외부 scope·옛 revision·같은 ID 다른 본문, 제한 종료·취소 사례가 통과합니다.
- [ ] 실제 서버 export(<issue id="4fdd276d-87b3-42bd-a49e-69195b0691a1" href="https://linear.app/minswon/issue/APP-563/승인-지식-일괄-확장-조회-frontier-항목-묶음의-직접-관계끝점-reader">APP-563</issue>)를 어댑터 → 서비스로 읽어 같은 결과가 나오고 판 충돌은 CONFLICT입니다.
- [ ] agent가 "이 작업은 왜 생겼나요?" fixture에서 실제 관계로 복원한 경로와 근거를 돌려주고, 예산 소진 시 부분 결과와 읽지 못한 frontier가 남습니다.
- [ ] 두 프로젝트 합성 fixture에서 후속·의존·관련 제안이 실제 승인 항목을 가리키고, 다음 프로젝트 제안은 미승인 식별자로만 나오며, 한쪽 판이 바뀐 입력은 충돌로 끝납니다.
- [ ] 실제 PG + <issue id="4fdd276d-87b3-42bd-a49e-69195b0691a1" href="https://linear.app/minswon/issue/APP-563/승인-지식-일괄-확장-조회-frontier-항목-묶음의-직접-관계끝점-reader">APP-563</issue> export로 접수 → 생성 → callback 왕복이 통과합니다. 실모델 품질은 별도 eval입니다.

## 위험과 열린 질문

* 두 갈래가 한 PR로 리뷰하기 크면 `/moa:split`로 서브이슈를 팝니다. 지금 미리 나누지 않습니다.

---

* 선행: <issue id="4fdd276d-87b3-42bd-a49e-69195b0691a1" href="https://linear.app/minswon/issue/APP-563/%EC%8A%B9%EC%9D%B8-%EC%A7%80%EC%8B%9D-%EC%9D%BC%EA%B4%84-%ED%99%95%EC%9E%A5-%EC%A1%B0%ED%9A%8C-frontier-%ED%95%AD%EB%AA%A9-%EB%AC%B6%EC%9D%8C%EC%9D%98-%EC%A7%81%EC%A0%91-%EA%B4%80%EA%B3%84%EB%81%9D%EC%A0%90-reader">APP-563</issue>. 다단계 읽기의 값·port·서비스·정책과 합성 Reader 검증은 서버 없이 지금 시작합니다. HTTP 어댑터·agent 도구 연결과 프로젝트 간 제안 생성은 <issue id="4fdd276d-87b3-42bd-a49e-69195b0691a1" href="https://linear.app/minswon/issue/APP-563/승인-지식-후속-계약-일괄-확장-조회와-프로젝트-간-연결정제-제안-저장">APP-563</issue> 계약 checkpoint 뒤에 붙입니다
* 후속: 없음
* PRD: docs `projects/PRO-34-회의-결과-확정과-프로젝트-연결/prd.md`
* 근거: docs `projects/PRO-34-회의-결과-확정과-프로젝트-연결/spec/APP-461/spec.md`의 「Agentic RAG의 그래프 읽기」·「그래프 정제와 프로젝트 간 연결」 절, heymoa-ai `docs/issues/APP-461-project-analysis/plan.md`
```

### Linear 댓글 원문

#### 댓글 e00a5b62-b03f-4f2d-8e9b-3218bbc94b64

```json
{
  "id": "e00a5b62-b03f-4f2d-8e9b-3218bbc94b64",
  "attachments": [],
  "createdAt": "2026-09-09T21:31:32.525Z",
  "updatedAt": "2026-09-09T21:31:32.486Z",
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
pair 후속: 서버 APP-568 이 PRO 에 합쳐진 `ac6ae794` 와 ai pro-34 `6a6cf967` 이미지로 `pytest -m "pair and not eval"` 17 passed(2026-09-10). 채팅·분석·실시간 lane 이 새 서버 위에서 그대로 돕니다.

아직 안 된 것: pair 에 관계 확장 조회와 `requestedByUserId` 경로를 직접 지나는 케이스가 없어, 관계 조회 왕복은 다음 ai 이슈에서 pair 케이스로 더합니다. 서버의 반복 query 파라미터 정정(배열+explode)은 보내는 형식이 같아 ai 변경이 없습니다.
```

#### 댓글 4cdda502-95b1-47ea-b432-ce457b6048e1

```json
{
  "id": "4cdda502-95b1-47ea-b432-ce457b6048e1",
  "attachments": [],
  "createdAt": "2026-09-09T21:10:36.960Z",
  "updatedAt": "2026-09-09T21:10:36.869Z",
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
⑤ 완료

반영: heymoa-ai `pro-34/meeting-results-project-links` squash `6a6cf967` (1~3단계는 `93dbdac3`, #154). docs `docs/pro-34/specs` `1750ff8` (1~3단계 spec 반영은 main `3814ee9`, #72). 4~6단계 리뷰 기록은 닫힌 PR #156 과 `docs/issues/APP-565-graph-retriever/review.md`.

**된 것**
- 서버 어댑터·탐색 도구 `project_knowledge_graph`·관측(`heymoa.knowledge_graph.*`). APP-568 생성 계약(`openapi3-server.yml @ 4e8e35f`)과 응답 모양을 원문으로 대조했습니다(`tests/fixtures/knowledge_graph/relations-contract-example.json`). 커서가 없어 코어가 frontier 를 조각으로 읽고 잘리면 갈라 다시 읽되 읽기마다 조회 예산에 셉니다(Codex 6회차 P2 수용).
- 프롬프트 몫의 코드화(승인 항목 색인 사전 적재, 길이 절단, 보정 리트리버, 후처리, 근거 보정), 번호표 `OrdinalTable` 하나로 실시간·분석·채팅 통일(채팅은 대화 단위 checkpoint), 프롬프트 슬롯 조립기 `assemble`.
- 프로젝트 간 연결·다음 프로젝트 제안 목적 `CROSS_PROJECT_LINKS`(`ProjectInput.related`, `next-n` 코드 배정, 보관 형식 호환).
- 승인 지식 조회 주체를 사용자 id 로: `openapi3-ai.yml` 접수·승인 재개에 `requestedByUserId`, `KnowledgeReader.of_turn`. 서버 쪽은 APP-568 브랜치에 들어가 있습니다.
- 검증: 검사 넷·통합 포함 전체 3277 passed(최종 HEAD), eval 챗봇 11·분석 68·실시간 smoke·철회 60, 독립 tester 9건, Codex 7회차 P1·P2 없음.

**안 된 것**
- pair — 서버 `feat/app-568/knowledge-relations` 가 PRO 에 합쳐진 뒤 `heymoa-app:local` 을 빌드해 돌립니다.
- Langfuse 운영 프롬프트 재등록 — pro-34 → dev 병합·배포 때 `scripts.register_prompts`. 그 전에 올리면 운영 코드가 새 도구 인자 이름을 먼저 읽습니다. 지금은 직전 버전으로 되돌려 두었고 새 내용은 `latest` 라벨에 있습니다.
- 프로젝트 간 제안 callback 이름 대조와 AI OpenAPI 의 `CROSS_PROJECT_LINKS`·`inputs.related` — APP-569 뒤.

**설계와 달라진 것**
- 이어 읽기 cursor 없음(서버 계약), 분할 재조회는 어댑터가 아니라 코어, 항목 하나가 상한을 넘으면 부분 결과. 조회 주체 `requestedByUserId`. 번호표·슬롯 조립기 포함(③ 댓글). 전부 spec 「Agentic RAG의 그래프 읽기」·「그래프 정제와 프로젝트 간 연결」의 APP-565 4~6단계 구현 결과 문단에 있습니다.
```

#### 댓글 a15e4e82-f62e-434a-b276-6ab9fcaa81c4

```json
{
  "id": "a15e4e82-f62e-434a-b276-6ab9fcaa81c4",
  "attachments": [],
  "createdAt": "2026-09-09T17:59:41.242Z",
  "updatedAt": "2026-09-09T17:59:41.205Z",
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
4~6단계를 PR로 올렸습니다. https://github.com/team-minswon/heymoa-ai/pull/156 (base `pro-34/meeting-results-project-links`). **이 PR로 이슈를 닫지 않습니다** — 서버 계약 원문 대조와 pair 는 APP-563 checkpoint 뒤입니다.

- 4a·4b 가정 계약의 서버 어댑터와 탐색 도구, 4c~4j 프롬프트 몫의 코드화(색인 사전 적재·짧은 전사 통째·보정 리트리버·후처리·근거 보정), 4k 번호표(`OrdinalTable` 하나로 실시간·분석·채팅 통일, 채팅은 대화 단위로 checkpoint 에 남는 N·P·K·R·E 표), 4l 프롬프트 슬롯 조립기, 5 탐색 관측, 6 프로젝트 간 연결·다음 프로젝트 제안 목적
- 검사 넷·통합 전체 통과. eval(코드 프롬프트): 챗봇 11 passed, 분석 68 passed, 실시간 smoke·철회 60 통과. 독립 tester 9건, Codex 4회차 P1·P2 없음 합의(1회차 P2 셋·3회차 P2 하나 수정, 2회차 하나 반려 동의). 회차 기록 `docs/issues/APP-565-graph-retriever/review.md`
- 병합 뒤: Langfuse 운영 프롬프트를 코드 프롬프트로 재등록(도구 인자 이름과 슬롯이 바뀜). checkpoint 뒤: 어댑터·fixture 원문 대조, 제안 callback 이름 대조, AI 소유 OpenAPI 에 `CROSS_PROJECT_LINKS`·`inputs.related` 반영, pair

아티팩트(공유 전환 필요): https://claude.ai/code/artifact/44d39731-b178-46ad-a096-aa0e21c12bc4
```

#### 댓글 59b0609c-859d-40ff-b928-c138393a7e19

```json
{
  "id": "59b0609c-859d-40ff-b928-c138393a7e19",
  "attachments": [],
  "createdAt": "2026-09-09T17:03:07.067Z",
  "updatedAt": "2026-09-09T17:03:07.043Z",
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
## ③ 설계 변경 — 번호표·매퍼 모듈화와 프롬프트 슬롯 조립기를 이 이슈에 포함

**달라진 것.** plan 에 4k·4l 을 더했습니다(사용자 결정: "id 도 실시간처럼 번호표+매퍼로", "PromptTemplator 로 템플릿 슬롯화, 캐시에 지장 없게").

- 4k 번호표·매퍼. 실시간·회의 분석·프로젝트 분석·전사·원장 렌더에 따로 있던 `enumerate(…,1)`·`items[n-1]` 을 `application/identifiers/ordinals.py` 의 `OrdinalTable` 하나로 모았습니다. 채팅은 턴마다 `TurnReferences`(N 회의록·P 프로젝트·K 승인 항목·R 관계·E 근거)를 들고, 렌더가 번호를 매기며 도구 다섯이 번호를 받아 id·revision·approval_version 을 표에서 꺼냅니다. 모델 인자에서 TSID 와 approval_version·revision 이 사라집니다. 표 밖 번호는 서버에 묻지 않고 `UNKNOWN_*` 로 끝납니다. 도구 카드 target 은 표로 id 를 되돌려 web 칩이 그대로입니다
- 4l 프롬프트 슬롯 조립기. `llm/template.py` 의 `assemble` 이 `{{scope}}` 같은 슬롯에 근거 섹션을 끼웁니다. 첫 슬롯 앞까지가 Stable 이라 슬롯을 맨 뒤에 두면 캐시 접두사가 그대로입니다. 슬롯이 없는 프롬프트(Langfuse 운영본)는 근거가 지시 뒤에 순서대로 붙어 예전과 바이트 단위로 같고, 안 부른 섹션도 뒤에 붙어 잃지 않습니다. `chat/scoped` 끝에 슬롯 다섯을 적었고 분석·회의·프로젝트·provider 는 같은 조립기를 슬롯 없이 지납니다

**함께 고친 것.** `live/context` 의 REPLACE 규칙이 "후보 문장을 그대로 복사" 라서 후보에 주어가 없는 사례를 막고 있었습니다(공개 smoke `omitted_subject` 5회 중 3회 실패). "후보의 주어·대상은 두고 값만 바꾸되 후보에 주어가 없으면 WINDOW 에서 붙인다" 로 고쳐 진단 5회 전부 통과, 공개 smoke 2회·철회 60건 다수결 통과.

**받는 위험.** 도구 인자 이름이 바뀌므로(`note`·`project`·`item`·`start`) Langfuse 에 올라간 운영 프롬프트가 옛 이름을 적고 있으면 코드 프롬프트로 다시 등록해야 합니다. 챗봇 eval 은 코드 프롬프트로 다시 돌립니다.
```

#### 댓글 328d1e3a-21f6-4b6e-bdce-e48568bb6753

```json
{
  "id": "328d1e3a-21f6-4b6e-bdce-e48568bb6753",
  "attachments": [],
  "createdAt": "2026-09-09T15:17:54.280Z",
  "updatedAt": "2026-09-09T15:17:54.253Z",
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
## ③ 설계 변경 — 근거 사전 적재와 프롬프트 축소를 이 이슈에 포함

**달라진 것.** 채팅 lane 에서 "무엇을 실을지" 를 모델이 고르게 두던 자리를 코드로 옮깁니다. 사용자 결정은 "크기와 구조로 정해지는 것은 코드가 싣고, 뜻으로 정해지는 것만 모델이 고른다" 입니다. plan 에 4c~4g 를 더했습니다.

- 4c 선택 프로젝트의 승인 항목 색인을 리트리버가 턴마다 싣습니다 (노트 목록과 같은 자리)
- 4d 화면 단계 줄의 서술 문장 길이를 프롬프트 "40자" 대신 코드가 자릅니다
- 4e `chat/scoped` 를 모델만 정할 수 있는 것만 남기고 다시 씁니다. `@[제목](noteId:…)` 표기 문단은 web·server 어디도 안 보내는 죽은 규칙이라 지웁니다. 조회 의미(current=false·stale·페이지·depth)는 도구 docstring 으로
- 4f 분석 셋의 "목록 기호·제목 금지" 를 후처리로, 번호 규칙은 스키마·검증기가 이미 처리하므로 프롬프트에서 뺍니다
- 4g `live/context` 는 스키마가 생성 시점에 제약하는 줄(항목 수·번호 범위)만 뺍니다

**하지 않기로 확인한 것.** 깊이 1 이웃 사전 읽기는 상세 도구 응답이 직접 관계를 이미 실어 필요 없고, spec 의 agentic 결정은 그대로입니다. 항목 revision 이력 도구는 서버 내부 지식 조회에 이력 계약이 없어 이 이슈에서 못 만듭니다 — APP-563 에 요청으로 남깁니다. 검증기가 **거부** 하는 규칙(CLOSE 의 content 비움, RETRACTS, 한 후보 한 번, 번호·revision 은 입력 값)은 모델이 알아야 델타가 안 버려지므로 프롬프트에 남깁니다.

**받는 위험.** 프롬프트 변경의 효과는 eval 을 돌리기 전까지 판정 못 함입니다. 이 PR 에서는 eval 을 돌리지 않습니다.
```

#### 댓글 18d65a7a-e522-4778-9f69-5f0e15c5d578

```json
{
  "id": "18d65a7a-e522-4778-9f69-5f0e15c5d578",
  "attachments": [],
  "createdAt": "2026-09-09T14:40:34.038Z",
  "updatedAt": "2026-09-09T14:40:34.005Z",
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
## ③ 설계 변경 — 4·6단계를 APP-563 checkpoint 앞으로

**달라진 것.** plan 은 4단계(서버 어댑터·도구)와 6단계(프로젝트 간 제안)를 APP-563 계약 checkpoint 뒤로 잡았는데, 사용자 결정으로 **가정 계약으로 먼저 구현하고 원문 대조만 checkpoint 뒤로** 미룹니다. 4단계는 4a(어댑터·스키마)와 4b(도구·container·기본값 정리)로 나눕니다.

**이유.** APP-462 가 마무리 단계이고 APP-563 은 그 뒤라 계약 문서가 아직 없습니다. 코어가 이 이슈 1~3단계에서 가정한 서버 계약은 APP-563 댓글에 이미 적혀 있고, 어댑터는 이름을 번역만 하는 층이라 계약이 다르게 나와도 고칠 자리가 어댑터·스키마·fixture 로 한정됩니다.

**받는 위험.** fixture 가 서버 export 원문이 아니라 손으로 쓴 표본입니다. 계약 어휘가 틀린 것은 짝 검사에서만 드러났으므로, checkpoint 와 서버 이미지가 나오기 전까지 서버 계약 정합은 "무관" 이 아니라 **"판정 못 함"** 으로 둡니다. tester 는 PR 마다 그대로 돕니다.

**가정한 wire.** 경로는 기존 지식 조회 옆 `knowledge/relations` GET, 요청은 `itemIds`·`itemRevisions`·`direction`·`approvalVersion` 과 관계 페이지 인자, 응답은 상세 조회의 관계 페이지 봉투에 `endpoints` 를 더한 모양입니다. APP-563 이 다르게 정하면 어댑터가 맞춥니다.
```

#### 댓글 cd6ff293-aaed-4780-b56c-c48c327619ca

```json
{
  "id": "cd6ff293-aaed-4780-b56c-c48c327619ca",
  "attachments": [],
  "createdAt": "2026-09-09T12:01:11.437Z",
  "updatedAt": "2026-09-09T12:01:11.398Z",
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
PR: https://github.com/team-minswon/heymoa-ai/pull/154 → `pro-34/meeting-results-project-links` squash `93dbdac3`. spec 반영: https://github.com/team-minswon/docs/pull/72 → main `3814ee9`.

**된 것** (plan 1~3단계)
- 한 승인 버전 안에서 frontier를 순차 확장하는 `GraphRetriever`와 탐색 값·port. 방문 키 항목 ID/revision, 중복 제거 키 관계 ID, 순환·합류 관계 보존. 합성 Reader 27사례 + 값 불변식 16 + domain 규칙 2로 검증(`tests/unit/application/knowledge_graph/`).
- 예산(깊이·항목·관계·조회·페이지·본문·시간)은 `knowledge-graph.yml`. 어느 상한에 잘렸는지가 종료 사유로, 조회 횟수·도달 깊이가 결과에 남습니다. 요청 깊이가 상한을 넘으면 거절 대신 상한까지 읽습니다.
- 검사 넷·의존 계약 8·단위 2679·통합 428 통과. 독립 tester 8건. Codex 전체 범위 리뷰 3회차 P1·P2 0건.

**안 된 것**
- 4단계 서버 어댑터·agent 도구·근거 읽기·문맥 예산, 5단계 관측, 6단계 프로젝트 간 연결·정제 제안. APP-563 계약 checkpoint 뒤 같은 이슈의 후속 PR입니다. 이슈는 In Progress로 둡니다.
- 실제 서버 export 소비 검증, 짝 검사, 실모델 eval은 위와 함께.

**설계와 달라진 것**
- 종료 사유를 예산 소진 하나가 아니라 상한별로 가름. 실패·취소·버전 충돌은 사유가 아니라 오류. 요청 깊이 초과는 거절이 아니라 상한까지 읽기(사용자 편의 우선). 확장 응답의 끝점은 관계의 양 끝만. 전부 spec 「Agentic RAG의 그래프 읽기」 APP-565 구현 결과 문단에 있고, 코어가 가정한 서버 계약은 APP-563에 댓글로 남겼습니다.
```

#### 댓글 412e5ac0-4736-4952-a736-efde73f67e83

```json
{
  "id": "412e5ac0-4736-4952-a736-efde73f67e83",
  "attachments": [],
  "createdAt": "2026-09-09T10:56:59.581Z",
  "updatedAt": "2026-09-09T10:56:59.543Z",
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
1~3단계(값·port·서비스·정책·합성 Reader 검증)를 PR로 올렸습니다. https://github.com/team-minswon/heymoa-ai/pull/154 (base `pro-34/meeting-results-project-links`)

- 한 승인 버전 안에서 frontier를 순차 확장하는 `GraphRetriever`. 방문 키 항목 ID/revision, 중복 제거 키 관계 ID. 상한(깊이·항목·관계·조회·시간)은 `knowledge-graph.yml`이 갖고, 어느 상한에 잘렸는지가 종료 사유로 결과에 남습니다.
- 승인 버전 변경은 `CONFLICT`, 같은 키 다른 본문은 `INVALID_RESPONSE`, 취소는 그대로 올리고 부분 결과를 만들지 않습니다.
- 검사 넷·의존 계약·단위 2679·통합 428 통과. 독립 tester 8건, Codex 전체 범위 리뷰 2회차 P1·P2 0건.

이 PR로 이슈를 닫지 않습니다. 서버 어댑터·agent 도구·관측(4·5단계)과 프로젝트 간 연결·정제 제안(6단계)은 APP-563 계약 checkpoint 뒤 같은 이슈의 후속 PR입니다. 아티팩트: https://claude.ai/code/artifact/44d39731-b178-46ad-a096-aa0e21c12bc4 (공유 전환 필요)
```

#### 댓글 10041ce3-bc42-478f-af16-f1fc72105b2c

```json
{
  "id": "10041ce3-bc42-478f-af16-f1fc72105b2c",
  "attachments": [],
  "createdAt": "2026-09-09T09:42:27.808Z",
  "updatedAt": "2026-09-09T09:42:27.754Z",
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
① 착수

- 브랜치 `feat/app-565/graph-retriever` ← `pro-34/meeting-results-project-links`(018ed8a1). plan: heymoa-ai `docs/issues/APP-565-graph-retriever/plan.md` (ce249e33)
- spec은 새로 쓰지 않고 APP-461 spec(docs main `28c3604`)의 「Agentic RAG의 그래프 읽기」·「그래프 정제와 프로젝트 간 연결」 절을 근거로 씁니다
- 순서: 1 탐색 값·port·예산 정책 → 2 frontier 확장 서비스(합성 Reader) → 3 정책 등록·tester. 여기까지 서버 없이 진행
- 4 서버 어댑터·도구, 5 관측, 6 프로젝트 간 제안 생성은 APP-563 계약 checkpoint 뒤. APP-462가 병목이 아니라 병렬로 갑니다(사용자 결정)
- 먼저 볼 것: 기존 `ProjectKnowledge` port·도구·관측이 그대로 남는지, 새 값의 불변식이 만들 때 검사되는지
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-565",
  "uuid": "36891ff2-c39a-41c0-b23c-15e9d0251262",
  "title": "승인 지식 후속 — 다단계 읽기 Graph Retriever와 프로젝트 간 연결·정제 제안",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-565/승인-지식-후속-다단계-읽기-graph-retriever와-프로젝트-간-연결정제-제안",
  "gitBranchName": "feature/app-565-승인-지식-후속-다단계-읽기-graph-retriever와-프로젝트",
  "createdAt": "2026-09-09T09:07:14.297Z",
  "updatedAt": "2026-10-16T19:15:17.320Z",
  "archivedAt": null,
  "completedAt": "2026-09-09T21:10:08.095Z",
  "startedAt": "2026-09-09T09:42:13.752Z",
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
      "id": "d32982e1-5f20-4c2a-92dd-726daffe907c",
      "title": "[APP-565] openapi3-ai 계약 — 채팅 접수·승인 재개에 requestedByUserId 추가",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/75"
    },
    {
      "id": "49705c96-c382-4393-8f04-6f495a9e86c6",
      "title": "[APP-565] 승인 지식 도구·번호표·슬롯 조립기·관측과 프로젝트 간 연결 제안 (4~6단계)",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/156"
    },
    {
      "id": "146bd8a2-6ec3-449d-9840-e135f3ad313a",
      "title": "아티팩트 artifact.html (squash 93dbdac3)",
      "subtitle": "",
      "url": "https://github.com/team-minswon/heymoa-ai/blob/93dbdac3/docs/issues/APP-565-graph-retriever/artifact.html"
    },
    {
      "id": "95bab8e5-9256-4758-af05-a412b9db5f2c",
      "title": "리뷰 회차 기록 review.md",
      "subtitle": "",
      "url": "https://github.com/team-minswon/heymoa-ai/blob/93dbdac3/docs/issues/APP-565-graph-retriever/review.md"
    },
    {
      "id": "90b659cd-8750-4666-ba66-7b58eb55e7cb",
      "title": "아티팩트 URL (공유 전환 필요)",
      "subtitle": "Try out Artifacts created by Claude users",
      "url": "https://claude.ai/code/artifact/44d39731-b178-46ad-a096-aa0e21c12bc4"
    },
    {
      "id": "0444250a-0f2e-4def-b36f-55d799480f26",
      "title": "[APP-565] Graph Retriever 1~3단계 spec 구현 결과 반영",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/72"
    },
    {
      "id": "971e830b-df33-45ea-83f0-5c22c41048ed",
      "title": "[APP-565] 승인 지식 다단계 읽기 Graph Retriever 코어와 예산 정책",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/154"
    },
    {
      "id": "aacbc49c-871b-4623-981b-0b5aea81a482",
      "title": "구현 계획 plan.md (feat/app-565/graph-retriever)",
      "subtitle": "",
      "url": "https://github.com/team-minswon/heymoa-ai/blob/feat/app-565/graph-retriever/docs/issues/APP-565-graph-retriever/plan.md"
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
      "startedAt": "2026-09-09T09:07:14.297Z",
      "endedAt": "2026-09-09T09:39:05.215Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-09-09T09:39:05.215Z",
      "endedAt": "2026-09-09T09:42:13.769Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-09-09T09:42:13.769Z",
      "endedAt": "2026-09-09T12:00:35.868Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-09-09T12:00:35.868Z",
      "endedAt": "2026-09-09T12:01:36.703Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-09-09T12:01:36.703Z",
      "endedAt": "2026-09-09T21:10:08.123Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-09-09T21:10:08.123Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "project": "[PRO-34] 회의 결과 확정과 프로젝트 연결",
  "projectId": "0b1f2bfb-dc90-44c3-bdd9-158251cae8c2",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "08dcd848-26c0-4f17-8c0d-863746397bfc",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-462",
        "title": "analysis 회의 단위 확정과 지식 그래프·agent 조회 반영"
      },
      {
        "id": "APP-563",
        "title": "회의 뒤 분석 흐름의 서버 계기와 이력 — 화자 분리 완료 요청 · 담당·기한 구조화 · 검토에서 고르는 확정 · 구형 분석 생성 제거"
      },
      {
        "id": "APP-464",
        "title": "회의 뒤 검토 화면 — 요약 · 그래프 · 섹션별 항목 관리 · 수정 기록 · 전체 할 일"
      },
      {
        "id": "APP-461",
        "title": "프로젝트 명제 연결·개념 요약과 agent 맥락 조회"
      },
      {
        "id": "APP-1160",
        "title": "챗봇 조회 경로 개선 — 관계 기반 탐색·순차 실행·캐시·완료 검증"
      },
      {
        "id": "APP-604",
        "title": "회의 뒤 최종 요약 재구성 — 제목감 헤드라인 · 회의록 정리 · 안건 요약 간소화 · 회의 안 안건 연결 · 화자 분리 뒤 충돌 판정 · 병렬 구조"
      },
      {
        "id": "APP-605",
        "title": "에이전트 채팅 lane 고도화 — 탐색 구조 · 한국어 검색 · 웹과 Guardrail"
      },
      {
        "id": "APP-601",
        "title": "회의 관계 단일 어휘와 회의 뒤 다듬기"
      },
      {
        "id": "APP-577",
        "title": "회의 명제 클러스터와 명제 기반 요약 영역"
      },
      {
        "id": "APP-568",
        "title": "승인 지식 관계 확장 조회 API — frontier 묶음의 홉 제한 관계·끝점 · 승인 판 CAS"
      }
    ],
    "duplicateOf": null
  }
}
```
