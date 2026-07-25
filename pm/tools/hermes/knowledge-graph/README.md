# Hermes 지식 그래프 운영

갱신: 2026-07-26

> 파일 위치는 [INDEX.md](INDEX.md), graph 저장 구조는 [graphs/README.md](graphs/README.md)를 본다.

Hermes가 매일 Codex one-shot 분석을 시작하고, launcher/publisher가 결과 검증과 docs Git 발행을 **결정론적으로** 소유하기 위한 운영 경계다. Codex는 `dev`의 disposable checkout을 분석하고 이 bundle의 staging에만 쓴다. Codex가 branch, commit, push, PR, merge 또는 Slack 전송을 하지 않는다.

## 적용 상태와 고정 경계

이 문서는 승인된 설계이며, cron 설치·push·PR·merge·Slack 전송은 아직 적용하지 않았다. 다음 순서가 모두 증빙되기 전에는 외부 발행을 켜지 않는다.

1. launcher `--dry-run` 성공
2. 운영자가 시작한 실제 분석 3회가 연속으로 성공하고 결과·검증·staging/manifest 증빙을 검토
3. 별도 Proposal에서 Git 발행과 `#공지` 알림을 승인

그 전에는 publisher의 Git 원격 쓰기, PR 생성, squash auto-merge와 Slack `#공지` 전송을 모두 비활성으로 유지한다. `manifest.json`의 `externalPublication` 값도 이 gate를 표현한다. Hermes는 Slack Gateway의 질의응답과 실행 상태를 담당하고, `main` 반영을 확인한 뒤에만 notifier를 호출한다.

입력은 `/home/soma/Project/heymoa-server`, `/home/soma/Project/heymoa-web`, `/home/soma/Project/heymoa-ai`의 remote `dev`뿐이다. 코드 repository의 checkout·branch·commit·push를 변경하지 않는다. docs의 이 bundle과 [`graphs/`](graphs/README.md)만 산출물 Git SSOT다.

## 운영자 bootstrap (아직 실행하지 않음)

Hermes host에는 사람이 작업하는 `/home/soma/Project/docs`가 아니라 `docs/main`에서 만든 **clean runtime worktree** 한 개를 둔다. 외부 Git 발행을 추가하는 후속 wrapper는 이 worktree가 clean이고 `main`과 일치하는지 확인하며, untracked 파일·local commit·다른 branch가 있으면 실행을 중단해야 한다. 이전 run의 `runs/`, `logs/`, `.staging/`은 Git ignore 대상이지만, clean 검사를 우회하는 이유가 되지 않는다.

host secret store 또는 service manager에만 다음 환경변수를 설정한다. 값, token, channel ID, raw Slack payload는 이 저장소·로그·결과 JSON에 쓰지 않는다.

| 변수 | 용도 | 로그 규칙 |
|---|---|---|
| `HERMES_KG_RUNTIME_WORKTREE` | clean docs runtime worktree 절대 경로 | 경로만 허용 |
| `HERMES_KG_LOG_DIR` | host 전용 Hermes wrapper 로그 경로 | credential 금지 |
| `HERMES_KG_GITHUB_TOKEN` | gate 통과 후 docs 원격 발행용 단기 token | 출력·Git URL 삽입 금지 |
| `HERMES_KG_SLACK_ANNOUNCE_CHANNEL_ID` | gate 통과 후 `#공지` notifier 대상 | 출력 금지 |

최소 권한은 다음과 같다. pilot 전 launcher에는 GitHub `Contents: Read`만 주고, publisher가 gate 뒤에 승인되면 대상 `docs` repository에만 `Contents: Write`, `Pull requests: Write`를 추가한다. auto-merge 권한은 `main` 보호 규칙과 required check를 우회하지 않는다. Slack은 Gateway Q&A에 필요한 최소 read scope와, 승인 뒤 `#공지` 한 채널에만 보내는 `chat:write`를 분리한다. Slack 관리·채널 생성·다른 채널 전송 권한은 주지 않는다.

## 수동 dry-run과 3회 pilot

runtime worktree에서 다음은 Codex를 실행하지 않고 argv·mode·result/log path만 출력한다.

```bash
cd "$HERMES_KG_RUNTIME_WORKTREE"
python3 pm/tools/hermes/knowledge-graph/run.py --dry-run
```

출력 argv에는 clean runtime worktree를 지정하는 `-C`, disposable checkout만 허용하는 `--add-dir`, `--ephemeral`, `--json`, `--output-schema`, `workspace-write` sandbox가 모두 있어야 한다. launcher는 Codex를 최대 4시간 실행하고 timeout을 exit `124`로 기록한다.

pilot은 운영자가 한 번씩 수동으로 Hermes native script를 시작한다. 매 회 다음을 기록·검토한다: 실행 시각(Asia/Seoul), `runId`, 세 `origin/dev` SHA, schema 결과, complete staging `.ua` set 검증, `manifestPromoted: false`, runtime worktree clean 여부와 실패 원인(있다면). 실제 pilot 중에도 remote Git/Slack side effect는 허용하지 않는다. 3회 모두 통과해도 자동 활성화가 아니라, 이 증빙을 붙인 Proposal 승인 후에만 publisher와 notifier gate를 바꾼다.

## 결정론적 publisher와 Slack notifier

[`publisher.py`](publisher.py)는 Codex 마지막 메시지의 JSON을 [`result.schema.json`](result.schema.json)과 추가 equality 검증으로 확인한다. 세 repository의 같은 `runId`, `dev`, source SHA, complete **staging** `.ua`, `status: success`, validation passed와 `manifestPromoted: false`가 전부 맞을 때만 `--promote`로 durable graph와 manifest를 승격할 수 있다. 기본 동작은 validation-only이며, GitHub·Git·Slack 호출은 구현하지 않았고 항상 disabled다.

외부 발행을 별도 승인 뒤에 추가한다면 순서는 `clean main 재확인 → validation 재실행 → docs-only commit → push → main 대상 PR → required check → squash auto-merge → main SHA 재확인 → #공지 notifier`여야 한다. 현재 `publisher.py`에는 이 external side effect가 없으며, `no_changes`와 `failed`는 durable promotion·Git 발행을 만들지 않는다. notifier가 승인된 뒤에는 `no_changes`도 세 dev branch가 최신이라는 한 줄을 보내고, 실패는 마지막 정상 run과 실패 단계를 알린다. main 반영 확인보다 변경 성공 notifier가 앞서는 것은 실패다.

## Cron 예시 (설치하지 않음)

다음은 홈서버에서 승인 후 등록할 **예시**다. Hermes native cron의 `--no-agent --script` job이 clean runtime worktree에서 launcher wrapper만 호출한다. Gateway timezone `Asia/Seoul`에서 `0 3 * * *`은 매일 03:00을 뜻한다. 일요일 full/그 외 incremental 판정은 launcher가 한다.

```bash
hermes cron create "0 3 * * *" \
  --name "heymoa-knowledge-graph" \
  --script "hermes_job.py" \
  --no-agent \
  --workdir "$HERMES_KG_RUNTIME_WORKTREE" \
  --deliver local
```

wrapper의 허용 동작은 `HERMES_KG_RUNTIME_WORKTREE`로 이동해 `python3 pm/tools/hermes/knowledge-graph/run.py`를 실행하고 결과를 publisher에 넘기는 것뿐이다. Hermes destructive mode, Codex sandbox/approval 우회 옵션, code repository 쓰기 명령은 사용하지 않는다. 실제 설치 전에는 해당 Hermes 버전의 `--no-agent --script` 문법과 service account의 환경변수 전달을 dry-run으로 다시 확인한다.

## 실패 복구 (자동 rollback 없음)

실패하면 publisher와 notifier를 멈추고 기존 `main`과 active manifest를 그대로 둔다. 실패 JSON, host 로그, `runId`, source SHA와 validation 결과를 확인한 뒤 runtime worktree를 다시 clean `main`으로 준비하고 **새 runId**로 수동 재시도한다. 이미 main에 반영된 변경을 자동으로 되돌리지 않는다. 잘못된 반영은 실제 main·manifest·PR 상태를 다시 읽어 별도 수정 Proposal로 처리한다.
