- 날짜: 2026-07-18 (근거: APP-59 생성일 = 완료일 2026-07-18, Linear 문서 「도메인 마이그레이션」 생성일과 동일)
- 상태: 유효
- 영역: infra
- 관련 이슈: APP-59

## 요약

기존 도메인 `realillust.com`이 제품명과 무관했고 `heymoa.com`은 이미 선점돼 있었다. `heymoa.app`을 구입해(₩21,546 / 약 $14.2) 정본 도메인으로 삼고, Cloudflare redirect rule로 구 도메인을 넘긴다. TLD는 "linear.app과 유사하게 하고 싶었다"가 이유다.

## 맥락
기존 도메인 `realillust.com`은 제품명과 무관했다. 제품 이름에 맞는 도메인이 필요했고,
`heymoa.com`은 이미 선점돼 있었다.

## 결정
`heymoa.app`을 구입해(₩21,546 / 약 $14.2) 정본 도메인으로 삼는다. "linear.app과 유사하게
하고 싶었다"가 TLD 선택 이유다. Cloudflare redirect rule로 `realillust.com` → `heymoa.app`을
걸고, Search Console 주소 변경과 Google OAuth2 클라이언트 재생성을 함께 처리한다.

## 대안
- `heymoa.com` — 이미 선점됨.
- `hey-moa.com` — 너무 길다는 이유로 기각.

## 감수한 것
- 도메인 하나 바꾸는 일이 아니라 외부 서비스 재설정이 딸려 왔다. Search Console 주소 변경과 Google OAuth2 클라이언트 재생성을 함께 해야 했다.
- 구 도메인 `realillust.com`을 버리지 못하고 redirect rule로 계속 유지해야 한다.

## 이후
이후 SES 발신 주소(`no-reply@heymoa.app`), API 호스트(`api.heymoa.app`), Cloudflare Email
Routing catch-all이 전부 이 도메인 위에 얹혔다.
