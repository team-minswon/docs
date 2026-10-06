# 녹음 클라이언트 재부착·이어 보내기 이관 (web)

> Linear APP-704 · Done · heymoa-web, Feature · 생성 2026-09-26 · 완료 2026-09-26
> 프로젝트: [PRO-51] 실시간 전사 끊김 복구

## 배경

`dev` 의 녹음 클라이언트는 끊기면 녹음을 끝낸다. 재설계 클라이언트(재부착, `durableThroughSeq` 다음부터 재전송, reattach·superseded 처리, completed 뒤 ACK 된 것만 지움)가 `실험/전사-재설계` 브랜치에 커밋 6개로 있다. `dev` 는 그 뒤 [APP-695](https://linear.app/minswon/issue/APP-695/녹음-중-회의-종료-버튼-비활성-중지한-뒤에만-종료)(녹음 중 종료 막기)가 들어가 네 커밋 앞서 있다. 이 이슈가 끝나면 브라우저가 같은 세션에 다시 붙어 이어 보낸다.

## 하는 것

- [ ] 재설계 커밋을 PRO 브랜치 위로 옮기고 [APP-695](https://linear.app/minswon/issue/APP-695/녹음-중-회의-종료-버튼-비활성-중지한-뒤에만-종료) 와 충돌을 푼다
- [ ] 옮기며 주변을 다시 읽고 실험 흔적을 정리한다

## 안 하는 것

* 정책 변경(30초 창·화면·3초·디스크) — 후속 web 이슈

## 완료 기준

- [ ] `pnpm test:run && pnpm verify` 통과
- [ ] docker 재현기 Chromium `net-reset`·`web-outage-15s` 판에서 같은 세션으로 이어지고 유실 0

---

* 선행: [APP-696](https://linear.app/minswon/issue/APP-696/전사-세션부착-구조와-재부착-경로-이관-server) (server 계약)
* 우선순위 High: 모든 web 이슈가 이 위에 선다
* PRD: docs `projects/PRO-51-실시간-전사-끊김-복구/prd.md`
* 문서: docs `…/docs/architecture.md` · `결정.md#d-01`

Source: PRO-51-I09 · docs `projects/PRO-51-실시간-전사-끊김-복구/docs/issues/PRO-51-I09-web-redesign-base.md` @ `743cba8`
