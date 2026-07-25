# Hermes 지식 그래프 저장소

`/home/soma/Project/docs`는 Hermes 지식 그래프의 유일한 Git SSOT다. `heymoa-server`, `heymoa-web`, `heymoa-ai`의 `dev`는 읽기 전용 분석 입력이며, 어떤 그래프·baseline·commit·push·PR도 해당 코드 저장소에 만들지 않는다.

## 저장 구조

```text
knowledge-graphs/
├── manifest.json
└── <repository>/
    └── runs/
        └── <runId>/
            ├── graph.json
            └── baseline.json
```

각 run 디렉터리에는 해당 `dev` source SHA를 포함한 한국어 graph와 baseline을 둔다. 실행 마지막 JSON 결과는 `automation/knowledge-graph/result.schema.json`을 따라야 하며, graph와 baseline의 경로 및 검증 결과를 함께 기록한다.

## manifest 승격 규칙

`manifest.json`은 현재 공통 run만 가리킨다. 세 저장소 모두 동일한 `runId`로 `success`를 반환하고 graph·baseline JSON, source SHA, `dev` branch 검증을 통과한 뒤에만 승격한다. `no_changes` 또는 `failed`가 하나라도 있으면 기존 manifest는 유지한다.

docs 전용 작업 branch는 `automation/knowledge-graph-<runId>`이고 대상은 `main`이다. 외부 push, PR·자동 병합, Slack 공지는 운영자 승인으로 3회 파일럿이 성공하기 전까지 비활성이다.
