# PRO-30 이메일 초대 확대

> **무엇을 바꾸는가**: 이미 가입한 사람만 초대할 수 있다 → 미가입자에게 만료 있는 초대 메일이 나간다

- 닿는 곳: server · web
- 계약 변경: 있음 (`POST /v1/invitations/accept-by-token` 신설, 초대·알림 응답에 `expiresAt` 추가, `WorkspaceInvitationStatus`에 `EXPIRED` 추가, `INVITEE_NOT_FOUND`(404) 폐기)
- 관련 ADR: ses-mail-sending · expose-domain-enums · ses-via-iam-role · email-token-invitations

## 왜 지금

APP-63의 초대는 가입자만 대상이었다. 미가입 이메일을 넣으면 404였고 실제로 팀을 부르려면 아직 가입하지 않은 사람에게 링크를 보내야 한다.
초대가 만료되지 않아 아무도 건드리지 않은 PENDING이 영원히 남는다.
메일 발송 수단 자체가 없어 초대받은 사실이 인앱 알림 밖으로 나가지 않는다.

## 시나리오

ADMIN이 아직 가입하지 않은 사람의 이메일로 초대하면 초대 메일이 나가고 멤버 탭 대기 목록에 이름 없이 이메일만 있는 행이 선다.
받은 사람이 메일의 수락 버튼을 누르면 `/invite?token=...`으로 들어와 구글 로그인 후 자동으로 합류하고 `/w/{workspaceId}`로 이동한다.
로그인 계정 이메일이 초대 이메일과 다르면 "이 초대는 다른 이메일용입니다", 1일이 지났으면 "만료됨 — 관리자에게 재초대 요청"이 뜬다.

## 흐름

server가 초대를 저장할 때 토큰을 `SecureRandom` 32바이트로 만들어 SHA-256 digest만 DB에 남긴다. 원본은 커밋 후 이벤트로 발행되는 메일 링크에만 싣는다.
가입자면 인앱 알림과 메일이 함께 나가고 미가입자는 알림 받을 유저가 없어 메일만 나간다.
web `/invite`가 토큰을 `POST /v1/invitations/accept-by-token`으로 넘기면, server가 digest로 행 락을 잡고 만료 → PENDING → 이메일 일치 → 이미 멤버 순으로 보고 `workspaceId`를 돌려준다.

## 하는 것

- V20: `invitee_user_id` nullable, `invitee_email`·`token_digest`·`expires_at` 추가, PENDING 부분 유니크 기준을 user에서 email로 교체 (APP-182)
- 초대 생성 개편 — 미가입자 허용, 만료된 PENDING을 생성 시점에 EXPIRED로 밀어내 재초대를 열어 둠, SES 발송 이벤트 (APP-183)
- 토큰 수락 API와 기존 수락과 거절·취소 앞단의 lazy 만료 검사 (APP-184), 계약 갱신과 E2E (APP-185)
- 웹 `/invite` 랜딩과 returnTo 보존 (APP-186), 멤버 탭·알림 벨의 만료·미가입자 반영 (APP-187)
- 메일 본문 브랜드와 만료 시각 표기 (APP-375), SES 배선을 EC2 Role로 정정 (APP-377), 만료·이메일 정규화 규칙을 도메인 안으로 내림 (APP-407)

## 안 하는 것

- 발송 실패 재시도 큐 — 관리자 재초대가 복구 경로다. Transactional Outbox(APP-57)는 폐기한 대형 계획의 일부라 재도입하지 않았다.
- 만료 스케줄러 — 수락·거절·취소 시도 시점의 lazy 전이로 갈음한다.
- 초대 재발송 버튼 — 만료 후 재초대로 갈음한다.
- 이메일 수신 거부 관리와 일괄 초대.
- 이메일 링크에서의 거절 — 링크 클릭은 수락 의사로만 본다. 거절은 인앱 알림에서만 하고, 무시하면 만료된다.

## 다 됐다고 판단하는 기준

미가입 이메일 초대 → 메일 링크 → 로그인 → 자동 수락 → 멤버 확인까지 E2E가 통과한다.
만료 409·이메일 불일치 403·이미 멤버 409·없는 토큰 404가 갈리고 DocsTest에서 `INVITEE_NOT_FOUND` 케이스가 사라진다.
만료된 PENDING이 있어도 같은 이메일로 재초대가 되고, 부분 유니크 인덱스에 영구히 막히지 않는다.
`ExposedEnumContractTest`가 `EXPIRED` 추가를 계약 변경으로 잡는다.

## 이슈

- APP-64
- APP-148
- APP-182
- APP-183
- APP-184
- APP-185
- APP-186
- APP-187
- APP-375
- APP-377
- APP-407

## 구현 뒤 드러난 것 — 메일로 수락한 초대 알림이 안 읽힌다

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

- 메일 링크(`/invite?token=` → `POST /v1/invitations/accept-by-token`)로 수락한 초대의 인앱 알림이 미읽음으로 남는다. web 은 벨 안에서 수락·거절할 때만 `markRead` 를 같이 보내고, server 의 `AcceptWorkspaceInvitationService`·`AcceptWorkspaceInvitationByTokenService` 는 알림을 건드리지 않는다. 벨 읽음(APP-116)과 메일 수락(APP-148)이 처음 만난 실사용에서 드러났다(2026-09-18).
- [APP-649](https://linear.app/minswon/issue/APP-649)(heymoa-web `44677ba`)는 알림 행 본문을 눌러도 읽음 처리되게 한 web 쪽 우회다. 운영의 해당 알림 1건은 `read_at` 을 직접 채웠다(2026-09-18).
- 남은 문제: 초대가 PENDING 을 벗어날 때 server 가 알림을 읽음 처리하는 근본 수정은 하지 않았다. 2026-09-29 server `origin/dev` 의 `AcceptWorkspaceInvitationByTokenService` 도 알림을 건드리지 않는다.
