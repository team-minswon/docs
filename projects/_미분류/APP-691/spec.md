# 프로젝트 지식 내부 목록 API 에 kind 필터

> 항목이 많은 프로젝트에서 할 일만 골라 읽을 방법이 없어 채팅 선적재에 할 일이 못 들어가던 것을, 내부 목록에 선택 쿼리 `kind` 하나를 더해 풀었다.

- 이슈: [APP-691](https://linear.app/minswon/issue/APP-691) — 쓰는 쪽 [APP-690](../APP-690/spec.md)
- 프로젝트: Linear 에서는 PRO-48(명제·관계 온톨로지와 AI workflow 품질 고도화). docs 에 그 프로젝트 폴더가 없어 `_미분류` 에 둔다
- 영향받는 서비스: heymoa-server
- 계약 변경: 있음 — `GET /internal/v1/projects/{projectId}/knowledge/items` 에 선택 쿼리 `kind`. 응답 모양은 그대로다. 미러는 docs#104(`c04f784`)
- 구현: heymoa-server PR #260 (dev `74e08484`)

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

- 문제: `GET /internal/v1/projects/{projectId}/knowledge/items` 는 노드와 할 일을 합쳐 `item_id` 오름차순으로 줬다. 항목이 많은 프로젝트에서는 할 일만 골라 읽을 방법이 없다 — 운영 멘토링 프로젝트는 700개 중 할 일이 15개다. 그래서 채팅 선적재에 할 일이 못 들어갔고([APP-690](../APP-690/spec.md)), ai 가 할 일만 따로 선적재하려면 이 필터가 필요했다.
- 고친 방식: 선택 쿼리 `kind`(`ProposalKind` 하나)를 더했다. 생략하면 이전과 같고, `ACTION_ITEM` 이면 `project_tasks` 만, 그 밖의 값이면 그 종류의 노드만 낸다. `limit`·`approvalVersion`·`currentOnly`·커서·`hasMore`·커서 존재 확인은 모두 걸러진 목록 안에서 같은 뜻으로 동작하고, 필터와 무관한 쪽 질의는 실행하지 않는다. 걸러진 목록 밖의 항목을 `afterItemId` 로 주면 400 이다. 응답 모양은 바꾸지 않았다.
- 검사: `ProjectKnowledgeControllerApiTest` 한 건이 `kind` 없음(전부) · `ACTION_ITEM` 만과 그 커서 이어짐(`limit` 1 → 다음 쪽) · `DECISION` 만 · 걸러진 목록 밖 커서 400 을 본다. REST Docs 에는 `kind` 파라미터를 더했고(enum 은 `ProposalKind` 전부), 계약 미러는 구현 뒤 별도 docs PR 로 반영했다.
- 운영·검증: PR #260 머지 `74e08484`, server 운영 배포 run 35885815879 성공(2026-09-24). lab 에서 직접 호출로 확인했다(deploy `dep_01M37G0SNHR1CH0KBHCWYZQX3X`, server `74e08484` + ai `f632f60a`) — `kind` 없이 읽으면 대상 할 일이 목록에 없고 `kind=ACTION_ITEM` 으로 읽으면 있다. ai 쪽 효과(담당 질문 dev 0/12 → 12/12, 도구 호출 평균 2.17 → 0)는 [APP-690](../APP-690/spec.md) 에 있다.
- 남은 것: 나가는 GET 은 로그가 없어 ai 가 보낸 `kind` 파라미터 자체는 로그로 확인하지 못한다. 효과로만 확인했다.
