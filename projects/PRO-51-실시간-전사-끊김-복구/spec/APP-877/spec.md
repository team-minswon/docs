# 전사 글자 보존·재연결 지표의 버려진 발화와 포기한 재연결 집계

> 서버가 확정 전에 버린 발화와 30초 창이 끝나도록 못 붙은 세션이 `transcription.gap.duration`·`transcription.reattach.completed`에 들어가, 두 지표가 사용자가 잃은 글자와 끝내 못 붙은 재연결을 포함한다.

- 이슈: [APP-877](https://linear.app/minswon/issue/APP-877)
- 프로젝트: [PRO-51 실시간 전사 끊김 복구](../../prd.md)
- 영향받는 서비스: heymoa-server (대시보드·알람은 범위 밖, 아래 「기존 지표를 쓰는 곳 확인」)
- 계약 변경: 없음. REST·WebSocket 계약과 DB 스키마는 그대로이고 지표 라벨 값만 는다
- 근거 계약·ADR: 없음
- 근거: [observability.md](../../docs/observability.md) 계측 표 · [slo.md](../../docs/slo.md) 녹음 전사 줄
- 읽은 문서: docs `origin/main @ 31e804e`, server `origin/dev @ 08f65ffa`

## 문제

지표가 세는 것은 서버가 기록한 것뿐이라 두 SLI가 서버가 버린 것을 모른다.

| 지표 | 세는 것 | 안 세는 것 | 코드 위치 |
|---|---|---|---|
| `transcription.gap.duration{kind}` (글자 보존) | `transcript_gaps` 행이 새로 늘어난 길이 | 확정 전에 버린 발화 두 경로. ERROR 로그만 남는다 | `UtteranceWriter.persist` 의 대기열 상한 초과, `UtteranceWriter.accept` 의 `discardedPartials` |
| `transcription.reattach.completed{slo}` (재연결) | 재부착해서 `connected` 를 넘긴 세션의 `met`/`missed` | 창이 끝나도록 못 붙고 워치독이 닫은 세션 | `TranscriptionStreamHandler` 의 부착 처리, `CloseStaleTranscriptionSessionsService` |

두 경로 모두 로그 한 줄이 전부여서 대시보드의 「공백 기록」 패널(로그 `전사 공백 기록` 집계)에도 안 잡힌다. 두 지표는 실제보다 좋게 나온다.

기존 신호 확인 결과(코드 확인, 운영 표본은 열지 않음):

- 포기한 세션은 `transcription.session.interrupted{reason=HEARTBEAT_TIMEOUT}` 로 이미 센다. 그러나 이 사유는 워치독(창 만료)뿐 아니라 같은 사람이 새로 시작해 옛 세션을 닫는 경우(`OpenSessionTakeover`)에도 붙는다. 이 값 하나로 「창이 끝났다」를 판정하면 새로고침 재시작까지 missed 로 센다.
- 창 만료는 `CloseStaleTranscriptionSessionsService.closeAbandoned` 에서 `session.isAbandoned(now, window)` 를 통과한 세션만 닫으므로 이 자리가 「창이 끝나도록 못 붙음」과 일치한다.
- `transcript_gaps.kind` 는 DB CHECK 제약(`ck_transcript_gaps_kind`)과 전사 조회 응답(`TranscriptResponse`)에 쓰이는 영속 값이다. 버린 발화는 행이 아니고 화면에 갭으로 내려가지도 않는다.

## 설계

### 버려진 발화를 `gap.duration` 에 넣기

`gap.duration` 의 `kind` 라벨에 값 둘을 더한다. 값은 `TranscriptGap.Kind` 에 넣지 않고 `TranscriptionMetrics` 안에 둔다(결정 1).

| `kind` | 언제 | 센 길이 |
|---|---|---|
| `queue_overflow` | DB 에 못 닿아 줄에 쌓인 발화가 상한을 넘어 가장 오래된 것을 버릴 때 | 버린 발화의 `endedAtMs - startedAtMs` |
| `discarded_partial` | 발화 끝 표시에서 낼 발화가 없는데 확정 전 토큰만 버릴 때 | 버린 확정 전 토큰들의 회의 축 구간(처음 시작~마지막 끝) |

- 길이는 발화 시간이다(결정 2). 글자 수나 토큰 수가 아니다. `gap.duration` 이 밀리초 누적이고, 같은 SLI 의 다른 kind 와 합산되기 때문이다.
- `queue_overflow` 는 이미 `Utterance` 가 회의 축 시작·끝을 갖고 있어 새 계산이 없다.
- `discarded_partial` 은 `UtteranceAccumulator.accept` 가 `discardedPartials`(개수)만 돌려주므로 같은 자리에서 구간 길이도 돌려주게 한다. 변환은 `take` 와 같은 규칙(끝은 배타적이라 끝 1ms 가 속한 구간으로 되짚는다)을 쓴다.
- 기록은 `UtteranceWriter` 가 `metrics.transcriptGap` 계열 호출로 한다. 기존 ERROR 로그는 남긴다(알림 규칙 `heymoa error logs` 가 이 로그를 본다).
- 행(`transcript_gaps`)은 만들지 않는다. 버린 발화는 S3 에서 되살릴 수 없는 글자 유실이 아니라 이미 업체가 받아 적은 글자를 서버가 버린 것이어서 「소리는 있는데 글자가 빈 구간」과 성격이 다르고, 행을 만들면 전사 조회 계약이 바뀐다.

### 포기한 재연결을 missed 로 세기

`transcription.reattach.completed` 에 `reason=abandoned`, `slo=missed` 한 건을 더한다(결정 3).

- 세는 곳: `CloseStaleTranscriptionSessionsService.closeAbandoned` 에서 `interruptHandler.interrupt` 가 세션을 실제로 닫았을 때(true). 판정은 이미 잠금 아래 `isAbandoned` 로 끝나 있다.
- `traffic` 은 `sessionInterrupted` 와 같은 값(`trafficOf(note.projectId)`)을 쓴다. 트랜잭션 안에서 불리므로 커밋 뒤에 센다(`sessionInterrupted` 와 같은 방식).
- 분모(met+missed)에 들어가므로 SLI `met/(met+missed)` 가 내려간다. `reason` 값 `abandoned` 는 `ReconnectReason`(브라우저 헤더로 오는 값의 enum)에 넣지 않는다. 브라우저가 보낼 수 있는 값이 늘면 안 된다.
- 기동 때 0 으로 내보내는 계열에 `abandoned`·`missed` 를 더한다(APP-716 규칙).
- `OpenSessionTakeover` 가 창 만료를 보고 닫는 경로(`isAbandoned`)는 세지 않는다(결정 4).

### 기존 지표를 쓰는 곳 확인

이름은 바뀌지 않는다. 라벨 값만 는다. 값이 늘어서 깨질 수 있는 것은 `kind`·`reason` 으로 묶거나 거르는 쿼리다. 확인 방법:

1. 지표 이름으로 대시보드·알림 규칙의 쿼리를 읽는다: Grafana MCP 의 `get_dashboard_panel_queries`(`heymoa-transcription`)와 `alerting_rules_read`.
2. `transcription_gap_duration_total`·`transcription_reattach_completed_total` 이 쿼리에 있으면 `kind=~`·`reason!=`·`by (reason)` 의 매처가 새 값을 어떻게 다루는지 읽는다.
3. 로그 기반 패널(「공백 기록」·「봉인 결과 · 공백 종류」)은 `전사 공백 기록` 로그 문구에 의존한다. 이번 변경은 그 로그를 만들지도 바꾸지도 않는다.

확인 결과(2026-10-05 Grafana 읽기 전용 조회, 대시보드 `heymoa-transcription` 과 알림 규칙 4개 전체):

- 대시보드의 재부착 달성률 패널은 `reason!="server_reattach"` 와 `reason="server_reattach"` 로 두 번 계산한다. `abandoned` 는 앞쪽 패널에 들어가 달성률이 내려간다 — 의도한 변화이다.
- `transcription_gap_duration_total` 을 쓰는 패널·알림은 없다. 대시보드 공백 패널은 로그를 센다.
- 알림 규칙은 리소스 3종과 error 로그 1종뿐이고 이 두 지표를 안 쓴다.
- 이 결과는 PR 설명에 다시 적는다. 구현 시점에 쿼리가 바뀌었을 수 있으므로 PR 전에 한 번 더 읽는다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| `TranscriptGap.Kind` 에 새 값을 추가해 `transcript_gaps` 행으로 남김 | DB CHECK 제약 변경(마이그레이션)과 전사 조회 응답의 `kind` 값 확장이 따른다. 지표 정정에 비해 영향이 크고, 버린 발화는 오디오 구간이 아니다 |
| `gap.duration` 대신 새 카운터(`transcription.utterance.dropped`)로 셈 | 글자 보존 SLI 의 분자가 한 지표에 있다는 전제가 깨지고, 이슈 본문이 `gap.duration` 의 새 kind 를 요구한다 |
| 발화 길이 대신 글자 수·토큰 수를 센다 | 같은 지표의 다른 kind 와 단위(ms)가 달라 합산할 수 없다 |
| `session.interrupted{reason=HEARTBEAT_TIMEOUT}` 를 그대로 missed 로 | 새로 시작해 옛 세션을 닫는 경우가 섞여 오탐이 난다 |
| 워치독과 `OpenSessionTakeover` 양쪽에서 센다 | 두 번째는 창이 끝난 세션을 워치독보다 시작 요청이 먼저 닫는 드문 경우이다. 세는 자리가 하나 더 늘고 그 건수를 표본으로 확인하지 못했다. 열린 질문에 둔다 |
| `reason` 에 `ReconnectReason.ABANDONED` 추가 | 브라우저 헤더 파서(`ReconnectReason.parse`)가 그 값을 받게 되어 클라이언트가 지표를 오염시킬 수 있다 |

## 결정

사용자에게 물을 수 없어 코드 근거로 가장 보수적인 쪽을 골랐다. 검토 때 바꾸면 된다.

1. 새 kind 이름: `queue_overflow`, `discarded_partial`. 영속 enum 을 건드리지 않고 지표 라벨에만 둔다.
2. 버려진 발화 길이: `endedAtMs - startedAtMs`(회의 축, 업체가 보고한 발화 구간). 발화 사이 침묵은 센 길이에 안 들어간다 — 글자가 있던 시간만 센다.
3. 포기 판정: 기존 `isAbandoned` 통과 후 워치독이 닫은 세션. 새 신호를 만들지 않는다. 기존 `interrupted` 사유는 새로 시작해 닫은 경우가 섞여 쓰지 않는다.
4. 시작 요청 경로의 창 만료 종료는 세지 않는다. 놓치는 쪽(지표가 좋게 나옴)으로 틀리지만 오탐으로 틀리는 것보다 설명하기 쉽다.

## 범위 밖

- 목표 값(글자 보존 99.5%, 재연결 3초 99%)은 그대로다.
- web 이 포기 시점에 보내는 비콘(`droppedMs`)을 server 로 받는 일은 web 레포 별건이다.
- Grafana 대시보드·알람 수정. 쿼리 변경이 필요하면 별도 이슈다.
- `observability.md`·`slo.md` 의 정의 문구 수정은 사람이 하는 docs PR 이다(정본). PR 설명에 바뀐 정의를 적어 넘긴다.
- `OpenSessionTakeover` 경로 집계(결정 4).

## 실패와 되돌리기

- 감지: 새 라벨 값 계열이 기동 직후 0 으로 보여야 한다. 대기열 초과는 운영에서 드물어(상한 200건) 한동안 0 일 수 있다. 0 이 정상이다.
- 지표만 바뀐다. 데이터·계약·DB 를 바꾸지 않아 되돌리기는 revert 와 재배포이고 이미 기록된 계열은 시계열 보존 기간이 지나면 사라진다.
- 알려진 오차: 포기한 재연결은 한 세션을 한 번 센다(재연결 시도 수가 아니다). `reattach.completed` 의 단위는 원래 「재부착 한 번」이라 분모에 단위가 섞인다. 세션 한 건이 시도 여러 번을 대표한다는 뜻이고, 목표 달성률은 보수적으로(낮게) 나온다.
- `discarded_partial` 은 업체가 확정 전 토큰만 내고 발화 끝을 보낸 경우를 센다. 정상 전이를 세지 않도록 기존 `discardedPartials` 의 조건(낼 발화가 없을 때만)을 그대로 쓴다.

## 열린 질문

- [ ] 시작 요청 경로 창 만료 종료의 운영 건수. 확인: `session.interrupted{reason=HEARTBEAT_TIMEOUT}` 와 워치독 로그(`버려진 전사 세션 종료 완료`)의 건수 차이. 크면 결정 4 를 다시 본다.
- [ ] 글자 보존 SLI 의 분모가 되는 지표(기록된 오디오 시간)가 `gap.duration` 과 같은 단위인지. 이 레포에서는 분모 정의를 찾지 못했다 — `slo.md` 정본 확인은 사람이 한다.

## 성공 기준

- [ ] 대기열 상한을 넘겨 발화를 버리는 시험에서 `gap.duration{kind=queue_overflow}` 가 그 발화의 구간 길이만큼 늘어난다.
- [ ] 발화 끝 표시에서 확정 전 토큰만 버리는 시험에서 `gap.duration{kind=discarded_partial}` 가 늘고, 낼 발화가 있었던 경우에는 늘지 않는다.
- [ ] 워치독이 창이 끝난 세션을 닫는 시험에서 `reattach.completed{reason=abandoned, slo=missed}` 가 한 건 늘고, 창 안의 세션이나 이미 닫힌 세션은 늘지 않는다.
- [ ] 기동 때 새 계열이 0 으로 보인다.
- [ ] 기존 지표 이름·라벨 키가 그대로이고, 대시보드·알림 규칙 확인 결과가 PR 설명에 있다.
- [ ] `./gradlew spotlessCheck build` 가 통과한다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-08, 250건 한도 정리).

- PR: [heymoa-server#341](https://github.com/team-minswon/heymoa-server/pull/341), dev `df420bad`(squash 병합, 2026-10-05).
- 된 것: 확정 전에 버려진 발화를 `transcription.gap.duration` 의 새 kind(`queue_overflow`·`discarded_partial`)로 센다. 길이는 발화의 `endedAtMs - startedAtMs` 다. 워치독이 30초 창 만료로 닫은 세션을 `transcription.reattach.completed{reason=abandoned, slo=missed}` 로 센다.
- 설계와 달라진 것: 새 kind 는 DB·응답의 `TranscriptGap.Kind` 에 넣지 않고 지표 enum 에만 뒀다. 포기 판정에 `session.interrupted` 이유 값은 쓰지 않았다(새로고침 재시작이 섞인다).
- 대시보드·알림 영향(Grafana 읽기 전용 확인, 2026-10-05): 지표 이름·라벨 키는 그대로이고 라벨 값만 늘었다. 대시보드 재부착 달성률 패널은 `reason!="server_reattach"` 쪽에 `abandoned` 가 들어가 수치가 내려간다(의도한 변화). `gap_duration_total` 을 쓰는 패널·알림은 없고 알림 규칙 4개는 두 지표를 쓰지 않는다.
- 검증: `./gradlew spotlessCheck build` 와 dev 를 합친 조합 검증을 통과했다. 운영 배포·지표 실측은 이슈에 기록되지 않았다.
- 남은 것: 시작 요청이 창 만료 세션을 먼저 닫는 경로(`OpenSessionTakeover`)는 세지 않았다(지표가 좋게 나오는 쪽 오차). 글자 보존 분모의 정의는 docs 에서 찾지 못했고 `observability.md`·`slo.md` 의 문구 수정은 사람의 docs PR 몫으로 남았다.
