- 날짜: 2026-08-09 (근거: Linear 문서 「Cloudflare Email Routing 하는 법」 생성일 = 수정일)
- 상태: 유효
- 영역: infra
- 관련 이슈: (없음)

## 요약
`heymoa.app` 발신은 SES로 나가지만 수신 경로가 없어 `no-reply@` 회신이나 서비스 등록용 주소를 받을 곳이 없었다. DNS가 이미 Cloudflare에 있으므로 Email Routing의 catch-all을 켜서 도메인으로 오는 메일을 개인 gmail로 전달한다. catch-all이라 주소를 미리 만들어둘 필요가 없다. SPF는 도메인당 TXT 하나만 유효하므로 기존 TXT에 include만 더한다.

## 맥락
`heymoa.app` 발신은 SES로 나가지만 수신 경로가 없었다. `no-reply@`로 오는 회신,
서비스 등록용 주소 등을 받을 곳이 필요했다. DNS는 이미 Cloudflare에 있다.

## 결정
Cloudflare Email Routing의 **catch-all**을 켜서 `heymoa.app`으로 오는 메일을 개인 gmail로 전달한다.
catch-all이라 주소를 미리 만들어둘 필요가 없다.
SPF는 **도메인당 TXT 하나만 유효**하므로 새 레코드를 추가하지 않고 기존 TXT에 include만 더한다.

## 대안
- 메일박스를 직접 운영 — 주소를 미리 만들고 운영해야 하므로 기각.

## 감수한 것
- 회사 도메인 메일이 전부 개인 gmail 한 곳으로 들어간다. 수신자가 한 사람이라 팀이 공유할 수 없다.
- catch-all이라 존재하지 않는 주소로 오는 것까지 전부 받는다 — 스팸을 거를 자리가 없다.
- 수신이 Cloudflare에 묶여 DNS를 옮기면 수신 경로도 같이 다시 만들어야 한다.
- SPF를 기존 TXT 하나에 include로 쌓으므로 발신 경로가 늘 때마다 그 한 줄을 손대게 된다.
