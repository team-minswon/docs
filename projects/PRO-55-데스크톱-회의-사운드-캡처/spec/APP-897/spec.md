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

- [ ] foundation, APP-892와 APP-893의 웹·Electron 소비자가 공통 타입을 읽으며 중복 선언이 제거된다.
- [ ] 웹과 Electron typecheck, 기존 인증·캡처 테스트와 웹 검증이 통과한다.
- [ ] sandbox preload 산출물에 package require가 없고 ASAR에 추가 실행 의존성이 없다.
- [ ] 웹 production bundle·trace에 Electron·Node 런타임 혼입이 없다.
