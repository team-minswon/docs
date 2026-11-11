# APP-1525 채팅 턴 취소 — 프로세스당 구독기 하나와 공통 확인

PRD: `../../prd.md` · 계약: `contracts/specs/asyncapi-server-ai.yml` 「취소」, 채널 `agentChatTurnCancel`

## 결정

1. **등록부.** `TurnRunService` 가 `turn_id → asyncio.Task` 맵을 가진다. `_run` 시작에 넣고 `finally` 에서 뺀다.
   같은 턴이 겹쳐 돌지 않는다(server 의 쓰기 소유권·실행 생존 키가 막는다)는 전제이고, 뺄 때 자기 태스크일 때만 뺀다.
2. **취소 경로 하나(`_stop`).** 드레인이 이미 끊었거나(`_cut`) 이미 취소 중(`cancelling()`)이거나 이미 멈추는 중
   (`_stopping`)이면 아무것도 안 한다. 아니면 `_stopping` 에 넣고, 경로(`notify`·`sweep`)와 본 시각·키 시각을
   기록하고 `cancel()` 한다. 두 경로가 겹쳐도 한 번만 끊긴다.
3. **`CancelledError` 분기.** 임대 상실이 먼저(지금과 같음), 다음이 「`_stop` 이 기록한 사용자 중지」이고 그 태스크에
   닿은 취소가 그것 하나(`cancelling() <= 1`)면 삼키고 `stopped_notify`/`stopped_sweep` 으로 끝낸다. 중지로 정리하는 중에
   종료가 같은 태스크를 또 취소했으면 그 취소는 올린다(옛 코드에도 있던 구멍). 나머지(드레인·종료)는 지금처럼 올린다.
4. **구독기(프로세스당 하나).** 공용 풀에서 연결 하나를 구독 전용으로 문다(명령 연결과 섞이지 않는다). 풀의
   `socket_timeout`(5초)에 걸리지 않게 `get_message(timeout=1초)` 반복으로 받는다 — 이 값이 읽기 상한을 대신한다.
   끊기면 지수 백오프(0.5초부터 상한 30초)로 다시 구독한다. 본문을 못 읽거나 등록부에 없는 턴이면 버린다. 실패는 관측으로 센다.
5. **공통 확인 루프(프로세스당 하나).** 조회가 끝난 뒤 설정한 **간격**(기본 3초)을 쉬고, 등록부가 비어 있지 않으면 키들을
   `MGET` 한 번으로 읽어 값이 있는 턴을 `_stop(sweep)`. 조회 실패는 관측으로 세고 다음 간격 뒤에 다시 본다.
   **간격은 감지 상한이 아니다** — 조회가 느리거나 실패하면 그만큼 늦는다. 그동안에는 프레임을 쓸 때마다 보는 키 확인이
   더 쓰지 않게 막는다.
6. **수명.** 두 태스크는 앱 수명 주기에서 시작하고, 드레인이 끝난 뒤 멈춘다(드레인 중에도 중지는 닿아야 한다).
7. **관측.** 끝난 이유 `stopped_watch` 를 `stopped_notify`·`stopped_sweep` 둘로 가른다. `stop_lag`(감지→멈춤)는 그대로
   두고, 감지 지연 히스토그램 `heymoa.chat.turn.cancel_detect_lag{path}`(키 시각→감지)를 더한다. 키 값이 시각이
   아니면(옛 server 의 `1`) 감지 지연은 남기지 않는다. 조회 실패 카운터는 `cancel_watch_failure` 이름을 유지한다.

## 검증

- 단위: 알림으로 끊김 / 알림 없이 주기 확인으로 끊김 / 두 경로 중복 시 한 번 / 드레인이 먼저 끊은 턴 무시 /
  다른 프로세스 턴 알림 무시 / 구독 끊김 뒤 재구독 / 감지 지연 기록.
- 계약 대조: 채널 주소가 `agentChatTurnCancel.address` 와 같다.
- 통합(Valkey): 명령 상한보다 오래 조용한 채널에서도 구독기가 `PUBLISH` 를 받고, `MGET` 확인이 값을 돌려준다.
- 짝(server·ai 컨테이너, `tests/e2e/pair/test_chat_cancel_lane.py`): server 공개 API 의 중지가 알림으로 끊긴다 /
  알림 없이 키(값 `1`)만 세우면 주기 확인이 끊는다 / `CLIENT KILL TYPE pubsub` 뒤 다시 구독해 알림으로 끊는다.

---

## Linear 원문 보존 (2026-11-11)

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1525/채팅-턴-취소-프로세스당-구독기-하나와-3초-공통-확인으로-턴별-1초-감시-대체)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

`TurnRunService._run` 은 턴마다 `_watch` 태스크를 만들어 1초마다 취소 키를 `EXISTS` 로 확인합니다. 동시 턴 N 개면 감시 태스크 N 개, 초당 조회 N 번이고 중지 감지가 최대 약 1초 늦습니다. server 가 키를 남긴 뒤 턴 ID 를 Pub/Sub 으로 알리게 되므로, ai 는 알림으로 바로 끊고 유실분만 공통 루프로 보완합니다.

## 하는 것

- [ ] 실행 중인 턴 등록부(`turn_id → 태스크`)를 두고 `_run` 시작·끝에서 등록·해제합니다. 턴별 `_watch` 를 없앱니다.
- [ ] 프로세스당 구독기 하나: 전용 연결로 채널을 구독하고, 등록부에 있는 턴이면 바로 취소합니다. 다른 프로세스의 턴은 무시합니다. 끊기면 백오프 뒤 재구독합니다.
- [ ] 프로세스당 공통 루프 하나: 설정한 주기(기본 3초)마다 등록부 턴들의 키를 한 번에 확인해 있는 턴을 취소합니다.
- [ ] 취소 경로를 함수 하나로 합칩니다. 드레인이 이미 끊은 턴은 건드리지 않고, 두 경로가 겹쳐도 한 번만 끊습니다. `CancelledError` 분기는 감시 태스크 대신 이 경로의 기록으로 사용자 중지를 가립니다.
- [ ] 끝난 이유를 `stopped_notify` / `stopped_sweep` 로 갈라 남기고, server 가 키를 남긴 시각부터 감지까지의 지연을 기록합니다.

## 안 하는 것

* `_APPEND` Lua 의 취소 확인 변경(마지막 방어선이라 그대로 둡니다).
* 도구 실행 중 강제 중단, 드레인·임대 상실 처리 변경.

## 완료 기준

- [ ] 단위 시험: 알림으로 끊김 / 알림 유실 시 공통 루프로 끊김 / 두 경로 중복이어도 한 번 / 드레인이 먼저 끊은 턴은 안 건드림 / 다른 프로세스 턴 알림 무시 / 구독 끊김 뒤 재구독.
- [ ] 채널 이름이 계약과 같은지 대조하는 시험이 통과합니다.
- [ ] `uv run ruff check . && uv run mypy && uv run lint-imports --cache-dir .cache/import-linter && uv run pytest` 통과.

---

* 선행: <issue id="ab1eeccd-9689-4276-acb9-f466c32e27c7" label="APP-1524" href="https://linear.app/minswon/issue/APP-1524/채팅-턴-취소-키를-남긴-뒤-pubsub-으로-턴-id-알림" />(배포 순서 server → ai, 반대여도 공통 루프가 받쳐 안전)
* 후속: 없음
* PRD: docs `projects/PRO-72-채팅-턴-취소-알림-전환/prd.md`
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1525",
  "uuid": "7f1b1058-26a2-432c-857a-246aa5d63ffc",
  "title": "채팅 턴 취소 — 프로세스당 구독기 하나와 3초 공통 확인으로 턴별 1초 감시 대체",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1525/채팅-턴-취소-프로세스당-구독기-하나와-3초-공통-확인으로-턴별-1초-감시-대체",
  "gitBranchName": "feature/app-1525-채팅-턴-취소-프로세스당-구독기-하나와",
  "createdAt": "2026-11-09T08:21:48.970Z",
  "updatedAt": "2026-11-09T09:31:23.423Z",
  "archivedAt": null,
  "completedAt": "2026-11-09T09:31:23.398Z",
  "startedAt": "2026-11-09T08:21:49.034Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-ai",
    "Improvement"
  ],
  "attachments": [
    {
      "id": "89830632-5cc3-4a24-bf56-80d4e9957097",
      "title": "feat: [APP-1525] 채팅 턴 취소 — 프로세스당 구독기 하나와 3초 공통 확인으로 턴별 1초 감시 대체",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/309"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-09T08:21:48.970Z",
      "endedAt": "2026-11-09T09:31:23.417Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-09T09:31:23.417Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-72] 채팅 턴 취소 알림 전환",
  "projectId": "75287fb8-b729-4ae6-b28e-37e9757f355c",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "a0895d69-f625-433c-ac35-3d79516c0bb5",
  "relations": {
    "blocks": [],
    "blockedBy": [
      {
        "id": "APP-1524",
        "title": "채팅 턴 취소 키를 남긴 뒤 Pub/Sub 으로 턴 ID 알림"
      }
    ],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
