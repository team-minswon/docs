# INDEX — pm/tools/hermes/repository-mirror/

> 갱신일 2026-07-28

구현 저장소 동기화 검증과 Issue 문서의 단방향 mirror를 실행하는 도구다.

| 파일 | 내용 | 이럴 때 읽는다 |
|---|---|---|
| [README.md](README.md) | Phase A/B 명령, 안전 경계, migration 순서와 cron gate | schema/layout/metadata 이관이나 일일 sync를 실행할 때 |
| [manifest.json](manifest.json) | v2 세 저장소·`dev`·scope·191개 `owner/source/target_name` mapping | mapping을 추가·검토할 때 |
| [state.json](state.json) | **도구 생성 파일** — compact destination별 승인 bytes와 immutable source SHA baseline | drift·checkpoint 근거를 감사할 때 |
| [repository_mirror.py](repository_mirror.py) | 호환 CLI와 compact destination 검증 — `sync`, `plan`, `apply` | 기존 workflow를 실행하거나 안전 규칙을 수정할 때 |
| [git_diff.py](git_diff.py) | NUL-safe Git diff parser, incremental planner, checkpoint 원자 갱신과 dry-run CLI | 일일 changed-only plan을 검토할 때 |
| [migrate_v1_to_v2.py](migrate_v1_to_v2.py) | v1→v2 manifest/state/latest 일회성 migration (`--check`/`--write`) | schema를 이관하거나 결과를 감사할 때 |
| [migrate_layout.py](migrate_layout.py) | hierarchy→`current/<service>/<APP-ID>/` 일회성 migration (기본 dry-run, `--apply`) | 실제 파일 이동 계획을 검토할 때 |
| [linear_hierarchy.py](linear_hierarchy.py) | relevant APP 변경 필터, missing owner·신규 parent chain exact lookup, snapshot과 archived cursor-pagination Linear GraphQL provider | hierarchy window·ancestor·API pagination·lookup 범위를 검증할 때 |
| [metadata.py](metadata.py) | manifest owner와 명시적 parent closure만 남기는 complete catalog 검증·재구성, latest/run/INDEX 생성과 transactional snapshot bootstrap | 초기 metadata 또는 incremental catalog 불변식·stale ancestor pruning을 검증할 때 |
| [daily_sync.py](daily_sync.py) | lock→clean/pin→Git diff→Linear→gate→verify transaction→commit→선택적 PR retry | deterministic 일일 동기화와 `publish_pending` 복구를 실행할 때 |
| [tests/](tests/) | 임시 bare remote/Git 저장소 기반 schema/layout/daily/publication transaction 회귀 테스트 | 변경 전후 write·checkpoint·게시 경계를 검증할 때 |

`manifest.json`은 사람이 검토하는 설정이고 `state.json`과 mirror root의
[`latest.json`](../../../../develop/MVP1/decision/mirrors/latest.json)은 생성물이다.
모두 자유 형식 INDEX를 runtime 입력으로 사용하지 않는다.

---

> 문서를 추가·이동·삭제·개명하면 이 표와 [상위 INDEX](../INDEX.md)를 함께 갱신한다.
