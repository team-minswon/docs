# QA — 여러 이슈가 함께 쓰는 시험

> 답하는 질문: 무엇으로 「다 됐다」를 판정하나. 시험은 결론을 바꾸는 판만, 반복 1~3회로 가볍게 돈다.

## 세 층

| 층 | 무엇 | 어디서 | 누가 부르나 |
|---|---|---|---|
| 단위·통합 | 기대 동작을 먼저 쓰고 빨간 것을 본 뒤 구현한다. 목은 기다림·던짐까지 흉내 낸다 | `./gradlew spotlessCheck build`, `pnpm test:run && pnpm verify` | 이슈마다 |
| docker 재현기 | server 두 대 + nginx + 가짜 Soniox + toxiproxy, Node·Chromium 녹음기 | 로컬 `heymoa/실시간-전사-장애복구/인프라/run2.py <시나리오>` | 프로젝트 마감 전 |
| lab | 실제 도메인·진짜 브라우저·진짜 Soniox 1~3회 | `lab qa` 키트(Playwright 대표 동선, 영상·DB·로그 report) | 프로젝트 마감 전 |

## 시나리오

판정은 모두 **S3 조각 번호 연속 + 세션 봉인 COMPLETE**(소리)와 **공백 줄·발화**(글자), **화면 문구**, **server 로그 줄**로 한다.

| # | 시나리오 | 층 | 기대 |
|---|---|---|---|
| Q1 | 배포 `deploy-handoff`(DesiredStatus 드레인 경로) | docker | 소리 유실 0, reattach 로그, 드레인 조각이 옛 갈래로 감(글자 빔 ≤ 약 0.5초) |
| Q2 | SIGTERM · SIGKILL | docker | 소리 유실 0, 재부착 ≤ 약 3초 |
| Q3 | 망 전환 RST | docker(Chromium) | 소리 0, 3초 이하 밀림 글자 0(가짜 Soniox) |
| Q4 | 와이파이 먹통 25초 | docker(Chromium) | 창 안: 같은 세션, 노랑 → 해제, 가장 새 3초 전사, 공백 줄 |
| Q5 | 와이파이 먹통 55초 | docker(Chromium) | 창 밖: 알아챈 뒤 30초에 멈춤 문구 한 번, 연결이 돌아와도 녹음 안 켜짐, [다시 녹음]이 새 세션, 끊긴 시간이 축에 LOST |
| Q6 | offline → online | docker(Chromium) | offline 즉시 시계·화면, online 즉시 재시도 |
| Q7 | Soniox mute 30초 · 다운 60초 | docker | 녹음 유실 0, 약 20초·5초에 알림, 공백 줄, 60초 넘으면 ERROR |
| Q8 | 녹음자 끊긴 채 다른 참가자 회의 종료 | docker + lab | 리스가 식기 전 409, 식은 뒤 종료, ai lane `BLOCKED_CONTRACT` 없음, 녹음자에게 「못 올린 N초」 |
| Q9 | 새로고침 뒤 곧바로 다시 녹음 | docker(Chromium) | 409 없이 새 세션 |
| Q10 | 진짜 Soniox 망 전환 · kill | lab 1~3회 | 걸친 문장이 남는지, 이음매 누락·중복 수 |
| Q11 | 옛 web + 새 server | docker | 옛 web 은 끊기면 새 세션을 다시 연다(409 뒤 201). 옛 세션은 리스가 식은 뒤 새 시작이 닫는다(`sameClient=false`). 부착 줄 `reason=initial`. 손실은 옛 web 의 원래 동작만큼 · **구현에서 바뀜**: 처음 기대(「녹음 끝, 워치독이 닫음」)는 옛 web 동작을 잘못 적었다 |
| Q12 | stop 이 오래 걸리는 판(S3 지연 8초) | docker | 25초 안에 completed, 시간 초과 문구 없음 |

## 기록

- 판 결과는 재현기 `보고서/data/runs.js` 와 lab report 에 남긴다. 무효 판(다른 빌드와 겹침)은 `invalid_reason`.
- 프로젝트 마감 PR 에 시나리오별 결과 표를 붙인다.

## 결과 (2026-09-26)

조합: server `902fa3a2`(이미지 `app699`) · web `e9792b6`. 기록 경로는 `heymoa/실시간-전사-장애복구/실험/기록/` 기준.

| # | 결과 | 판정 | 기록 |
|---|---|---|---|
| Q1 | 소리 0, 글자 빔 0초 | ✅ | `app699/0926-180053-deploy-drain` |
| Q2 | kill 소리 0, 글자 1.0초는 NOT_SENT 로 기록 · SIGTERM 소리·글자 0, 재부착 2.9초(드레인 경로) | ✅ | `app699/0926-180503-kill` · `p51final/0926-184449-sigterm-final` |
| Q3 | web-reset 글자 0 | ✅ | `app706/0926-182357-web-reset-app706` |
| Q4 | 같은 세션, 글자 14.1초 빔은 not_sent 줄 | ✅ | `app706/0926-182754-…` |
| Q5 | 30.1초에 멈춤 문구 1회, 자동 재시작 없음, [다시 녹음] 201 같은 clientInstanceId, 끊긴 꼬리 UPLOAD 공백 | ✅ | `p51final/0926-184916-web-outage-55s-restart-final` |
| Q6 | offline 3ms 노랑, online 1ms 재시도·21ms 성공, server `reason=online` | ✅ | `p51final/0926-190259-web-offline-25s-final` |
| Q7 | mute: DEGRADED 뒤 5.0초 알림 · down 75초: 유실 0, 60초 ERROR 1번 | ✅ | `app706/0926-183223-…` · `p51final/0926-191126-soniox-down-75s-final` |
| Q8 | docker: 409 네 번 → `leaseAgeMs=15070` 에 200, 재부착 `reason=MEETING_ENDED` 거절, 화면 「23초를 올리지 못했어요」(실제 19.6초 — ack 못 받은 조각까지 셈) · lab: lane ACTIVE, 자동 분석 1건, 화면 문구 결함 → web `396ca06` 수정 | ✅ server · 🔁 web 재확인 | `p51final/0926-192540-meeting-end-while-cut-final3` · lab `20260926T094944Z` |
| Q9 | 201 새 세션, 그러나 옛 부착 finish 중 늦은 발화가 ERROR 로 거절(Slack 알림)·글자 0.2초 | ⚠ 수정 중 | `p51final/0926-190720-web-refresh-final` |
| Q10 | lab 진짜 Soniox 망 전환: 재부착 0.65초, 새 자막 4.4초, 이음매 중복 1 → server `49c7750d` 수정 · kill 은 lab server 한 대라 판정 불가 | 🔁 재확인 | lab `20260926T100707Z` |
| Q11 | 위 표 기대대로 | ✅ | `p51old/0926-193716-web-reset-final` |
| Q12 | S3 PUT 8초: stop 12.4초 completed · 보조 16초 판: 재부착이 S3 LIST 를 동기로 기다려 stop 실패(소리 0) | ✅ · ⚠ 수정 중 | `p51s3/0926-193348-stop-s3-slow-8s-final2` · `p51s3/0926-193015-…` |

조용한 망 끊김(DROP)은 server 가 죽은 소켓을 38초 뒤에 알아 종료가 약 53초 막혔다 → 리스를 들어온 조각으로 미는 수정(`49c7750d`) 뒤 재확인.

### 수정 뒤 재확인 (2026-09-26 밤)

| 판 | 이전 | 이후 | 수정 |
|---|---|---|---|
| Q9 새로고침 | ERROR 1·글자 0.2초 | ERROR 0·글자 0 | server `11b9e8bc` 늦은 발화 10초 유예 |
| Q8 조용한 끊김(DROP) | 종료 53초(lab)·42초 이상, 망 풀린 뒤 ERROR 9 | 종료 21초, ERROR 0, `cause=closed` · 「26초를 올리지 못했어요」 | server `49c7750d`·`cdceab44`·`09963804` |
| Q8 RST | 15.4초 | 15.4초, 화면 문구 뜸 | web `396ca06` |
| Q3 망 전환 | lab 이음매 중복 1 | 글자 0·중복 0 | server `49c7750d`·`42644dac` |
| Q4 25초 | NOT_SENT 기록이 빠질 수 있음(회귀) | NOT_SENT 한 줄 | server `42644dac` |
| Q12 S3 PUT 16초 | stop 13.8초 실패 | completed(39초) → stop 전체 60초 상한 | server `11b9e8bc`, web `0af5c46`·`c62dcbd` |

**받아들인 한계**
- S3 지연이 flush 상한(10초)보다 길면 재부착마다 같은 구간을 처음부터 다시 올린다(유실 0, 대역폭·저장 낭비, S3 사본). 고치려면 느린 S3 판이 따로 필요하다.
- 다른 서버로 재부착할 때의 이음매 중복은 막지 않는다(보낸 번호가 메모리 값).
- 「못 올린 N초」는 ack 를 못 받은 저장분까지 세어 실제보다 약 3초 크다.
- 봉인 전 S3 대조가 2초를 넘으면 그 봉인은 행만으로 굳고, 뒤늦게 되살아난 행은 반영되지 않는다(화자 분리 잡이 안 생길 수 있음).

### lab 재확인 (최종 조합 server 7a0672f0 · web d2aad4e, 2026-09-26 밤)

| 실행 | 결과 | 판정 |
|---|---|---|
| S5 `20260926T132950Z` | 먹통 → 종료 허용 56.2초 → **18.6초**, 화면 「22초를 올리지 못했어요」, lane ACTIVE, 자동 분석 1건, `전사 리스 연장 멈춤` 1줄. 종료 뒤 늦은 발화 ERROR 1줄 → WARN 으로(ff403fce) | ✅ |
| R1 `20260926T134114Z` 진짜 Soniox | 이음매 중복 **0**, 재연결 0.58초, 새 자막 3.3초, `NOT_SENT` 26.2–29.1초. kill 판은 lab server 기동 약 100초라 판정 불가(docker Q2 가 봄) | ✅ |
| smoke `20260926T133358Z` | 4건 통과, ERROR 0 | ✅ |

### codex 적대적 리뷰 (gpt-6-astra, fast)

85a010d0 기준 12건(P1 4 · P2 7 · P3 1) 모두 사실 → e965c7af · bc0325a5 · ff403fce 로 수정. 요지: 롤링 배포 신·구 워치독 판정 `greatest(lease_until, last_chunk_at, started_at)`, 정상 stop 뒤 늦은 발화 10초 유예, 늦은 재부착 원점 보류, DB 장애 중 끝난 부착의 발화 재시도, 리스와 저장 스레드 분리, 밀려난 부착의 프로토콜 오류 격리, 봉인 전 대조 2초 상한, 안 보낸 소리 TRIM 기록, 버퍼 초과 WARN, DB 복구 직후 워치독 한 판 건너뜀. 받아들인 한계: 봉인 전 대조가 2초를 넘으면 늦은 행 미반영, 급사 때 끝난 부착의 밀린 발화 유실.

**2차** (ff403fce 기준 10건, P1 4 · P2 6 → `8e155a3c`): 원점 보류는 「원점을 모를 때만」, 끝난 부착이 뒤늦게 낸 발화·공백은 고아 줄로, 유예는 받은 시각 기준, 녹음 판정에 `last_chunk_at` 포함, 워치독은 DB 복구 확인 뒤 한 판 건너뜀, 봉인에 에포크, 공백 롤백은 새 엔티티·DB 쓰기는 잠금 밖, attach 뒤 드레인 재확인. 받아들인 한계 둘 추가:
- 옛 server 가 S3 PUT 뒤 행을 쓰기 전에 죽고 **그리고** 새 server 의 S3 LIST 도 2초 안에 실패하면 원점을 받은 조각으로 정해 약 4초를 이미 전사한 것으로 버릴 수 있다(겹친 고장 둘. 소리는 S3 에 있다).
- 롤링 배포 중 옛 server 가 `last_chunk_at` 을 15초마다 밀므로 주기 끝 약 100ms 동안 녹음 중이 아닌 것으로 보인다.

3차부터는 P1 만 병합을 막는다.

**3차** (8e155a3c 기준 P1 1): 첫 S3 올리기 전에 server 가 죽고 재부착하면 최신 조각이 원점이 되어 그 뒤 녹음까지 이미 전사한 것으로 버림 → `e1c3b126` 원점 보류를 「전사된 발화가 있을 때」로 넓히고 가장 앞 조각을 2초까지 기다림. 1962건 3회 통과. 한계: 2초 넘게 앞 조각이 안 오면 예전대로(WARN).

**4차** (e1c3b126 기준, 단일 고장 P1 만): **없음**. server 리뷰는 여기서 닫는다(D-26).

### docker 재확인 4판 (server 8e155a3c · web d2aad4e, 2026-09-27 새벽)

| 판 | 결과 | 비고 |
|---|---|---|
| Q3 web-reset | ✅ 재부착 1.5초, 누락·중복 0 | |
| Q5 55초 끊김 | ✅ 30.0초 멈춤, [다시 녹음] 201 | |
| Q8 RST | ✅ 15.8초에 종료 허용, 「21초를 올리지 못했어요」 | |
| Q8 DROP | ✅ 22.1초 종료 허용, ERROR 9 → 1 → **0** | **결함 발견**: 회의 종료 뒤 망이 풀리며 올라온 소리 16.9초가 S3·행엔 있는데 봉인(audio_samples)과 종료 뒤 봉인 이벤트에 빠짐 → 화자 분리가 꼬리를 못 봄. detach 가 fold 보다 먼저 claim 하면 seal 을 안 부름 → `57dfbb16` 행이 생기는 두 자리에서 닫힌 세션을 재봉인, ENDED 면 봉인 이벤트 재발행. 정산도 0 대신 들어온 행으로. 한계: 화자 분리 잡이 이미 조립됐으면 꼬리를 다시 넣지 않는다 — 회의 종료 뒤 소리는 글자로 받지 않는다는 D-10 과 같은 선이라 받아들임 |
| Q9 새로고침 | ✅ 409 없이 새 세션 | |
| SIGTERM 드레인 | ✅ 재부착 1.25초(2.9 → 1.25) | |
| Q12 S3 16초 | ✅ stop 38.5초 completed, ERROR 3 → 0, S3 사본 98 → 65 | |

### web 적대적 리뷰 (gpt-6-astra, fast)

- **1차** (d2aad4e, P2 6 · P3 2 → `effbd6f`): 새 창이 탭 ID 를 물려받아 남의 녹음을 닫음(`window.name` 대조), stop 경로 모든 대기에 60초 상한, 버퍼 가득이면 노랑 알림 위로 빨강, 마이크 판정은 트랙·컨텍스트 현재 상태로, 녹음 끝나는 모든 길에서 DEGRADED 타이머 정리, disconnect 가 버퍼까지 초기화. 테스트를 바꾸다 **실제 버그**: 폴링 ACTIVE 가 connect 를 먼저 풀면 소리가 하나도 안 나가던 것 → 재부착. 목이 epoch·durable·연속 ACK 를 흉내 냄. 1813건.
- **2차** (effbd6f, D-26 기준, P1 2 · P2 2 → `5f445df`): 30초 창이 닫힐 때와 stop 60초 상한에서 ACK 전 소리를 버리는 것은 설계(D-26 정정) — 대신 두 경우 모두 「이 기기에 남은 소리 N초를 올리지 못했어요」가 **실제로는 안 뜨던 것**을 고침. 마이크 초기 상태 보고, 노트 밖에서도 끊김 안내(전역 녹음 표시). 1820건. web 리뷰는 여기서 닫는다.
- dev 에 원래 있던 e2e 실패 1건(`continues cumulative time across stop, resume, and stop`)은 이 변경과 무관 — 후속.

### lab 재확인 2 (server caccb5ae · web 5f445df · 진짜 Soniox·pyannote·LLM, 2026-09-27 새벽)

| 실행 | 결과 | 요지 |
|---|---|---|
| S5 `20260926T161105Z` | ✅ | 5.0초 409, 19.6초 종료 200, 「회의가 끝나 이 기기에 남은 소리 21초를 올리지 못했어요.」, server ERROR 1 → **0**, 화자 분리 SUCCEEDED, 봉인 = 객체 합 |
| R1 `20260926T161435Z` | ❌ R1.5(시험 전제) | 망 전환 재연결 0.65초, 새 자막 3.17초, 이음매 중복 0, NOT_SENT+TRIM 기록. kill 판은 lab server 기동 92초 > 재개 창 30초라 판정 불가(docker SIGTERM·Q2 가 봄) |
| smoke `20260926T162012Z` | ✅ | 4개·판정 6, 진짜 LLM 으로 F3·F4 까지 |
| X1 새로고침 `20260926T162918Z` | ✅ 이나 **결함** | 같은 탭(같은 `clientInstanceId`)인데 독이 「다른 탭·기기에서 기록 중」으로 **86.7초 잠김** — 워치독이 닫을 때까지. D-26 막는 고장이라 고치는 중. 그 사이 13.9초 빔 |
| X2 망 끊김 55초 `20260926T163303Z` | ✅ | 30.3초에 「연결이 끊겨 녹음을 멈췄어요. 이 기기에 남은 소리 30초를 올리지 못했어요.」 잃은 30초는 `transcriptGaps` 가 아니라 안내·TRUNCATED 봉인으로(설계: 공백 표는 소리가 있는 구간만) |

### docker 재확인 5판 (server caccb5ae · web 5f445df)

6판 모두 ✅, ERROR 0. Q8 DROP 봉인 = 행 합(478,400, final4 는 612,800 vs 883,200) — `닫힌 세션에 늦게 들어온 소리를 봉인에 더합니다` 1줄. Q5 창 닫힘에 「이 기기에 남은 소리 52초를 올리지 못했어요」가 새로 붙음. 재부착 web-reset 1.29초 · SIGTERM 1.72초. 봉인 < 행 단순 합인 판(web-reset·Q12)은 에포크 사이 겹친 조각(38·81)을 봉인이 한 번만 센 것으로 유실 아님. 소음: Q12(S3 16초)에서 `audio_objects` s3_key 23505 가 hibernate batch WARN 여러 줄 — 결과는 무손실, 후속.

### lab 재확인 3 — 같은 탭 새로고침 (web ebae11f)

X1 `20260926T164853Z` ✅: 새로고침 뒤 [녹음] 가능 86.7초 → **4.2초**(페이지 다시 읽기 포함), server 는 워치독 대신 `버려진 전사 세션 정리 … sameClient=true`(INFO), 회의 축 빈 시간 13.9 → 7.2초(새로고침 4.9초 + ACK 전 소리), ERROR·WARN 0, 다른 계정(B)은 세 시점 모두 잠김 유지. 새로고침 직후 약 1.5초 독이 잠겨 보였다 풀리는 깜빡임(서버 렌더가 sessionStorage 를 못 읽음) — 받아들임. smoke `20260926T165242Z` F2.6(한 분석에 같은 할 일 두 번)은 녹음과 무관, 전부터 본 분석 쪽 현상.

## 운영 검증 (2026-09-27 새벽, server td:40 `a32896a4` · web `9a6cba9`)

김민수 메인 › 테스트 프로젝트, 로컬 Playwright(운영 사이트, 가짜 마이크에 번호 붙은 원고 60문장 5분 10초를 반복). 기록은 `실시간-전사-장애복구/운영검증/기록/`.

| 판 | 무엇 | 결과 |
|---|---|---|
| 1 `20260926T165921Z` | 옛 web 으로 녹음 중 server 운영 배포(td:39→40) | 옛 web 은 옛 방식대로 끊기고 「실시간 연결이 종료되어 녹음을 중단했습니다」, 새 시작 409(옛 server 가 민 `last_chunk_at` 으로 녹음 중 판정 — 롤링 호환 동작). **지금과 같음** ✅ |
| 2 `20260926T171027Z` | 기준선(장애 없음, 5분) | 빠진 번호 1(녹음 준비 전), 겹침 0, 공백 0, stop 1.1초 ✅ |
| 3 `20260926T171635Z` | `force-new-deployment` 2회(15분) | 전환 1회 잡힘(2회째는 녹음 뒤로 밀림): `socket_closed` 0.5초 재부착 epoch 2, 원고 3바퀴 **빠진 번호 1(시작 전)·겹침 0·공백 0** ✅ |
| 4 `20260926T173321Z` | 녹음이 붙은 태스크 `stop-task` 2회 | 둘 다 0.5초 재부착(epoch 2·3), 빠진 번호 1(시작 전)·겹침 0·공백 0 ✅ |
| 5 `20260926T174318Z` | 망 끊김 3·15·40초 + 탭 닫기 20초 | 3초 ✅ · 40초: 30.0초에 멈춤, 「이 기기에 남은 소리 34초를 올리지 못했어요」, [다시 녹음] 201 ✅ · **15초: 14번 문장이 공백 표시 없이 빠짐 ❌** · **새 탭으로 다시 열면 약 55초 잠김 ❌** |

**운영에서 처음 잰 것 — 드레인은 ALB 가 먼저 끊는다.** 녹음이 붙은 태스크에서 ALB 가 연결 해제 지연(60초) 끝에 소켓을 먼저 끊었고(17:24:32), server 드레인은 27초 뒤(17:24:59, SIGTERM) `attachments=0` 으로 시작했다. `DesiredStatus` 는 ALB 해제 시작과 함께 바뀌지 않는다(`EcsTaskMetadataClient` 주석이 재지 않았다던 것). 설계한 `server_reattach` 경로는 ECS 에선 안 쓰이고 web 의 `socket_closed` 재부착(0.5초, 버퍼 재전송)이 받는다 — 결과는 G1~G3 만족. 후속: 폴링을 걷어내거나 `elbv2:DescribeTargetHealth` 로 바꾸기(IAM 필요, D-19 인프라 불변과 충돌).

**❌1 조용한 글자 유실(G3).** NOT_SENT 공백 65.1~70.4초는 기록됐는데, Soniox 가 끊기기 전 13번과 다시 붙은 뒤 말을 한 발화(62.2~71.5초)로 이어 `TranscriptGaps.visible` 이 공백을 통째로 가렸다 → server#264: NOT_SENT·TRIM 은 양끝을 넘어 걸친 발화로 가리지 않는다.

**❌2 새 탭 잠김(G4).** 탭을 닫고 새 탭을 열면 sessionStorage 가 없어 다른 탭으로 보고, 워치독이 닫을 때까지 「다른 탭·기기에서 기록 중입니다」. 녹음 중인 탭은 없다 → web: localStorage 심장박동으로 죽은 탭을 알아보고 그 `clientInstanceId` 로 이어받기(D-16).

### 운영 재검증 — 새 탭 이어받기 (web `5d90ba6` → `1eeb009`)

| 판 | 결과 |
|---|---|
| 6 `20260926T180305Z` | 무효 — Vercel Preview 성공을 운영 반영으로 잘못 읽어 옛 web 으로 돌았다(이후 대기는 Production 배포 상태로) |
| 6b `20260926T180523Z` 새 탭 20초(5d90ba6) | 독이 1초 만에 풀리고 201. 다만 이어받기 없이 새 ID(`sameClient=false`) — 리스가 이미 식어 받아 준 것 |
| 6c `20260926T180752Z` 새 탭 5초(5d90ba6) | 409·409 뒤 11초에 201, `takeover` 줄 없음 ❌. 원인: [시작] 이 권한 요청 상태로 바뀌며 박동 effect 가 새 탭 ID 기록을 먼저 적어 판정이 `mine` 이 됨(단위 테스트 하네스는 권한이 같은 마이크로태스크에 풀려 못 잡음) |
| 6d `20260926T181906Z` 새 탭 5초(1eeb009) | `takeover beatAgeMs=13181` → **201**, 409 0 ✅. 판정을 상태 바꾸기 전으로 옮김, 409 문구는 「다른 탭이나 기기에서」 |

### 운영 재검증 — 망 15초 끊김 (server td:41 `f8448c92`)

7 `20260926T182719Z` 15초 끊김 두 번 ✅: 빠진 번호 14~15·24 가 모두 `transcriptGaps`(TRIM 62.8~67.1초 · NOT_SENT 67.1~72.4초 · NOT_SENT 117.2~122.5초)로 설명된다. 1번은 녹음 준비 전. 겹침 0. 조용한 글자 유실 0(G3).

### 운영 검증 결론

| 보장 | 운영에서 본 것 |
|---|---|
| G1 소리 유실 0 | 태스크 전환 3회(배포 1·stop-task 2) 모두 0.5초 재부착, 원고 누락 0 |
| G2 잘못된 종료 0 | 옛 web·새 server 섞임에서 녹음 중 판정 유지(409), 워치독이 산 녹음을 닫은 적 없음 |
| G3 조용한 글자 유실 0 | 15초 끊김의 빠진 문장이 전부 공백으로 표시(td:41 뒤) |
| G4 안내가 사실과 맞음 | 30초 창 「N초를 올리지 못했어요」, 새 탭 이어받기로 거짓 「다른 탭·기기」 잠김 제거 |
| G5 로그로 재구성 | 매 판 web 콘솔 줄·Loki 부착/공백/정리 줄로 시각까지 맞춰 원인을 짚었다 |

남은 후속: `DesiredStatus` 드레인은 ALB 가 먼저 끊어 운영에서 안 쓰임(걷어내거나 target health 로), 다른 **기기**의 식은 리스는 워치독까지 잠김(노트 응답에 리스 판정 계약), Q12 23505 WARN 소음, dev e2e 누적 시간 실패. 화자 분리 원점 이원화(추정, 운영 흔적 0): 세션 원점을 전사는 받은 첫 조각·행에서, 화자 분리는 S3 에 남은 첫 오브젝트(`MergePlan.kt:81`)에서 따로 읽어, 첫 조각이 S3 에 없으면 그 세션의 화자 구간이 빠진 길이만큼 밀린다. 교차 테스트 없음 — 세션 행에 원점을 한 번 기록하고 교차 테스트를 두는 것이 추천(미착수).

### 드레인 신호 실측 (2026-09-27 09:33 KST, 같은 이미지 force-new-deployment, 녹음 중)

`운영검증/신호/poll.sh` 로 ECS 제어면·ALB 대상 상태를 약 3초 간격으로 적고, 녹음(`20260927T003227-hold_14`)과 server 로그를 맞췄다. 녹음이 붙은 태스크 `e55f5dc0`(UTC):

| 시각 | 사건 | ALB 끊김 기준 |
|---|---|---|
| 00:37:00~13 | 제어면 `desiredStatus=STOPPED`, `lastStatus=DEACTIVATING` (`ecs:DescribeTasks`) | **−63~76초** |
| 00:37:15 | ALB 대상 `draining` (`elbv2:DescribeTargetHealth`) | −61초 |
| 00:38:16.9 | ALB 가 소켓을 닫음 → 브라우저 0.5초 뒤 새 태스크에 재부착(epoch 2, 1.1초) | 0 |
| 00:38:33 | 제어면 `STOPPING`(SIGTERM) | +16초 |
| 00:38:35.2 | server 「서버가 내려가 전사 부착을 옮깁니다: attachments=0」 — 메타데이터 `DesiredStatus` 또는 컨텍스트 종료 | +18초 |

앞선 세 판(+26.2·+28.7·+25.4초)과 같다. **태스크 메타데이터의 `DesiredStatus` 는 에이전트가 멈춤을 받을 때(= SIGTERM 무렵)에야 바뀐다.** 제어면은 해제 지연(60초) 전체만큼 먼저 안다. docker 의 `sigterm-final` 판에서 `reattach` 경로 자체는 동작했으니, 틀린 것은 신호원이다.


### D-27 운영 재검증 (2026-09-27 11:00 KST, server td:42 `e70df912` · web `8f2718e`)

server #265 → dev `e70df912`, web `8f2718e` → dev·main(Vercel Production 10:31 KST). deploy run 36286805768 로 td:42 가 10:59 KST 에 2태스크로 안정됐다. 새 태스크의 Loki WARN 은 Flyway `outOfOrder` 2건(평소 것)뿐이고 「태스크가 내려가는지 ECS 에 묻지 못했습니다」 0건 — `ecs:DescribeTasks` 권한이 통한다.

판: 녹음 6분(hold:6) 중 녹음이 붙은 태스크를 `stop-task`. 기록 `운영검증/기록/20260927T020020-hold_6/`(compare.txt·timeline.jsonl), ECS/ALB 폴링 `운영검증/신호/d27.tsv`, 조작 `신호/d27-actions.log`. 노트 `0RR4C4DRRX0ZH`, 세션 `0RR4C50PCX154`. 시각 UTC.

| 시각 | 사건 |
|---|---|
| 02:00:23.7 | 녹음 시작, epoch 1, 태스크 `9ccd4484` |
| 02:00:31 | `stop-task 9ccd4484` |
| 02:00:32.02 | server 「서버가 내려가 전사 부착을 옮깁니다: attachments=1」 — stop 뒤 1초 |
| 02:00:32.56 | 「전사 부착을 다른 서버로 넘깁니다」 `ackedThroughSeq=79, flushMs=523, spreadMs=0` |
| 02:00:33.01 | 「전사 부착 옮기기 끝」 `elapsedMs=984, providerFinishMs=447` |
| 02:00:33 | 폴링: `9ccd4484` desired `STOPPED`/`DEACTIVATING`, ALB 대상은 아직 healthy |
| — | 브라우저: `reattach delayMs=0 SERVER_DRAINING` → 곧바로 재연결 → ALB 가 같은 태스크로 보내 `reattach delayMs=108` 로 튕김 → web 은 재부착 중이라 무시(`realtime-session.ts` `reattach()` 의 `if (this.reattaching) return`)하고 소켓 닫힘을 1.5초 기다림 → `WEBSOCKET_CLOSED` → 572ms 뒤 재시도 |
| 02:00:35.98 | 태스크 `552073cd` 에 epoch 2 부착: `reason=server_reattach, disconnectedMs=2214, resendFromSeq=80, durableThroughSeq=79` |
| 02:02:04 무렵 | 폴링: `9ccd4484` `STOPPING`(SIGTERM) |

끊김 약 3.4초. web live 이벤트 `lateChunks=10, liveLagMs=3000`. 멈춤 문구 없음, 노랑 없음, 중지 completed(1.1초), server transcription ERROR·WARN 0. 원고 대조: 빠진 번호 1·3, 겹침 0. 1 은 매 판 나오는 녹음 시작 직전. 3 은 `transcriptGaps` NOT_SENT 8000~9000ms 한 줄로 화면에 표시됐다 — 밀린 소리가 실시간 창 3초를 넘어 late 조각으로 처리됐다(server `route()` 의 late → NOT_SENT).

**판정: 통과 — 드레인이 되살아났다.** ALB 끊김·SIGTERM 보다 약 90초 먼저 server 가 옮겼다. 예전(D-19, 메타데이터)엔 ALB 가 끊은 뒤에야 알았다.

**다만 공백 1초.** 새벽 td:41 판들(드레인은 죽어 있었고 ALB 끊김 뒤 0.5초 재부착·누락 0)보다 끊김이 길었다. 원인 둘: ALB 가 아직 같은 태스크로 보낸 첫 재연결의 튕김, web 이 재부착 중 받은 reattach 를 무시하고 소켓 닫힘을 기다린 1.5초. 후속 후보(이슈 미생성): web 이 재부착 시도 중 받은 reattach 를 곧바로 따라 다음 시도 → 끊김 약 1.9초로 실시간 창 안, 공백 0 기대.

### APP-705 튕김 재검증 (2026-09-27 11:22 KST, server td:42 `e70df912` · web `88ce54c`)

web `88ce54c` → dev·main(Vercel Production). 재부착 시도 중 `connected` 전에 reattach 를 받으면 소켓을 곧바로 버리고 서버 `delayMs` 뒤 다시 붙는다(`attachUnlessBounced`). 거듭 튕기면 두 번째부터 재시도 간격 이상을 둔다 — 고치기 전엔 `delayMs=0` 이 이어지면 450ms 동안 소켓 22개(codex astra 지적). 드레인 테스트 여섯을 한 describe 로 모았다. 게이트: vitest 1843·lint·typecheck·build 통과, e2e 는 dev 에서 원래 깨진 1건만. astra 가 짚은 기존 동작 둘은 남겼다: `connected` 와 같은 프레임에 온 reattach 는 버려진다, 첫 connect 가 튕기면 마이크 시작이 늦다.

판: D-27 판과 같다(hold:6 중 붙은 태스크 `stop-task`). 기록 `운영검증/기록/20260927T022217-hold_6/`, 폴링 `운영검증/신호/d28.tsv`, 조작 `신호/d28-actions.log`. 노트 `0RR4H587KECXS`, 세션 `0RR4H5XKFECY9`. 시각 UTC.

| 시각 | 사건 |
|---|---|
| 02:22:28 | `stop-task 207253f1` |
| 약 2초 뒤 | 브라우저 `reattach delayMs=0` → 첫 재연결이 또 같은 태스크로 가 `reattach` 332ms 로 튕김 → 곧바로 따름 |
| 튕김 뒤 0.6초 | 다른 태스크에 epoch 2 부착: `durableThroughSeq=88`, `lateChunks=0`, `liveLagMs=1100` |

원고 대조: 빠진 번호 1(매 판 녹음 시작 직전)뿐, `transcriptGaps` 0, 겹침 0. server 전사 ERROR·WARN 0, 중지 completed 1.1초. 사소: 붙은 뒤 버린 옛 시도가 `reconnect result ok:false WEBSOCKET_CLOSED` 를 한 번 늦게 찍는다.

**판정: 통과.** D-27 드레인 + APP-705 수정으로 태스크 전환 때 끊김 0.6초·공백 0. 첫 재연결이 ALB 에 남은 같은 태스크로 가는 것은 그대로지만, 튕김을 곧바로 따라 실시간 창 3초 안에 붙는다.

### APP-713 SLI 배포 검증 — 녹음 중 롤링 배포 (2026-09-27 16:43 KST, server td:44 `6152824a` · web `5ea3d5c`)

SLI 계측(server#268)과 러너 스위치(server#269, APP-714)를 함께 담은 `6152824a` 를 gorae self-hosted 러너가 굽고 배포했다. 배포 자체를 무대로 `prod-verify.mjs --mode hold:10` 녹음을 켜 둔 채 `deploy.yml` 롤링을 돌렸다. 기록 `운영검증/기록/20260927T074255-hold_10/`, 노트 `0RR6AHYE92X5P`, 세션 `0RR6TJEKACS5T`. 첫 배포 시도는 gorae 에 `aws` 가 없어 이미지 확인 단계에서 실패 → AWS CLI v2 설치 뒤 다시 돌렸다.

러너를 바꾼 까닭(APP-714) — Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리). 9월 Actions 사용량이 2,394분(heymoa-server ARM 2,142분)으로 조직 월 무료 2,000분을 넘어 잡이 시작되지 않았고, SLI 머지 뒤 이미지를 못 구워 배포가 멈췄다. gorae(OCI ARM 2코어·11GB)에 systemd 러너 `gorae-heymoa-server`·`gorae-heymoa-ai`(라벨 `gorae`)를 두고 `runs-on: ${{ vars.RUNNER || 'ubuntu-24.04-arm' }}` 로 저장소 변수 하나로 오간다(server#269 ci.yml·deploy.yml, ai#180 image.yml·deploy.yml). server#269 는 PR 이 `**/*.md`·`docs/**` 만 바꾸면 건너뛰고 build 상한을 30분으로 둔다. 도커 정리 타이머 `heymoa-runner-prune.timer` 는 매일 18:30 UTC. 실측 server CI 12분 37초(호스티드 약 9분 40초), ai 이미지 1분 11초. 09-02 에도 self-hosted 로 옮겼다가 속도 때문에 되돌린 적이 있다(`bf924177`). 이번 전환은 무료 분이 떨어진 동안의 임시 조치이고, 되돌리는 법은 heymoa-server `deploy/app/README.md` 에 있다.

| 녹음 시각 | 사건 |
|---|---|
| 374.2s | 붙어 있던 태스크 드레인 → 브라우저 `reattach`(`delayMs=0`, 보내지 못한 조각 5) |
| 375.2s | 다른 태스크에 epoch 2 부착: `durableThroughSeq=3677`, `lateChunks=0`, `liveLagMs=1600` |

따라잡기 실측(발화 시작 → 첫 partial, 발화 끝 → final 을 재부착 전 중앙값과 비교): 재부착 순간 시작된 발화 하나만 첫 글자 +1.81초·final +0.79초, 3.5초 뒤 시작한 다음 발화부터 추가 지연 0. 밀린 1.6~1.8초를 3.5초 안에 소화 — 짧은 밀림은 재부착 때 한꺼번에 보내 1.2배 추정보다 빨리 따라잡는다.

원고 대조: 빠진 번호 1(매 판 녹음 시작 직전)뿐, 겹침 0, `transcriptGaps` 0. 중지 completed 1.1초. server ERROR 0, WARN 2 = 새 태스크 Flyway `outOfOrder` 안내. 새 지표: `session.sealed{seal=COMPLETE}` 1, `session.active` 1→0, `final.latency` p95 0.72초, `reattach.gap{server_reattach}` 1건 0초.

**판정: 통과.** 드러난 지표 결함 둘(드문 카운터 첫 증가 누락, 드레인 재부착 gap 0초)은 APP-716.


## APP-716 배포 검증 — 무쉼 원고로 녹음 중 롤링 배포

2026-09-27 td:44 → td:45(`b866bc47`). `prod-verify --mode hold:10 --wav 원고-무쉼.wav`(269초, 0.25초 넘는 쉼 합 7.6초) — 배포 전환이 어디서 걸려도 말하는 도중이 되게 했다. 기록 `실시간-전사-장애복구/운영검증/기록/20260927T084925-hold_10`.

| 본 것 | 값 |
|---|---|
| 기동 뒤 0 계열 | 태스크 둘 다 `reattach.completed` 16계열(8 사유 × met·missed), `session.sealed`·`gap.duration`·`audio.lost` 도 0 으로 보임 |
| 전환 1 (옛 A → 옛 B, td:44) | reattach 수신 → connected 194ms, flushMs 452, liveLagMs 700, lateChunks 0 |
| 전환 2 (옛 B → 새, td:45) | reattach 수신 → connected 778ms, flushMs 527, liveLagMs 1300, lateChunks 0 |
| `reattach.duration` | 1건 0.65초, `slo=met` (전환 2. 전환 1 은 td:44 라 새 지표가 없다) |
| `reattach.gap` | 0 — 드레인 경로에서 0 이라는 예상과 같다 |
| 원고 대조 | 겹친 번호 0, transcriptGaps 0 |

**발견:** 롤링 배포가 곧 드레인될 옛 태스크로 세션을 넘겨 한 배포에 전환이 두 번 일어났다(핀볼). 두 번째 전환의 liveLag 가 더 컸다. 판단 거리로 남긴다.

### 배포 이음매 두 발견 — 기준(D-26·SLO) 대비 판정

| 발견 | 실측 | 기준 | 판정 |
|---|---|---|---|
| 이음매 문장 쪼개짐 | 최근 운영 배포 둘의 말 도중 전환 3번 전부. 한 단어 중복(「화면 폭.」+「면 폭이…」, 「길이는.」+「길이는…」), 1번은 원고에 없는 끝맺음(「방안입니다.」). 쉼에 걸린 전환은 0 | D-26 막지 않는 것 「글자의 완전성 — 이음매 중복」, D-11 대가, 받아들인 한계. G3 은 **조용한 유실** 이라 해당 없음 | **받아들인 한계 그대로.** 다만 「드물 수 있다」가 아니라 **말 도중 전환마다** 난다는 빈도를 여기 적는다. 끝 번호 넘기기(해결안 1)가 중복을 줄이므로 그 작업의 근거로 붙인다. 틀린 끝맺음은 중복과 다른 결함(옛 갈래 finish 가 말 도중 닫음) — 후속 목록 |
| 새 태스크 첫 부착 지연·핀볼 | 새 태스크 reattach→connected 776·1,047ms, 옛 태스크 194ms. `reattach.duration` 0.65초 `slo=met`, 달성률 100%. liveLag 0.7~1.6초 < 3초 창, lateChunks 0. 핀볼(곧 내려갈 옛 태스크로 한 번 더)은 ALB 가 고르며 이번 배포 기준 약 1/3 | SLO 재연결 ≤3초, G1~G3 | **기준 안.** 이슈 아님. 첫 자막 +1초는 문서화된 SLO 가 아니다 — 「배포를 체감 못 한다」를 목표로 삼으려면 SLI(전환에 걸린 문장 첫 자막 지연)·SLO 를 먼저 적는다. 여유 주의: 09-27 02:00 판은 liveLag 3.0초·lateChunks 10 으로 창 끝에 닿았다 |

## APP-720 운영 검증 — 화자 분리 켬, 녹음 중 배포

2026-09-27 10:21 UTC td:46(server#275 `f4adcd13`). 녹음을 켠 채 배포해 전환 1회를 지났다. 기록 `실시간-전사-장애복구/운영검증/기록/20260927T102123-hold_10`. 결정은 [D-28](결정.md#d-28).

| 본 것 | 값 |
|---|---|
| 옛 태스크(화자 분리 끔) 드레인 `providerFinishMs` | 421ms |
| 새 설정(화자 분리 켬) 녹음 중지 `providerFinishMs` | 453ms — 화자 분리를 켜도 finish 가 느려지지 않았다 |
| `transcription.final.latency` p50 | 0.73초, 배포 전과 같다. 끝점 기준 지표라 쉼 없는 발화의 확정 개선(로컬 p50 5.7→2.1초)은 여기 안 보인다 |
| pyannote 제출 로그 `maxSpeakers` | **미확인** — 회의 종료가 있어야 제출된다 |

**판정: 통과.** 남은 확인은 pyannote `maxSpeakers` 와 결과 화자 수가 참여자 수 이하인지.
