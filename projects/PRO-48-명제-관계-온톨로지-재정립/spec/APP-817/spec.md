# 승인 지식 탐색 frontier 의 조각 읽기

갱신: 2026-10-07

> 승인 지식 탐색이 한 단계 frontier 를 통째로 보내 서버 상한(20)을 넘으면 400 으로 회의 뒤 분석의 프로젝트 대비가 실패하던 문제를 조각 읽기로 고친 기록이다. 설계와 코드 위치는 [APP-604 spec](../APP-604/spec.md#graph-retriever-frontier-분할-app-817-dev-반영)에 있다. 이 문서는 거기에 없는 서버 상한 값, PR, 확인 결과, 남은 것을 적는다.

- 이슈: APP-817 (Linear Done, 2026-10-01) — 관련 APP-820(그 리뷰가 #220 의 결함을 찾아 #223 후속이 들어감)
- 프로젝트: [PRO-48 명제·관계 온톨로지 재정립](../../prd.md)
- 영향받는 서비스: heymoa-ai. 서버 상한은 heymoa-server 소유라 바꾸지 않았다
- 계약 변경: 없음
- 근거: heymoa-ai PR #220(`d8bdda6a`) · #223(`f909af12`) · heymoa-ai `docs/issues/APP-817-knowledge-frontier-chunk/`

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

- **증상(운영 9/28~10/1).** 회의 뒤 분석의 프로젝트 대비 단계가 23건 실패했다. heymoa-ai 로그는 `회의 선택 분석 실패: stage=project_targets exception_type=KnowledgeReadError where=knowledge_graph.expand_frontier>knowledge_request.get_knowledge` 였고, heymoa-server 로그에는 같은 기간 `ProjectKnowledgeTraversalInvalidException` 400(`GET /internal/v1/projects/{id}/knowledge/relations`)이 여럿 남았다. 승인 지식이 많은 프로젝트에서 프로젝트 대비가 통째로 빠졌다. 채팅의 지식 탐색도 같은 코어를 쓰므로 같이 실패할 수 있어 우선순위를 High 로 뒀다.
- **원인.** 서버 `ExpandProjectKnowledgeRelationsService.requireWithinBudget` 은 `hops`·`limit`·`itemIds` 개수 중 하나라도 상한을 넘으면 400 을 낸다. 상한은 `application.yml` 의 `project-knowledge.traversal` 에서 `max-hops: 3` · `max-relations: 100` · `max-frontier: 20` 이다. heymoa-ai 의 Graph Retriever(`application/services/knowledge_graph.py`)는 한 단계 frontier 를 통째로 한 조각으로 보냈다. 수정 전에는 서버가 `limit` 으로 잘랐을 때만 잘라 다시 읽었다.
- **고친 방식(#220).** frontier 를 서버 상한(정책 `max_frontier`, 기본 20) 이하 조각으로 읽고, 400 이면 그 조각을 반으로 나눠 다시 읽고, 한 항목 조각까지 거절되면 실패로 올린다. 서버 계약 값과 같다는 사실을 정책 옆에 적었다. 코드 위치와 흐름은 위 APP-604 spec 절에 있다. frontier 크기·조각 수 지표는 [observability.md](../../docs/observability.md)에 있다.
- **tester 가 찾은 것(#220).** 좁혀 읽는 도중 조회 상한(12)에 닿으면 진짜 형식 오류가 `READ_LIMIT` 부분 결과로 가려졌다. 성공한 읽기 없이 거절만 남았으면 부분 결과 대신 `INVALID_REQUEST` 로 올린다.
- **후속(#223).** #221(APP-820)의 2회차 Codex 리뷰가 #220 코드의 결함을 찾았다. 거절된 조각을 반으로 나눠 읽을 때 앞쪽 반이 성공하면 거절 기록이 지워져서, 뒤쪽 반을 읽기 전에 조회 상한에 닿으면 뒤쪽의 형식 오류가 부분 결과로 가려졌다. 이제 거절된 조각의 항목이 전부 다시 읽힐 때까지 거절을 유지한다. 회귀 테스트가 수정 전에 실패하는 것을 확인했고 검사 넷을 통과했다.
- **확인.**
  - 채팅 도구와 같은 조립을 서버 대역 앞에 두고 frontier 45개가 `[20, 20, 5]` 조각으로 읽히는 것을 확인했다.
  - #220: 직렬 전체 3,638건이 통과했고 Codex(gpt-6-sol) 리뷰에서 P1·P2 가 0건이었다.
  - 짝 검사는 돌리지 않았다. 운영 확인은 미확인이다.
- **같은 운영 창에서 본 다른 회의 뒤 분석 오류(이 이슈 범위 밖, 기록용).** EVALUATION 라벨 해석 실패 7건(#213 으로 dev 에서 고쳤고 당시에는 미배포), SUMMARY 출력 거절 9건(옛 요약 경로), 프로젝트 개념 요약의 승인항목 revision 불일치 3건(APP-820 에서 고침).
- **열린 것.**
  - [ ] 운영 배포 뒤 Grafana 에서 `stage=project_targets exception_type=KnowledgeReadError` 가 0건인지 확인한다. 확인한 기록은 이슈에 없다. [metrics.md](../../docs/metrics.md)의 「대비 실패」 행도 배포 뒤 미확인이다.
  - [ ] 짝 검사를 돌린다.
