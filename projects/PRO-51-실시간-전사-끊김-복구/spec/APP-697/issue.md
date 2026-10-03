# 끊긴 전사 세션의 수명 정책 — 리스 기준 종료 · 60초 정리 · 같은 탭 새 녹음 · 부착 로그

> Linear APP-697 · Done · heymoa-server, Improvement · 생성 2026-09-26 · 완료 2026-09-26
> 프로젝트: [PRO-51] 실시간 전사 끊김 복구

## 배경

재설계에서는 끊긴 ACTIVE 세션이 워치독까지 남는다. 그래서 세션이 언제 「녹음 중」이고 언제 닫히는지가 새로 정해져야 한다.

* [APP-694](https://linear.app/minswon/issue/APP-694/녹음-중-회의-종료-거절-중지한-뒤에만-종료) 판정(만료 안 된 열린 세션이면 녹음 중)을 두면 끊긴 녹음이 회의 종료를 최대 약 6분 30초 막는다.
* 재설계는 `MEETING_ENDED` 로 닫힌 세션에도 늦은 발화를 받아, ai 가 종료 경계를 본 뒤 행이 붙어 lane 이 `BLOCKED_CONTRACT` 가 된다(DB UPDATE 로만 풀린다).
* stop 은 시작하자마자 리스 갱신에서 빠져, 최대 20초 stop 동안 남이 회의를 끝낼 수 있다.
* 재개 창이 알아챈 뒤 30초로 줄었는데(D-02) server 는 abandon-after 300초를 기다린다. 그동안 다른 참가자의 새 녹음이 409 다.
* detach 는 리스를 지우지 않아, 새로고침 뒤 10\~15초 동안 같은 사람의 시작이 409 다.
* 창을 넘겨 새로 녹음하면 끊긴 시간이 회의 축에서 사라진다.
* 끊김 이유·길이·못 쓴 발화가 로그에 남지 않아, 배포·장애·연결 시험을 되짚을 수 없다(09-18 장애가 원인 미상으로 닫힌 이유).

## 하는 것

| 무엇 | 결정 |
| -- | -- |
| 「녹음 중」 = (READY && 만료 안 됨) || (ACTIVE && 리스를 쥠). 늦은 발화는 ACTIVE 만. stop 이 끝날 때까지 리스를 민다 | D-10 |
| abandon-after 60초. 설정 설명의 5분 전제를 고친다 | D-14 |
| REST 시작 요청의 선택 필드 `clientInstanceId`. 주인 탭과 같으면 곧바로 봉인해 닫고 새 세션. openapi3 미러 옮김 | D-16 |
| 다른 참가자 새 녹음 409·녹음자 재부착 거절이 사실대로 말할 수 있게 사유를 기존 error 코드 안에서 가른다 | D-10 |
| 끊겨 닫힌 세션(`HEARTBEAT_TIMEOUT`) 뒤 새 세션의 원점을 이어 잡고 그 사이를 LOST 로. `recordedDurationMs` 와 짝 검사도 | D-25 |
| 로그: 부착·부착 끝·드레인·워치독·종료 판정 INFO, 못 쓴 발화·종료 뒤 거절 발화 ERROR, TRUNCATED WARN. connect 헤더 `reconnectReason`·`disconnectedMs`·`pendingChunks` 를 검증해 부착 줄에 싣는다(신뢰 경계). 형식은 기존 `한국어 사건: key=value` | D-17 |

## 안 하는 것

* 봉인 게이트 넷 — D-10 버린 안
* 다른 참가자가 끊긴 녹음을 밀어내고 새로 녹음하기 — 녹음자 기기의 밀린 소리를 버린다
* 새 메트릭·대시보드

## 완료 기준

- [ ] 기대 동작 테스트를 먼저 쓰고 빨간 것을 본다: READY 직후 종료 409 · 리스가 식은 뒤 종료 허용 · 종료 뒤 발화 거절 · stop 중 종료 409 · 같은 탭 시작 201 · 워치독 리스+60초 · 워치독 뒤 새 세션에 LOST 구간 · 사건별 로그 키
- [ ] `./gradlew spotlessCheck build`, `./gradlew clean openapi3` 결과가 docs 미러와 같다
- [ ] QA Q5·Q8·Q9: lab 에서 끊긴 녹음 뒤 다른 참가자 종료에 `BLOCKED_CONTRACT` 없음, docker 판 하나로 관측 문서 LogQL 세 개가 기대한 줄을 돌려준다

---

* 선행: [APP-696](https://linear.app/minswon/issue/APP-696/전사-세션부착-구조와-재부착-경로-이관-server)
* 합침: [APP-698](https://linear.app/minswon/issue/APP-698/끊긴-전사-세션-60초-정리와-같은-탭-새-녹음-허용) · [APP-702](https://linear.app/minswon/issue/APP-702/녹음-경로-운영-로그-부착-끊김-드레인-유실-위험-server) · [APP-703](https://linear.app/minswon/issue/APP-703/끊겨-멈춘-뒤-새-녹음의-회의-축-lost-구간) (2026-09-26, 이슈 수를 줄임)
* 우선순위 High: 합치기 전에 막아야 하는 결함과 시험 판정 근거
* PRD: docs `projects/PRO-51-실시간-전사-끊김-복구/prd.md`
* 문서: docs `…/docs/결정.md` · `state.md` · `observability.md`

Source: PRO-51-I02, PRO-51-I03, PRO-51-I07, PRO-51-I08 · docs `projects/PRO-51-실시간-전사-끊김-복구/docs/issues/` @ `743cba8`
