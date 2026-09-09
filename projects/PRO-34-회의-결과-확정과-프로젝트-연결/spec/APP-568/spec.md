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
