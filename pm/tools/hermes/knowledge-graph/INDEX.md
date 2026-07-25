# INDEX — pm/tools/hermes/knowledge-graph/

Hermes가 Codex one-shot으로 세 구현 repository의 `dev` 지식 그래프를 갱신할 때 쓰는 launcher·계약·운영 문서다. 실제 적용 상태와 권한 gate는 [README.md](README.md)가 정한다.

| 파일/폴더 | 내용 | 이럴 때 읽는다 |
|---|---|---|
| [README.md](README.md) | bootstrap, pilot gate, deterministic publisher, cron, 실패 복구 | 운영자가 실행·활성화·복구 절차를 확인할 때 |
| [run.py](run.py) | fixed input과 `codex exec` argv를 만드는 standard-library launcher | 수동 dry-run 또는 launcher 동작을 확인할 때 |
| [hermes_job.py](hermes_job.py) | Hermes native cron이 runtime worktree의 launcher만 호출하는 얇은 진입점 | 승인 후 `~/.hermes/scripts/`에 설치할 때 |
| [publisher.py](publisher.py) | staging result를 검증하고 명시적으로만 durable graph를 승격하는 deterministic boundary | pilot 뒤 staging을 검증·승격할 때 |
| [config.json](config.json) | 승인된 세 `dev` source와 docs 내부 출력 경로 | input/output 경계를 점검할 때 |
| [prompt.md](prompt.md) | Codex 분석·staging·발행 계약 | Codex one-shot의 분석 경계를 검토할 때 |
| [result.schema.json](result.schema.json) | Codex staging 결과 JSON Schema | publisher 입력을 검증할 때 |
| [retrieval-contract.md](retrieval-contract.md) | 전체 docs corpus, source 역할, official/provisional 인출 계약 | Hermes의 프로젝트·코드베이스 답변 근거를 확인할 때 |
| [graphs/](graphs/INDEX.md) | durable graph·baseline·manifest 저장 구조 | graph 결과와 active baseline을 확인할 때 |
| [tests/](tests/) | launcher·경로·분석 계약 회귀 테스트 | 변경 뒤 계약을 검증할 때 |

`runs/`·`logs/`와 `graphs/.staging/`은 runtime 산출물이며 Git 추적 대상이 아니다. embedding·vector DB·query log도 Git 밖 파생 캐시다. 이 bundle 밖의 `automation/knowledge-graph/`와 `knowledge-graphs/` 경로는 사용하지 않는다.
