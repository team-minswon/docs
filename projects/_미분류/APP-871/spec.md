# 분석 종료 정리의 자기 owner `unclaim` 과 만료 뒤 재배달의 보관 결과 재전송

> 회의·프로젝트 분석 일꾼이 종료될 때 자기가 받은 owner 로만 실행을 되돌리고, server 가 본문을 더 주지 않는 재배달에서도 보관된 종결 결과를 callback 으로 다시 보낸 뒤 메시지를 지운다. 끝나면 인수된 좀비의 종료가 현재 소유자의 실행을 되돌리지 못하고, callback 이 실패했던 결과가 12분 뒤에도 server 로 간다.

- 이슈: [APP-871](https://linear.app/minswon/issue/APP-871) — 후속 [APP-872](https://linear.app/minswon/issue/APP-872) · 관련 [APP-874](https://linear.app/minswon/issue/APP-874)
- 프로젝트: 미분류
- 영향받는 서비스: heymoa-ai
- 계약 변경: 없음. server 와 주고받는 HTTP · SQS 형식은 그대로다
- 근거 계약·ADR: `contracts/specs/openapi3-server.yml` 의 내부 callback 수신(`POST /internal/v1/meeting-analyses/{requestId}/callback` · 프로젝트 요약 callback, server 소유) · heymoa-ai `docs/decisions/2026-09-29-analysis-run-lease.md`(소유 토큰 · 임대 · DB 시계)
- 읽은 문서: docs `origin/main @ 31e804e`, 구현 `heymoa-ai origin/dev @ d678b735`, server `origin/dev @ 08f65ff`

## 문제

두 경로 모두 코드로 확인했고, 운영에서는 아직 밟힌 적이 없다(재수신 0/438건, 인수 0건 — 설계 검토 보고서 c2 §2-C · §6 의 실측).

**종료 정리가 저장된 owner 로 `unclaim` 한다.** `MeetingExecutionService._release_after_shutdown` 과 `ProjectExecutionService._release_after_shutdown` 은 행을 읽어 `RUNNING` 이면 `run.claimed_by` 로 `unclaim` 을 부른다. 자기 owner(`_run` 이 `_identifier()` 로 받은 값)는 쓰지 않는다. 다른 쓰기(`update_region` · `update_result` · `drop_claim` · `_interrupt`)는 모두 자기 owner 를 `_require_owner` 에 넘기므로 이 자리만 소유 토큰 원칙의 예외다.

| 시나리오 | 지금 일어나는 일 |
|---|---|
| A 가 임대를 넘기고(이벤트 루프 정지 · 느린 쓰기) B 가 `reclaim_expired` 로 인수 | A 의 다음 영역 쓰기는 `MeetingRunConflictError` 로 막힌다(정상) |
| 그 상태에서 A 가 배포 SIGTERM 으로 취소 | A 의 정리가 **B 의 owner 로 `unclaim`** → B 의 실행이 `ACCEPTED` 로 돌아가고 영역 결과가 지워진다. B 의 다음 쓰기가 Conflict 로 멈추고 B 의 메시지는 busy 로 남는다 |

결과 한 벌은 유지된다(TERMINAL 은 흡수 상태). 손해는 LLM 호출 낭비와 완료 지연이다.

**본문 조회 None 이면 보관 결과가 있어도 메시지를 지운다.** callback 이 server 5xx · 시간 초과로 실패하면 `execute_queued` 가 예외를 올려 메시지가 남고 가시성 만료 뒤 다시 온다. 재배달이 server 의 12분 한도를 넘기면 server 는 본문 조회에 `*_REQUEST_NOT_FOUND` 404 를 주고, `MeetingAnalysisQueueService` · `ProjectAnalysisQueueService` 는 `requests.fetch` 의 None 을 보고 run 행을 보지 않은 채 참(삭제)을 돌려준다. ai 의 `meeting_analysis_runs` · `project_analysis_runs` 에는 TERMINAL 행과 결과가 남지만 server 로 가지 않는다.

server 의 callback 수신은 만료 검사가 없고, 이미 본문이 있으면 같은 본문에 204 · 다른 본문에 409 를 준다(`ReceiveMeetingAnalysisCallbackService.kt:44-50`, `ReceiveProjectSummaryCallbackService.kt:33-34`). 그래서 늦게 보내도 저장되고, 이미 받은 것을 또 보내도 204 다.

**callback 을 받았는지는 ai 에 기록이 없다.** 실행 행에 callback 전달 표식 칸이 없다. 지금의 TERMINAL 재전달 경로(`_execute` 에서 `taken.status is not ACCEPTED` 면 `_notify_result`)도 표식 없이 매번 다시 보낸다.

## 설계

### 종료 정리는 자기 owner 로만

`_run` 이 받은 `owner` 를 `_release_after_shutdown` 에 넘기고, 행을 먼저 읽지 않고 `runs.update(run_id, unclaim(owner))` 한 번으로 끝낸다. 소유자 비교는 지금처럼 `MeetingAnalysisRunDto.unclaim` · `ProjectAnalysisRunDto.unclaim` 의 `_require_owner` 가 행 잠금 아래에서 한다(`AnalysisRunDao.update` 가 `FOR UPDATE` 로 잠근 트랜잭션). 읽고 따로 쓰면 그 사이에 인수될 수 있어 두 번 가지 않는다.

`MeetingRunConflictError` · `ProjectRunConflictError` 가 나면(저장된 owner 가 다르거나 이미 TERMINAL) 상태와 결과를 바꾸지 않고 INFO 로그 한 줄과 카운터 하나만 남긴다. 그 밖의 예외와 시간 초과는 지금처럼 WARNING 이다.

```mermaid
sequenceDiagram
    participant A as 일꾼 A (owner a)
    participant DB as 실행 행
    participant B as 일꾼 B (owner b)
    A->>DB: claim(a)
    Note over A: 임대 만료
    B->>DB: reclaim_expired → claim(b)
    Note over A: SIGTERM 취소
    rect rgb(255, 235, 235)
    A-xDB: 지금: unclaim(저장된 b) → B 의 실행이 ACCEPTED
    end
    rect rgb(235, 255, 235)
    A->>DB: 바꾼 뒤: unclaim(a) → Conflict → INFO + 카운터, 행 불변
    end
    B->>DB: update_region(b) 계속 성공
```

카운터 자리는 lane 마다 있는 것을 쓴다. 프로젝트는 `_measure("release", …)` 가 `heymoa.project_analysis.stage` 에 `outcome` · `error_type` 으로 센다(`ProjectStage` 에 `release` 를 더한다). 회의는 `MeetingAnalysisObserver` 에 release 결과 카운터를 하나 더하고 서비스가 `report_regions` 처럼 콜백으로 받는다.

### 본문 None 이면 보관 결과를 다시 보낸다

큐 서비스는 `requests.fetch` 가 None 이면 실행 서비스의 재전송 경로를 부른다. 실행 서비스는 `request_id` 로 행을 찾아(`find_by_request_id` 를 두 보관소 port 에 더한다 — `request_id` 가 PK 다) TERMINAL 이면 보관 결과로 callback 을 보내고 참을 돌려준다. 행이 없거나 TERMINAL 이 아니면 지금처럼 INFO 로그를 남기고 참이다(메시지 삭제).

보낼 곳은 행의 `callback_url` 로 `TrustedOrigins.target_for` 가 정한다. 토큰은 보관하지 않으므로(port docstring) 접수 때와 같은 규칙으로 다시 만든다. 큐 서비스가 그 함수를 받아 실행 서비스에 넘긴다.

전송 성공·거절 분기는 notifier 가 이미 갖고 있다(`HttpMeetingResultNotifier` · `HttpProjectResultNotifier`: 204 만 성공, 400 · 404 · 409 는 `close_on_final_rejection` 이 닫음, 나머지는 예외). 예외면 큐 서비스가 그대로 올려 메시지가 남고, 다음 재배달이 같은 경로로 다시 보낸다.

**callback 확인 표식은 두지 않는다.** 이슈는 「callback 이 확인되지 않았으면」 재전송하라고 적었지만 ai 에 그 표식이 없고, server 가 같은 본문에 204 로 멱등하므로 표식 없이 매번 보내도 결과가 같다. 이 경로는 만료 뒤 재배달에서만 밟히고 그 빈도는 callback 실패 횟수 이하다. 기존 TERMINAL 재전달 경로와 같은 판단이다.

```mermaid
flowchart TD
    M[메시지 수신] --> F{server 본문 조회}
    F -->|본문| E[execute_queued 그대로]
    F -->|None| R{request_id 의 run 행}
    R -->|없음 · ACCEPTED · RUNNING| D1[INFO, 메시지 삭제]
    R -->|TERMINAL| N[보관 결과로 callback]
    N -->|204 · 최종 거절| D2[메시지 삭제]
    N -->|5xx · 시간 초과| K[예외 → 메시지 남김 → 재배달]
```

### 롤링 배포 호환

DB 칸과 큐 메시지 형식을 바꾸지 않는다. 옛 일꾼과 새 일꾼이 같은 행을 다룰 때 — 옛 일꾼의 종료 정리는 여전히 저장된 owner 로 `unclaim` 할 수 있으나(기존 결함) 새 일꾼의 쓰기는 지금과 같은 소유 토큰 규칙으로 막히거나 통과한다. 새 일꾼의 재전송은 server 의 기존 callback 엔드포인트를 그대로 부른다. 되돌려도(새 → 옛) 행 모양이 같아 그대로 돈다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 행을 읽어 `claimed_by == owner` 일 때만 `unclaim` | 읽기와 쓰기 사이에 인수되면 같은 구멍이 남는다. 행 잠금 아래의 `_require_owner` 한 번이 더 짧고 정확하다 |
| DAO 의 UPDATE 문에 `WHERE owner = :owner` 를 직접 넣기 | `AnalysisRunDao.update` 는 행을 잠그고 Dto 규칙을 적용하는 한 가지 방식이고 `_require_owner` 가 그 조건이다. SQL 조건을 따로 두면 같은 규칙이 두 벌이 된다 |
| 실행 행에 `callback_delivered_at` 칸을 더해 확인된 것만 재전송 | 마이그레이션과 옛·새 일꾼의 칸 불일치가 생기고, server 가 멱등이라 얻는 것이 호출 한 번 절약뿐이다 |
| 본문 None 이면 메시지를 남겨 재배달하게 두기 | server 가 계속 404 를 주므로 DLQ 까지 반복만 한다 |
| 큐 서비스가 보관소를 직접 읽어 notifier 를 부르기 | 결과 전달은 실행 서비스의 일이고 TERMINAL 재전달 경로가 이미 거기 있다. 두 벌을 만들지 않는다 |

## 범위 밖

- 임대 갱신과 가시성 연장 시한·재시도: [APP-872](https://linear.app/minswon/issue/APP-872). 이 이슈는 시간 값을 바꾸지 않는다.
- server 의 12분 만료 기록과 늦은 callback 구분: [APP-874](https://linear.app/minswon/issue/APP-874).
- 전사 색인 `replace_all` 의 판 단위 버전 비교: 별건(이슈 본문의 「안 하는 것」).
- 옛 일꾼이 저장된 owner 로 `unclaim` 하는 결함은 배포가 끝나야 사라진다. 배포 중 한 번은 밟힐 수 있고 그때의 손해는 지금과 같다.

## 실패와 되돌리기

| 실패 | 감지 | 영향 · 복구 |
|---|---|---|
| 종료 정리가 Conflict 로 끝남(의도된 거절) | INFO 로그 「다른 소유자」 + lane 카운터(`outcome=conflict`) | 현재 소유자 실행은 그대로. 복구 없음 |
| 재전송 callback 이 5xx · 시간 초과 | 큐 소비자의 handler 실패 로그 · `heymoa.queue.handler_failure` | 메시지가 남아 가시성 만료 뒤 다시 온다. 재배달 상한(DLQ)까지 반복 |
| 재전송 callback 이 400 · 409 | notifier 의 ERROR 로그(`close_on_final_rejection`) | 메시지 삭제. server 쪽은 거절 기록(400) 또는 다른 본문 보관(409). 사람이 본다 |
| `find_by_request_id` 조회 오류 | 예외가 올라가 메시지가 남는다 | 다음 재배달에서 다시 시도 |

되돌리기: 코드만 바뀌고 데이터 모양이 그대로라 이전 이미지로 돌리면 끝이다. 못 되돌리는 지점은 없다 — 재전송이 server 에 저장한 늦은 callback 은 server 가 이미 수락하던 동작이다.

사용자 결정: 감독 지시로 callback 확인 표식 없이 멱등 재전송을 택한다. 받는 위험은 만료 뒤 재배달마다 callback 을 한 번 더 보내는 것(204 로 끝남)이다.

## 열린 질문

- [ ] 없습니다

## 성공 기준

- [ ] 인수된 뒤(다른 owner 가 `claim`) 취소된 실행의 종료 정리가 현재 소유자 run 의 `status` · `claimed_by` · 결과를 바꾸지 않는다 — 회의 · 프로젝트 단위 시험과 DB 통합 시험
- [ ] run 이 TERMINAL 이고 `requests.fetch` 가 None 인 수신에서 notifier 가 보관 결과로 한 번 호출되고 핸들러가 참(삭제)을 돌려준다 — 두 lane 단위 시험
- [ ] 위 수신에서 notifier 가 예외를 올리면 핸들러가 그 예외를 올려 메시지가 남는다
- [ ] run 이 TERMINAL 이 아니거나 없으면 지금처럼 INFO 로그만 남기고 참이다
- [ ] `uv run ruff check . && uv run mypy && uv run lint-imports --cache-dir .cache/import-linter && uv run pytest` 통과

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

- 구현: heymoa-ai PR #248, dev `dab006b5`(2026-10-05). 브랜치 `fix/app-871/shutdown-owner-callback-resend`, plan 은 ai 저장소 `docs/issues/APP-871-shutdown-owner-callback-resend/plan.md`.
- 배경: 두 결함 모두 운영에서 아직 실행된 적이 없다(재수신·인수 0건). 다만 배포가 하루 6회 안팎이라 언제든 밟을 수 있다. callback 이 server 5xx·시간 초과로 실패한 메시지는 90~120초 뒤 다시 전달되고, server 의 12분 한도는 회의는 `createdAt`, 프로젝트는 `generationRequestedAt` 기준이다.
- 범위 밖으로 둔 이유: 전사 색인 `replace_all` 의 판 단위 버전 비교는 별건이다. 같은 요청의 좀비는 입력이 같아 멱등이고, 위험은 서로 다른 요청의 낡은 색인이라 소유 토큰이 아니라 버전 비교가 필요하다.
- 검증: ruff·mypy·import-linter 통과. 전체 pytest 4,161건 통과, 5건 실패는 모두 `test_task_definitions.py`(인프라 스크립트 시험)이고 BSD sed 비호환으로 이 변경 이전부터 실패한다. 머지 직전 관련 시험 735건 통과.
- 미확인: 이슈 종료(2026-10-05) 시점에는 배포 전이라 운영 동작을 확인하지 못했다. 이후 ai Deploy run 37282244962(SHA `de02d341`, td `heymoa-ai:49`, 2026-10-05)부터 운영에 나갔다(워크플로 기록). 운영 동작 확인은 이슈에 기록되지 않았다.
