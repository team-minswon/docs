# 데스크톱 로그인 유입 제한과 만료 정리

> 로그인 행을 저장하기 전에 공유 유입 제한을 적용하고, 만료 행을 여러 작업자가 제한된 배치로 정리한다.

- 이슈: [APP-903](https://linear.app/minswon/issue/APP-903)
- 프로젝트: [PRO-55 데스크톱 회의 사운드 캡처](../../prd.md)
- 영향받는 서비스: heymoa-server
- 계약 변경: `POST /v1/auth/desktop/start`에 429·Retry-After 및 503 응답 추가
- 근거 계약·ADR: `contracts/README.md`의 server REST 생성물 소유 경계
- 읽은 문서: docs `origin/main @ f435753`

## 문제

공개 로그인 시작 요청은 인증 전에 DB 행을 생성한다. 생성 제한이 없고 만료 정리는 한 배치만 처리한다. 여러 서버가 같은 만료 행을 선택할 수 있다. 실제 악용이나 운영 DB 성장량은 확인하지 않았다. 로그인 앱의 중복 방지는 직접 API를 호출하는 요청을 막지 않는다.

## 설계

컨트롤러는 검증된 요청을 저장하기 전에 DesktopLoginAdmission을 호출한다. 신뢰할 프록시 처리를 거친 clientIpOf의 주소를 해시한 키와 전역 키를 기존 Valkey에서 하나의 Lua 실행으로 확인한다. 두 키는 같은 hash slot에 둔다. 한도를 넘으면 두 카운터 모두 증가시키지 않고 남은 창의 재시도 시간을 반환한다. Valkey 장애는 503으로 닫고 DB 저장으로 우회하지 않는다. 제한 창과 한도는 DesktopAuthProperties가 소유한다. 공개 로그인 시작에만 적용하며 인증된 외부 도구 연결은 기존 경로를 유지한다.

만료 삭제 쿼리는 PostgreSQL FOR UPDATE SKIP LOCKED로 선택하고 삭제한다. DesktopAuthHandler의 트랜잭션은 한 배치에서 끝난다. 별도 정리 서비스는 배치 수와 새 배치를 시작할 수 있는 시간 예산을 제한한다. 이미 실행 중인 SQL을 시간 예산 도달 시 취소하는 상한은 아니다. 정리 성공·실패·삭제량·시간과 만료 backlog·최장 지연을 Micrometer로 기록한다. 개별 IP·ticket·code를 로그나 metric label에 넣지 않는다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 배치 크기만 확대 | 무제한 유입을 막지 못하고 긴 DB 트랜잭션을 만든다 |
| 서버별 메모리 제한 | 여러 인스턴스의 합산 한도를 보장하지 못한다 |
| 인증 행을 Valkey로 이전 | 수명 저장소 변경만으로 무제한 유입을 막지 못하고 기존 교환 트랜잭션을 바꾼다 |
| 저장소 장애 때 제한 생략 | 보호가 필요한 순간에 DB로 무제한 유입된다 |

## 범위 밖

운영 부하 공격 테스트, 운영 행 직접 삭제, OAuth·PKCE·state 프로토콜 변경, 웹/MCP 인증 변경은 하지 않는다.

## 실패와 되돌리기

Valkey 장애 시 데스크톱 신규 로그인만 503이 된다. 기존 세션과 웹 로그인은 이 제한을 호출하지 않는다. 공유 NAT 사용자도 IP 한도를 공유하므로 운영 허용·거부 지표를 보고 DesktopAuthProperties를 조정한다. 정리 실패는 실패 counter와 WARN으로 확인하며 다음 실행에서 재시도한다. 이 변경은 활성 flow를 삭제하지 않으므로 저장 스키마 되돌림은 없다. 유입 제한을 제거하는 롤백은 DB 누적 위험을 다시 열므로 우선 저장소 복구나 한도 조정을 선택한다.

## 열린 질문

- [ ] 실제 운영 요청량과 만료 backlog는 배포 후 지표에서 확인한다. 현재값을 실측한 것으로 간주하지 않는다.

## 성공 기준

- [ ] 여러 제한기 인스턴스의 동시 요청 합계가 전역 한도를 넘지 않는다.
- [ ] 제한 초과·Valkey 장애 요청은 flow 행을 생성하지 않는다.
- [ ] 잠긴 만료 행을 기다리지 않고 다른 만료 행을 지우며 활성 flow는 보존한다.
- [ ] 정리 실행은 배치 수 상한과 새 배치 시작 시간 예산을 지키고 지표를 남긴다.
- [ ] 기존 PKCE 일회성 교환과 웹·MCP 회귀가 통과한다.

## 운영 반영 확인 — 2026-10-06

[서버 PR349](https://github.com/team-minswon/heymoa-server/pull/349)를 minswon-official 계정으로 squash 병합해 `98870112a7ecb5e915973a8f537d31055a327a53`을 반영했다. canonical REST 계약은 [docs PR169](https://github.com/team-minswon/docs/pull/169)로 main `8d0a37f`에 병합했다. 로컬 spotlessCheck·build와 전체 2,755개 서버 검사, 실제 Valkey·Postgres 동시성 회귀 및 codex 리뷰 증거를 보존했다. merge SHA의 CI·이미지 빌드와 [운영 Deploy #77](https://github.com/team-minswon/heymoa-server/actions/runs/37338475386)이 성공했고 ECS `heymoa-server:79`는 desired/running 2, pending 0, rollout COMPLETED였다. 이전 이미지 `6bb2958a98f3bb3a8cea321fc72bf28af567b81e`는 되돌리기 기준이다.

쿠키 없이 authorize를 따라가지 않는 11회 요청에서 200 10회·429 1회, Retry-After 59초를 확인했다. 공개 session 조회는 200 anonymous였다. 생성된 정상 한도 내 행의 만료 정리는 기존 스케줄러 책임이며 운영 행을 직접 삭제하지 않았다. 서울 리전 REGIONAL WAF ACL 목록은 비어 있었다. 다른 edge/WAF 구성과 전체 운영 DB 증가량·지표의 현재값은 이 확인으로 입증하지 않는다. Grafana MCP 호출은 현재 세션에서 노출되지 않았으며 RDS 비밀·사용자 토큰·인증 URL을 출력하지 않았다.


운영 후속 확인: 2026-10-06 CloudWatch 정리 로그에서 제한 검증 때 만든 10개 flow 삭제(`count=10`), 해당 cleanup backlog0을 확인했다. 같은 조회 범위에서 cleanup 실패0이었다. 원문 로그·인증 값은 문서에 포함하지 않는다.
