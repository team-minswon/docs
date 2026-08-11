# INDEX — pm/tools/hermes/knowledge-graph/graphs/

| 파일 | 내용 | 이럴 때 읽는다 |
|---|---|---|
| [README.md](README.md) | durable graph·baseline의 저장·staging·manifest 승격 규칙 | graph 저장 구조와 승격 조건을 확인할 때 |
| [manifest.json](manifest.json) | 현재 active graph run과 외부 발행 gate의 초기 상태 | active baseline과 publication policy를 확인할 때 |

`.staging/`은 미완료 산출물이라 Git ignore한다. repository별 `runs/<runId>/.ua/`는 publisher 검증을 통과한 durable graph만 둔다.
