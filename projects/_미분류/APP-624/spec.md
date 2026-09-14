# refresh token 값 고정 — 회전 제거 1차

> 회전이 refresh 쿠키 값을 바꾸고 그 응답이 브라우저에 닿지 않아 로그인이 풀리던 것을, 값을 로그인부터 로그아웃까지 고정해 응답이 사라져도 아무것도 잃지 않게 한다.

- 이슈: [APP-624](https://linear.app/minswon/issue/APP-624) — [APP-599](https://linear.app/minswon/issue/APP-599)의 후속, [APP-286](https://linear.app/minswon/issue/APP-286)·[APP-344](https://linear.app/minswon/issue/APP-344)·[APP-347](https://linear.app/minswon/issue/APP-347)과 같은 클래스
- 프로젝트: 없음 (`_미분류`). [PRO-23](../../PRO-23-로그인-세션-끊김-해소/prd.md)이 「회전 자체를 없애지 않는다 … 재검토 조건은 네 번째 사고」라고 적었고, APP-599가 네 번째다
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음 — `POST /v1/auth/refresh`의 응답 모양은 같다. 유예 안 응답이 refresh 쿠키를 생략하던 것이 항상 같은 값으로 다시 내려가는 것으로 바뀐다
- 근거 계약·ADR: 없음
- 읽은 문서: docs `origin/main @ 8e63caa`, [APP-599 spec](../APP-599/spec.md), 분석·검토 전문 [리프레시 회전 유실](https://claude.ai/code/artifact/982ab8ae-bf31-4e3e-8574-f2d67c62ae47) 「다시 설계한다면」·「Codex 적대적 검토 — A안」 절

## 문제

로그인 끊김이 같은 뿌리에서 네 번 났다.

| 이슈 | 트리거 | 공통점 |
|---|---|---|
| APP-286 | `<Link>` prefetch가 proxy를 지나 회전을 경쟁시킴 | 회전 응답이 문서에 닿지 않음 |
| APP-344 | 무효 쿠키가 Domain 누락으로 안 지워짐 | 회전 뒤 옛 값이 남음 |
| APP-347 | 복원된 탭들의 동시 회전에서 진 쪽이 401 | 회전 뒤 옛 값이 거부됨 |
| APP-599 | 살아 있는 문서가 아닌 요청이 회전을 일으킴(종류 미상) | 회전 응답이 문서에 닿지 않음 |

전부 「회전이 refresh 쿠키의 값을 바꾼다」에 걸린다. 값이 바뀌지 않으면 `Set-Cookie` 한 번이 사라져도 브라우저가 든 값은 여전히 유효하고, 다음 401이 다시 refresh를 친다.

APP-599의 24시간 복구창은 이 조건을 없애지 않고 견딘다. 배포 당일 저녁(22:36 KST) 배포 전에 회전했던 세션이 `previous_token_heal_until = null`로 거부돼 한 번 더 튕겼다. 복구창은 배포 뒤 회전한 세션에만 찍히기 때문이다.

현재 회전이 주는 보호는 「복사만 해 두고 안 쓴 토큰은 주인이 두 번 회전하면 영구히 죽는다」이다. 재사용 감지 뒤 family 폐기(APP-400)는 만들지 않았고, 배달을 신뢰할 수 없는 지금 구조에서 만들면 유실을 탈취로 오판해 정직한 사용자를 끊는다. Codex 적대적 검토 2건(서버·web, dev 33007855·c522a09)이 이 판단과 아래 설계의 조건을 확인했다.

## 설계

**토큰 값을 로그인 때 정하고 로그아웃까지 바꾸지 않는다.** `sessions.token`(HMAC 해시)은 그대로 세션의 열쇠이고, `/v1/auth/refresh`는 그 열쇠로 행을 찾아 살아 있는지 확인한 뒤 access만 새로 준다.

현재 토큰이 오면:
1. `revokedAt`·`expiresAt`·절대 상한(`createdAt + AuthProperties.RefreshTokenProperties.absoluteTtl`)을 검사한다.
2. `expiresAt = min(now + ttl, createdAt + absoluteTtl)`로 민다. 접속 IP·UA를 갱신한다.
3. `previous_token`이 남아 있으면 지운다. 쿠키 저장소는 브라우저당 하나라 현재 값을 든 브라우저는 직전 값을 들고 있지 않다.
4. access 쿠키와, **받은 원문 그대로의** refresh 쿠키(Max-Age = 남은 수명)를 내린다. 같은 값을 다시 내리는 이유는 브라우저 쿠키의 수명을 DB 슬라이딩과 같이 밀기 위해서다 — 안 내리면 로그인 + ttl에 브라우저 쿠키만 사라진다.

직전 토큰이 오면(배포 전 회전 응답을 잃은 브라우저): 같은 세션의 **별칭**으로 인정해 1·2·4를 똑같이 한다. 회전하지 않고, 유예·복구창은 보지 않는다. 별칭은 현재 토큰이 제시될 때만 거둬진다.

`PESSIMISTIC_WRITE` 조회는 유지한다. `Session`에 `@Version`이 없어 락을 빼면 refresh의 flush가 같은 순간 커밋된 logout의 `revokedAt`을 되돌린다. 로그아웃은 현재·직전 어느 값으로든 같은 세션을 폐기한다(이미 그렇다).

지워지는 것: `Session.rotate`·`reissueUndelivered`·유예/복구 판정, `AuthProperties.RefreshTokenProperties.rotationGrace`·`healWindow`. 남는 것: `previous_token*` 세 열의 매핑(2차에서 열과 함께 삭제).

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 지금(회전 + 24시간 복구창) | 회전·유예·복구창 세 겹인데 24시간 동안은 회전이 없는 것과 같다. 배포 전 세션·24시간 넘게 잠든 브라우저는 여전히 튕긴다 |
| 회전 유지 + APP-400 family 폐기 + 짧은 유예 | 배달 유실을 탈취로 오판한다. 서버는 「이미 쓴 토큰이 또 왔다」만 보고 둘을 구별할 수 없다 |
| 멱등 회전(Supabase): 자식 토큰 평문을 짧게 암호화 보관, 부모 재제시에 같은 자식 반환 | 저장을 해시 조회 + 가역 보관으로 늘리고 세대·보관 종료를 관리해야 한다. 값이 안 바뀌면 그 장치가 필요 없다 |
| web이 회전 주체를 제한(proxy는 회전하지 않고 클라이언트만) | SSR 첫 렌더의 401 처리를 새로 짜야 하고, 취소된 내비게이션·닫힌 탭은 여전히 유실이라 결국 서버 장치가 또 필요하다 |
| 배포와 동시에 previous 열 삭제 | 잠든 브라우저가 든 직전 값이 강제 로그아웃된다. 복구 warn 수는 그 브라우저 수가 아니다(Codex, blocking) |
| 락 제거 + last-write-wins | refresh↔logout 쓰기 경쟁이 남는다(Codex P1). 2차에서 조건부 UPDATE로 바꿀 수 있다 |

## 범위 밖

- 스키마 변경. `previous_token`·`previous_token_expires_at`·`previous_token_heal_until`·인덱스 삭제와 락의 조건부 UPDATE 전환은 2차 — 구버전 인스턴스가 완전히 내려가고 previous가 남은 살아 있는 행이 0이 된 뒤.
- web 변경. Codex web 검토가 「변경 0」을 설치된 Next 런타임에서 확인했다. 늦은 `INVALID_REFRESH_TOKEN` 응답이 다른 탭의 재로그인 쿠키를 지우는 web 기존 결함은 별도 이슈.
- 재사용 감지·family 폐기(APP-400). 회전이 없으면 성립하지 않는다. 세션 목록·전체 로그아웃이 그 자리를 대신하며 후속이다.
- 직전 토큰을 별칭으로 받는 것은 살아 있는 세션(폐기·만료·상한 안)에 한한다. 이미 만료된 previous를 되살리지 않는다.

## 실패와 되돌리기

**감지.** `INVALID_REFRESH_TOKEN` 401이 로그아웃·만료·상한 이외에 나면 실패다. `유예를 넘긴`·`복구 기한을 넘긴` 로그는 코드가 사라지므로 0이어야 한다. 배포 뒤 7일 Loki로 본다.

**되돌리기.** 스키마를 안 건드리므로 코드 revert로 끝난다. 되돌린 뒤 옛 코드는 `previous_token_heal_until`이 null인 행을 거부하므로, 이 배포 동안 별칭으로 이어 쓴 세션은 revert 뒤 한 번 튕길 수 있다. 그 수는 배포 동안의 별칭 갱신 수와 같고 Loki로 센다.

**못 되돌리는 지점.** 없다. 값을 덮는 UPDATE는 `expires_at`·`previous_token = null`뿐이고, 둘 다 다음 갱신이 다시 만든다.

**수용한 위험.** 한 번 베껴 간 쿠키가 주인이 써도 죽지 않는다. 회전이 주던 「두 번 회전이면 사본이 죽는」 능력을 포기한다. 갚는 것은 절대 상한과 로그아웃, 후속 세션 목록·전체 로그아웃이다. 사용자가 이 교환을 확인했다(2026-09-14 대화, Codex 검토 반영 후).

## 열린 질문

- [ ] 절대 상한 값. `application.yml`의 `auth.refresh-token.absolute-ttl`로 두고 시작값은 plan이 정한다. 현재 회전도 `createdAt` 기준 상한이 없었으므로 어떤 값이든 지금보다 좁다.
- [ ] 2차 착수 조건 「previous가 남은 살아 있는 행 0」을 무엇으로 세나 — 배스천 경유 조회(APP-584) 한 번.

## 성공 기준

- [ ] refresh 응답을 버리고 같은 쿠키로 다시 요청하면 200이다(API 테스트).
- [ ] 직전 토큰을 든 요청이 200과 같은 값의 refresh 쿠키를 받고, 이어 현재 토큰이 오면 직전 값은 거부된다(API 테스트).
- [ ] 갱신 응답의 refresh 쿠키 값이 요청 쿠키와 같고 Max-Age가 남은 수명이다(API 테스트).
- [ ] 로그아웃 뒤 같은 값의 갱신은 401 `INVALID_REFRESH_TOKEN`이다(API 테스트).
- [ ] 배포 뒤 7일 Loki: `복구 기한을 넘긴`·`유예를 넘긴` 0건, `INVALID_REFRESH_TOKEN`은 로그아웃·만료·상한 사유만.
