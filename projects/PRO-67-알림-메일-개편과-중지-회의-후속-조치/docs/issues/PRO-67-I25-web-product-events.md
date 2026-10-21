---
draftId: PRO-67-I25
title: 새 알림·메일·타임라인 기능의 web 사건이 없다
repository: heymoa-web
milestone: "E · 계측과 부가"
dependsOn: []
---

# PRO-67-I25 — 새 알림·메일·타임라인 기능의 web 사건이 없다

## 배경

web 사건은 `AnalyticsEvent` 타입에 등록한 이름만 `track()`으로 보낼 수 있고 속성은 `WebEventProperties`가 이벤트별로 정한다. 새 알림 화면, 알림 설정, 타임라인 안내, 메일·알림으로 노트를 연 경로에 대한 사건이 없다. 개인정보 처리방침은 수집 항목과 이메일 사용 목적을 열거해 적고 있어, 새 사건과 리마인더 메일이 그 문구에 맞는지 확인해야 한다. 이 이슈는 이름과 속성을 먼저 등록하고, 사건을 보내는 기능 이슈들이 같은 정의를 쓰게 한다.

## 하는 것

- [ ] `AnalyticsEvent`와 `WebEventProperties`에 사건을 등록한다: `notifications_opened`(`unread_count`), `notification_clicked`(`type`, `was_unread`), `notifications_all_read_clicked`(`count`), `notification_setting_changed`(`scope`, `type`, `channel`, `enabled`), `notification_settings_reset`, `timeline_hint_shown`·`timeline_hint_clicked`(`role`), `timeline_hint_dismissed`(`reason`)
- [ ] 기존 `settings_tab_opened`의 `section`에 `notifications`를 더하고 `from`(`modal`, `settings`)을 추가한다. 기존 `note_opened`의 속성에 `source`(`list`, `notification`, `mail`)를 더한다
- [ ] 새 사건은 PostHog로만 보낸다(GA4는 유입·광고 전환 네 가지만 유지). 속성은 종류·개수·`workspace_id`뿐이다
- [ ] docs의 사건 목록(`analytics-and-search.md` 3절)을 같은 흐름에서 갱신한다
- [ ] 개인정보 처리방침(`messages/ko/legal.json`·`messages/en/legal.json`)을 확인한다: 5조의 서버 사건 예시가 새 서버 사건(리마인더 발송, 자동 종료, 알림 생성, 메일 건너뜀, 수신거부)을 포괄하는지, 이메일 사용 목적에 서비스 알림 메일이 필요한지. 개정이 필요하면 문구 초안을 만들어 사용자 확인을 받는다(법률 판단은 이 프로젝트의 범위 밖). 개정이 필요하면 web 병합이 server 배포보다 먼저여야 한다

## 안 하는 것

- 사건을 실제로 보내는 코드: I09, I10, I21, I26
- 서버 사건: I24
- 처리방침의 다른 조항 개편

## 완료 기준

- [ ] 등록하지 않은 이름은 타입 검사에서 실패한다. 새 이름이 모두 타입에 있고 속성 타입이 위 정의와 같다(`pnpm typecheck`, 단위 테스트)
- [ ] 속성에 노트 id·이메일·이름·제목을 넣을 수 없다는 점이 타입 또는 테스트로 확인된다
- [ ] docs 사건 목록이 갱신돼 있다
- [ ] 처리방침 확인 결과(개정 불필요 근거 또는 개정 문구 초안)가 이슈 완료 댓글에 있다
- [ ] `pnpm test:run && pnpm verify`가 통과한다

## 관련 문서

- PRD: `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
- 프로젝트 문서: `docs/observability.md`, `docs/security.md`(동의·보존·삭제)
