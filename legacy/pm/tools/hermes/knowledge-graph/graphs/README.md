# Hermes 지식 그래프 저장소

갱신: 2026-07-26

> 파일 위치: [INDEX.md](INDEX.md)

`/home/soma/Project/docs`는 Hermes 지식 그래프의 유일한 Git SSOT다. 세 code repository의 `dev`는 읽기 전용 입력이고, 분석은 각 `origin/dev` SHA의 detached disposable worktree에서만 한다. 따라서 로컬 현재 작업 트리의 변경 사항은 graph에 포함되지 않는다.

## 저장 구조

```text
pm/tools/hermes/knowledge-graph/graphs/
├── .staging/<runId>/<repository>/.ua/   # 미완료 산출물, Git ignore
├── manifest.json
└── <repository>/runs/<runId>/.ua/
    ├── knowledge-graph.json
    ├── meta.json
    ├── fingerprints.json
    ├── .understandignore
    └── intermediate/scan-result.json
```

incremental 실행은 `manifest.json`의 공통 `activeRunId`와 repository별 `sourceSha`·`baselinePath`를 검증한 뒤, 직전 durable `.ua` 전체를 disposable worktree로 복사해 복원한다. active baseline이 없거나 한 파일이라도 불완전하면 incremental 실행은 실패하며 manifest를 고치지 않는다.

## staging 및 manifest 승격

Codex는 각 run의 `pm/tools/hermes/knowledge-graph/graphs/.staging/<runId>/`에만 쓴다. [`../publisher.py`](../publisher.py)가 **세 저장소 모두**의 `.ua` complete set, source SHA, Schema·runId·allowlisted staging path를 검증한 뒤에만 동일한 `runId`의 durable run directory를 승격하고, 마지막에 manifest를 atomic rename으로 교체한다.

어느 단계든 실패하면 incomplete staging은 정리하거나 Git ignore 상태로 남기고 기존 active manifest는 변경하지 않는다. Codex 실행 마지막 JSON은 [`../result.schema.json`](../result.schema.json)을 따르며 `manifestPromoted: false`를 기록한다. repository `status`는 `success`/`failed`만 사용하고 변경 여부는 `changed` boolean으로 분리한다. publisher가 성공적으로 승격한 뒤에만 manifest의 `activeRunId`가 바뀐다. artifact `runId`와 staging graph·baseline path의 run ID는 top-level `runId`와 같아야 한다.

docs 전용 작업 branch는 `automation/knowledge-graph-<runId>`이고 대상은 `main`이다. 외부 push, PR·자동 병합, Slack 공지는 운영자 승인으로 3회 파일럿이 성공하기 전까지 비활성이다.
