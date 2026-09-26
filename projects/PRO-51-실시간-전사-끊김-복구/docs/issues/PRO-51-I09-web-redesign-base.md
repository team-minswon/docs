---
draftId: PRO-51-I09
title: 녹음 클라이언트가 같은 세션에 다시 붙어 이어 보낸다 (web)
repository: heymoa-web
dependsOn: [PRO-51-I01]
---

# PRO-51-I09 — 녹음 클라이언트가 같은 세션에 다시 붙어 이어 보낸다 (web)

## 배경

`dev` 의 녹음 클라이언트는 끊기면 녹음을 끝낸다. 재설계 클라이언트(재부착, `durableThroughSeq` 다음부터 재전송, reattach·superseded 처리, completed 뒤 ACK 된 것만 지움)가 `실험/전사-재설계` 브랜치에 커밋 6개로 있다. `dev` 는 그 뒤 APP-695(녹음 중 종료 막기)가 들어가 네 커밋 앞서 있다.

## 하는 것

- [ ] 재설계 커밋을 PRO 브랜치 위로 옮기고 APP-695 와 충돌을 푼다
- [ ] 옮기며 주변을 다시 읽고 실험 흔적을 정리한다
- [ ] 정책 변경(30초 창·화면·3초·디스크)은 하지 않는다 — I10~I12

## 완료 기준

- [ ] `pnpm test:run && pnpm verify` 통과
- [ ] docker 재현기 Chromium `net-reset`·`web-outage-15s` 판에서 같은 세션으로 이어지고 유실 0

## 관련 문서

- PRD: `projects/PRO-51-실시간-전사-끊김-복구/prd.md`
- 프로젝트 문서: [구조](../architecture.md) · [결정 D-01](../결정.md#d-01)
