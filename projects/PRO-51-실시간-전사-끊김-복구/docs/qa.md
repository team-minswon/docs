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
| Q8 DROP | ✅ 22.1초 종료 허용, ERROR 9 → 1 → **0** | **결함 발견**: 회의 종료 뒤 망이 풀리며 올라온 소리 16.9초가 S3·행엔 있는데 봉인(audio_samples)과 종료 뒤 봉인 이벤트에 빠짐 → 화자 분리가 꼬리를 못 봄. detach 가 fold 보다 먼저 claim 하면 seal 을 안 부름. 고치는 중 |
| Q9 새로고침 | ✅ 409 없이 새 세션 | |
| SIGTERM 드레인 | ✅ 재부착 1.25초(2.9 → 1.25) | |
| Q12 S3 16초 | ✅ stop 38.5초 completed, ERROR 3 → 0, S3 사본 98 → 65 | |

### web 적대적 리뷰 (gpt-6-astra, fast)

- **1차** (d2aad4e, P2 6 · P3 2 → `effbd6f`): 새 창이 탭 ID 를 물려받아 남의 녹음을 닫음(`window.name` 대조), stop 경로 모든 대기에 60초 상한, 버퍼 가득이면 노랑 알림 위로 빨강, 마이크 판정은 트랙·컨텍스트 현재 상태로, 녹음 끝나는 모든 길에서 DEGRADED 타이머 정리, disconnect 가 버퍼까지 초기화. 테스트를 바꾸다 **실제 버그**: 폴링 ACTIVE 가 connect 를 먼저 풀면 소리가 하나도 안 나가던 것 → 재부착. 목이 epoch·durable·연속 ACK 를 흉내 냄. 1813건.
- **2차** (effbd6f, D-26 기준, P1 2 · P2 2 → `5f445df`): 30초 창이 닫힐 때와 stop 60초 상한에서 ACK 전 소리를 버리는 것은 설계(D-26 정정) — 대신 두 경우 모두 「이 기기에 남은 소리 N초를 올리지 못했어요」가 **실제로는 안 뜨던 것**을 고침. 마이크 초기 상태 보고, 노트 밖에서도 끊김 안내(전역 녹음 표시). 1820건. web 리뷰는 여기서 닫는다.
- dev 에 원래 있던 e2e 실패 1건(`continues cumulative time across stop, resume, and stop`)은 이 변경과 무관 — 후속.

