# 끊김 전후 전사 연속성 — 문장 마무리 · Soniox 갈래 · 전사 공백 기록

> Linear APP-699 · Done · heymoa-server, Improvement · 생성 2026-09-26 · 완료 2026-09-26
> 프로젝트: [PRO-51] 실시간 전사 끊김 복구
> 연결: [APP-699] 업체로 안 간 구간을 걸쳐 덮은 발화는 전사 공백을 가리지 않는다 — https://github.com/team-minswon/heymoa-server/pull/264

## 배경

끊김과 배포 앞뒤에서 글자가 비는 자리가 셋이다.

* detach·supersede 가 업체 스트림을 `close()` 해 확정 전 문장이 사라진다. 드레인은 시작 뒤 들어온 조각을 버려 flush + 지터 + 재부착이 3초를 넘으면 글자가 빈다.
* 업체 갈래는 연결이 열리는 순간 LIVE 가 되어 무응답 먹통이 1초짜리 DEGRADED 로 사라진다(실측, 공백 기록 0줄). 따라잡기 5초는 자막을 최대 약 6초 늦춘다. 재연결 백오프에 지터가 없다.
* 소리는 있는데 글자만 빈 구간이 어디에도 안 보인다. 긴 구멍은 채우지 않기로 했으니(D-07) 정직하게 표시해야 한다.

## 하는 것

| 무엇 | 결정 |
| -- | -- |
| detach·supersede 에서 업체를 finish(3초)로, S3 flush 와 병렬, 가상 스레드. 경합에 진 부착은 close 만 | D-11 |
| 드레인 중 조각은 옛 업체 갈래에만(S3 는 새 부착이 다시 보냄) | D-12 |
| 따라잡기 5 → 3초, LIVE 는 첫 응답에서, 재연결 지터 backoff × \[0.5, 1.0) | D-13 |
| DEGRADED 가 60초 넘게 이어지면 에피소드당 ERROR 한 줄, 상태 전이 줄은 바뀔 때만 | D-17 |
| 전사 공백 표(Flyway 시각 번호) — 기록 자리 셋: trim · 새 부착이 업체로 안 보낸 구간 · 버린 스트림 무응답 구간. 노트 전사 조회 응답에 싣고 발화가 덮는 부분은 뺀다. `AudioGaps` 주석에 예외를 적는다. openapi3 미러 | D-15 |

## 안 하는 것

* 새 부착의 첫 발화 저장 3초 미루기 — QA Q10 에서 이음매 문제가 보이면 따로
* 응답 감시 15초·keepalive 값 변경, 구멍 채우기·재전사

## 완료 기준

- [ ] 기대 동작 테스트 먼저: detach 뒤 3초 안의 final 저장 · 새 부착이 finish 를 기다리지 않음 · 드레인 조각이 옛 갈래로 · 응답 없으면 DEGRADED 유지 · 60초 ERROR 한 번 · 공백 세 자리와 조회 차감. 목은 finish 의 기다림·시간 초과까지 흉내 낸다
- [ ] QA Q1·Q3·Q4·Q7: 드레인 글자 빔 ≤ 약 0.5초, mute 30초에서 약 20초에 DEGRADED, 공백 줄이 응답에 나온다

## 위험

* 옛 꼬리가 늦게 저장되면 순번이 한 칸 뒤집힌다(허용). 조용한 새 스트림이 DEGRADED 로 잘못 보이면 첫 응답 대기 한도를 둔다(lab 진짜 Soniox 1\~3회)

---

* 선행: [APP-696](https://linear.app/minswon/issue/APP-696/전사-세션부착-구조와-재부착-경로-이관-server)
* 합침: [APP-700](https://linear.app/minswon/issue/APP-700/soniox-갈래-따라잡기-3초-첫-응답-live-재연결-지터) · [APP-701](https://linear.app/minswon/issue/APP-701/전사-공백-기록과-노트-전사-조회-노출) (2026-09-26)
* 우선순위 High: 약속 3(3초 이하 끊김 글자 무손실)의 본체
* PRD: docs `projects/PRO-51-실시간-전사-끊김-복구/prd.md`
* 문서: docs `…/docs/결정.md` · `qa.md`

Source: PRO-51-I04, PRO-51-I05, PRO-51-I06 · docs `projects/PRO-51-실시간-전사-끊김-복구/docs/issues/` @ `743cba8`
