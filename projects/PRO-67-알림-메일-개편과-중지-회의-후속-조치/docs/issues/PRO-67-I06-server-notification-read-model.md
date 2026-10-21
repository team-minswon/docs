---
draftId: PRO-67-I06
title: 원본이 지워지면 알림이 목록에서 사라지고, 거르거나 모두 읽거나 개수만 가져올 방법이 없다
repository: heymoa-server
milestone: "B · 알림"
dependsOn: [PRO-67-I05, PRO-67-I01]
---

# PRO-67-I06 — 원본이 지워지면 알림이 목록에서 사라지고, 거르거나 모두 읽거나 개수만 가져올 방법이 없다

## 배경

알림 목록과 안 읽은 개수는 초대·워크스페이스·초대자를 inner join해서 읽는다. 원본이 지워지면 알림이 목록에서 사라지고, 읽음만 있어서 모두 읽음·안 읽음만 보기·개수만 가져오기가 없으며, 쪽당 50개가 고정이다. 알림은 지우지 않고 읽음·안 읽음으로 쌓아 두기로 했고(원본과 외래키·연쇄 삭제로 잇지 않는다), 알림 개수는 폴링도 푸시도 없다. 이 이슈가 끝나면 알림 행이 원본과 무관하게 목록에 남고, web이 필터·모두 읽음·개수 조회를 쓸 수 있으며, 읽음과 초대 처리가 `notifications.changed` 힌트를 낸다.

## 하는 것

- [ ] 기존 행 백필(Flyway): `dedupe_key = WORKSPACE_INVITATION:<resource_id>`, `payload`에 초대 id·워크스페이스 id·이름·초대자 id를 채운다. 원본이 사라진 행은 `payload`를 비워 두고 일반 문구로 보이게 한다. 사람 이름은 담지 않는다. 멱등이고, 롤링이 끝난 뒤 같은 갱신을 한 번 더 돌리는 절차를 배포 점검표에 적는다
- [ ] 목록과 개수 조회에서 원본 inner join을 없앤다. 알림 행을 먼저 읽고 종류별로 필요한 원본만 배치 조회(또는 outer join)해 붙인다. 초대 카드는 초대 상태와 초대자의 워크스페이스 표시 이름이 살아 있는 값이어야 하므로 초대 종류만 원본을 읽고, 원본이 없으면 payload의 표시용 값만 낸다. 응답에서 `invitation`은 초대 행에 한해 지금처럼 채워 옛 web이 깨지지 않게 하고 새 종류 행에는 `payload`를 채운다. 목록과 개수가 같은 기준을 쓴다. `payload`·`dedupe_key`가 비어 있는 옛 초대 행도 폴백으로 보여 준다
- [ ] `GET /v1/notifications`에 `limit`과 `filter`(`ALL`·`UNREAD`·`ACTION_REQUIRED`)를 더한다. 필터는 페이지를 자르기 전에 적용하고 `(createdAt, id)` 복합 커서를 유지한다. 기존 응답 필드는 그대로 두고 `payload`를 더한다
- [ ] `GET /v1/notifications/unread-count`와 `PUT /v1/notifications/read`(내 알림 모두 읽음, 멱등)를 더한다
- [ ] 읽음, 모두 읽음, 초대 수락·거절·취소·만료가 `notifications.changed` 힌트를 커밋 뒤에 낸다. 만료 전이는 예외를 던져도 커밋되므로 그 경로에서도 힌트가 나가는지 확인한다
- [ ] 백필 전에 숨겨진 미읽음 수를 읽기 전용으로 세어 기록하고, 많으면 처리 방침(읽음 처리 등)을 정한다
- [ ] 계약 산출물을 갱신한다: `./gradlew clean openapi3`

## 안 하는 것

- 스키마 호환 단계: I05
- 알림 생성의 힌트(`notifications.changed` 생성 쪽): I07
- 알림 설정, 메일: I07 이후
- 알림 삭제, 안 읽음·처리 필요 외의 필터

## 완료 기준

- [ ] 원본 초대를 지워도 알림이 목록에 남는다(표시는 payload 기준, 이동 불가 정보 포함)(테스트)
- [ ] 같은 사용자의 `unread-count`와 `filter=UNREAD`를 끝까지 따라간 항목 수가 같다(테스트)
- [ ] `filter=ACTION_REQUIRED`는 대기 중인 초대만 낸다. 「더 보기」로 뒤쪽 페이지를 받아도 빠지는 항목이 없다(테스트)
- [ ] `PUT /v1/notifications/read`를 두 번 불러도 같은 결과다(테스트)
- [ ] 읽음·모두 읽음·초대 수락·거절·취소·만료 각각이 `notifications.changed`를 내고, 롤백되면 내지 않는다(테스트)
- [ ] `docs/migration.md`의 검산 질의 1~3의 결과를 이슈 완료 댓글에 기록한다
- [ ] `./gradlew spotlessCheck build`가 통과한다. 계약 미러 커밋 SHA를 남긴다

## 관련 문서

- PRD: `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
- 프로젝트 문서: `docs/migration.md`(2~4단계, 검산), `docs/contract.md`(알림 목록과 읽음), `docs/erd.md`

## 위험과 열린 질문

- 조인을 없애면 숨어 있던 미읽음이 배지에 나타난다. 개수를 모르는 상태에서 착수하지 않는다(`docs/risks.md`).
