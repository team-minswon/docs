# HeyMoa SLI · SLO · SLA 카탈로그 (초안)

> 2026-09-29 15:24 KST. 읽기 전용 조사로 만든 초안이다. 코드·문서 저장소는 고치지 않았다.
> 기준 시점: docs `22e5537`(origin/main) · server `264103b0`(dev) · ai `a799c21d`(dev).
> 정본 형식은 `docs/projects/PRO-51-실시간-전사-끊김-복구/docs/slo.md`(D-34)를 따른다. 거기 이미 있는 값은 **그대로 쓰고 출처를 달았다.** 새로 낸 값은 **「제안」** 표시와 근거 한 줄을 붙였다. 추정·미확인은 그렇게 적었다.

## 정하는 법 (slo.md:5-19 요약)

1. 사용자가 그 순간 무엇을 보고, 얼마나 기다리면 「고장」으로 느끼나 → 목표(지금 잰 값에서 정하지 않는다)
2. 그 기대를 어디서 세나 → SLI. 재는 법이 없으면 「없음 — 추가 필요」
3. 예산이 있어도 되나 → 있으면 **SLO**(30일 창), 한 번도 안 되면 **불변식**(예산 0: 돈 · 남의 시스템 부작용 · 개인정보 · 조용한 유실 · 거짓이거나 끝나지 않는 표시). 불변식이 깨지면 ERROR(→ #alert), SLO 는 WARN + 대시보드
4. **SLA 는 바깥 약속이 없으면 「없음」.** 유료 고객이 생기면 SLO 보다 한 단계 느슨하게 건다(slo.md:17, D-33 결정.md:418). 아래 SLA 값은 전부 **제안**이다

예산 건수는 「30일 모수 × (1 − 목표)」 어림이다. 모수는 베타 운영 값이라 **규모가 커지면 건수는 늘고 비율은 그대로**다(베타 수치로 목표를 정하지 않는다).

---

## 요약표

| # | 기능 | 핵심 SLO 하나 | 재는 수단 | 문서 사이 어긋남 |
|---|---|---|---|---|
| ① | 실시간 전사 | 재연결 ≤ 3초 **99%** (D-33) | 🟢 `transcription.reattach.completed{slo}` | 없음(정본 한 곳) |
| ② | 노트 화면 실시간 | 전사 재조회 `GET /v1/notes/{noteId}/transcript` p99 ≤ 1초 (slo.md:26) | 🟡 A2 는 있음 · A1 구독 가동률은 web 비콘 없어 **못 잰다** · T2 는 Valkey 끊김에 구멍(추정) | 작음 |
| ③ | 에이전트 채팅 | 성공 ≥ **95%** (D-29 S1) | 🟡 `agentchat.relay.duration{outcome}` 로 근사. 「사용자 조치 필요 실패」 가르는 태그 없음 · S2 · S4 운영 계측 없음 | 🔴 S2 값이 세 문서에서 다름(20초 / 95% ≤ 60초 / 전부 ≤ 5분) |
| ④ | 화자 분리 | 종료된 회의 중 결과 난 비율 **≥ 99%** · 집음 p95 ≤ 15초 (slo.md:28) | 🟡 Loki 짝 맞추기 · DB 쿼리로 가능, 메트릭 없음 | 🟡 SLI 시작점이 「잡 생성」/「종료」로 다름 |
| ⑤ | 회의 분석 | 30분 안 결과 **≥ 99%** · 대기 p95 ≤ 5분(임시) (slo.md:29) | 🔴 `queuedMs` 가 코드에 없음. ②는 DB 근사 | 🔴 ②목표 99% vs 100% · request-timeout PT7M 과 충돌 |
| ⑥ | 실시간 분석 · 제안 | **제안** 시도 p95 ≤ 3초(APP-452 spec:567 의 설계 목표를 SLO 로) · 포기 비율 ≤ 1% | 🟢 ai `heymoa.live_context.stage.duration{stage}` · `heymoa.live_context.note` (Grafana 도달은 미확인) | 🟡 같은 3초를 「목표」와 「SLO 아님」으로 |
| ⑦ | 노트 삭제 | 삭제 → S3 · ai 정리 p99 ≤ 10분 (slo.md:30) | 🔴 없음 — 설계만(APP-711 미구현). 정리 완료 줄이 코드에 없음 | 🔴 불변식/SLO 로 갈림 · 설계가 codex 로 뒤집힘 |
| ⑧ | 초대 메일 | **제안** 초대 → SES 수락 p99 ≤ 5분 · 성공 ≥ 99.9% | 🟡 Loki 「초대 이메일 발송 완료」 + `outbox_events` 로 가능, 메트릭 없음 | 🔴 「두 통 받음」 vs 「두 번 안 나감」 · 「SLA」 용어가 다른 뜻 |
| ⑨ | 인증 · 일반 API | **제안** 사람 요청 성공 ≥ 99.5% (ALB 기준) | 🟡 `http.server.requests` 는 있으나 **5xx 로만 재면 09-17 · 09-18 장애가 100% 로 찍힌다** | 없음(정해진 값이 없다) |

---

## ① 실시간 전사 — 녹음 WebSocket · 재부착 · 드레인

| 칸 | 내용 |
|---|---|
| 사용자 기대 | 말한 것이 글로 뜬다. 끊겨도 녹음은 이어지고, 못 받아쓴 구간은 「받아쓰지 못했어요」로 보인다. 30초 넘게 못 붙으면 멈춤 안내 |
| 불변식 (예산 0) | **G1 소리 유실 0**(단일 고장) · **G3 조용한 글자 유실 0** — 빈 구간은 `transcript_gaps` + 화면 알림 · **G2 잘린 종료 0** — 살아 있는 녹음을 워치독 · 남의 종료 · 새 시작이 닫지 않는다 (D-26 결정.md:271-275, D-33 결정.md:414-416). G4 안내가 사실과 맞다 · G5 로그로 재구성은 P2 보장 |
| SLI · 재는 곳 · 지금 재나 | 재연결 ≤ 3초 = `transcription.reattach.completed{slo=met}` / (met + missed), 둘 다 `reason!="abandoned"` 로 — 안 돌아온 세션을 넣으면 2026-11-10 기준 46% 로 늘 미달이고, 빼면 17/18 이다 — 🟢 운영 td:44 부터(observability.md:70). G1 = `transcription.audio.lost` · `transcription.session.sealed{seal=TRUNCATED}` 🟢. G3 = `transcription.gap.duration{kind}` 🟢 + 원고 대조(운영 검증 판, 상시 아님). G2 = **운영 검증 판뿐** 🟡 — 상시 SLI 없음. 보조: `transcription.final.latency`(p50 0.73초, observability.md:76) · `transcription.session.active`(동시 한도 50) |
| SLO (30일) | 재연결 ≤ 3초 **99%** (D-33 결정.md:413). 예산: 넘김 · 재부착 100번에 1번. 모수 추정 2일 96건 → 30일 약 1,400건 → **약 14건**(추정, 결정.md:420 의 2일 met 95 · missed 1 에서) |
| SLA | 없음(D-33 결정.md:418). **제안**(유료 고객 생기면): 재연결 ≤ 5초 97%, 소리 유실 0 은 SLA 문장으로 약속 가능(이미 불변식) |
| 출처 | `PRO-51…/docs/결정.md:265-300`(D-26) · `:407-420`(D-33) · `slo.md:25` · `observability.md:64-80` · 코드 `TranscriptionMetrics.kt` |

## ② 노트 화면 실시간 — STOMP 노트 토픽

| 칸 | 내용 |
|---|---|
| 사용자 기대 | 남이 말한 글 · 제안이 내 화면에 뜬다. 멈추면 멈췄다고 보인다 |
| 불변식 | **T1** 확정 발화 · 제안을 조용히 잃지 않는다 · **T2** 멈춘 채 표시 없는 화면이 없다 — 30초 넘게 못 붙으면 「다시 연결하는 중」 (slo.md:26). 30초는 녹음 쪽 알림과 같은 창(slo.md:40) |
| SLI · 재는 곳 · 지금 재나 | A2 재조회 지연 = server `http.server.requests{uri="/v1/notes/{noteId}/transcript"}` 🟢(경로는 `TranscriptController.kt:24`, native histogram 이라 `histogram_quantile` 로). A1 구독 가동률 = **없음 — 추가 필요: web 비콘**(slo.md:26 이 「재지 않는다」로 정함). T1 = 없음 — 발행 실패는 WARN 「노트 토픽 배달 실패」(`NoteTopicRelay.kt:64`) 로그뿐. **추가 필요: 배달 실패 카운터** |
| SLO (30일) | A2 p99 ≤ 1초, 배포 창 포함 (slo.md:26). 예산 건수: 모수 미측정 |
| SLA | 없음. **제안**: 두지 않는다(보조 화면 — 전사 자체는 ①과 재조회가 받는다) |
| 관찰(추정) | `NoteTopicRelay.kt:29-31` 주석대로 Valkey 가 죽으면 한 대에서도 **모든** 노트 화면이 멈춘다. server 는 WARN 만 남기고 web 은 모른다 → T2 가 web 쪽 무수신 감시 없이는 깨질 수 있다. web 에 「N초 무수신이면 재조회 + 표시」가 있는지 확인 안 함 |
| 출처 | `slo.md:26` · `:40` · `:49`(배포 때 GOING_AWAY 0~10초 흩어 닫기, APP-750) |

## ③ 에이전트 채팅 — SSE 스트림 · 턴

| 칸 | 내용 |
|---|---|
| 사용자 기대 | 답이 흐른다. 중간에 실패해도 **다시 보내면 된다**(챗봇 수준). 실패면 실패로 끝나고, 승인한 쓰기는 한 번만 나간다 |
| 불변식 (둘) | **N1** 승인 한 번에 외부 쓰기 최대 한 번(Linear · GitHub) · **N3** 끝나지 않거나 거짓인 표시가 없다 — 진행이 멈춘 뒤 5분 안에 성공 · 사용자 중지 · 실패 중 하나로 끝난다. 나간 쓰기를 「안 함」으로 그리지 않는다 (`agentchat/분석/08-SLO.md:28-29`). N2 · N4 는 D-29 로 뺐다(`:31-36`) |
| SLI · 재는 곳 · 지금 재나 | S1 = `agentchat.relay.duration{outcome}` 🟡 — outcome 은 completed · upstream_error · cancelled · waiting_approval · failed(`AgentChatMetrics.kt:45-57`). **「사용자 조치 필요 실패」를 성공 쪽에 넣을 code · category 태그가 없다**(08-SLO.md:131 O6). S2 = **없음 — 추가 필요: 원인 시각 → 턴 FAILED 확정까지의 경과(server 턴 종료 로그에 `elapsedSinceLastProgressMs`)** — slo.md:27 은 「server 턴 종료 로그」라 적었으나 그 필드는 코드에서 확인 못 함. S4 = **없음 — 추가 필요: ai 중지 수신 → LLM 태스크 취소 완료 ms**. N1 = 장치 판(`github-twice`)만, 운영 SLI 없음 🟡. N3 = 없음 — 워치독 강제 정산 로그뿐 |
| SLO (셋, 30일) | **S1 성공 ≥ 95%** · **S2 실패 통지 95% ≤ 60초, 전부 ≤ 5분** · **S4 중지 p95 ≤ 10초** (08-SLO.md:40-44). 예산: 30일 턴 179 → S1 **약 9턴**(08-SLO.md:22). ⚠ 운영에 실린 판은 박동이 없어 ai 가 죽으면 5분(dev반영/README.md:36) — S2 「95% ≤ 60초」 중 ai 사망 몫은 지금 코드로 못 지킨다(08-SLO.md:157) |
| SLA | 없음. **제안**: 성공 ≥ 90%, 실패 통지 ≤ 5분(불변식 N3 과 같은 선) |
| 출처 | `agentchat/분석/08-SLO.md:6-60` · `agentchat/dev반영/README.md:3-17` · `docs/projects/_미분류/APP-721/spec.md:18` · `APP-722/spec.md:14` · `APP-724/spec.md:10` · `slo.md:27` · `:50` |

## ④ 회의 종료 뒤 화자 분리 (pyannote)

| 칸 | 내용 |
|---|---|
| 사용자 기대 | 회의가 끝나면 곧 화자 이름이 붙는다. 업체가 약 1분(중앙 52초) 걸리니 우리 몫은 그 4분의 1 안쪽 |
| 불변식 | **H1** 배포 · 종료가 조립 잡을 영구 실패로 굳히지 않는다 · **H2** 같은 회의를 업체에 두 번 내지 않는다(과금) (slo.md:28) |
| SLI · 재는 곳 · 지금 재나 | ① 잡 생성 → 집음: Loki 「화자 분리 잡 생성」(`CreateDiarizationJobOnMeetingEnd.kt:52`) → 「화자 분리 잡을 집었습니다」(`DiarizationJobStateHandler.kt:35`) 를 jobId 로 짝 🟡 — 메트릭 없음. ② 결과 비율: 운영 DB `diarization_jobs`(stage · outcome) ÷ 종료된 회의 🟡 쿼리로만. H1 = `AWAITING_REVIEW + FAILED` 중 `failure_reason` 이 인터럽트인 행 0 (DB) 🟡. H2 = **없음 — 추가 필요: note 당 `provider_job_id` 2개 이상 행 수 쿼리 또는 제출 카운터**. 보조: `executor_*{name=diarization-assembly}` · `resilience4j_circuitbreaker_state` |
| SLO (30일) | ① p95 ≤ 15초 · ② ≥ 99% (slo.md:28, 근거 :37). 09-28 12노트 판 12번째 63초(조사/12:11) → 지금은 못 지킴(APP-749 가 고친다). 예산: 30일 종료 회의 약 80건(추정, 분석 시작 78 에서) → ② **1건 미만** — 이 규모에선 사실상 0 |
| SLA | 없음. **제안**: ② ≥ 97%, 결과 30분 안(업체 장애는 제외 조항) |
| 출처 | `slo.md:28` · `:37` · `실시간-전사-장애복구/조사/12-이슈별-테스트와-배포-확인.md:11` · `:66-79` |

## ⑤ 회의 분석 — 요약 · 할 일 검토본 (ai)

| 칸 | 내용 |
|---|---|
| 사용자 기대 | 회의가 끝나고 「커피 한 잔」 안에 검토본이 온다. 안 되면 「분석 실패」로 보이고 다시 요청할 수 있다 |
| 불변식 | **A1** 접수한 요청은 끝나거나 「분석 실패」로 보인다 — 조용히 머무르지 않는다 · **A2** 요청 본문(전사)을 큐 · DLQ · 로그에 싣지 않는다 (slo.md:29) |
| SLI · 재는 곳 · 지금 재나 | ① 요청 → 실행 시작(큐 대기): slo.md:29 는 ai 「회의 분석 실행 시작」의 `queuedMs` 라 적었지만 **코드 줄은 `run_id` 만 싣는다**(`meeting_execution.py:85`) → **없음 — 추가 필요: `queuedMs`**. 지금은 server 「회의 분석 요청 보관 완료」(`MeetingAnalysisLifecycleLog.kt:13`) ↔ ai 「회의 분석 실행 시작」을 run_id 로 짝 지어 근사 가능(추정). ② 30분 안 결과 비율: `meeting_analysis_requests`(created_at · callback_body · updated_at) 🟡 쿼리 근사 — 상태 열이 없다. A1 위반 신호: ai 「분석 실행 자리 부족」(`limited_single_flight.py:32`, **INFO**) 뒤 「실행 시작」이 없는 run. ai `heymoa.analysis.capacity` 카운터 🟢 |
| SLO (30일) | ① p95 ≤ 5분 **(임시 값, 제품 판단으로 다시 정한다)** · ② ≥ 99% (slo.md:29, 근거 :38 — 한 건 약 90초, 자리 10 이면 동시 종료 33건까지). 성공 run 20초~1분 45초(`application.yml:156`). 예산: 30일 약 80건 → ② **1건 미만**(추정). 지금 A1 은 깨져 있다: 30일 자리 부족 9건 전부 미시작 — 단 server 가 7분 뒤 「분석 실패」로 보여 화면 표시는 지킨다(조사/12:12) |
| SLA | 없음. **제안**: 결과 또는 실패 표시 15분 안 ≥ 97% |
| 출처 | `slo.md:29` · `:38` · `:53` · `결정.md` D-34 표(분석 대기) · `조사/12:12` · `:16-17` · `:158-174` · 코드 `application.yml:158` |

## ⑥ 실시간 분석 · 제안 (ai live lane · 명제 · 제안 변경 피드)

> 기존 문서에 SLO 가 없다. 아래는 전부 **제안**이다.

| 칸 | 내용 |
|---|---|
| 사용자 기대 | 회의 중 말한 것이 몇 초 안에 명제 · 연결 제안으로 뜬다. 조금 늦거나 빠져도 회의 종료 분석(⑤)이 다시 본다 → 예산이 넉넉해도 된다 |
| 불변식 (**제안**) | **L1** 종료된 회의의 종료 경계를 놓치지 않는다(slo.md:31, APP-710 — 이미 있음) · **L2 제안** lane 차단(`BLOCKED_CONTRACT` · `BLOCKED_AUTH` · `STOPPED_NOT_FOUND`)은 조용히 멈추지 않는다 — 처음 한 번 ERROR. **이미 지킨다**(`live_dispatch.py` 관측기 `_level`: 차단은 ERROR, 반복은 DEBUG). 근거: 자동 회복이 없어 그 회의의 실시간 정리가 끝난다(DB UPDATE 로만 풀림) |
| SLI · 재는 곳 · 지금 재나 | 시도 지연 = ai `heymoa.live_context.stage.duration{stage="total"}` 🟢(ms, OTel → Grafana. **Prometheus 도달은 실측 안 함**). batch_wait 가 total 에 들어가는지 미확인. 포기 비율 = `heymoa.live_context.note{attempt_status=ABANDONED}` ÷ 전체 🟢(속성 이름은 코드 `_note_attributes` 기준, 실측 안 함). server 쪽 게시 대기 = `contextclassification.publish.pending` · `contextclassification.publish.oldest_age_seconds` 🟢. 피드 = `heymoa.candidate_feed.tick.duration` · `tick_failure` 🟢. 사용자 체감(발화 확정 → 화면 표시) = **없음 — 추가 필요: 발화 sequence 확정 시각 → 제안 STOMP 발행 시각 차이** |
| SLO (30일, **제안**) | 시도 p95 ≤ 3초 — APP-452 spec:567 이 설계 목표로 둔 값. 근거: 8초 deadline 안쪽, 말한 뒤 한두 문장 안에 떠야 「회의 중」 도움. 포기(ABANDONED) ≤ 1% — 근거: 포기는 결과물에 구멍만 남기고 오류가 안 나며(APP-645, 발화 27.6% 유실을 아무도 못 봄) 종료 분석이 받는다. 지금 WARN 이라 SLO 로 두고 비율을 대시보드에 |
| SLA | 없음. **제안**: 두지 않는다(베스트 에포트 기능) |
| 출처 | `docs/projects/PRO-33-회의-중-맥락-연결/spec/APP-452/spec.md:555-570` · `spec/APP-466/spec.md:24` · `spec/APP-466/docs/implementation-and-verification.md:68` · `slo.md:31` · 코드 ai `infrastructure/observability/live_dispatch.py:26-35` · `:120-148` · `proposal_changes.py:18-32` · server `TranscriptAnalysisMetrics.kt:38-41` |

## ⑦ 노트 삭제 (개인정보 정리)

| 칸 | 내용 |
|---|---|
| 사용자 기대 | 지운 회의는 목록에서 곧바로 사라지고, 뒤에서 녹음 · 전사 · AI 결과가 분 단위 안에 어디에도 안 남는다 |
| 불변식 | **D1** 삭제가 성공하면 녹음(S3) · ai 행이 끝내 지워진다 — 못 지우면 ERROR · **D2** 지운 노트가 되살아나지 않는다 · **D3** 지운 노트 때문에 알람이 울리지 않는다 (slo.md:30) |
| SLI · 재는 곳 · 지금 재나 | 삭제 → S3 정리 · ai 정리 완료 시간: server 「노트 오디오 정리 완료」 · ai 「삭제된 노트 정리 완료」의 `lagMs`(slo.md:30) — **없음. 두 줄 모두 코드에 없다**(APP-711 미구현, 지금은 「노트 삭제 완료」 `DeleteNoteService.kt:30` 하나). 추가 필요: 두 줄 + eventId 처리 기록. 확인율: `outbox_events` PUBLISHED 는 ai 완료의 증거가 아니다(조사/12:201) → **추가 필요: ai 처리 기록과 eventId 대조 쿼리**. 큐: CloudWatch SQS DLQ 깊이 · `ApproximateAgeOfOldestMessage` |
| SLO (30일) | p99 ≤ 10분 (slo.md:30, 근거 :39 — 개인정보 보관 기간 문제라 분 단위면 충분, 아웃박스 재시도 10초부터 지수). 예산: 모수 미측정 |
| SLA | 없음. **제안**: 개인정보 처리방침 문장으로 「삭제 요청 후 N일 안 파기」를 약속하게 되면 **24시간**(SLO 10분보다 크게 느슨하게, 업체 보관분은 별도 고지) |
| 미결 | Soniox · pyannote · Langfuse 의 보관 범위 미확인(조사/12:153, :204). 기존 흔적 일회성 정리 |
| 출처 | `slo.md:30` · `:39` · `조사/12:13` · `:118-154` · `:196-204` · `docs/projects/PRO-9-회의-삭제-기능-추가/prd.md:17-19` |

## ⑧ 초대 메일 (SQS `heymoa-outbound`)

> 기존 문서에 수치 목표가 없다. 값은 **제안**이다.

| 칸 | 내용 |
|---|---|
| 사용자 기대 | 초대를 보내면 상대에게 몇 분 안에 메일이 온다. 보는 사람이 없어 급하지 않다(큐-규격.md:36-38) |
| 불변식 | **M1** 커밋된 초대의 메일은 조용히 사라지지 않는다 — 나가거나 `FAILED` 로 격리되며 ERROR(이미 지킴: 「아웃박스 발행을 격리한다」 ERROR `PublishOutboxHandler.kt:69`, 발송 최종 실패 ERROR `InvitationEmailConsumer.kt:119`) · **M2** 수신자 주소를 로그에 남기지 않는다(`SesInvitationEmailSender.kt:44`, `PublishOutboxHandler.kt:64`). 중복 발송은 불변식이 **아니다** — 유실을 중복으로 바꾸는 거래를 받았다(PRO-47 prd.md:78), 마지막 링크만 유효(:79) |
| SLI · 재는 곳 · 지금 재나 | 초대 → SES 수락: `outbox_events.created_at` → Loki 「초대 이메일 발송 완료 … elapsedMs」(`SesInvitationEmailSender.kt:63`) invitationId 로 짝 🟡 — 메트릭 없음. 성공률: 「발송 완료」 ÷ 「발송 시작」, `outbox_events` FAILED 수, SQS `heymoa-outbound` DLQ 깊이 🟡. 도착(수신함)은 SES 이벤트(바운스 · 전달) 미수집 → **없음 — 추가 필요: SES 이벤트 대상(바운스 · 불만) 수집** |
| SLO (30일, **제안**) | 초대 → SES 수락 p99 ≤ 5분 — 근거: 아웃박스 재시도(10초부터 지수) 몇 번 + 2분 가시성 안(큐-규격.md:147). 성공 ≥ 99.9% — 근거: 모수가 작고 SES 는 드물게 실패, 실패는 사람이 되돌린다. 예산: 모수 미측정 |
| SLA | 없음. **제안**: 두지 않는다(외부 메일 도달은 약속할 수 없다) |
| 출처 | `docs/projects/PRO-47-SQS-도입/prd.md:14` · `:78-79` · `:94-95` · `docs/큐-규격.md:30-38` · `:92-100` · `:147` · `docs/전후.md:7-39` · `spec/APP-589/spec.md:63` |

## ⑨ 인증 · 일반 API

> 기존 문서에 수치 목표가 없다. 값은 **제안**이다.

| 칸 | 내용 |
|---|---|
| 사용자 기대 | 로그인이 풀리지 않는다(탭 셋 열고 브라우저 닫았다 30분 뒤 다시 열어도, PRO-23 prd.md:23). 화면 조작이 1초 안에 반응한다 |
| 불변식 (**제안**) | **U1** 유효 기간 안의 세션이 조용히 로그아웃되지 않는다 — 근거: 09-01~03 갱신 200 중 약 5% 가 말없는 로그아웃, 녹음 소켓까지 끊음(APP-599 · 624). **U2** 남의 워크스페이스 · 노트를 읽지 못한다(개인정보) — 시험으로만 지킨다 |
| SLI · 재는 곳 · 지금 재나 | 가용성: `http.server.requests{uri=~"/v1/.*"}` 비-5xx 비율 🟡 — **5xx 로만 재면 09-17(27.6% 유실) · 09-18(16분 무응답)이 100% 로 찍힌다**(09-19 실측). 추가 필요: ALB `HTTPCode_ELB_5XX_Count` · `TargetResponseTime` 합산, 또는 외부 합성 프로브. 지연: 같은 지표 `histogram_quantile` 🟢(스트림 · `transcription-sessions` · `webhooks` 제외). U1: Loki `INVALID_REFRESH_TOKEN` 사유 · 「유예를 넘긴」 줄 🟡 — 로그인 성공 줄은 `OAuth2LoginService.kt:66` |
| SLO (30일, **제안**) | 사람이 부르는 `/v1/**` 성공 ≥ 99.5%(ALB 5xx 포함) — 근거: 한 달 약 3.6시간, 녹음 외 화면은 새로고침으로 복구됨. p95 ≤ 500ms · p99 ≤ 2초(스트림 제외) — 근거: 화면 반응 체감 1초. 사람 요청 모수 0.152 req/s(09-19) → 30일 약 39만 건 → 예산 약 2,000건(추정) |
| SLA | 없음. **제안**: 월 가용성 99.0% |
| 출처 | `docs/projects/PRO-23-로그인-세션-끊김-해소/prd.md:14-37` · 메모 `heymoa-server-실측-2026-09-19` · `heymoa-refresh-rotation-loss` |

### 문서에서 더 찾은 흐름 (표는 slo.md 에 이미 있음)

- **ai 실시간 추적 폴링 · APP-710** — 불변식 L1 종료 경계를 놓치지 않는다 · 멈춘 회의당 반복 조회 0(효율 목표, 예산 없음). 재는 곳 Tempo · `http.server.requests` 내부 경로 (slo.md:31, 조사/12:14)

---

## 문서 사이 어긋난 곳

| # | 무엇 | 한쪽 | 다른 쪽 | 판단 |
|---|---|---|---|---|
| 1 | 채팅 S2 실패 통지 값 | `slo.md:27` 「배포 때 턴이 끝까지 가거나 **20초** 안에 분류된 실패」 | `agentchat/분석/08-SLO.md:43` 「95% ≤ 60초, 전부 ≤ 5분」 · `agentchat/dev반영/README.md:6` 「실패 통지 전부 ≤ 5분」 · `:36` 「ai 가 죽었을 때 실패 표시는 dev 와 같이 5분」 | 20초는 박동(20초)이 있는 재설계 판 값(08-SLO.md:54). 운영 판은 박동을 안 실었다 → slo.md:27 이 운영과 맞지 않는다. 08-SLO 의 「95% ≤ 60초」도 ai 사망 몫은 못 지킨다(:157) |
| 2 | 채팅 S1 예산 | `08-SLO.md:10` · `:22` 「30일 약 **9턴**」 | `08-SLO.md:89` · `:110` 「예산(30일 **2턴**)」 | 2턴은 첫 판(D-28, 99%) 값이 남은 것. 9턴(95%)이 맞다 |
| 3 | 채팅 기준 번호 | 맡긴 글의 「N1~N4 · S1~S3」 | `08-SLO.md:9-11` N1 · N3 / S1 · S2 · S4 (N2 · N4 · S3 · S5 뺌) | 스펙 APP-721 · 722 · 724 는 D-29 로 맞게 쓴다 |
| 4 | 화자 분리 SLI ① 시작점 | `slo.md:28` 「잡 생성 → 집음」 | `조사/12:11` 「종료 → 조립 잡 집음」 | 종료 → 잡 생성 사이가 빠지면 둘이 다르다. slo.md 쪽(짝 맞출 로그가 있는 쪽)을 정본으로 |
| 5 | 화자 분리 불변식 | `slo.md:28` H1 + **H2 과금 두 번 0** | `조사/12:11` 「조용히 영구 실패로 굳지 않는다」 하나 | H2 는 slo.md 에만 있다 |
| 6 | 회의 분석 ② 목표 | `slo.md:29` 「30분 안 **≥ 99%**」 | `조사/12:12` 「종료 상태 도달 **100%**」 | 100% 면 SLO 가 아니라 불변식(A1)이다. slo.md 가 둘을 갈랐다 |
| 7 | 회의 분석 SLI ① 소스 | `slo.md:29` ai 「회의 분석 실행 시작」의 `queuedMs` | 코드 `heymoa-ai/src/heymoa/application/services/meeting_execution.py:85` 는 `run_id` 만 | 계측 추가 전제. 이슈 범위에 넣어야 한다(slo.md:10) |
| 8 | 분석 대기 SLO 와 server 기한 | `slo.md:29` 대기 p95 ≤ 5분 | `heymoa-server/src/main/resources/application.yml:158` `request-timeout: PT7M`(300초 + 2분) | 큐 대기 5분이 들어가면 7분 안에 못 끝난 요청을 실패로 찍는다. `조사/12:16` 만 지적하고 slo.md · D-34 엔 없다 |
| 9 | 삭제 기준의 종류 | `slo.md:30` D1 을 **불변식** + 시간 p99 ≤ 10분 SLO | `조사/12:13` 「확인율 100% · p99 ≤ 10분」을 **SLO 칸**에 | 확인율 100% 는 불변식 D1 과 같은 말. slo.md 쪽이 맞다 |
| 10 | 삭제 설계 | `조사/12:120` · `slo.md:39` 「S3 는 삭제 트랜잭션 안, 실패면 롤백」 전제의 아웃박스 흐름 | `조사/12:197` codex 로 뒤집힘 — 삭제 표식 + 아웃박스 → 커밋 뒤 S3 삭제를 재시도 작업으로 | slo.md 의 SLI 이름(「노트 오디오 정리 완료」)은 뒤집힌 설계에서도 쓸 수 있으나, 트랜잭션 안 S3 전제 문장은 낡음 |
| 11 | 삭제 범위 | `docs/projects/PRO-9-회의-삭제-기능-추가/prd.md:17` 「회의와 전사, 요약, 채팅, 도구 승인이 함께 사라진다」 | `slo.md:30` D1 · `조사/12:199` — S3 녹음 · ai 행 · `meeting_analysis_runs` 는 지금 안 지워진다 | PRD 문장이 지금 코드보다 넓다 |
| 12 | 초대 메일 중복 | `PRO-47-SQS-도입/prd.md:78` 「두 통이 간다 — 받기로 했다」 | 같은 파일 `:95` 성공 기준 「같은 초대 메일이 **두 번 안 나간다**」 | :95 는 조건부 UPDATE 로 막는 정상 경로, :78 은 전송 성공 → 표시 전 사망 창. 한 문서 안에서 「최대 한 번」과 「최소 한 번」이 섞였다 |
| 13 | 「SLA」 용어 | `slo.md:17` · `결정.md:418` SLA = 바깥 약속, 두지 않는다 | `PRO-47-SQS-도입/docs/큐-규격.md:24` · `:79` · `:92` · `:100` · `spec/APP-589/spec.md:44` · `:63` 「SLA」 = 대화형 · 배경 지연 등급 | 같은 낱말이 다른 뜻. 큐 쪽은 「지연 등급」 등으로 바꿔야 헷갈리지 않는다 |
| 14 | 실시간 시도 3초의 지위 | `PRO-33…/spec/APP-452/spec.md:567` 「p95 **목표는 3초**」 | `spec/APP-466/docs/implementation-and-verification.md:68` 「150 token · 15초 · 1초 polling 은 **실측 목표나 SLO 가 아니다**」 | 대상은 다르나(시도 vs 묶음 시작값) SLO 로 올린 적은 없다 → ⑥ 은 제안으로 둠 |
| 15 | APP-710 배포 순서 | `조사/12:103` 「server 먼저 → ai」 | `조사/12:207` codex 「옛 ai 가 `extra="forbid"` 라 server 먼저면 깨진다 → ai 먼저」 · `slo.md:61` 「응답 모양이 그대로라 섞여도 된다」 | SLO 는 아니지만 L1 을 배포 중에 깨는지와 이어짐. slo.md:61 이 「모양 그대로」 안을 골랐는지 확인 필요 |
| 16 | 실시간 포기의 층 | ai `live_dispatch.py` `_level` 주석 「결과물에만 구멍, 27.6% 를 아무도 못 봄」 | 같은 코드가 ABANDONED 를 **WARNING** 으로 | 「조용한 유실」은 불변식이라는 원칙(slo.md:15)과 부딪힌다. ⑥ 은 종료 분석이 받으니 SLO(≤ 1%)로 두자고 제안 — 불변식으로 할지 사용자 판단 |

---

## 재는 수단이 없어 추가해야 할 계측

| 순 | 기능 | 추가할 것 | 어디 | 왜 |
|---|---|---|---|---|
| 1 | ⑤ 분석 | 「회의 분석 실행 시작」 줄에 `queuedMs`(server 요청 시각 → 실행 시작) | ai `meeting_execution.py:85` | slo.md:29 SLI ① 의 전제. 없으면 5분(임시)도 판정 못 함 |
| 2 | ⑤ 분석 | 「분석 실행 자리 부족」을 INFO → WARN(또는 카운터 + 뒤따른 시작 없음 판정) | ai `limited_single_flight.py:32` | A1 위반 신호가 지금 INFO 라 조용하다 |
| 3 | ⑦ 삭제 | server 「노트 오디오 정리 완료(lagMs)」 · ai 「삭제된 노트 정리 완료(lagMs, eventId)」 · eventId 처리 기록 | APP-711 구현 범위 | 없으면 D1 · p99 10분 둘 다 못 잰다. `PUBLISHED` · DLQ 0 은 완료 증거가 아니다 |
| 4 | ③ 채팅 | `agentchat.relay.duration` 에 `code` · `category` 태그(사용자 조치 필요 실패 가르기) | server `AgentChatMetrics.kt:33` | S1 분모 정의대로 셀 수 없다(08-SLO O6) |
| 5 | ③ 채팅 | 턴 실패 확정 줄에 「마지막 진행 → 실패 확정」 경과 | server 워치독 · 정산 | S2 운영 계측 없음 |
| 6 | ③ 채팅 | 중지 수신 → LLM 태스크 취소 완료 ms | ai (APP-722 취소 키 루프) | S4 운영 계측 없음 |
| 7 | ② 노트 화면 | 「노트 토픽 배달 실패」 카운터 · 구독 세션 수 게이지 | server `NoteTopicRelay.kt:64` | T1 을 로그 grep 없이 비율로. Valkey 끊김 때 T2 구멍을 드러냄 |
| 8 | ② 노트 화면 | web 무수신 감시 + 비콘(A1 구독 가동률) | web | slo.md:26 이 「재지 않는다」로 둔 칸. web 관측이 0 이라 새 수집 창구가 필요(새 의존성 없이는 server 로 보내는 가벼운 POST 정도) |
| 9 | ④ 화자 분리 | 잡 생성 → 집음 Timer, 제출 Counter(note 당 두 번 감지) | server diarization | ① 을 Loki 짝 맞추기 없이, H2 를 쿼리 없이 |
| 10 | ⑥ 실시간 | 발화 확정 → 제안 STOMP 발행 시간 | server(발행 시 sequence 확정 시각과의 차) | 사용자 체감 지연. 지금 있는 건 ai 시도 단위뿐 |
| 11 | ⑥ 실시간 | ai OTel 지표가 Grafana Prometheus 에 실제로 닿는지 확인 | Grafana `heymoa.live_context.*` 검색 | 코드 · 태스크 정의로는 보내지만 실측 안 함(추정) |
| 12 | ⑧ 초대 메일 | SES 이벤트(전달 · 바운스 · 불만) 수집 | SES 구성 세트 → SNS/CloudWatch | 「SES 수락」 이후 도착을 모른다 |
| 13 | ⑧ · ⑦ 큐 | SQS DLQ 깊이 · `outbox_events` FAILED 알람 | CloudWatch · Grafana | 09-27 점검 기준 알람은 ERROR 로그 하나뿐(메모 「멘토 운영 체크리스트 점검」, 이후 변화 미확인) |
| 14 | ⑨ API | ALB 5xx · `TargetResponseTime` 을 가용성 SLI 에 합치기, 또는 외부 합성 프로브 | CloudWatch ALB | 앱 5xx 만으론 09-17 · 09-18 장애가 안 보인다 |
| 15 | ① 전사 | G2 잘린 종료의 상시 SLI(예: 녹음 중 세션을 워치독 · 남의 종료가 닫은 수) | server transcription | 지금은 운영 검증 판에서만 본다(D-33 결정.md:416) |

## 안 한 것

- Grafana · RDS 실측은 하지 않았다(읽기 전용 코드 · 문서 조사만). 예산 건수의 모수는 문서 · 메모에 적힌 값에서 어림했다.
- web 저장소는 열지 않았다(T2 무수신 감시 유무 미확인).
