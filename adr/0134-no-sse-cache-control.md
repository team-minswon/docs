- 날짜: 2026-07-27 (근거: APP-229 생성일 = 완료일, spec 파일명과 일치)
- 상태: 유효
- 영역: infra
- 관련 이슈: APP-229

## 요약
SSE 버퍼링을 고치면서 heymoa-ai를 따라 `Cache-Control: no-cache`를 같이 걸려다 틀렸음을 알았다. Spring Security가 인증 응답에 이미 `no-cache, no-store, max-age=0, must-revalidate`를 걸고 있어서, 여기서 세팅하면 `no-store`가 사라지고 채팅 본문이 캐시 가능해진다. heymoa-server의 SSE 응답에는 `Cache-Control`을 세팅하지 않고, 테스트도 "우리가 세팅하지 않는 값이 살아 있는가"를 지키는 방향으로 뒤집었다.

## 맥락
SSE 버퍼링을 고치면서 `Cache-Control: no-cache`를 같이 걸려고 했다. heymoa-ai가 자기 SSE에
걸고 있어서 맞추려던 것이다. 틀렸다.

## 결정
heymoa-server의 SSE 응답에는 `Cache-Control`을 **세팅하지 않는다.**
Spring Security가 인증 응답에 이미 `no-cache, no-store, max-age=0, must-revalidate`를 건다.
여기서 세팅하면 그것을 덮어써서 `no-store`가 사라지고 채팅 본문이 캐시 가능해진다 —
스트리밍을 고치려다 보안 기본값을 낮추는 셈이다.
테스트도 "우리가 세팅하지 **않는** 값(`no-store` 포함)이 살아 있는가"를 지키는 방향으로 뒤집었다.

## 대안
- heymoa-ai처럼 `no-cache` 설정 — 보안 기본값을 덮으므로 기각. heymoa-ai에는 그 기본값을
  거는 보안 필터가 없으니 거기서는 필요한 설정이다. 같은 헤더가 두 서비스에서 다른 의미이고,
  "저쪽이 하니까 맞추자"가 함정이었다.

## 감수한 것
"우리가 세팅하지 않는 값을 지키는 단언"이라 이상해 보이는 테스트가 남았다.
실수가 정확히 그 자리에서 났기 때문이다.
캐시 헤더가 우리 코드에 없고 Spring Security 기본값에 암묵적으로 의존하게 되어, 그 기본값이 바뀌면 여기서는 보이지 않는다. 같은 헤더를 두 서비스가 서로 다르게 다루는 상태도 그대로 남았다.
