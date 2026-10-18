# 승인 관계의 홉 제한 확장 조회

> AI 가 항목 묶음 하나에서 정해진 홉만큼 이어진 승인 관계와 그 끝점을 요청 한 번에 읽고, 그 사이 승인 판이 바뀌면 부분 결과 없이 거절받는다. 기존 목록·상세 조회도 프로젝트 전체를 읽지 않게 된다.

- 이슈: [APP-568](https://linear.app/minswon/issue/APP-568) — 부모 [APP-563](https://linear.app/minswon/issue/APP-563)
- 프로젝트: [PRO-34 회의 결과 확정과 프로젝트 연결](../../prd.md)
- 영향받는 서비스: heymoa-server · heymoa-ai (소비자)
- 계약 변경: `contracts/specs/openapi3-server.yml` 에 internal GET 하나 추가. 기존 목록·상세의 응답 모양은 그대로. server 가 ai 로 보내는 두 요청에 필드 하나 추가(`contracts/specs/openapi3-ai.yml`, 원본은 heymoa-ai)
- 근거 계약·ADR: [APP-461 spec](../APP-461/spec.md) 「Agentic RAG의 그래프 읽기」 (AI 포트의 가정) · [APP-462 spec](../APP-462/spec.md) (지금의 조회 계약) · [APP-570 spec](../APP-570/spec.md) (관계 끝점 열과 인덱스)
- 읽은 문서: docs `origin/docs/pro-34/specs @ a2a839a`, server `pro-34/회의-결과-확정과-프로젝트-연결 @ f6e12d80`, Linear APP-568 본문과 APP-563 댓글 셋, `/moa:decide spec APP-568` 세션의 결정

## 문제

지금 승인 지식을 읽는 내부 조회는 셋이다. 목록(`/knowledge/items`), 항목 하나의 상세(`/knowledge/items/{itemId}`), 개념 요약. AI 의 Graph Retriever 는 "이 작업이 왜 생겼나"에 답하려고 작업 → 결정 → 배경 이슈로 여러 단계를 거슬러 읽는데, 그 경로가 지금 계약에는 없다.

`ListProjectKnowledgeService` 와 `GetProjectKnowledgeService` 는 둘 다 `ReadProjectKnowledgeHandler` 로 **프로젝트의 항목·관계·근거를 전부 읽은 뒤** `knowledgePage` 로 Kotlin 에서 앞쪽을 잘라 낸다. 그래서 단계 하나를 넓히려면 frontier 항목 수만큼 상세를 부르고, 그때마다 프로젝트 전체가 메모리에 올라온다. APP-461 spec 도 이 구조를 두고 "노드별 반복 호출을 제품 그래프 탐색 구현으로 사용하지 않는다"고 적었다.

APP-570 이 관계 끝점을 열로 풀고 `(project_id, source_item_id)`·`(project_id, target_item_id)` 인덱스를 만들어 두었다. DB 에서 끝점 조건을 걸 준비는 끝났고 쓰는 곳이 없다.

## 설계

### 관계를 컬렉션으로 연다

```
GET /internal/v1/projects/{projectId}/knowledge/relations
```

기존 조회와 같은 층의 형제다. 확장·탐색 같은 동사를 경로에 넣지 않는다. 읽는 방식은 "이 프로젝트의 승인 관계를 항목·방향·홉으로 걸러 본다"이고, `hops=1` 이면 그 항목들의 직접 관계라서 특수한 API 가 아니라 필터가 하나 늘어난 모양이다.

| 파라미터 | 값 | 비고 |
|---|---|---|
| `workspaceId`·`requestedBy` | TSID | 형제 조회와 같다 |
| `approvalVersion` | 필수 | 형제 조회는 선택이지만 여기서는 판 고정이 계약이라 필수 |
| `itemId` | 반복 | frontier. revision 을 받지 않는다 |
| `direction` | `OUTGOING`·`INCOMING`·`BOTH` | 기본 `BOTH` |
| `kind` | 반복, 선택 | 열린 문자열. 서버는 의미를 해석하지 않는다 |
| `hops` | 필수 | 1 이상, 설정 상한 이하 |
| `limit` | 필수 | 1 이상, 형제 조회와 같은 상한 이하 |
| `currentOnly` | 기본 참 | 형제 목록과 같은 규칙 |

응답은 읽은 `approvalVersion`, 관계 목록(각 관계에 몇 번째 홉인지), 끝점 항목 목록, 잘림 여부와 멈춘 홉이다. 관계·항목의 필드는 기존 `ProjectKnowledgeRelationResponse`·`ProjectKnowledgeItemResponse` 와 같은 뜻을 쓰되 근거는 빠진다.

### AI 요청에 사용자 ID 를 실어 보낸다

이 조회와 형제 조회는 `requestedBy` 를 `WorkspaceAccessHandler.requireMember` 하나에만 쓴다. 묻는 사람이 그 워크스페이스 멤버인가를 보는 것이고 개인화나 표시에는 쓰지 않는다.

그런데 server 가 ai 로 나갈 때 싣는 `requestedBy`(`AgentChatMessageApiRequest`·`ResumeApprovalApiRequest`)는 `UserNameHandler.requireName` 이 낸 **표시 이름**이다. TSID 가 아니다. ai 가 지식 조회를 부르면서 받은 값을 그대로 되싣으면 13자리 검증에서 400 이고, 통과하더라도 멤버 조회가 빈다. APP-462 가 낸 조회 계약은 처음부터 TSID 를 요구했고, 그것을 채울 값이 ai 쪽에 없다.

두 요청 DTO 에 `requestedByUserId`(TSID)를 더한다. 표시 이름은 ai 가 프롬프트에 쓰므로 `requestedBy` 를 그대로 두고 나란히 보낸다. 어휘는 이미 `ToolApproval.requestedByUserId` 가 쓰는 것과 같다. ai 는 지식 조회를 부를 때 이 값을 `requestedBy` 파라미터에 싣는다.

**이 조회의 설계가 아니라 이 조회를 부를 수 있게 하는 전제라서 여기 넣는다.** 별도 이슈로 내면 APP-568 이 병합된 뒤에도 ai 가 이 경로를 못 부르는 기간이 생긴다.

### frontier 에 revision 을 받지 않는다

항목 판은 `ApprovedKnowledgeItem.revise` 로만 바뀌고, 그 호출자는 `WriteApprovedKnowledgeItemHandler` 하나이며, 그 위의 승인 트랜잭션이 반드시 `Project.advanceApproval` 로 승인 판을 올린다. **승인 판이 같으면 모든 항목의 revision 도 같다.** 그래서 `approvalVersion` 하나가 판 전부를 고정하고, 요청이 revision 을 따로 실을 이유가 없다.

AI 는 응답의 관계 끝점과 항목에서 revision 을 그대로 받으므로 자기 방문 키(항목 ID·revision)를 만드는 데 지장이 없다.

### 근거를 싣지 않는다

이 조회는 무엇이 무엇과 이어졌는지만 돌려준다. 근거 본문도, 근거 ID 도 싣지 않는다. 서버는 저장한 연결을 꺼내 주는 자리이고 그 연결에 의미를 붙이는 것은 AI 다. 근거가 필요하면 기존 `/knowledge/items/{itemId}` 가 낸다. 대가는 AI 가 "출처 있는 항목만 쓴다"를 판정할 때 상세를 한 번 더 부르는 것이고, 그건 실제로 근거를 읽어야 할 때만 드는 비용이다.

### 홉은 홉마다 질의 하나로 돈다

재귀 CTE 를 쓰지 않는다. 조회 DAO 는 Querydsl `JPAQueryFactory` 인데 그것이 만드는 JPQL 에 CTE 문법이 없다. 재귀 CTE 를 타입 안전하게 쓰려면 `querydsl-sql` 을 더해 SQL 스키마용 Q 타입을 한 벌 더 갖게 되고, 홉 상한이 있는 이상 그 값이 나오지 않는다.

대신 홉마다 Querydsl 질의를 하나씩 돈다. 각 질의는 그 홉의 frontier 항목 ID 집합을 `IN` 으로 걸어 위 인덱스를 탄다. 방문한 항목은 다시 넓히지 않고, 이미 담은 관계 ID 는 다시 담지 않는다. 순환은 방문 집합으로 멈추고 관계 자체를 지우지 않는다. 끝점 항목의 본문은 마지막에 모인 항목 ID 로 한 번 읽는다.

홉 수와 결과 상한의 실제 값은 설정으로 둔다. 값은 여기 적지 않고 `application.yml` 의 접두어와 그것을 읽는 Properties 클래스가 정본이다. 형태는 `transcript-analysis.snapshot` 을 읽는 `TranscriptAnalysisSnapshotProperties` 와 같다.

### 잘리면 거기서 끝난다

상한을 넘으면 첫 `limit` 개와 잘림 표시, 멈춘 홉을 준다. **이어 읽기 커서를 두지 않는다.** 홉이 여러 단계면 커서가 "몇 번째 홉이었고 그 홉의 frontier 가 무엇이었고 어디까지 읽었나"를 전부 담아야 하고 서버가 그것을 다시 믿어도 되는지 검증해야 한다. 상한을 두기로 한 이상 잘림은 이어 받을 페이지가 아니라 요청이 과했다는 신호이고, AI 가 frontier 를 줄이거나 홉을 낮춰 다시 부른다.

이것이 AI 코어의 가정과 다른 유일한 지점이다. APP-461 spec 은 "한 frontier 의 페이지를 읽을 때 방향·scope·승인 판을 고정한다"며 페이지 커서를 전제했다. APP-563 댓글이 "다르게 정하면 AI 어댑터가 맞추고 코어는 바뀌지 않는다"고 적었으므로 어댑터 쪽에 이 차이를 전달한다. 나머지 가정(응답의 승인 판, 판이 다르면 충돌, 끝점만 항목으로, scope 밖은 오류)은 그대로 지킨다.

### 전부 거절하는 자리

권한 밖 프로젝트, scope 밖 항목, 없는 항목이 frontier 에 섞이면 부분 성공이 아니라 전체 거절이다. 부분 성공으로 섞이면 AI 가 "관계 없음"으로 잘못 답한다. 판정 순서가 계약이다. **판 → 존재 → 형식** 순으로 본다.

| 무엇이 어긋났나 | 상태·코드 | 던지는 것 |
|---|---|---|
| 요청 `approvalVersion` ≠ 지금 판 | 409 `PROJECT_KNOWLEDGE_CONFLICT` | `ProjectKnowledgeConflictException` |
| 판은 같은데 frontier 항목이 이 프로젝트에 없음 | 404 `NOT_FOUND` | `ProjectKnowledgeItemNotFoundException` |
| 요청 자체가 잘못됨 | 400 `BAD_REQUEST` | 요청 DTO 의 Bean Validation |

판이 먼저다. 판이 흘러갔으면 항목이 사라진 것도 그 결과라서, 없어진 항목을 404 로 답하면 소비자가 목록부터 다시 읽어야 할 자리에서 항목만 다시 고르게 된다.

**scope 밖과 존재하지 않음을 가르지 않는다.** 둘 다 404 다. 다른 프로젝트에 그 항목이 있다는 사실을 흘리지 않고, 소비자의 다음 행동(목록에서 다시 고르기)도 같다. 기존 상세 조회가 같은 예외로 같은 답을 낸다.

400 에 새 오류 코드를 만들지 않는다. frontier 가 비었거나 중복이거나, `hops`·`limit` 이 없거나, TSID 가 아닌 값이면 요청 DTO 의 Bean Validation 이 막는다. 설정 상한을 넘는 경우만 조회가 직접 본다 — 상한은 `application.yml` 이 정본이라 요청 DTO 의 컴파일 상수 제약으로 읽을 수 없다. 나가는 응답은 양쪽 다 `AppErrorType.BAD_REQUEST` 로 같다. 소비자가 "인자를 고쳐라"와 "서버 계약이 깨졌다"를 가르는 데는 상태와 이 코드로 충분하고, 코드를 하나 더 만들면 같은 행동에 이름만 하나 늘어난다.

**인자 판정은 판보다 먼저다.** 위 표의 순서는 판과 존재 사이의 순서다. 형식과 설정 상한은 둘 다 "인자가 틀렸다"이고 Bean Validation 이 조회에 들어오기도 전에 도는 이상, 설정 상한만 판 뒤로 미루면 같은 종류의 실패가 어느 인자냐에 따라 400 이거나 409 가 된다.

### 기존 두 조회의 메모리 페이징을 걷는다

목록은 항목 ID 커서와 `limit` 을 DB 에 걸고, 상세는 그 항목의 관계·근거를 DB 에서 잘라 온다. `ReadProjectKnowledgeHandler` 로 프로젝트 전체를 읽는 경로는 조회에서 사라지고, 승인·비교 요청처럼 실제로 전체가 필요한 자리에만 남는다. 응답 모양과 커서의 뜻(같은 승인 판 안에서만 유효)은 그대로다. `knowledgePage` 는 쓰는 곳이 없어져 지운다.

**모르는 커서는 400 을 유지한다.** 부등호 조건만 걸면 그 조회가 보는 집합 밖의 커서가 조용히 첫 페이지를 낸다. 커서가 집합 안에 있는지를 먼저 본 뒤에 자른다.

**상세의 근거 합집합은 ID 를 먼저 모은다.** 그 항목의 근거와 그 항목에 닿은 모든 관계의 근거를 합치는 조건을 근거 표의 `WHERE` 에 서브쿼리로 걸면, 플래너가 그것을 필터로 밀어 프로젝트의 근거를 ID 순으로 전부 훑는다. 만 개 규모 실측에서 근거 2만 행을 지나 세 건을 골랐다. 조인 표 둘을 각각 인덱스로 읽어 ID 집합을 만든 뒤 그 집합으로 한 페이지를 읽으면 전체 훑기가 사라진다. 커서가 집합 밖인지도 그 ID 로 보므로 확인 질의가 따로 필요 없다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 네이티브 재귀 CTE 한 번 | 왕복은 줄지만 홉 상한이 3~5면 이점이 작다. 조회 DAO 는 Querydsl 이라는 레포 규칙 밖으로 나가고, 실행 계획을 홉별로 읽기 어려워진다 |
| `querydsl-sql` 도입 | Querydsl 로 CTE 를 쓰는 유일한 길이지만 SQL 용 Q 타입과 JPA 용 Q 타입 두 벌, query factory 두 개를 이 기능 하나 때문에 떠안는다 |
| 홉 없이 1홉 확장만 (원래 이슈안) | AI 가 단계마다 왕복한다. 홉을 서버가 도는 편이 왕복이 줄고, `hops=1` 로 부르면 이 안과 같아진다 |
| frontier 에 revision 을 받고 옛 판을 거절 | 승인 판이 이미 모든 항목 판을 고정하므로 중복이다. 두 값이 어긋날 자리를 만들 뿐이다 |
| 근거 ID 를 함께 싣기 | AI 가 왕복 한 번을 아끼지만, 서버가 "이 연결의 출처는 이것"이라는 판단까지 미리 붙여 주는 모양이 된다. 연결의 의미는 AI 소유다 |
| 잘림에 커서를 주기 | 홉·frontier·읽은 위치를 담은 상태를 서버가 다시 검증해야 한다. 상한이 있는 조회에서 이어 읽기는 상한을 우회하는 길이기도 하다 |
| `turnId` 로 서버가 사용자를 되찾기 | 새 필드가 없고 ai 가 남의 ID 를 실을 수도 없다. 대신 지식 조회가 채팅 턴을 알게 되고, 채팅 밖에서 부르는 소비자는 턴이 없다 |
| 내부 조회에서 멤버 확인을 빼기 | 접수 때 이미 사용자 권한으로 걸렀다는 이유인데, 그러면 내부 토큰 하나가 워크스페이스 경계의 전부가 된다 |
| 판 이력까지 이 조회로 | 과거 판을 파고드는 탐색과 의미적 연결을 파고드는 탐색은 다른 질문이다. 이력은 `approved_knowledge_item_revisions` 를 읽는 다른 조회다 |
| 목록·상세는 그대로 두기 | 같은 표에 DB 페이징과 메모리 페이징이 공존한다. 인덱스가 이미 있어 지금 걷는 비용이 가장 싸다 |

## 범위 밖

- 항목 하나의 판 이력 조회(`/knowledge/items/{itemId}/revisions`). AI 가 실제로 필요해질 때 별도로 낸다. APP-563 댓글의 요청이 여기 해당한다
- 탐색의 방향·깊이·예산을 무엇으로 정할지. AI([APP-565](https://linear.app/minswon/issue/APP-565))가 정하고 서버는 받은 값을 지킨다
- 프로젝트 간 연결·다음 프로젝트·정제 제안의 저장과 조회. 형제 [APP-569](https://linear.app/minswon/issue/APP-569)
- 새 그래프 DB·벡터 색인·탐색용 별도 연결 풀. 과거 승인 판으로 계속 읽는 snapshot 보관
- 스키마 변경. APP-570 이 만든 표와 인덱스를 그대로 쓴다

## 실패와 되돌리기

**감지.** `./gradlew spotlessCheck build` 가 컴파일·테스트를 본다. 계약은 `./gradlew clean openapi3` 로 만들어 새 경로 하나만 늘었는지 확인하고 docs 미러를 같은 흐름에서 옮긴다. 실제 PG 에 항목·관계를 만 개 규모로 넣고 실행 계획을 읽어 홉마다 인덱스를 타는지 본다 — 프로젝트 전체 스캔이 보이면 실패다.

**못 되돌리는 지점이 없다.** 읽기만 하는 조회라 데이터가 바뀌지 않는다. 새 경로는 지우면 되고, 메모리 페이징 제거는 응답이 같으므로 되돌려도 소비자가 못 느낀다.

**받는 위험.** 홉마다 왕복이 하나씩 늘어난다. 상한을 낮게 잡지 않으면 한 요청의 지연이 홉 수에 비례해 늘고, 그 값은 설정이라 운영 중에 조일 수 있다. 이어 읽기를 없앴으므로 결과가 상한을 넘는 프로젝트에서 AI 가 frontier 를 좁히는 재시도를 하게 되는데, 그 재시도 횟수는 AI 예산이 관리한다.

**구현하며 드러난 제약 둘.** 하나는 프로젝트 전체를 읽는 경로의 근거 조회다. 행 ID 를 `IN` 으로 걸면 항목 수만큼 바인드 파라미터가 생겨 PostgreSQL 의 statement 당 상한에 걸린다. 그 자리는 프로젝트 조건으로 읽어야 한다. 다른 하나는 반복 query 파라미터다. `restdocs-api-spec` 의 parameter 타입에 배열이 없어 설명에 "반복한다"고 적는 것만으로는 생성 계약이 스칼라로 나가고, 계약으로 클라이언트를 만드는 쪽이 항목 묶음을 표현할 수 없다. 생성 계약이 배열과 반복 직렬화를 내는지 눈으로 확인한다.

## 열린 질문

- [ ] 없습니다. 오류 판정은 위 「전부 거절하는 자리」에서 AI 어댑터와 맞춰 확정했다

## 성공 기준

- [ ] 항목 셋을 frontier 로 `hops=2` 로 부르면 두 단계 관계와 그 끝점이 한 응답에 오고, `hops=1` 로 두 번 이어 부른 결과와 같다
- [ ] 요청 `approvalVersion` 이 지금 판과 다르면 409 이고 부분 결과가 없다
- [ ] 상한을 넘기면 잘림과 멈춘 홉이 오고 이어 읽기 표가 없다
- [ ] scope 밖 프로젝트나 권한 밖 항목이 섞이면 전체가 거절되고, 인자 → 판 → 존재 순으로 400·409·404 가 갈린다
- [ ] `/knowledge/items` 와 `/knowledge/items/{itemId}` 가 프로젝트 전체를 읽지 않는다. `knowledgePage` 가 코드에 없다
- [ ] 실제 PG 에서 항목·관계 만 개 규모에 frontier 20개·`hops=3` 요청이 홉마다 인덱스 조회로 끝나는 것을 실행 계획으로 확인한다
- [ ] 생성 계약에 새 경로 하나가 늘고 기존 경로의 응답 스키마가 그대로다
- [ ] ai 로 나가는 메시지·재개 요청이 `requestedByUserId` 를 싣고, 그 값으로 지식 조회를 부르면 멤버 확인을 통과한다
- [ ] 이어 읽기를 없앤 것이 AI 코어 가정과 다르다는 사실이 이 spec 에 적혀 있고 ai 어댑터 쪽에 전달됐다

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-568/승인-지식-관계-확장-조회-api-frontier-묶음의-홉-제한-관계끝점-승인-판-cas)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

<issue id="798eb565-974c-4939-9870-0371372281ad" href="https://linear.app/minswon/issue/APP-462/analysis-%ED%9A%8C%EC%9D%98-%EB%8B%A8%EC%9C%84-%ED%99%95%EC%A0%95%EA%B3%BC-%EC%A7%80%EC%8B%9D-%EA%B7%B8%EB%9E%98%ED%94%84agent-%EC%A1%B0%ED%9A%8C-%EB%B0%98%EC%98%81">APP-462</issue> 의 승인 지식 조회는 목록과 항목 하나의 상세(직접 관계·근거)뿐이고, 상세는 프로젝트 전체를 읽은 뒤 메모리에서 페이징합니다. AI 의 Graph Retriever(<issue id="36891ff2-c39a-41c0-b23c-15e9d0251262" href="https://linear.app/minswon/issue/APP-565/%EC%8A%B9%EC%9D%B8-%EC%A7%80%EC%8B%9D-%ED%9B%84%EC%86%8D-%EB%8B%A4%EB%8B%A8%EA%B3%84-%EC%9D%BD%EA%B8%B0-graph-retriever%EC%99%80-%ED%94%84%EB%A1%9C%EC%A0%9D%ED%8A%B8-%EA%B0%84-%EC%97%B0%EA%B2%B0%EC%A0%95%EC%A0%9C-%EC%A0%9C%EC%95%88">APP-565</issue>)는 frontier 항목 여러 개의 직접 관계와 양 끝점을 같은 승인 판에서 단계마다 읽어야 해서, 지금 계약으로는 단계마다 항목 수만큼 상세 조회를 반복하고 매번 프로젝트 전체를 읽습니다. 이 이슈가 끝나면 AI 가 frontier 묶음 하나를 요청 하나로 확장하되, 홉 수와 결과 상한을 요청에 실어 서버가 그 안에서만 돌고, 판이 바뀌면 부분 결과 없이 거절받습니다.

## 하는 것

- [ ] 관계를 기존 조회와 같은 층의 컬렉션으로 엽니다 — `GET /internal/v1/projects/{projectId}/knowledge/relations`. frontier 는 `itemId` 반복이고, 각 항목에서 **요청이 준 홉 수만큼** 이어진 관계와 그 양 끝점 항목(kind·내용·현재 여부)을 돌려줍니다. 홉 1 은 그 항목들의 직접 관계이고, 서버는 이미 방문한 항목을 다시 넓히지 않습니다.
- [ ] frontier 에 revision 을 받지 않습니다. 항목 판은 승인 트랜잭션 안에서만 바뀌고 그 트랜잭션이 반드시 승인 판을 올리므로, `approvalVersion` 하나가 모든 항목 판을 고정합니다.
- [ ] 근거는 이 조회에 싣지 않습니다. 무엇이 무엇과 이어졌는지만 돌려주고, 근거는 기존 항목 상세 조회가 냅니다. 연결에 의미를 붙이는 것은 AI 의 몫입니다.
- [ ] 방향(들어오는·나가는·양쪽)과 관계 kind 필터를 받습니다. kind 는 열린 문자열이고 서버는 의미를 해석하지 않습니다.
- [ ] 응답에 읽은 승인 판을 싣고 요청 판과 다르면 409 로 거절합니다. 홉 수와 항목 수·관계 수 상한을 받고 넘으면 잘림과 어느 홉에서 멈췄는지를 표시합니다. 두 상한 모두 필수이고 설정값(`application.yml`)을 넘는 요청은 거절합니다. **이어 읽기는 두지 않습니다** — 잘림은 이어 받을 페이지가 아니라 요청이 과했다는 신호이고, AI 가 frontier 를 줄이거나 홉을 낮춰 다시 부릅니다.
- [ ] 저장 조회는 항목 ID 목록과 관계 끝점 조건을 DB 에서 적용합니다. 프로젝트 전체를 읽어 메모리에서 거르지 않습니다. 권한 밖 끝점·scope 밖 프로젝트·없는 항목 frontier 는 부분 성공이 아니라 전체 거절입니다.
- [ ] 기존 목록·상세 조회(`/knowledge/items`, `/knowledge/items/{itemId}`)의 메모리 페이징도 함께 걷습니다. 지금은 프로젝트 전체를 읽어 Kotlin 에서 자릅니다. 인덱스는 이미 있어 스키마 작업이 없습니다.
- [ ] 끝점 항목은 돌려준 관계의 양 끝 전부이고 그 밖의 항목은 싣지 않습니다. 관계 없는 frontier 항목은 생략해도 됩니다(AI 값이 출처 없는 항목을 거절합니다).
- [ ] docs 서버 spec 과 `openapi3-server.yml` 미러에 반영하고 실제 PG + HTTP export 를 AI 에 전달합니다.

## 안 하는 것

* 무엇을 더 볼지 고르는 의미 판단은 AI(<issue id="36891ff2-c39a-41c0-b23c-15e9d0251262" href="https://linear.app/minswon/issue/APP-565/%EC%8A%B9%EC%9D%B8-%EC%A7%80%EC%8B%9D-%ED%9B%84%EC%86%8D-%EB%8B%A4%EB%8B%A8%EA%B3%84-%EC%9D%BD%EA%B8%B0-graph-retriever%EC%99%80-%ED%94%84%EB%A1%9C%EC%A0%9D%ED%8A%B8-%EA%B0%84-%EC%97%B0%EA%B2%B0%EC%A0%95%EC%A0%9C-%EC%A0%9C%EC%95%88">APP-565</issue>)가 맡습니다.
* 상한 없는 탐색을 하지 않습니다. 홉 수나 결과 상한이 빠졌거나 설정값을 넘는 요청은 실행하지 않고 거절합니다.
* 판 이력을 파고드는 탐색은 이 조회가 아닙니다. 이 API 는 의미적 연결(관계)만 봅니다. 항목 하나의 판 이력은 `approved_knowledge_item_revisions` 를 읽는 다른 조회(`/knowledge/items/{itemId}/revisions`)이고, AI 가 실제로 필요해질 때 별도로 냅니다.
* 프로젝트 간 연결·다음 프로젝트·정제 제안의 저장·조회는 형제 이슈가 맡습니다.
* 새 그래프 DB·벡터 색인·탐색용 별도 연결 풀, 과거 승인 판으로 계속 읽는 snapshot 보관은 만들지 않습니다.

## 완료 기준

- [ ] 항목 셋을 frontier 로 홉 2 로 넘기면 한 요청에 두 단계 관계와 끝점이 돌아오고, 홉 1 로 두 번 이어 부른 것과 결과가 같습니다. 판이 다르면 409 이고, 상한을 넘기면 잘림과 멈춘 홉이 표시되며 이어 읽기 표는 없습니다.
- [ ] 기존 목록·상세 조회가 프로젝트 전체를 읽지 않습니다.
- [ ] 실제 PG 에서 10,000 항목·관계 규모의 frontier 20개·홉 3 요청이 프로젝트 전체 읽기 없이 홉마다 인덱스 조회로 끝나는 것을 실행 계획으로 확인합니다.
- [ ] scope 밖 프로젝트나 권한 밖 끝점이 섞이면 전체가 거절됩니다.
- [ ] AI 코어가 가정한 계약(<issue id="4fdd276d-87b3-42bd-a49e-69195b0691a1" href="https://linear.app/minswon/issue/APP-563/%EC%8A%B9%EC%9D%B8-%EC%A7%80%EC%8B%9D-%ED%9B%84%EC%86%8D-%EA%B3%84%EC%95%BD-%EC%9D%BC%EA%B4%84-%ED%99%95%EC%9E%A5-%EC%A1%B0%ED%9A%8C%EC%99%80-%ED%94%84%EB%A1%9C%EC%A0%9D%ED%8A%B8-%EA%B0%84-%EC%97%B0%EA%B2%B0%EC%A0%95%EC%A0%9C-%EC%A0%9C%EC%95%88-%EC%A0%80%EC%9E%A5">APP-563</issue> 댓글 2026-09-09)과 다른 점이 spec 에 적혀 있고 ai 어댑터 쪽에 전달됩니다.

---

* 선행: <issue id="798eb565-974c-4939-9870-0371372281ad" href="https://linear.app/minswon/issue/APP-462/analysis-회의-단위-확정과-지식-그래프agent-조회-반영">APP-462</issue> (Done)
* 후속: 없음. 소비자는 <issue id="36891ff2-c39a-41c0-b23c-15e9d0251262" href="https://linear.app/minswon/issue/APP-565/승인-지식-후속-다단계-읽기-graph-retriever와-프로젝트-간-연결정제-제안">APP-565</issue> (heymoa-ai, 진행 중)
* PRD: docs `projects/PRO-34-회의-결과-확정과-프로젝트-연결/prd.md`
* 근거: docs <issue id="995b79c1-f069-47e6-8bd2-d297ca8a5b16" href="https://linear.app/minswon/issue/APP-461/프로젝트-명제-연결개념-요약과-agent-맥락-조회">APP-461</issue> spec 「Agentic RAG의 그래프 읽기」 · <issue id="4fdd276d-87b3-42bd-a49e-69195b0691a1" href="https://linear.app/minswon/issue/APP-563/승인-지식-후속-계약-일괄-확장-조회와-프로젝트-간-연결정제-제안-저장">APP-563</issue> 댓글의 AI 가정
* APP 브랜치 base: `pro-34/회의-결과-확정과-프로젝트-연결` (APP → PRO squash)
```

### Linear 댓글 원문

#### 댓글 b20dacf3-d311-4965-b6e9-042b311eb6c9

```json
{
  "id": "b20dacf3-d311-4965-b6e9-042b311eb6c9",
  "attachments": [],
  "createdAt": "2026-09-09T21:31:54.606Z",
  "updatedAt": "2026-09-09T21:31:54.575Z",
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
**⑤ 뒤 확인** — pair 결과가 나왔고 덮이지 않은 자리가 하나 남습니다.

서버 `ac6ae794` 로 `heymoa-app:local`, ai `pro-34` `6a6cf967` 로 `heymoa-ai:local` 을 빌드해 두 레포 pair 를 돌렸습니다. `pytest -m "pair and not eval"` 17 통과, 실패 0 입니다. 채팅·분석·실시간 세 lane 이 새 서버 위에서 그대로 돕니다.

**다만 이번 실행이 증명한 것은 거기까지입니다.** ai 의 pair 케이스에 관계 확장 조회와 `requestedByUserId` 왕복을 직접 지나는 것이 아직 없습니다. 두 레포를 잇는 그 경로는 계약 형식 대조까지만 확인됐습니다.

지금 그 둘을 덮고 있는 것은 서버 안에서 끝나는 검증입니다. 관계 확장은 `ProjectKnowledgeControllerApiTest` 가 진입부터 DB 까지 돌며 홉 귀속·잘림·순환·방향과 종류 필터·지난 관계·예산 셋·거절 순서를 봅니다. `requestedByUserId` 는 `AgentChatAiClientIT` 가 실제 소켓으로 나간 본문에 두 키가 다 있는지 단언합니다.

왕복 pair 케이스는 heymoa-ai 쪽 다음 이슈에서 더하기로 했습니다. 서버가 할 일은 없고, 상한을 조여야 하면 `project-knowledge.traversal` 이 정본이라 테스트 프로파일에서 바꿀 수 있습니다.
```

#### 댓글 1cf76abe-7bc6-46e3-8262-caa73f1c3454

```json
{
  "id": "1cf76abe-7bc6-46e3-8262-caa73f1c3454",
  "attachments": [],
  "createdAt": "2026-09-09T21:25:08.872Z",
  "updatedAt": "2026-09-09T21:25:08.825Z",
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
**⑤ 마감합니다.**

구현: `pro-34/회의-결과-확정과-프로젝트-연결` 에 squash `ac6ae794`
spec: `docs/pro-34/specs` @ `b8497a4`
계약 미러: 같은 브랜치 `fa9e020` (`contracts/specs/openapi3-server.yml`, 경로 63 → 64)
검증: `./gradlew spotlessCheck build` 통과

**된 것**

- `GET /internal/v1/projects/{projectId}/knowledge/relations` 가 열렸습니다. 항목 묶음에서 요청한 홉만큼 넓혀 관계와 끝점 항목을 한 응답에 냅니다. 홉마다 Querydsl 질의 하나로 돌고 재귀 CTE 를 안 씁니다. 이어 읽기 커서가 없고 상한을 넘으면 `truncated` 와 멈춘 홉을 싣습니다. API 테스트가 홉 귀속, 잘림, 순환, 방향·종류 필터, 지난 관계, 예산 셋, 거절 순서를 단언합니다.
- 기존 목록·상세가 프로젝트 전체를 안 읽습니다. `knowledgePage` 가 코드에 없습니다. 응답 모양과 커서 의미는 그대로이고, 모르는 커서가 400 인 것도 유지됩니다.
- ai 로 나가는 채팅 접수·승인 재개 요청이 `requestedByUserId` 를 싣습니다. `AgentChatAiClientIT` 가 도착한 본문으로 단언합니다.
- 조회 DAO 를 `@QueryProjection` Q DTO 로 옮겼습니다. select 목록과 꺼내는 자리가 갈라져도 컴파일이 통과하던 자리가 사라졌습니다.

**실측**

PostgreSQL 18 에 마이그레이션 46개를 적용하고 항목 1만·관계 9998·근거 2만을 넣어 쟀습니다. 순차 스캔은 어디에도 없습니다.

| 질의 | 계획 | 시간 |
|---|---|---|
| 확장 한 홉 (frontier 20) | source·target 인덱스 BitmapOr | 0.152 ms |
| 끝점 항목 60개 | 인덱스 조회 | 0.073 ms |
| 목록 한 페이지 | 인덱스 조회 | 0.045 ms |
| 상세 관계 한 페이지 | 인덱스 BitmapOr | 0.117 ms |

**안 된 것** — 없습니다. 완료 기준 여덟이 전부 찼습니다.

**설계와 달라진 것 넷** (spec 에 전부 반영했습니다)

1. 설정 상한 초과는 Bean Validation 이 아니라 조회가 봅니다. 상한이 `application.yml` 정본이라 컴파일 상수 제약으로 읽을 수 없습니다. 응답은 같은 400 이고 새 오류 코드가 없습니다.
2. 그 검사를 판 확인보다 앞에 뒀습니다. 다른 인자 오류가 전부 조회 진입 전에 400 이 되는데 이것만 뒤에 두면 같은 종류의 실패가 인자에 따라 400 이거나 409 가 됩니다.
3. 상세의 근거 합집합은 ID 를 먼저 모읍니다. 근거 표의 조건에 서브쿼리로 걸었더니 플래너가 필터로 밀어 근거 2만 행을 훑고 세 건을 골랐습니다(4.2 ms). ID 를 두 인덱스 조회로 모아 그 집합으로 읽으면 0.111 + 0.06 + 0.06 ms 이고 전체 훑기가 사라집니다.
4. `ProjectKnowledgePaging.kt` 는 지우는 대신 내용을 바꿨습니다. 한 개 더 읽어 온 행을 페이지로 접는 일이 세 곳에서 같습니다.

**리뷰** — codex 와 subagent 두 벌을 돌렸습니다. P1 없음, P2 둘, P3 다섯이고 전부 고쳤습니다. 값이 큰 둘은 반복 query 파라미터가 계약에 스칼라로 나가던 것(계약으로 클라이언트를 만드는 쪽이 항목 묶음을 못 보냄)과, 제가 넣은 회귀로 프로젝트 전체 읽기의 근거 조회가 바인드 파라미터 상한에 걸릴 수 있던 것입니다.

**ai 쪽** — heymoa-ai 가 계약 대조를 마쳤고 표본을 생성 계약 원문으로 바꿨습니다. `openapi3-ai.yml` 의 `requestedByUserId` 는 APP-565 로 닫혔습니다. PRO 병합을 알리면 `heymoa-app:local` 을 빌드해 pair 를 돌립니다.

**남은 것** — 프로젝트 마감은 아직입니다. APP-464(web)·APP-569·APP-563 이 남았습니다.
```

#### 댓글 e97a88bb-0ca8-4c72-b29f-6eda225ce4a4

```json
{
  "id": "e97a88bb-0ca8-4c72-b29f-6eda225ce4a4",
  "attachments": [],
  "createdAt": "2026-09-09T19:09:48.222Z",
  "updatedAt": "2026-09-09T19:09:48.204Z",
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
**실행 계획 확인을 마쳤습니다.** ③ 댓글에서 남겨 뒀다고 적은 자리입니다.

실제 PostgreSQL 18 에 마이그레이션 46개를 전부 적용하고, 대상 프로젝트에 항목 10,000 · 관계 9,998 을 넣었습니다. `project_id` 조건이 실제로 거를 것이 있도록 같은 규모의 다른 프로젝트를 하나 더 두고 `ANALYZE` 뒤에 쟀습니다.

**확장 한 홉**(frontier 20개, `limit` 51)은 `idx_approved_knowledge_relations_source` 와 `_target` 을 각각 타고 `BitmapOr` 로 합칩니다. 공유 버퍼 8, 실행 0.152 ms 입니다. 순차 스캔이 없습니다.

**나머지 셋도 전부 인덱스입니다.** 끝점 항목 60개 한 번에 읽기 0.073 ms, 목록 한 페이지 0.045 ms, 상세 관계 한 페이지 0.117 ms 입니다.

**한 가지 적어 둡니다.** 항목 쪽 두 질의는 `idx_approved_knowledge_items_project` 가 아니라 기본 키 인덱스를 골랐습니다. 정렬과 커서가 둘 다 `id` 라 플래너가 그쪽을 싸게 본 것이고, 이 실험의 프로젝트가 둘뿐이라 `project_id` 선택도가 낮은 탓입니다. 프로젝트가 많아지면 복합 인덱스가 이깁니다. 어느 쪽이든 전체 스캔은 없습니다.

컨테이너는 지웠습니다.
```

#### 댓글 278947bf-437b-4d20-99ae-55ab372345fd

```json
{
  "id": "278947bf-437b-4d20-99ae-55ab372345fd",
  "attachments": [],
  "createdAt": "2026-09-09T19:07:18.486Z",
  "updatedAt": "2026-09-09T19:07:18.461Z",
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
**③ 계획·spec 과 다르게 간 자리 셋입니다.** 구현은 여섯 단계가 다 끝났고 게이트는 초록입니다(1597 테스트, 실패 0).

**1. 설정 상한 초과를 Bean Validation 이 아니라 서비스에서 봅니다.** spec 은 `hops`·`limit` 의 상한 초과까지 요청 DTO 가 막는다고 적었는데, 상한은 `application.yml` 이 정본이라 `@Max` 같은 컴파일 상수로 못 읽습니다. 형식(`@Min`·비지 않은 frontier·중복 없음·TSID)은 그대로 Bean Validation 이 보고, 예산 초과만 `ProjectKnowledgeTraversalInvalidException` 으로 거절합니다. `GlobalExceptionHandler` 에 분기를 두지 않아 400 `BAD_REQUEST` 로 떨어집니다. 새 오류 코드는 없고 나가는 응답은 형식 오류와 같습니다. 선례는 `GetTranscriptAnalysisSnapshotService` 입니다.

**2. 그 예산 검사를 판 확인보다 앞에 뒀습니다.** spec 의 판정 순서는 판 → 존재 → 형식인데, 다른 인자 오류는 전부 Bean Validation 이라 컨트롤러에 들어오기도 전에 400 이 됩니다. 예산만 뒤에 두면 같은 종류의 실패(인자가 틀렸다)가 어느 인자냐에 따라 400 이거나 409 가 됩니다. 판 → 존재 순서는 그대로입니다.

**3. `ProjectKnowledgePaging.kt` 를 지우는 대신 내용을 바꿨습니다.** 계획은 파일째 삭제였습니다. 한 개 더 읽어 온 행을 페이지로 접는 일이 목록·상세 관계·상세 근거 세 곳에서 같아 `toKnowledgePage` 하나로 남겼습니다. 프로젝트 전체를 읽고 커서 위치를 찾던 `knowledgePage` 는 코드에 없습니다.

**계약** — `./gradlew clean openapi3` 결과가 경로 63 → 64 이고 지워진 줄은 0 입니다. 늘어난 것은 `/internal/v1/projects/{projectId}/knowledge/relations` 하나이고 기존 경로의 응답 스키마는 그대로입니다. docs 미러는 `docs/pro-34/specs @ 1add545` 에 올렸습니다(453줄 추가, 삭제 없음). ai 세션에 전달했습니다.

**같이 유지한 것** — 목록·상세의 커서가 그 조회가 보는 집합 밖이면 400 을 내는 동작입니다. DB 페이징으로 옮기면서 부등호 조건만 걸면 모르는 커서가 조용히 첫 페이지를 내므로, 존재 확인을 한 번 더 합니다.

**아직 안 한 것** — 실제 PostgreSQL 에 만 개 규모를 넣고 홉마다 인덱스를 타는지 실행 계획으로 확인하는 것입니다. 마감 전에 합니다.
```

#### 댓글 978b84e3-c302-40e8-8cbf-f0ecb6e880b5

```json
{
  "id": "978b84e3-c302-40e8-8cbf-f0ecb6e880b5",
  "attachments": [],
  "createdAt": "2026-09-09T18:38:26.949Z",
  "updatedAt": "2026-09-09T18:38:26.907Z",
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
**① 착수합니다.**

- 브랜치 `feat/app-568/knowledge-relations` ← `pro-34/회의-결과-확정과-프로젝트-연결` (`f6e12d80`), 워크트리 `.worktrees/app-568`
- 계획: `docs/issues/APP-568-knowledge-relations/plan.md` (그 브랜치의 첫 커밋)
- spec: docs `origin/docs/pro-34/specs` @ `949261e`

순서는 여섯 단계입니다. ①ai 요청에 `requestedByUserId` 싣기 → ②`ReadProjectKnowledgeHandler` 에서 접근 확인·판 고정을 `require(...)` 로 떼기 → ③목록 DB 페이징 → ④상세 DB 페이징(`ProjectKnowledgePaging.kt` 삭제) → ⑤관계 확장 조회 열기 → ⑥DocsTest·계약 생성·docs 미러. 각 단계가 그 자리에서 테스트로 검증됩니다.

**먼저 확인한 것 셋.** 계약 미러에 `/knowledge/relations` 가 없어 경로 충돌이 없습니다. 끝점 인덱스는 APP-570 의 V46 에 이미 있어 스키마 작업이 없습니다. `ReadProjectKnowledgeHandler` 호출자 여섯 중 넷은 전체 스냅샷이 실제로 필요해 그대로 둡니다.

**spec 과 자리가 하나 다릅니다.** spec 은 `hops`·`limit` 의 상한 초과까지 요청 DTO 의 Bean Validation 이 막는다고 적었는데, 상한은 `application.yml` 이 정본이라 `@Max` 로는 못 읽습니다. 형식은 Bean Validation 이 보고 설정 상한 초과만 서비스에서 예외로 거절합니다. 나가는 응답은 양쪽 다 400 `BAD_REQUEST` 로 같고 새 오류 코드도 안 만듭니다. 구현이 끝나면 ③ 댓글로 확정해 남기겠습니다.

**남겨 둔 것.** 목록·상세의 커서가 그 집합에 없을 때 400 을 내는 지금 동작은 DB 페이징으로 옮겨도 유지합니다. `id > after` 만 걸면 모르는 커서가 조용히 첫 페이지를 내고, 그 400 은 `ProjectKnowledgeControllerApiTest` 가 단언하고 있습니다.
```

#### 댓글 fe7c17df-d066-4cfe-a67f-da57fb05c3c5

```json
{
  "id": "fe7c17df-d066-4cfe-a67f-da57fb05c3c5",
  "attachments": [],
  "createdAt": "2026-09-09T18:21:50.298Z",
  "updatedAt": "2026-09-09T18:21:50.258Z",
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
**② 범위 하나를 이 이슈에 더했습니다** — ai 요청에 `requestedByUserId`(TSID)를 싣습니다.

spec: `projects/PRO-34-회의-결과-확정과-프로젝트-연결/spec/APP-568/spec.md` @ `949261e` (`docs/pro-34/specs`), 절 「AI 요청에 사용자 ID 를 실어 보낸다」

**무엇이 문제였나.** 이 조회와 형제 조회(`/internal/v1/projects/{projectId}/knowledge/*`)는 `requestedBy` 를 `WorkspaceAccessHandler.requireMember` 하나에만 씁니다. 멤버 확인이라 TSID 여야 합니다. 그런데 server 가 ai 로 나갈 때 싣는 `requestedBy`(`AgentChatMessageApiRequest`·`ResumeApprovalApiRequest`)는 `UserNameHandler.requireName` 이 낸 **표시 이름**입니다. ai 가 그 값을 되실으면 13자리 검증에서 400 이고, 통과해도 멤버 조회가 빕니다. 즉 지금 계약대로면 ai 가 이 조회를 부를 수단이 없습니다.

**어떻게 갑니다.** 두 요청 DTO 에 `requestedByUserId` 를 더하고 표시 이름은 그대로 둡니다. 어휘는 `ToolApproval.requestedByUserId` 와 같습니다.

**왜 별도 이슈가 아닌가.** 이 조회의 설계가 아니라 이 조회를 부를 수 있게 하는 전제입니다. 따로 내면 APP-568 이 병합된 뒤에도 ai 가 이 경로를 못 부르는 기간이 생깁니다.

**안 고른 것** — `turnId` 로 서버가 사용자를 되찾기(지식 조회가 채팅 턴을 알게 되고 채팅 밖 소비자는 턴이 없습니다), 내부 조회에서 멤버 확인 빼기(내부 토큰 하나가 워크스페이스 경계 전부가 됩니다).

heymoa-ai 세션에 전달했습니다. 어댑터 반영은 이 번호에 겁니다.
```

#### 댓글 e7546d17-ab61-43e9-9911-9f58806fd8f3

```json
{
  "id": "e7546d17-ab61-43e9-9911-9f58806fd8f3",
  "attachments": [],
  "createdAt": "2026-09-09T18:12:59.759Z",
  "updatedAt": "2026-09-09T18:12:59.733Z",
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
② 보강 — 열린 질문이던 오류 판정을 확정했습니다

spec: docs `docs/app-568/knowledge-relations @ d035cd5` (「전부 거절하는 자리」 절)

ai 세션이 어댑터가 실제로 읽는 방식과 제안을 보내와서 맞췄습니다. 판정 순서는 **판 → 존재 → 형식** 입니다.

| 무엇이 어긋났나 | 상태·코드 |
|---|---|
| 요청 `approvalVersion` ≠ 현재 판 | 409 `PROJECT_KNOWLEDGE_CONFLICT` |
| 판은 같은데 frontier 항목이 이 프로젝트에 없음 | 404 `NOT_FOUND` |
| 요청 자체가 잘못됨 | 400 `BAD_REQUEST` |

판을 먼저 봅니다. 판이 흘러갔으면 항목이 사라진 것도 그 결과라, 404 로 답하면 소비자가 목록부터 다시 읽어야 할 자리에서 항목만 다시 고르게 됩니다. scope 밖과 존재하지 않음은 가르지 않습니다 — 다른 프로젝트에 그 항목이 있다는 사실을 흘리지 않고 소비자의 다음 행동도 같습니다.

**400 에 새 오류 코드를 만들지 않습니다.** ai 쪽은 `PROJECT_KNOWLEDGE_INVALID_REQUEST` 같은 이름을 제안했지만, 기존 `BAD_REQUEST` 로도 어댑터가 "인자를 고쳐라"와 "계약이 깨졌다"를 가를 수 있습니다. 규칙이 클라이언트가 별도 처리를 해야 할 때만 타입을 추가하라고 정하고 있어 같은 행동에 이름만 늘리지 않습니다. 어댑터가 `400 + BAD_REQUEST → INVALID_REQUEST` 한 줄을 더하기로 했습니다.

ai 제안 중 revision 불일치(400) 케이스는 사라졌습니다. 최종 설계에서 frontier 가 revision 을 안 받기 때문입니다.

**별건으로 받은 것 하나** — 채팅 접수가 AI 에 보내는 `requestedBy` 가 표시 이름입니다(`SendAgentChatMessageService` → `UserNameHandler.requireName`). 지식 조회는 `requestedBy: TSID` 로 받아 워크스페이스 멤버십을 확인하므로 **AI 가 이 조회를 부를 수 없습니다.** 새 조회뿐 아니라 APP-462 의 기존 세 조회도 같습니다. agentchat 의 AI 요청 계약이라 이 이슈 범위 밖이고, 별도로 다룰지 확인 중입니다.
```

#### 댓글 842f0b67-68eb-4307-a4ea-3311fb6de770

```json
{
  "id": "842f0b67-68eb-4307-a4ea-3311fb6de770",
  "attachments": [],
  "createdAt": "2026-09-09T18:06:45.619Z",
  "updatedAt": "2026-09-09T18:06:45.582Z",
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
② 설계 확정

spec: docs `docs/app-568/knowledge-relations @ cd9da24` — `projects/PRO-34-회의-결과-확정과-프로젝트-연결/spec/APP-568/spec.md`

**정한 것**
- `GET /internal/v1/projects/{projectId}/knowledge/relations` 하나를 엽니다. 기존 `/knowledge/items` 와 같은 층의 컬렉션이고 경로에 동사를 넣지 않습니다. `hops=1` 이면 그 항목들의 직접 관계라 특수한 API 가 아니라 필터가 하나 늘어난 모양입니다
- **frontier 에 revision 을 받지 않습니다.** 항목 판은 `ApprovedKnowledgeItem.revise` 로만 바뀌고 그 호출자가 `WriteApprovedKnowledgeItemHandler` 하나이며 위의 승인 트랜잭션이 반드시 `advanceApproval` 을 부릅니다. 승인 판이 같으면 모든 항목 revision 도 같으므로 `approvalVersion` 하나가 판 전부를 고정합니다
- **근거를 싣지 않습니다.** 본문도 ID 도 아닙니다. 서버는 저장한 연결을 꺼내 주고 의미는 AI 가 붙입니다. 근거는 기존 항목 상세가 냅니다
- **이어 읽기를 두지 않습니다.** 잘리면 잘림과 멈춘 홉만 주고 AI 가 frontier 나 홉을 줄여 다시 부릅니다. 이것이 AI 코어 가정과 다른 유일한 지점이라 spec 에 적었고 어댑터 쪽에 전달합니다
- 홉은 **홉마다 Querydsl 질의 하나**로 돕니다. 재귀 CTE 를 쓰지 않습니다 — `querydsl-jpa` 가 만드는 JPQL 에 CTE 문법이 없고, 홉 상한이 있으면 `querydsl-sql` 을 더해 Q 타입 두 벌을 떠안을 값이 안 나옵니다
- 기존 목록·상세의 **메모리 페이징도 함께 걷습니다.** 응답 모양과 커서의 뜻은 그대로이고 `knowledgePage` 는 지웁니다

**일부러 안 하는 것**
- 항목 판 이력 조회. 과거 판을 파고드는 탐색과 의미적 연결 탐색은 다른 질문이라 분리합니다. AI 가 필요해질 때 `/knowledge/items/{itemId}/revisions` 로 별도로 냅니다
- 탐색의 방향·깊이·예산 판단(APP-565), 제안 저장·조회(APP-569), 스키마 변경

**열린 질문 하나** — scope 밖·없는 항목 frontier 를 400 으로 볼지 409 로 볼지. 구현에서 ai 어댑터와 맞춥니다.

다음은 새 세션에서 `/moa:plan APP-568` 입니다.
```

#### 댓글 9f90c6fc-0cdd-4508-8816-e8d334763e92

```json
{
  "id": "9f90c6fc-0cdd-4508-8816-e8d334763e92",
  "attachments": [],
  "createdAt": "2026-09-09T18:06:16.452Z",
  "updatedAt": "2026-09-09T18:06:16.419Z",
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
일괄 확장 조회 spec 을 쓰실 때 `requestedBy` 의 뜻을 함께 정해 주세요. 서버 코드를 대조하니 채팅 접수와 지식 조회가 같은 이름을 다른 값으로 씁니다.

- 채팅 접수 → AI: `SendAgentChatMessageService.kt:41` 이 `userNameHandler.requireName(userId)` 로 **표시 이름**을 `requestedBy` 에 넣습니다. AI 계약(`openapi3-ai.yml` `requestedBy`: "메시지 입력자 표시 이름")도 그렇습니다. 사용자 id 는 AI 요청에 없습니다.
- AI → 지식 조회: `ProjectKnowledgeController.kt:31,49,67` 의 `@RequestParam requestedBy: TSID` 는 **사용자 TSID** 이고 `requireMember(workspaceId, userId)` 로 소속을 봅니다.

그래서 AI 는 채팅 턴에서 지식 조회를 부를 사용자 id 를 알 길이 없습니다. 지금 AI 는 표시 이름을 TSID 로 못 읽어 도구 결과를 `INVALID_REQUEST` 로 끝내고, 선택 프로젝트의 승인 항목 색인은 "읽지 못했습니다" 로 싣습니다(heymoa-ai PR #156, `325858bd`). 일괄 확장 조회도 같은 `requestedBy` 를 받을 테니 같은 벽에 걸립니다.

제안: 채팅 접수와 승인 재개 요청에 `requestedByUserId`(TSID) 를 더해 주세요. 서버는 `ToolApprovalEventHandler` 에서 이미 `requestedByUserId` 를 들고 있습니다. 표시 이름 `requestedBy` 는 카드 표시용으로 그대로 두면 됩니다. AI 쪽은 그 값을 `KnowledgeReader.requested_by` 로 넘기는 한 줄입니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-568",
  "uuid": "45346916-cda4-4c79-ad23-8a0d2beb1cfd",
  "title": "승인 지식 관계 확장 조회 API — frontier 묶음의 홉 제한 관계·끝점 · 승인 판 CAS",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-568/승인-지식-관계-확장-조회-api-frontier-묶음의-홉-제한-관계끝점-승인-판-cas",
  "gitBranchName": "feature/app-568-승인-지식-관계-확장-조회-api-frontier-묶음의-홉",
  "createdAt": "2026-09-09T15:08:24.571Z",
  "updatedAt": "2026-10-16T19:15:03.322Z",
  "archivedAt": null,
  "completedAt": "2026-09-09T21:24:37.520Z",
  "startedAt": "2026-09-09T18:35:17.377Z",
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
      "id": "eafd77f8-a8e2-40ba-a500-448f0df38f3d",
      "title": "[APP-565] openapi3-ai 계약 — 채팅 접수·승인 재개에 requestedByUserId 추가",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/75"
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
      "startedAt": "2026-09-09T15:08:24.571Z",
      "endedAt": "2026-09-09T15:31:49.306Z"
    },
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-09-09T15:31:49.306Z",
      "endedAt": "2026-09-09T17:52:31.186Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-09-09T17:52:31.186Z",
      "endedAt": "2026-09-09T18:35:17.400Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-09-09T18:35:17.400Z",
      "endedAt": "2026-09-09T21:24:37.540Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-09-09T21:24:37.540Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "project": "[PRO-34] 회의 결과 확정과 프로젝트 연결",
  "projectId": "0b1f2bfb-dc90-44c3-bdd9-158251cae8c2",
  "parentId": "APP-563",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "08dcd848-26c0-4f17-8c0d-863746397bfc",
  "relations": {
    "blocks": [],
    "blockedBy": [
      {
        "id": "APP-570",
        "title": "PRO-34 스키마·마이그레이션 통일 — JSONB 참조 해체, 옛 관례 적용, V46~V57 을 하나로"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-464",
        "title": "회의 뒤 검토 화면 — 요약 · 그래프 · 섹션별 항목 관리 · 수정 기록 · 전체 할 일"
      },
      {
        "id": "APP-461",
        "title": "프로젝트 명제 연결·개념 요약과 agent 맥락 조회"
      },
      {
        "id": "APP-565",
        "title": "승인 지식 후속 — 다단계 읽기 Graph Retriever와 프로젝트 간 연결·정제 제안"
      },
      {
        "id": "APP-462",
        "title": "analysis 회의 단위 확정과 지식 그래프·agent 조회 반영"
      },
      {
        "id": "APP-1159",
        "title": "에이전트 연결 조회 개선 — 관계 조건·정렬·조회 한도·근거 묶음"
      },
      {
        "id": "APP-569",
        "title": "회의 뒤 분석의 AI 판정 — 담당·기한 매핑 · 충돌 리트리버 · 회의 간 관계 연결 · 커뮤니티"
      }
    ],
    "duplicateOf": null
  }
}
```
