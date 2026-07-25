# Hermes 지식 그래프 분석·발행 계약

런처가 이 문서와 함께 주입한 런타임 컨텍스트(`runId`, `mode`, `repositories`, `resultPath`, `resultSchemaPath`)만 사용한다. 컨텍스트가 아래 고정 입력과 하나라도 다르면 즉시 실패 결과를 작성하고, 분석·발행을 진행하지 않는다.

| 이름 | 경로 | 분석 branch |
| --- | --- | --- |
| `heymoa-server` | `/home/soma/Project/heymoa-server` | `dev` |
| `heymoa-web` | `/home/soma/Project/heymoa-web` | `dev` |
| `heymoa-ai` | `/home/soma/Project/heymoa-ai` | `dev` |

## 분석 경계

1. 각 저장소에서 `dev`의 source SHA를 읽고 기록한다. 다른 branch, 다른 저장소, 작업 중인 변경 사항은 분석 대상이 아니다.
2. 각 저장소마다 반드시 `understand-anything:understand`를 사용해 분석한다. `mode`가 `incremental`이면 직전 baseline과의 차이도 분석하고, `full`이면 전체를 다시 분석한다.
3. 원본 코드 저장소에는 쓰지 않는다. 그래프·baseline·커밋·branch·push·PR을 원본 코드 저장소에 만들지 않는다. 분석 도구가 쓰기 가능한 checkout을 요구하면 `/tmp` 아래의 **임시 worktree**만 사용하고, 원본 코드 저장소에는 쓰지 않는다.
4. `/home/soma/Project/docs`가 지식 그래프의 유일한 Git SSOT다. 내구성 있는 graph와 baseline은 이 저장소의 `knowledge-graphs/`로만 복사한다.

## 산출물과 검증

각 저장소의 산출물은 다음 경로에 둔다. 모든 텍스트 산출물은 한국어로 작성한다.

```text
knowledge-graphs/<repository>/runs/<runId>/graph.json
knowledge-graphs/<repository>/runs/<runId>/baseline.json
```

각 graph와 baseline이 존재하고 JSON으로 파싱되며, 기록한 source SHA와 `dev` branch를 가리키는지 검증한다. 세 저장소 모두의 검증이 끝난 뒤에만 `knowledge-graphs/manifest.json`을 갱신할 수 있다. 갱신되는 항목은 모두 같은 `runId`여야 하고, 세 결과의 상태가 모두 `success`여야 한다. 하나라도 `no_changes` 또는 `failed`이면 manifest를 승격하지 않는다.

실행의 마지막 메시지는 `resultSchemaPath`의 JSON Schema에 맞는 JSON 하나여야 한다. 결과에는 `success`, `no_changes`, `failed` 중 하나의 전체 상태와, 저장소별 source SHA, 검증 결과, graph·baseline 경로를 포함한다. `failed`일 때는 실패 원인을 `failure`에 기록한다. 비밀정보, credential, Slack 원시 payload, 원시 agent transcript는 결과·graph·baseline·manifest에 기록하지 않는다.

## docs 발행 안전선

발행 대상 branch 이름은 `automation/knowledge-graph-<runId>`이며 대상은 `main`이다. 이 branch는 docs 저장소에서만 다룬다. 위험한 sandbox 우회 옵션과 자동 승인 우회 옵션은 사용하지 않는다.

외부 `push`, PR 생성·병합, Slack 전송은 운영자 승인으로 3회 파일럿이 성공하기 전까지 **금지**다. 파일럿 게이트 전에는 검증 가능한 docs 내 산출물과 JSON 결과만 만들고, 외부 시스템을 변경하지 않는다.
