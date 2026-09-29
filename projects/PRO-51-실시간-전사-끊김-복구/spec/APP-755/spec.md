# 봉인·중단·채팅 지표에 원인과 시험 트래픽 태그

> 「0 이 목표」 패널이 사용자 결함만 센다. 봉인은 까닭(`cause`)으로 갈리고, 전사·채팅 지표는 시험 워크스페이스에서 난 것(`traffic=test`)을 사용자(`traffic=user`)와 가른다. 녹음 중단과 채팅 결과는 한 번씩만 센다.

- 이슈: [APP-755](https://linear.app/minswon/issue/APP-755)
- 프로젝트: [PRO-51 실시간 전사 끊김 복구](../../prd.md)
- 영향받는 서비스: heymoa-server (대시보드는 Grafana 에서 따로 고침 — 아래 「대시보드」)
- 계약 변경: 없음. 메트릭 이름은 그대로이고 태그만 는다. 새 카운터 `agentchat.relay.finished` 하나
- 근거: [observability.md](../../docs/observability.md) 계측 표 · [slo.md](../../docs/slo.md) 녹음 전사·채팅 줄. 감사 `실시간-전사-장애복구/보고서/대시보드-지표-감사.md`(2026-09-29, 로컬)
- 읽은 문서: docs `origin/main @ a94d2ac`, server `feature/app-755/seal-cause-metric @ 59d93d3c`
- 구현: heymoa-server PR #300

## 문제

`transcription.session.sealed{seal=TRUNCATED}` 는 「0 이 목표」 패널인데 원인이 다른 넷을 한 줄로 센다. 09-29 17:02~17:03 세 건은 시험 스크립트가 중지를 못 누르고 창을 닫은 것이었다(`transcription.audio.lost` 0). 지표만으로는 결함인지 모르고 매번 로그를 뒤진다.

감사에서 봉인만이 아니었다.

| # | 무엇 | 실측(감사 시각) | 고칠 곳 |
|---|---|---|---|
| 1 | 전사 지표 전부에 시험·사용자 구분이 없다 | 7일 전사 부착 로그 305줄 중 301줄이 검증 판 계정. 재부착 147건 중 사용자 몫 0 | server |
| 3 | 첫 사건에서 태어나는 계열을 `increase()` 가 버린다 | 채팅 실패 원값 10건 중 패널 4건. 사용자 5xx 약 20건 중 5건 | server(채팅 0 등록) + 대시보드 |
| 5 | 워치독·회의 종료로 닫힌 녹음의 중단을 아무도 안 센다 | 7일 `session.interrupted` 0, 같은 기간 워치독 종료 WARN 9 | server |
| 2·4·6~10 | 재부착 사유 섞임·5xx 분모·로그 문구 누락·한도선 50·outcome 섞임 등 | 감사 표 | 대시보드만 |

## 설계

### 봉인 까닭 `cause`

| 봉인하는 자리 | `cause` |
|---|---|
| 스트림 `stop` → `sealAudio`, 판정 COMPLETE | `stopped` |
| 스트림 `stop` → `sealAudio`, 판정 TRUNCATED | `stop_incomplete` — **0 이 목표인 것은 이것 하나** |
| 스트림 `fold`(다른 곳에서 닫힘) → `sealAudio(finalChunkSeq=null)` | 닫은 사유가 `MEETING_ENDED` 면 `ended_while_recording`, 아니면 `abandoned` |
| 스트림 프로토콜 오류 → `sealAudio(finalChunkSeq=null)` | `protocol_error` |
| `InterruptOpenTranscriptionSessionHandler` — 워치독·새 시작(`HEARTBEAT_TIMEOUT`) | `abandoned` |
| `InterruptOpenTranscriptionSessionHandler` — 회의 종료(`MEETING_ENDED`) | `ended_while_recording` |
| `SettleTimedOutMeetingAudioHandler` | `settle_timeout` |

`protocol_error` 는 이슈의 다섯 값에 없던 여섯째다. 사용자가 떠난 것도 stop 도 아니라 따로 둔다. 값은 `SealCause` 한 곳에 있다.

### 시험 트래픽 `traffic`

- 설정 `app.metrics.test-workspace-ids`(env `METRICS_TEST_WORKSPACE_IDS`, 쉼표 구분). `application.yml` 기본값이 `0R1Q3TMN6P4QY`(검증 판 워크스페이스)라 운영 태스크 정의는 안 바꾼다. 목록이 비면 전부 `user` 이고 워크스페이스를 찾는 조회도 안 한다(`TestTraffic.of` 가 목록이 빌 때 조회 람다를 부르지 않는다).
- 전사: 노트 → 프로젝트 → 워크스페이스. 부착 때 한 번 정해 부착이 들고 다닌다. 봉인·중단 자리는 잠근 노트의 프로젝트로 PK 조회 한 번.
- 채팅: 대화 행의 `workspaceId`. 정산이 같은 트랜잭션에서 그 행을 이미 읽으므로 SQL 이 거의 늘지 않는다. 대화에 워크스페이스가 있어 사용자 ID 목록은 두지 않았다.

| 계측 | 태그 (전 → 후) |
|---|---|
| `transcription.session.sealed` | `seal` → `seal` `cause` `traffic` |
| `transcription.audio.lost` · `transcription.session.completed` | 없음 → `traffic` |
| `transcription.session.interrupted` | `reason` → `reason` `traffic` |
| `transcription.gap.duration` | `kind` → `kind` `traffic` |
| `transcription.reattach.completed` | `reason` `slo` → + `traffic` |
| `transcription.session.duration` · `reattach.gap` · `reattach.duration` (타이머) | 기존 + `traffic` |
| `agentchat.relay.duration` · `agentchat.approval.wait` (타이머) | 기존 + `traffic` |
| `agentchat.relay.finished` | **새 카운터** `outcome` `traffic` |

태그를 안 거는 `sum` 은 전과 같은 값이다. 사용자 패널은 `traffic="user"` 로 거른다.

### 0 으로 미리 내기

APP-716 과 같은 방식으로 기동 때 0 을 낸다. 전사 31 → 70 계열(태그가 늘어서), 채팅 0 → 10 계열(`agentchat.relay.finished` outcome 다섯 × traffic 둘). 첫 실패도 `increase()` 가 센다.

### 한 번만 센다

| 무엇 | 전 | 후 |
|---|---|---|
| 녹음 중단 `session.interrupted` | 스트림이 접을 때만 셌다. 스트림이 사라진 세션(워치독·회의 종료)은 0 | **닫은 쪽이 커밋 뒤 한 번.** `InterruptOpenTranscriptionSessionHandler` 가 `afterCommit` 으로 센다. 접는 부착(fold)은 안 센다 |
| 스트림 쪽 중단 | lifecycle `interrupt` 결과와 무관하게 셌다 | `interrupt` 가 실제로 끊었는지 `Boolean` 을 돌려주고 그때만 센다. 저장이 실패하면 세션은 ACTIVE 로 남고 워치독이 닫으며 센다 |
| 완료 `session.completed` | `complete` 를 부르면 셌다 | `complete` 가 `CompleteResult`(`COMPLETED` · `SUPERSEDED` · `ALREADY_CLOSED`)를 돌려주고, 이번 호출이 COMPLETED 로 바꿨을 때만 센다 |
| 채팅 턴 결과(카운터·타이머)·승인 대기 | 정산 트랜잭션 안에서 셌다 — 롤백돼도 남았다 | 정산 커밋 뒤(`afterCommit`) |

### 대시보드

코드와 무관한 감사 #2·#3·#4·#6·#7·#8·#9·#10 은 09-29 19:26 KST 에 Grafana API 로 먼저 고쳤다. 되돌리기 버전: `heymoa-transcription` v8 → v10 · `heymoa-overview` v9 → v11 · `heymoa-ai-pipeline` v5 → v6. 알림 규칙은 안 건드렸다. 옛 생성기(`dash/gen.py`)로 다시 올리면 이 수정이 덮인다.

| 패널 | 전 → 후 |
|---|---|
| 5xx 비율(`/v1/**`, 채팅 SSE 제외, 인스턴스별 원값 합) | 09-28 OOM 창 0.03%(녹색) → **2.7%(주황)** |
| 채팅 성공률(새 패널, S1 ≥ 95%) | 7일 **94.1%**(160/170, failed 10). 옛 `increase` 식이면 97.2% |
| 봉인 결과(Loki 문구 → 지표 `sum by (seal, cause)`) | 7일 TRUNCATED 0 → **8** |
| 재부착 ≤3초 달성률 | 한 값 99.3% → 사용자 망 끊김 100%(1건) · 배포 지시 99.3%(145건). 녹색 0.95 → **0.99** |
| 동시 전사 세션 · 지금 녹음 중 | 한도선 50 → 주황 160 · 빨강 200 |

**채팅 실패 10건은 코드 결함이 아니다.** 외부 도구 연동 만료가 원인이었고, DB 를 잘못 고쳐서 생긴 일이다(09-29 19:32 사용자 확인). 이 10건을 빼면 S1(95%) 안이다.

`traffic` 이 운영에 나간 뒤 「0 이 목표」 패널을 아래 둘로 좁힌다. 나머지 까닭은 참고 패널로 둔다.

```promql
sum(increase(transcription_session_sealed_total{job="heymoa/heymoa-server", cause="stop_incomplete", traffic="user"}[$__range]))
sum(increase(transcription_audio_lost_total{job="heymoa/heymoa-server", traffic="user"}[$__range]))
```

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 시험 사용자 ID 목록 | 대화에 워크스페이스가 있고, 전사는 노트 → 프로젝트 → 워크스페이스로 닿는다. 검증 판은 워크스페이스 `0R1Q3TMN6P4QY` 하나를 쓴다 |
| 중단을 스트림 fold 에서 계속 센다 | 스트림이 사라진 세션은 아무도 못 센다. 닫는 쪽은 언제나 하나다 |

## 범위 밖

- 봉인 판정(TRUNCATED/COMPLETE) 자체
- 탭 닫기를 막는 web 변경
- 알람 규칙 신설 — 패널만. 알람은 ERROR 로그 하나 체계를 유지한다
- `/v1/webhooks/pyannote`(기계 호출)를 5xx 분모에서 빼기

## 실패와 되돌리기

- 감지: 아래 「신호」. 미리 내는 계열이 약 50 늘어난다(전사 31 → 70, 채팅 0 → 10). 활성 시리즈 한도(무료 10k)는 `count by (__name__)` 로 본다.
- 되돌리기: server 를 이전 판으로. 태그가 사라져도 `sum` 은 같은 값이라 대시보드는 깨지지 않는다(`cause`·`traffic` 로 거르는 패널만 빈다). 스키마 변경 없음.

## 신호

| 신호 | 어디 | 판정 |
|---|---|---|
| `transcription_session_sealed_total` 가 `cause` 별로 갈림 | Prometheus | 여섯 값만. `stop_incomplete{traffic="user"}` 0 |
| 검증 판 노트의 계열이 `traffic="test"` | Prometheus | 검증 판을 돌린 창에서 `user` 가 오르지 않는다 |
| `agentchat_relay_finished_total` 이 기동 직후 10계열 0 | Prometheus | 첫 실패가 패널에 1 로 뜬다 |
| `transcription_session_interrupted_total{reason="HEARTBEAT_TIMEOUT"}` | Prometheus | 워치독 종료 WARN 「버려진 전사 세션을 닫습니다」 수와 같다 |

## 시험 계획

| 단 | 무엇 |
|---|---|
| 단위(먼저 빨강) | 1차 11건: `TranscriptionMetricsTest` 3 · `TranscriptionSessionLifecycleHandlerTest` 4 · `InterruptOpenTranscriptionSessionHandlerTest` 2 · `SettleTimedOutMeetingAudioHandlerTest` 1 · `TranscriptionStreamHandlerTest` 1. 2차(traffic·채팅·중단) 12건: `TranscriptionMetricsTest` 4 · `AgentChatMetricsTest` 3 · `InterruptOpenTranscriptionSessionHandlerTest` 2 · `TranscriptionStreamHandlerTest` 2 · `TranscriptionSessionLifecycleHandlerTest` 1 |
| 통합 | `SettleAgentChatTurnHandlerTest`(새)·`ToolApprovalsIT`·`EndMeetingServiceIT`·`TranscriptionSessionLifecycleHandlerIT` 를 커밋 뒤 집계·새 반환값에 맞췄다 |
| 주입 | 일회용 IT 로 쉼표 목록이 `TestTraffic` 에 들어가는 것을 확인(남기지 않음) |
| 운영 | 시험 노트 하나를 중지 없이 창 닫기 → `cause=abandoned, traffic=test` 한 건, 정상 중지 → `cause=stopped` |

`MeterCapture.counter`·`timerCount`·`timerTotalMs` 는 주지 않은 태그를 합한다(PromQL `sum` 과 같다). 태그가 늘어 첫 계열만 읽던 것이 0 을 돌려줬다.

## 열린 질문

- 워치독 WARN 9 과 지표 TRUNCATED 8 의 1건 차이는 확인하지 않았다(감사).

## 성공 기준

- [x] 단위(먼저 빨강): 봉인 자리마다 각자 `cause` 를 단다 · 시험 워크스페이스 노트는 `traffic=test` · 중단·완료·채팅 결과를 한 번만 센다 — 빨강 11 + 12 확인 뒤 통과
- [x] `./gradlew spotlessCheck build` 통과 — 2,267건, 실패 0, 2분 22초
- [x] 코드와 무관한 대시보드 여덟(감사 #2·#3·#4·#6·#7·#8·#9·#10) — 09-29 19:26 KST 반영, 24h·7d 쿼리 ERR·EMPTY 0
- [x] 운영: 정상 중지 → `cause=stopped` — 09-29 20:16 KST Prometheus 15분 `transcription_session_sealed_total{seal="COMPLETE",cause="stopped",traffic="test"}` ≈ 12, 다른 계열(까닭 다섯 × traffic 둘)은 0 으로 등록. `transcription_reattach_completed_total{reason="server_reattach",slo="met",traffic="test"}` ≈ 12.6
- [ ] 운영: 시험 노트 중지 없이 창 닫기 → `cause=abandoned, traffic=test` — 운영에서 따로 하지 않았다(20:52 KST `abandoned` 계열 user·test 모두 0)
- [x] 「0 이 목표」 패널을 `cause=stop_incomplete, traffic=user` 와 `transcription.audio.lost{traffic="user"}` 로 좁히고 나머지 까닭은 참고 패널로 — 09-29 20:50 KST Grafana `heymoa-transcription` v11(되돌리기 v10): #4 「중지 뒤 미완 봉인 · 목표 0」, 새 #18 「소리 유실 · 목표 0」(ms), 새 #19 「TRUNCATED 까닭별 (참고)」. 같은 장의 traffic 태그 지표(#2·#3·#5·#11·#13)도 `traffic="user"` 로, `heymoa-ai-pipeline` v7(되돌리기 v6) 채팅 성공률은 `agentchat_relay_finished_total{traffic="user"}` 로. 7d 값 전부 0(사용자 트래픽이 태그 배포 뒤 아직 없음), 쿼리 ERR 0
- [x] [observability.md](../../docs/observability.md) 계측 표에 `cause`·`traffic` 뜻 — 이 spec 과 server `deploy/app/README.md` 에 먼저 적었다

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

- server#300 머지 `f0dd58ae` → dev `aba32cd9`, td:61(2026-09-29 20:13:49 KST) 운영 반영. build 2,273 통과.
- codex 재검토 두 번에서 이중 집계 셋을 잡아 고쳤다: 완료와 중단을 함께 세기, 프로토콜 오류 중단을 두 번 세기, 채팅 카운터를 커밋 전에 세기(「한 번만 센다」 표의 뒤 세 줄이 그 결과다). 고친 뒤 결함 없음.
- 대시보드 반영 버전: `heymoa-transcription` v10 · `heymoa-overview` v11 · `heymoa-ai-pipeline` v6(그 뒤 「0 이 목표」 좁히기로 transcription v11 · ai-pipeline v7).
