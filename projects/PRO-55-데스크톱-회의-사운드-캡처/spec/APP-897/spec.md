# 웹과 Electron의 공통 bridge 타입 패키지

> 웹과 Electron이 같은 타입 선언을 읽어 bridge 계약의 중복 변경을 컴파일에서 감지한다.

- 이슈: [APP-897](https://linear.app/minswon/issue/APP-897)
- 프로젝트: [PRO-55 데스크톱 회의 사운드 캡처](../../prd.md)
- 영향받는 서비스: heymoa-web
- 계약 변경: 공개 REST·전사 계약 변경 없음
- 근거 계약·ADR: `contracts/README.md`의 OpenAPI 생성물 소유 경계, PRO-55 architecture 및 APP-890 보안 경계
- 읽은 문서: docs `origin/docs/pro-55/specs @ b603361`, `origin/main @ 3f47951`

## 문제

APP-892와 APP-893의 구현에서 웹과 Electron이 같은 로그인 결과, 연결 요청, PCM packet과 입력 상태를 각각 선언한다. foundation의 RecordingSummary도 bridge를 통해 전달된다. 각각의 소비자가 자기 선언에만 맞으면 상대편의 변경 누락을 컴파일에서 찾을 수 없다. Electron의 trusted local capture renderer는 이미 웹의 오디오 구현을 소비하지만 공통 타입 경계는 분리되어 있지 않다.

## 설계

`packages/desktop-contracts`를 의존성이 없는 declaration-only workspace package로 둔다. 타입 선언을 정본으로 삼고 웹과 Electron은 `import type`으로 소비한다. foundation에서 사용할 수 있는 RecordingSummary부터 연결하고 APP-892·APP-893 소유자가 인증과 캡처의 중복 선언을 같은 package로 교체한다. 전체 소비자 통합 전에 이슈를 완료로 판정하지 않는다.

package에는 capability, 인증 결과, 연결 요청, PCM packet, 입력 상태와 bridge 메서드의 타입만 둔다. runtime 입력 검증, 권한 검사, 사용자 활성 검사, 버전 협상과 IPC channel 상수는 기존 소비자가 소유한다. declaration은 신뢰할 수 없는 입력을 검증하는 코드의 대체물이 아니다.

서버가 빌드에서 생성한 OpenAPI와 Orval 모델은 REST 계약의 정본·소비 산출물이다. 이 package는 프로세스 사이의 native bridge 타입이며 REST DTO나 공개 전사 계약을 복사하지 않는다. APP-891 OpenAPI 미러 갱신은 별도 담당 작업이다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| Orval와 웹 fetcher 전체 이동 | Electron 직접 소비가 없고 React Query 및 웹 refresh/session-gate와 결합된다 |
| 런타임 IPC validator까지 공통 package 이동 | sandbox preload의 CommonJS require 제한과 ASAR allowlist에 새 실행 의존성을 만든다 |
| 오디오 구현·worklet 이동 | 실제 두 소비자는 있으나 asset 복사와 빌드 변경을 요구한다. 캡처 안정화 범위를 넘어선다 |
| 중복 선언 유지 | 양쪽 변경 누락을 타입 검사로 감지하지 못한다 |

## 범위 밖

Orval, 오디오 구현, worklet, Node·Electron broker, 서버 secret와 runtime validation은 이동하지 않는다. 인증·캡처 동작과 지원 OS·배포 정책을 바꾸지 않는다.

## 실패와 되돌리기

workspace resolution 실패는 양쪽 typecheck와 frozen install로 감지한다. runtime import 혼입은 desktop compiled main/preload와 ASAR allowlist, 웹 trace 대조로 감지한다. declaration-only package는 바이너리나 사용자 데이터를 변경하지 않으므로 소비자 import와 workspace dependency를 되돌리면 복구된다. 배포 웹과 설치 앱은 서로 다른 시점의 코드를 사용할 수 있으므로 타입 공유만으로 호환성을 보장하지 않는다. 기존 runtime capability 검사를 유지한다.

## 열린 질문

없음. 최소 타입 분리와 Orval·오디오 제외 범위는 사용자 위임에 따라 확정했다.

## 성공 기준

- [x] foundation, APP-892와 APP-893의 웹·Electron 소비자가 공통 타입을 읽으며 중복 선언이 제거된다.
- [x] 웹과 Electron typecheck, 기존 인증·캡처 테스트와 웹 검증이 통과한다.
- [x] sandbox preload 산출물에 package require가 없고 ASAR에 추가 실행 의존성이 없다.
- [x] 웹 production bundle·trace에 Electron·Node 런타임 혼입이 없다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

- 반영: heymoa-web 에 foundation `69726bc`(공통 package·workspace 연결·foundation 소비자), 캡처 소비자 `f8584cc`(APP-892), 인증 소비자 `0ffa007`(APP-893) 순으로 들어갔고, 이 내용이 원격 `main`·`dev` `232ec5c0c438ef9aee9e3d203bd3b6ecdc838622` 로 올라갔다. 이 SHA 는 [rollout.md](../../docs/rollout.md) 의 「웹 최초 호환 배포」 `232ec5c` 와 같다. 연결 순서는 heymoa-web `docs/issues/APP-897-desktop-contracts/plan.md` 에 있다.
- 된 것: 의존성이 없는 declaration package `@heymoa/desktop-contracts` 를 웹과 Electron 이 `import type` 으로 읽는다. capability·인증 결과·연결 요청·PCM packet·입력 상태·녹음 summary 의 소비자 중복 선언을 걷었다. main 의 입력 검증·권한 검사와 preload 의 사용자 활성 검사는 소비자 쪽에 그대로 남았다.
- 검증: 현재 PRO `e7a55e9` 와 원격 main·dev 의 타입·소비자·workspace 코드가 같은 것을 확인한 뒤 `MOA_VERIFY` 전문(`pnpm test:run && pnpm verify`)을 돌려 155파일·2,071테스트와 lint·웹 typecheck·production build 가 통과했다. Node 의 webstorage 충돌을 피하려고 기존대로 `NODE_OPTIONS=--no-experimental-webstorage` 를 줬다. 검증 worktree 에 의존성이 없어 테스트 전에 실패한 첫 시도는 frozen install 뒤 해결됐다. Electron typecheck, 기존 인증·캡처 테스트를 포함한 native 70개, 현재 소스 E2E 84개도 통과했다(웹·native·E2E 수치는 [qa.md](../../docs/qa.md) 에도 있다).
- 경계 확인: sandbox preload 는 Electron 만 require 하고 compiled desktop module 어디에도 공통 package require 가 없다. 기존 arm64·x64 ASAR(88,802B) allowlist 검증이 통과했고 타입 package 의 runtime dependency 는 들어가지 않았다. 웹 production NFT 19개와 client JS 44개 검사에서 Desktop·Electron 실행 모듈의 trace·runtime import 가 없었다.
- 설계와 달라진 것: 없다. Orval·REST 생성 모델·fetcher·React Query·오디오 구현·worklet 은 옮기지 않았고 runtime validator 와 IPC 보안 검사는 소비자가 소유한다.
- 남은 것: 이 이슈의 타입 분리 범위에는 없다. 실제 운영 Google 로그인·캡처·종료 보호·아이콘 적용·설치와 Windows·Intel Mac 수용은 APP-891~896 의 기능·배포 QA 몫이며, 이 이슈의 완료를 앱 전체 QA 완료로 보지 않는다.
- 우선순위·관계: Medium. 실제 중복 계약을 개선하지만 인증·캡처 기능 구현의 긴급도보다 낮아 독립적으로 개발해 통합했다. 선행은 APP-890, 관련은 APP-892·APP-893·APP-895 이다.
- 진행 중 정정: spec 브랜치를 처음에 PRD 작업 브랜치를 기준으로 만든 오류를 찾아 프로젝트 기준 브랜치(`docs/pro-55/specs`)로 바로잡았고 APP-897 spec 한 파일만 다시 얹었다(위 「읽은 문서」 의 `b603361` 이 그 기준이다).
