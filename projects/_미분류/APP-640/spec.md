# 랩용 dev 프로필을 만들고 프로필 문서를 한 파일로 모은다

> 랩(heymoa-lab) env 가 노트북 전제인 `local` 프로필에 얹혀 compose 환경변수로 localhost 를 덮으며 돌던 것을, 랩 전용 `dev` 프로필로 떼어 냈다.

- 이슈: [APP-640](https://linear.app/minswon/issue/APP-640)
- 프로젝트: 없음(미분류)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음
- 구현: heymoa-server PR #231 (dev `c400f95b`)

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

- 배경: env-001/002/003 셋 다 `local` 로 돌았다. compose 가 DB·주소·쿠키 도메인을 환경변수로 덮고 있어, 하나라도 빠뜨리면 오류 없이 노트북 설정으로 떨어진다. 2026-09-16 에 실제로 밟았다 — 랩이 준 `AUTH_COOKIE_DOMAIN` 은 없는 프로퍼티라 스프링이 조용히 버렸다(실제 키는 `auth.access-token.cookie.domain`·`auth.refresh-token.cookie.domain`).
- 가르는 선: 그 환경 종류의 성질(management 포트, actuator 노출, flyway 정책, 로그 형식)은 프로필, 그 환경 하나의 성질(브랜치, 주소, 가짜, 노브)은 compose 환경변수.
- 머지된 모양(커밋 메시지 기준): `application.yml` 한 파일에 공통과 `spring.config.activate.on-profile` 로 갈린 local·dev·prod 네 문서를 둔다. `application-local.yml`·`application-prod.yml` 은 지웠다. dev 에는 주소·DB·시크릿을 일부러 안 둔다 — 환경이 안 주면 뜨다가 죽는 쪽이 조용히 localhost 로 떨어지는 쪽보다 낫다.
- actuator: dev 는 `management.server.port: 8081`, 노출 `health,info,env,configprops`. 실측(2026-09-16) 당시 셋 다 `/actuator/health` 만 200, `/actuator/env` 는 401 이라 새는 것은 없었지만, 랩 Caddy 가 `/actuator/*` 를 통째로 server 로 보내므로 8080 에 둔 채 노출을 켜면 그 순간 샌다. 포트를 먼저 뗀다. 포트를 갈라도 인증은 안 풀린다(`ServletManagementChildContextConfiguration` 이 부모 필터 체인을 자식에 다시 등록). `SecurityConfig` actuator 체인을 `@Profile` 둘로 갈라 dev 만 진단 넷을 인증 없이 연다. `toAnyEndpoint()` 대신 이름 넷을 박아 `exposure.include` 에 `heapdump` 를 더해도 열리지 않게 했다. 값은 안 연다(`show-values` 기본 NEVER).
- 이슈 본문과 첫 구현 댓글(`d9af48cc`)은 dev 에 개발용 시크릿 리터럴·`show-values: ALWAYS`·`flyway.ignore-migration-patterns: "*:missing"` 을 둔다고 했다. 머지된 `c400f95b` 의 dev 문서에는 셋 다 없다 — 값은 기본 NEVER 로 가려진다.
- 딸린 정리: `runtimeOnly("com.h2database:h2")` 를 지웠다(쓰는 곳 0, 운영 jar 2.6MB, datasource 가 비면 `jdbc:h2:mem` 으로 조용히 떨어짐). `analysis.ai.base-url`·`callback-base-url` 의 localhost 리터럴을 공통에서 local 로 옮겼다.
- 랩 쪽 변경(compose `SPRING_PROFILES_ACTIVE` 기본 `dev`, healthcheck·Caddy·`doctor` probe 를 8081 로)은 heymoa-lab 몫이고 이슈에는 기동 확인 기록이 없다.
