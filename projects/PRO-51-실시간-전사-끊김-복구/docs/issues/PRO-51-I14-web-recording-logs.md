---
draftId: PRO-51-I14
title: 녹음 클라이언트가 재부착 이유를 server 에 알리고 콘솔에 흐름을 남긴다
repository: heymoa-web
dependsOn: [PRO-51-I10, PRO-51-I07]
---

# PRO-51-I14 — 녹음 클라이언트가 재부착 이유를 server 에 알리고 콘솔에 흐름을 남긴다

## 배경

web 은 로그 수집 창구가 없다. 운영에서 끊김 이유·길이를 볼 수 있는 길은 server 부착 줄뿐이고, 시험에서 브라우저 쪽 흐름을 되짚을 방법은 콘솔뿐이다([D-17](../결정.md#d-17)).

## 하는 것

- [ ] connect 헤더 `reconnectReason`·`disconnectedMs`·`pendingChunks` 를 싣는다([관측](../observability.md)의 값 목록)
- [ ] `[transcription]` 콘솔 구조화 줄: 상태 전이·알림 표시와 해제·재부착 시도와 결과·영수증 10초·stop·offline/online. 조각 단위 줄은 없다
- [ ] 콘솔 줄은 한 모듈에서만 낸다. 새 의존성은 들이지 않는다

## 완료 기준

- [ ] 기대 동작 테스트 먼저: 원인별 `reconnectReason` 값, `disconnectedMs` 가 끊긴 시각부터, 콘솔 줄 순서
- [ ] QA 판 하나에서 Playwright 가 모은 콘솔 줄과 server 부착 줄이 같은 이유·시간을 말한다

## 관련 문서

- PRD: `projects/PRO-51-실시간-전사-끊김-복구/prd.md`
- 프로젝트 문서: [관측](../observability.md)
