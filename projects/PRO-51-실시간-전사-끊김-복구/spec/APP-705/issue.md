# 녹음 끊김 경험 — 30초 재개 창 · 알림 · 디스크 보관 제거 · 재부착 로그

> Linear APP-705 · Done · heymoa-web, Feature · 생성 2026-09-26 · 완료 2026-09-26
> 프로젝트: [PRO-51] 실시간 전사 끊김 복구

## 배경

재설계 클라이언트는 5분 동안 조용히 다시 붙고, 끊긴 소리를 IndexedDB 에 60분까지 담아 다음 방문 때 이어 올린다. 알림은 전사 멈춤을 말하지 않고, 조용한 끊김은 25초 뒤에야 보이며, 창 끝에 두 문구가 서로 다른 말을 한다. 사용자는 재개 창을 「끊김을 알아챈 뒤 30초」로, 탭을 닫으면 녹음이 끝나는 것으로 정했다(D-02·D-05). 시험에서 브라우저 쪽 흐름을 되짚을 로그도 없다.

## 하는 것

| 무엇 | 결정 |
| -- | -- |
| 재개 창 = 알아챈 뒤 30초. 끝나면 캡처를 끄고 「연결이 끊겨 녹음을 멈췄어요 · \[다시 녹음\]」 한 번. 저절로 다시 켜지 않음 | D-02·D-04 |
| 노랑 두 갈래: 부착 끊김 5초, 붙은 채 영수증 10초 없음. 멈춘 것을 먼저 말한다 | D-03 |
| offline 은 시계·화면만, online 은 기다리던 재부착을 곧바로 | D-24 |
| 창 안 \[녹음 멈추기\] 문구, 회의가 끝나 못 올린 N초 문구, 실패 뒤 \[다시 녹음\] 가드 해제, 다른 참가자 409 문구 | D-10 |
| stop 대기 11 → 25초 | D-22 |
| 4분 경고·5분 문구·버퍼 80% 경고 중 창과 겹치는 것 삭제 | D-02 |
| 기본 저장소 `null`, 이어 올리기 효과 삭제, 거짓 문구 교체. 메모리 버퍼 5분 유지. `audio-store.ts` 파일 삭제는 따로 묻는다 | D-05·D-06 |
| REST 시작 요청에 `clientInstanceId`(STOMP 와 같은 값) | D-16 |
| connect 헤더 `reconnectReason`·`disconnectedMs`·`pendingChunks`, `[transcription]` 콘솔 구조화 줄(한 모듈, 새 의존성 없음, 조각 단위 줄 없음) | D-17 |

## 안 하는 것

* 소리 알림, 다른 참가자 화면의 녹음자 끊김 표시, 마이크 복구 버튼, 다른 기기로 이어받기, Sentry·Faro

## 완료 기준

- [ ] 기대 동작 테스트 먼저(가짜 시계): 5초·10초 노랑, 30초 멈춤 한 번, online 즉시 재시도, 멈춘 뒤 캡처 꺼짐, IndexedDB 쓰기 0, 시작 요청의 `clientInstanceId`, 원인별 `reconnectReason`
- [ ] `pnpm test:run && pnpm verify` 통과
- [ ] QA Q4·Q5·Q6·Q9·Q12 화면 캡처, Playwright 콘솔 줄과 server 부착 줄이 같은 이유·시간을 말한다

---

* 선행: [APP-704](https://linear.app/minswon/issue/APP-704/녹음-클라이언트-재부착이어-보내기-이관-web), [APP-697](https://linear.app/minswon/issue/APP-697/끊긴-전사-세션의-수명-정책-리스-기준-종료-60초-정리-같은-탭-새-녹음-부착-로그)
* 합침: [APP-707](https://linear.app/minswon/issue/APP-707/기기-디스크-보관-제거와-시작-요청-clientinstanceid) · [APP-709](https://linear.app/minswon/issue/APP-709/녹음-클라이언트-재부착-이유-전달과-콘솔-흐름-로그) (2026-09-26)
* 우선순위 High: 사용자 요구의 핵심
* PRD: docs `projects/PRO-51-실시간-전사-끊김-복구/prd.md`
* 문서: docs `…/docs/state.md` · `결정.md` · `observability.md`

Source: PRO-51-I10, PRO-51-I12, PRO-51-I14 · docs `projects/PRO-51-실시간-전사-끊김-복구/docs/issues/` @ `743cba8`
