# QA — 여러 이슈가 공유하는 검증

| 단 | 무엇 | 명령·도구 | 통과 조건 |
|---|---|---|---|
| ai 단위·정적 | ruff·format·mypy·lint-imports·pytest | `uv run ruff check . && uv run ruff format --check . && uv run mypy && uv run lint-imports --cache-dir .cache/import-linter && uv run pytest` | 전부 통과. 계약 시험은 docs `origin/main` 에 429 가 반영된 뒤 통과 |
| **ai pair** | ai↔server 짝을 컨테이너로 끝까지 | `uv run pytest -m "pair and not eval"` (`heymoa-app:local` 이미지 필요) | 통과. 이미지가 없으면 건너뛰지 않고 실패로 본다 |
| server | 빌드·정적 검사·시험 | `./gradlew spotlessCheck build` | 통과 |
| 부하(로컬) | 채팅 동시 40·60, 회의 실시간 동시 | ai `infra/chatload/run.sh` | CPU ≤ 60%(40), 실시간 지연 +1초 안, 202 뒤 실패 0 |
| 배포 뒤 | 운영 SHA ⊂ 배포 SHA, 5xx 증가 없음 | Grafana, 배포 워크플로 SHA | 「다 됐다」 기준 |

CI 는 server 테스트를 돌리지 않는 상태(bootJar 만)이므로 머지 전 로컬 빌드가 필수다.
