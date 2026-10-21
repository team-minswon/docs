---
draftId: PRO-67-I05
title: 알림 종류를 늘리려면 DB 제약과 읽기 코드를 매번 고쳐야 한다
repository: heymoa-server
milestone: "B · 알림 개편"
dependsOn: []
---

# PRO-67-I05 — 알림 종류를 늘리려면 DB 제약과 읽기 코드를 매번 고쳐야 한다

## 배경

`notifications.type`은 DB CHECK(`ck_notifications_type`)로 `WORKSPACE_INVITATION` 하나에 고정돼 있고, 엔티티는 종류를 enum 문자열로 읽으며, 읽기 모델은 초대·워크스페이스·초대자를 inner join한다. 새 종류를 만들면 롤링 배포 중 옛 인스턴스가, 그리고 새 종류 행이 생긴 뒤 옛 판으로 되돌린 서버가 새 종류 문자열을 읽지 못한다(운영 ECS는 롤링 배포이고 롤백도 같은 방식이다). 이 이슈는 알림 저장소 전환의 첫 단계로, 사용자에게 보이는 변화 없이 스키마와 읽기 코드를 새 종류에 호환되게 만든다. 이 이슈가 끝나도 새 종류는 만들어지지 않는다. 트랙 B에 속하며 트랙 A와 C를 기다리지 않는다.

## 하는 것

- [ ] Flyway 마이그레이션: `notifications`에 `payload jsonb`(null 허용)와 `dedupe_key`(null 허용)를 더하고 `ck_notifications_type`을 없앤다. `UNIQUE (user_id, dedupe_key)`를 건다(`NULL`끼리는 충돌하지 않아 옛 행에 영향이 없다). `payload` 크기 상한 CHECK와 안 읽은 행 부분 인덱스 `(user_id) WHERE read_at IS NULL`을 같이 더한다(인덱스 생성은 `lock_timeout`을 앞에 둔다)
- [ ] 도메인 `Notification`과 엔티티가 `payload`·`dedupe_key`를 갖는다. 새로 만드는 초대 알림은 지금처럼 만들되 `payload`·`dedupe_key`를 채울 수 있는 길을 열어 둔다(실제 채움은 I07)
- [ ] 알 수 없는 종류를 만나도 목록·읽음 처리 요청이 깨지지 않게 읽는다. 옛 코드는 알 수 없는 종류 문자열을 가진 행을 불러오는 순간 예외가 날 것으로 추정한다(실행으로 확인하지 못했다). 알 수 없는 종류는 목록에 내지 않거나 일반 표시로 낸다(spec에서 정한다)
- [ ] 종류를 하나로 못박은 곳을 함께 고친다: `ExposedEnumContractTest`의 종류 고정, `NotificationControllerDocsTest`의 종류·초대 필드 기술, 도메인 `NotificationType`·팩토리, 픽스처(`Fixtures`)
- [ ] 이 배포에서는 새 종류를 만들지 않는다. **새 종류의 생산은 호환 reader가 서버 전체(모든 인스턴스)에 나간 것을 확인한 뒤에만 켠다**(활성화 게이트, `rollout.md`)
- [ ] **롤백 하한**을 배포 점검표에 적는다: 새 종류 행이 한 건이라도 생긴 뒤에는 이 이슈의 호환 reader보다 오래된 server 판으로 되돌리지 않는다. 옛 판은 알 수 없는 종류의 행을 불러오는 순간 enum 변환 실패로 목록·읽음 요청이 500이 될 것으로 추정한다(실행으로 확인하지 못했다)

## 안 하는 것

- 응답 DTO에서 `invitation`을 선택 필드로 바꾸는 계약 변경: I06(필수 필드를 지우는 변경은 새 web이 나간 뒤에 한다)
- 기존 행 백필, 목록·개수 조회 전환, API 확장: I06
- 정책 표·디스패처·초대 알림 이전: I07
- 새 종류의 생산: I07, I22

## 완료 기준

- [ ] 로컬에서 마이그레이션이 적용되고 기존 `notifications` 행이 그대로 남는다
- [ ] 이전 판의 코드(롤링 중 옛 인스턴스를 흉내 낸 테스트)가 새 스키마에서 초대 알림을 만들고 읽는다
- [ ] DB에 알 수 없는 종류의 행을 직접 넣어도 `GET /v1/notifications`와 `PUT /v1/notifications/{id}/read`가 500이 아니다(테스트)
- [ ] 롤백 시험: 새 종류의 행을 넣은 상태에서 이 이슈 이전 판의 코드로 단일 조회·읽음을 해 보고, 실패하면 그 결과(옛 판은 롤백 하한 아래라는 근거)를 이슈 완료 댓글에 적는다
- [ ] `(user_id, dedupe_key)`가 같은 두 행은 둘째가 거절된다(테스트)
- [ ] `./gradlew spotlessCheck build`가 통과한다

## 관련 문서

- PRD: `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
- 프로젝트 문서: `docs/migration.md`(1단계), `docs/erd.md`

## 위험과 열린 질문

- 기존 알림 행 수와 숨겨진 미읽음 수는 아직 세지 않았다(`미확인`). 이 이슈 착수 때 `docs/migration.md`의 질의 1을 읽기 전용으로 돌려 기록한다. 결과는 I06의 처리 방침을 정한다.
