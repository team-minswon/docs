- 날짜: 2026-07-22 (근거: APP-68 완료일)
- 상태: 유효
- 영역: server
- 관련 이슈: APP-68, APP-74, APP-104

## 요약
agent가 Linear·GitHub에 쓰기를 하려면 사용자 OAuth 토큰이 필요한데, 토큰을 어디에 두느냐가 사고
반경을 정한다. 장기 크리덴셜을 heymoa-server DB 한 곳에만 AES-256-GCM으로 암호화해 두고 heymoa-ai는
실행 시점에 단기 토큰만 주입받게 해서, 크리덴셜 저장소를 하나로 고정하고 AI 프로세스를 유출 표면에서 뺐다.

## 맥락
agent가 Linear·GitHub에 쓰기를 하려면 사용자 OAuth 토큰이 필요하다. 토큰을 어디에 두느냐가 사고 반경을 정한다.

## 결정
장기 크리덴셜(access/refresh)은 **heymoa-server DB에만** AES-256-GCM으로 암호화해 저장한다. heymoa-ai는 보관하지 않고 실행 시점에 단기 토큰만 주입받는다. OAuth state는 HMAC-SHA256 서명 + 서버측 TTL, nonce 쿠키는 provider별 HttpOnly·SameSite=Lax. 로그와 `toString`에서 토큰을 마스킹한다.

## 대안
- AI가 직접 provider 토큰을 보관: 크리덴셜 저장소가 둘이 되고, AI 프로세스가 유출 표면이 된다.
- 평문 저장: DB 유출이 곧 외부 계정 탈취.

## 감수한 것
heymoa-ai가 토큰을 갖고 있지 않으므로 도구 실행 경로에 server 왕복이 하나 붙는다. 암호화와 마스킹, state 서명, provider별 nonce 쿠키까지 server 쪽 관리 표면이 늘었고, provider가 추가될 때마다 그 표면도 같이 는다.

## 이후
연동의 소유자가 server로 고정됐고, 두 달 뒤 APP-104가 그 소유 단위를 사용자에서 **워크스페이스**로 옮길 때도 저장 위치·암호화 방식은 그대로 갔다.
