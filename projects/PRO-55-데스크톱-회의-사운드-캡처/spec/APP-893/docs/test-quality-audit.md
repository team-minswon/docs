# 인증과 웹 runtime 테스트 검토

2026-10-05 사용자 요청에 따라 서버 인증, 웹 인증, 캡처 테스트를 병렬 검토한다. 각 담당자는 이번 변경과 그 영향 범위를 읽고 구현을 반복하는 검증, 불필요한 중복, 시간 의존성을 구별한다. 전체 저장소의 테스트를 일괄 재작성하지 않는다.

## Electron 인증

`apps/desktop/test/auth.test.cjs`는 IPC 밖으로 verifier를 내보내지 않는 PKCE, 잘못된 state가 정상 요청을 소비하지 않는 동작, callback 재사용, 취소 뒤 늦은 응답, provider 불일치, 기한을 검증한다. `auth-session.test.cjs`는 고정 API와 cookie jar 옵션, redirect 차단, refresh 한 번 재시도, 실패 응답 처리를 검증한다. 이 mock 테스트는 실제 Chromium 쿠키 저장과 Google 로그인 왕복의 증거가 아니다.

시간을 검증할 때는 주입한 `now`로 deadline을 움직이고 Node 가짜 타이머로 예약 콜백을 실행한다. 실제 5분을 기다리거나 전역 `Date.now`를 덮어쓰지 않는다. `setImmediate`는 이미 제어한 Promise 응답의 continuation을 넘기는 데 쓰며 만료를 기다리는 수단이 아니다.

추가 검증은 다음 동작을 확인한다.

- 갱신 기한 전후에 hung 시작 요청의 AbortSignal이 바뀌고 다음 요청이 시작된다. 이전 응답은 새 요청을 취소하거나 브라우저를 열지 않는다.
- 타이머 콜백이 지연돼도 deadline 이후 시작 응답으로 OAuth 브라우저를 열지 않는다. 수정 전 테스트가 실패한 것을 확인했고 launch에서 deadline을 재검사하도록 수정했다.
- deadline 이후 code 교환이 완료돼도 성공 결과를 내보내지 않는다. 이미 서버에 발급된 세션을 mock만으로 롤백했다고 주장하지 않는다.
- Electron navigation 시작 뒤 외부 이동이 취소되는 실제 이벤트 순서에서 pending 인증은 유지된다. 실제 문서 교체와 commit에서는 취소된다.

이 변경 후 desktop build와 31개 테스트가 통과했다. 서버·웹·캡처 담당자의 추가 결과는 각 이슈의 문서와 Linear 기록으로 이어진다. 전체 통합 검증, 운영 cookie/provider 왕복, macOS 말소리와 Windows 실제 입력은 별도 관문이다.
