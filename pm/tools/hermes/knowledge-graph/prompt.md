# Hermes 지식 그래프 분석·발행 계약

런처가 주입한 런타임 컨텍스트(`runId`, `mode`, `repositories`, `resultPath`, `resultSchemaPath`)만 사용한다. 컨텍스트가 아래 고정 입력과 하나라도 다르면 분석·발행을 중단하되, 아래 결과 Schema에 맞는 실패 JSON 하나를 마지막 메시지로 남긴다.

| 이름 | 원본 경로 | 분석 branch |
| --- | --- | --- |
| `heymoa-server` | `/home/soma/Project/heymoa-server` | `dev` |
| `heymoa-web` | `/home/soma/Project/heymoa-web` | `dev` |
| `heymoa-ai` | `/home/soma/Project/heymoa-ai` | `dev` |

`/home/soma/Project/docs`는 지식 그래프의 유일한 Git SSOT다. 원본 코드 저장소는 분석 입력일 뿐이며 원본 코드 저장소에는 쓰지 않는다. graph·baseline·commit·branch·push·PR을 원본에 만들지 않는다.

## 고정 source SHA와 disposable worktree

저장소별로 먼저 원본의 `origin` URL을 읽고 `git ls-remote`로 `origin/dev`의 40자리 SHA를 캡처한다. 캡처한 SHA가 없거나 예상한 `dev` ref가 아니면 해당 저장소는 실패다. 현재 작업 트리의 변경 사항은 제외한다. 분석은 언제나 캡처한 remote `dev` SHA에서 하므로 로컬 checkout, 로컬 branch, uncommitted 변경을 분석하지 않는다.

원본 Git metadata도 변경하지 않기 위해 원본에서 `git worktree add`를 실행하지 않는다. 각 repository의 `origin`을 `/tmp/knowledge-graph-<runId>/<repository>/clone`에 disposable clone으로 준비한 뒤, 그 disposable clone에서 캡처 SHA를 확인하고 `/tmp/knowledge-graph-<runId>/<repository>/worktree`에 `git worktree add --detach`로 detached disposable **임시 worktree**를 만든다. 모든 checkout·분석·삭제는 이 `/tmp` disposable 영역에서만 한다.

각 detached worktree 안에서 반드시 `UNDERSTAND_NO_WORKTREE_REDIRECT=1`을 설정하고 `understand-anything:understand`를 호출한다. 이 환경변수로 `.ua`가 disposable worktree에 남아야 한다. `mode`가 `full`이면 새 `.ua`에서 전체 분석한다.

## 결정론적 incremental baseline 복원

`mode`가 `incremental`이면 분석 전에 `/home/soma/Project/docs/pm/tools/hermes/knowledge-graph/graphs/manifest.json`을 JSON으로 읽는다. `activeRunId`가 비어 있으면 incremental을 추측하지 말고 schema-valid 실패 결과를 남긴다. 각 repository에 대해 다음을 모두 확인한다.

1. manifest가 정확히 이 세 repository만 포함하고 entry의 `branch`가 `dev`인지
2. entry의 `runId`가 공통 `activeRunId`와 같고 entry의 `sourceSha`가 유효한 SHA인지
3. entry의 `baselinePath`가 `pm/tools/hermes/knowledge-graph/graphs/<repository>/runs/<activeRunId>/.ua`이며 docs root 내부인지
4. 해당 durable `.ua`에 `knowledge-graph.json`, `meta.json`, `fingerprints.json`, `.understandignore`, `intermediate/scan-result.json`이 모두 존재하고 JSON 파일이 파싱되는지

검증이 하나라도 실패하면 baseline을 대체하거나 manifest를 고치지 않고 실패한다. 통과한 durable `.ua` 전체를 해당 detached worktree의 `.ua`로 복사한 뒤에만 Understand incremental 분석을 실행한다.

## docs staging, 전수 검증, manifest 승격

Understand가 성공한 repository마다 detached worktree의 정확한 `.ua` 파일 다섯 개(`knowledge-graph.json`, `meta.json`, `fingerprints.json`, `.understandignore`, `intermediate/scan-result.json`)만 staging root `pm/tools/hermes/knowledge-graph/graphs/.staging/<runId>/` 아래의 `<repository>/.ua`로 복사한다. source SHA는 캡처 값, `.ua` metadata, 결과 entry에서 서로 일치해야 한다. 각 결과 artifact에는 timestamp 형식 `artifact.runId`를 반드시 넣고, 이것이 top-level `runId`와 같으며 graphPath·baselinePath가 그 **정확한 runId**를 `/runs/<runId>/`에 포함하는지 검증한다. portable Draft 2020-12 Schema은 sibling 값 비교를 할 수 없으므로 이 equality 검증은 실행 contract와 stdlib validator가 맡는다.

세 repository 모두 staging complete set, `dev`, source SHA, JSON 파싱을 통과한 뒤에만 발행을 시작한다. 먼저 staging 안에 새 manifest를 `pm/tools/hermes/knowledge-graph/graphs/.staging/<runId>/manifest.json.tmp`로 작성·검증한다. 이후 각 complete `.ua` directory를 `pm/tools/hermes/knowledge-graph/graphs/<repository>/runs/<runId>/.ua`로 승격하고, 마지막에 같은 filesystem의 **원자적 rename**(atomic rename)으로 `manifest.json.tmp`를 `pm/tools/hermes/knowledge-graph/graphs/manifest.json`으로 교체한다. 새 manifest의 세 entry는 동일한 `runId`와 검증된 source SHA를 반드시 기록한다.

하나라도 실패하면 불완전한 staging을 정리하거나 그대로 ignore한다. active manifest를 변경하지 않는다. staging은 Git에 추가하지 않는다. durable graph와 baseline은 docs의 `pm/tools/hermes/knowledge-graph/graphs/`에만 남긴다.

## 실행 결과와 외부 발행 안전선

실행의 마지막 메시지는 성공·변경 없음·실패 어느 경우에도 `resultSchemaPath`에 맞는 JSON 하나여야 한다. repository `status`는 분석·검증 성공 여부만 뜻하는 `success` 또는 `failed`이고, 변경 여부는 필수 boolean `changed`로 분리한다. top-level `success`는 세 repository가 모두 `success`, validation passed, non-null artifact이고 하나 이상 `changed: true`일 때만 `manifestPromoted: true`다. top-level `no_changes`는 세 repository가 모두 `success`, validation passed, existing artifact reference이고 모두 `changed: false`일 때만 `manifestPromoted: false`다. **실패해도** 세 repository entry와 `manifestPromoted: false`를 포함한다. source SHA를 캡처하지 못한 entry는 `sourceSha: null`, artifact를 만들지 못한 entry는 path `null`로 명시하고, `failure`에 원인을 기록한다. 비밀정보, credential, Slack 원시 payload, 원시 agent transcript는 결과·graph·baseline·manifest에 기록하지 않는다.

발행 대상 branch 이름은 `automation/knowledge-graph-<runId>`이고 대상은 `main`이다. 이 branch는 docs 저장소에서만 다룬다. 위험한 sandbox 우회 옵션과 자동 승인 우회 옵션은 사용하지 않는다. 외부 `push`, PR 생성·병합, Slack 전송은 운영자 승인으로 3회 파일럿이 성공하기 전까지 **금지**다.
