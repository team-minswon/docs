---
draftId: PRO-67-I24
title: 새 알림·메일 기능의 서버 제품 사건이 없다
repository: heymoa-server
milestone: "A-1 · 중지 회의 리마인더"
dependsOn: []
---

# PRO-67-I24 — 새 알림·메일 기능의 서버 제품 사건이 없다

## 배경

서버 제품 사건은 `ProductEventName` enum에 등록한 이름만 보낼 수 있고, 무엇을 언제 보내는지는 docs의 사건 spec(APP-1071)과 사건 목록(`analytics-and-search.md`)이 정한다. 메일 발송·건너뜀 사유·수신거부는 브라우저가 못 보는 순간이라 서버가 맡는다. 노트 id는 분석 도구에 보내지 않으므로 효과 판단은 서버 후속 행(`docs/observability.md`)으로 하고 사건은 보조다. 이 이슈는 이름과 속성의 규칙을 먼저 등록해, 사건을 보내는 기능 이슈들이 같은 정의를 쓰게 한다.

## 하는 것

- [ ] `ProductEventName`에 세 이름을 더한다: `meeting_paused_reminder_sent`(`workspace_id`, `idle_days`, `late`), `notification_mail_skipped`(`kind`, `reason`), `email_unsubscribed`(`kind`, `via`). 뜻은 서버가 본 사실이다: 「sent」는 SES 접수이고 도착이 아니다. 자동 종료(`meeting_auto_ended`)와 안내 메일(`meeting_auto_end_notice_sent`)은 I18·I30이, `notification_created`는 I07이 각자 등록한다
- [ ] 기존 `meeting_analysis_completed`에 자동 종료분 구분(`auto_ended`) 속성을 더할지 정하고 반영한다
- [ ] 사람(`userId`)은 사건마다 정한다: 리마인더·알림 생성·건너뜀은 수신자, 자동 종료는 분석 요청자, 수신거부는 토큰의 사용자. 속성은 enum·개수뿐이고 노트 id·이메일·이름·제목은 싣지 않는다. 시험 워크스페이스의 사건은 버린다
- [ ] docs의 사건 목록(`projects/PRO-58-서비스-온보딩과-사용자-문서/docs/analytics-and-search.md` 5절)과 사건 spec(`spec/APP-1071/spec.md`)을 같은 PR에서 갱신한다
- [ ] 사건을 실제로 보내는 코드는 각 기능 이슈(I07, I13, I17, I18, I30)가 맡는다. 이 이슈는 등록과 규칙, 속성 검사를 맡는다

## 안 하는 것

- web 사건: I25
- 운영 지표(Micrometer)와 로그: 각 기능 이슈
- GA4 이벤트 추가(새 사건은 PostHog로만 보낸다)
- 메일 열람 확인용 픽셀과 클릭 링크 재작성

## 완료 기준

- [ ] 세 이름이 enum에 있고 wire 이름이 과거형 snake_case다(테스트)
- [ ] 사건 속성 키가 정해진 집합이고 값이 enum 또는 개수임을 확인하는 테스트가 있다. 금지된 속성(`noteId`·이메일·이름·제목)이 들어가면 실패한다
- [ ] docs 사건 목록과 APP-1071 spec이 갱신돼 있다
- [ ] `./gradlew spotlessCheck build`가 통과한다

## 관련 문서

- PRD: `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
- 프로젝트 문서: `docs/observability.md`(제품 사건, 메일 추적 세 층), `docs/security.md`
