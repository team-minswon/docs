---
draftId: PRO-67-I32
title: 새 알림 화면과 알림 설정의 web 사건이 없다
repository: heymoa-web
milestone: "B · 알림 개편"
dependsOn: []
---

# PRO-67-I32 — 새 알림 화면과 알림 설정의 web 사건이 없다

## 배경

web 사건은 `AnalyticsEvent`에 등록한 이름만 보낼 수 있다. 알림 모달과 알림 설정을 쓰는 방식을 볼 사건이 없다. 이 이슈는 이름과 속성을 먼저 등록해 I09·I10이 같은 정의를 쓰게 한다.

## 하는 것

- [ ] `AnalyticsEvent`와 `WebEventProperties`에 등록한다: `notifications_opened`(`unread_count`), `notification_clicked`(`type`, `was_unread`), `notifications_all_read_clicked`(`count`), `notification_setting_changed`(`scope`, `type`, `channel`, `enabled`), `notification_settings_reset`
- [ ] 기존 `settings_tab_opened`의 `section`에 `notifications`를 더하고 `from`(`modal`, `settings`)을 추가한다
- [ ] 새 사건은 PostHog로만 보낸다. 속성은 종류·개수·`workspace_id`뿐이다
- [ ] docs의 사건 목록(`analytics-and-search.md` 3절)을 같은 흐름에서 갱신한다

## 안 하는 것

- 사건을 실제로 보내는 코드: I09, I10
- `note_opened.source`와 처리방침: I25. 타임라인 안내 사건: I26

## 완료 기준

- [ ] 등록하지 않은 이름은 타입 검사에서 실패하고 새 이름과 속성 타입이 위 정의와 같다(`pnpm typecheck`, 단위 테스트)
- [ ] 속성에 노트 id·이메일·이름·제목을 넣을 수 없다는 점이 타입 또는 테스트로 확인된다
- [ ] docs 사건 목록이 갱신돼 있다
- [ ] `pnpm test:run && pnpm verify`가 통과한다

## 관련 문서

- PRD: `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
- 프로젝트 문서: `docs/observability.md`
