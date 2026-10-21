---
draftId: PRO-67-I13
title: 메일 안에서 바로 수신을 끌 수 없다
repository: heymoa-server
milestone: "C · 메일"
dependsOn: [PRO-67-I08, PRO-67-I24]
---

# PRO-67-I13 — 메일 안에서 바로 수신을 끌 수 없다

## 배경

메일 푸터에 수신거부 링크가 없고 메일 앱의 수신거부 버튼에 쓰이는 `List-Unsubscribe` 헤더도 없다. 선택 메일(중지된 회의 리마인더)은 사용자가 끌 수 있어야 하고, 로그인 없이 한 번의 클릭으로 끝나야 한다. 메일 보안 검사기와 링크 미리보기가 링크를 먼저 열어도 의도치 않게 꺼지면 안 된다. 이 이슈가 끝나면 서명 토큰으로 그 종류의 메일을 로그인 없이 끌 수 있고, 링크를 여는 것만으로는 아무것도 바뀌지 않는다.

## 하는 것

- [ ] 상태를 저장하지 않는 서명 토큰을 만든다: 사용자 id·종류·발급 시각을 HMAC-SHA256으로 서명하고 이메일은 담지 않으며 키 번호를 넣어 키를 회전할 수 있다. 만료는 두지 않는다
- [ ] `GET /v1/mail/unsubscribe?t=`: 토큰을 검증하고 종류와 이미 해제됐는지를 돌려준다. 어떤 설정도 바꾸지 않는다. 로그인이 필요 없다
- [ ] `POST /v1/mail/unsubscribe?t=`: 그 종류의 메일 설정을 끈다. 멱등이고 원클릭 요청(`List-Unsubscribe=One-Click`)과 확인 화면의 버튼이 같은 경로다. 설정 저장소(I08)를 갱신한다
- [ ] 선택 메일에 `List-Unsubscribe`(POST를 받는 server 주소)와 `List-Unsubscribe-Post: List-Unsubscribe=One-Click` 헤더를 단다. SES가 이 헤더를 그대로 통과시키는지는 실제 발송으로 확인하고(`미확인`), 통과하지 않으면 해당 메일만 원문 형식으로 보낸다. `mailto:` 항목은 넣지 않는다
- [ ] 토큰 코덱은 새로 만든다. 기존 `InvitationTokenCodec`은 랜덤 토큰과 해시를 DB에 두는 상태 있는 방식이라 맞지 않고, `OAuthStateCodec`(HMAC-SHA256, 상수 시간 비교)이 가장 가까운 선례다. 서명 키는 용도를 분리한 새 시크릿이다(Secrets Manager 등록 + 태스크 정의 수정 + 새 태스크 정의 배포가 한 묶음). 토큰 해석 실패는 한·영 문구 쌍을 가진 `BaseException` + `AppErrorType`이다(`require`는 500이 된다)
- [ ] POST를 받는 경로는 API 호스트의 `permitAll` 엔드포인트다. 서버에는 이런 공개 서명 링크 엔드포인트의 선례가 없어 보안 체인에 줄을 더해야 한다. 속도 제한은 Valkey `INCR` 선례(`ValkeyNoteShareMailRateLimit`)를 쓴다
- [ ] `EmailMessage`에 메시지 헤더 필드를 더한다(지금은 표시 이름·회신 주소·첨부만 있다). 쓰는 SDK(2.54.3)의 SESv2 `Message`에는 `headers()`가 있다
- [ ] 로그에는 사용자 id와 종류만 남기고 이메일은 남기지 않는다
- [ ] 서버 제품 사건 `email_unsubscribed`(`kind`, `via`)를 보낸다
- [ ] 계약 산출물을 갱신한다: `./gradlew clean openapi3`

## 안 하는 것

- 확인·완료 화면: I14
- 토큰으로 다시 켜기(로그인한 설정이나 완료 화면의 「다시 켜기」가 한다)
- 외부 수신자 주소 차단 목록(회의 결과·공유 메일은 다음 이슈)
- 광고성 메일의 수신 동의

## 완료 기준

- [ ] GET으로 설정이 바뀌지 않는다. POST가 설정을 끄고 같은 요청을 여러 번 보내도 결과가 같다(테스트)
- [ ] 서명이 틀린 토큰, 알 수 없는 키 번호, 알 수 없는 종류를 구분된 오류로 거절한다(테스트)
- [ ] 키를 회전하면 새 토큰은 새 키로 서명되고 이전 키로 서명한 토큰은 거절된다(테스트)
- [ ] 발송한 선택 메일 헤더에 `List-Unsubscribe`와 `List-Unsubscribe-Post`가 있다(소비자 테스트 또는 SES 요청 캡처)
- [ ] 이벤트 속성에 이메일·이름·noteId가 없고 로그에 이메일이 없다(테스트)
- [ ] `./gradlew spotlessCheck build`가 통과한다. 계약 미러 커밋 SHA를 남긴다

## 관련 문서

- PRD: `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
- 프로젝트 문서: `docs/contract.md`(수신거부), `docs/security.md`, `docs/integration.md`

## 위험과 열린 질문

- `List-Unsubscribe`의 server 공개 호스트 이름은 확인하지 못했다(`미확인`).
- SES 단순 형식의 헤더 지원은 SDK(2.54.3)에서 확인하지 못했다. 원문 형식으로 가면 MIME 인코딩을 직접 맡게 된다.
