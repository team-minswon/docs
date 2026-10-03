# 전사 세션·부착 구조와 재부착 경로 이관 (server)

> Linear APP-696 · Done · heymoa-server, Feature · 생성 2026-09-26 · 완료 2026-09-26
> 프로젝트: [PRO-51] 실시간 전사 끊김 복구
> 연결: [APP-696] 드레인 신호를 ECS 제어면으로 — 운영에서 드레인이 한 번도 안 돌았다 — https://github.com/team-minswon/heymoa-server/pull/265

## 배경

`dev` 는 연결 하나가 세션 하나라, 연결이 끊기면 세션이 끝나고 끊긴 동안의 소리를 잃는다(docker 재현기: 배포 104\~108초, 급사 74\~86초, 와이파이 15초 먹통에 녹음 종료). 이를 고친 재설계(세션·부착·에포크·리스, S3 영수증, ECS 드레인, Soniox 갈래 재작성)가 `실험/전사-재설계` 브랜치에 커밋 15개로 있다. `dev` 는 그 뒤 [APP-694](https://linear.app/minswon/issue/APP-694/녹음-중-회의-종료-거절-중지한-뒤에만-종료)(녹음 중 회의 종료 409)·[APP-693](https://linear.app/minswon/issue/APP-693/pyannotesoniox-요청-옵션-설정화와-화자-분리-원본-결과-보존) 이 들어가 두 커밋 앞서 있다. 이 이슈가 끝나면 끊겨도 세션이 끝나지 않고 같은 녹음에 다시 붙는다.

## 하는 것

- [ ] 재설계 커밋을 PRO 브랜치 위로 옮기고 [APP-694](https://linear.app/minswon/issue/APP-694/녹음-중-회의-종료-거절-중지한-뒤에만-종료) 의 녹음 판정과 충돌을 푼다. [APP-694](https://linear.app/minswon/issue/APP-694/녹음-중-회의-종료-거절-중지한-뒤에만-종료) 의 뜻(녹음 중이면 종료 거절)은 유지한다 — 리스 기준 변경은 후속 이슈
- [ ] 옮기며 주변을 다시 읽고 실험 흔적(`[실험]` 접두어, 임시 주석, 쓰지 않는 설정)을 정리한다
- [ ] `asyncapi.yml` 을 코드와 맞춘다
- [ ] 마이그레이션이 기존 값을 덮지 않고, 옛 코드가 새 유일 제약에서 충돌하지 않는지 IT 로 확인한다

## 안 하는 것

* 정책 변경(30초 창·리스 판정·S1·로그) — 후속 이슈
* 버그 H 를 따로 합치기 — 재설계의 Soniox 갈래에 이미 들어 있다(결정 D-01)

## 완료 기준

- [ ] `./gradlew spotlessCheck build` 통과
- [ ] docker 재현기 `deploy`·`kill`·`net-reset`·`web-outage-15s` 판에서 S3 조각 번호 연속, 봉인 COMPLETE
- [ ] 옛 web 이 새 server 에 붙어 녹음·stop 이 되고, 끊기면 워치독이 세션을 닫는다(QA Q11)

## 위험

* 변경 98파일(+4,788/−2,632)이라 리뷰가 크다. 주제별 커밋을 남긴 채 squash 한다.

---

* 선행: 없음
* 우선순위 High: 이 프로젝트의 모든 server 이슈가 이 위에 선다
* PRD: docs `projects/PRO-51-실시간-전사-끊김-복구/prd.md`
* 문서: docs `projects/PRO-51-실시간-전사-끊김-복구/docs/architecture.md` · `rollout.md` · `결정.md`

Source: PRO-51-I01 · docs `projects/PRO-51-실시간-전사-끊김-복구/docs/issues/PRO-51-I01-server-redesign-base.md` @ `743cba8`
