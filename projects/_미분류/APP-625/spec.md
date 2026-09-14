# APP-625 · 리프레시 세션의 90일 절대 상한을 없앤다

> [APP-624](../APP-624/spec.md) 가 세운 설계에서 **절대 상한 하나만** 걷어낸다. 회전 제거·별칭·락은 그대로다.

## 무엇이 바뀌나

로그인부터 90일이 지나면 세션을 거부하던 검사를 없앤다. 세션 수명은 `ttl: 30d` 슬라이딩 하나로만 정해진다.

```diff
- val hardLimit = session.createdAt.plus(authProperties.refreshToken.absoluteTtl)
- if (hardLimit <= now) throw InvalidRefreshTokenException("절대 수명을 넘긴 세션으로 ...")
-
- val expiresAt = minOf(now.plus(authProperties.refreshToken.ttl), hardLimit)
+ val expiresAt = now.plus(authProperties.refreshToken.ttl)
```

`auth.refresh-token.absolute-ttl` 과 `AuthProperties.RefreshTokenProperties.absoluteTtl` 도 같이 지운다.

## 세션이 죽는 길

```mermaid
flowchart LR
    S["세션"] --> L["로그아웃<br/>revokedAt"]
    S --> E["미사용 30일<br/>expiresAt"]
    S -.->|없앤다| A["로그인 후 90일<br/>createdAt + absoluteTtl"]
```

셋에서 **둘**로 준다.

## 무엇을 포기하나

APP-624 가 회전을 없애면서 토큰 값이 세션 수명 동안 고정됐다. 그래서 이 상한이 **새어 나간 값의 최대 수명**이었다.

없애면 새어 나간 값은 **마지막 사용으로부터 30일**에 죽는다. 공격자가 계속 쓰면 죽지 않는다.

**사용자 판단이다.** 90일마다 전원이 다시 로그인하는 비용이 그 보호보다 크다고 봤다 (2026-09-15 대화).

## 갚는 자리

APP-624 의 「수용한 위험」이 갚을 것으로 적은 셋 중 하나가 빠지므로, 남은 둘의 무게가 커진다.

| | |
|---|---|
| 로그아웃 | 이미 있다. 현재·직전 어느 값으로든 같은 세션을 폐기한다 |
| **세션 목록·전체 로그아웃** | [APP-400](https://linear.app/minswon/issue/APP-400) 에 적혀 있다. **아직 없다** |

사용자가 새어 나간 세션을 **스스로 끊을 수 있어야** 한다. 이 이슈에서는 안 한다.

## 곁가지 — web 결함 하나가 덜 드러난다

`heymoa-web` `proxy.ts` 의 `clearAuthCookies()` 는 **어느 쿠키가 실패했는지 보지 않고** `(name, domain, path)` 로 지운다.

```ts
return (await isRefreshTokenDead(refreshResponse))
  ? clearAuthCookies()
  : NextResponse.next();
```

탭 A 의 죽은 토큰 응답이 늦게 도착하면 탭 B 가 막 심은 새 쿠키까지 날아간다. 바로 위 주석이 APP-347 로 이 얘기를 하는데, 막은 것은 「**상태 코드만** 보고 지우기」까지다.

`INVALID_REFRESH_TOKEN` 이 나는 경로가 「로그아웃 · 만료 · **상한**」 셋이었는데 상한이 빠지므로 **노출이 하나 준다.** 결함 자체는 그대로 남는다 — 별도 이슈다.

## 안 하는 것

- **이미 90일을 넘겨 거부되던 세션을 되살리는 조치.** 그 쿠키를 든 브라우저는 다음 갱신에서 자연히 통과한다. 세는 것도 안 한다
- 세션 목록·전체 로그아웃
- 스키마. `sessions` 를 안 건드린다 — `created_at` 은 남고 이 검사만 안 읽는다

## 성공 기준

- [x] 로그인한 지 400일 된 세션도 갱신된다 (`RefreshTokensServiceTest`)
- [x] `absoluteTtl` 을 읽는 코드가 0건
- [x] `./gradlew spotlessCheck build` 초록
- [ ] 배포 뒤 Loki 에서 `절대 수명을 넘긴` 이 **0건** — 그 로그를 내는 코드가 사라지므로 나오면 배포가 안 된 것이다

**`dev` 에는 들어갔고 아직 배포는 안 됐다** — heymoa-server#216. 배포는 `workflow_dispatch` 라
push 로 안 돈다. 마지막 칸은 그래서 열려 있다.

## 되돌리기

코드 revert 로 끝난다. 스키마를 안 건드리고, `created_at` 이 그대로 남아 있어 상한을 되살리면 그 시점부터 다시 걸린다.

되돌린 직후에는 **90일을 넘긴 세션이 한꺼번에 거부된다** — 상한이 없는 동안 그 선을 넘긴 세션들이 쌓여 있기 때문이다. 오래 두고 되돌릴수록 그 수가 는다.
