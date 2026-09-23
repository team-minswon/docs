# APP-685/686 lab 검증과 배포 전 판단

조사일: 2026-09-23. 시각은 UTC다. 이 문서는 APP-685(server)와 APP-686(web)의 계약 정비를 `heymoa-lab`의 env-001에서 실제 공급자와 연결해 확인한 범위, 관찰된 실패, 아직 검증하지 못한 경로를 기록한다. 설계와 계약의 정본은 [APP-685 spec](../spec.md), [APP-686 spec](../../APP-686/spec.md), [`contracts/`](../../../../contracts/README.md)이다.

## 실행 대상과 방법

AWS 계정 `110080810555`의 `heymoa-lab` 인스턴스 `i-025c1d73572dd98d1`에서 env-001을 사용했다. 종료 전 `./lab doctor 1`의 server·AI health가 통과했고 `./lab safety 1`의 안전장치가 통과했다. Soniox, pyannote, 모델 호출은 fake가 아닌 외부 공급자 설정이었다. server 이미지는 `fa46cd5a36160f4ea851d7f0240a7f83301e25ed`, AI 이미지는 `6c61c779b547ec3dd012528e9404ba2744ab222d`로 `docker ps`에서 확인했다. web은 `node:22-slim` 컨테이너로 실행됐고 이 조사에서 배포된 소스 SHA를 확인하지 못했다.

브라우저에서 회의 녹음·종료, 스크립트·요약·할 일을 조작했다. 뒤이어 해당 노트의 PostgreSQL 행, 컨테이너 로그, S3 `heymoa-lab-audio` 객체의 `HEAD ContentLength`를 읽었다. 인증값·오디오 본문·전사 본문·모델 입출력은 증거 파일에 저장하지 않았다. 화면 영상은 저장하지 못했다.

## 확인한 흐름

| 노트 | 실행 이미지와 입력 | 관찰 결과 |
| --- | --- | --- |
| `0RPVYVQVKC8QH` | server `325c7190…` 실행 중 마이크로 음성 입력. 두 전사 세션을 사용 | DB에서 전사 14구간, pyannote 화자 턴 3개·매핑 14개, PCM 7객체와 합본 FLAC을 확인했다. S3 HEAD의 PCM 크기 합계가 DB의 `audio_objects.bytes` 합계와 같았다. AI의 `RELATIONS`·`EVALUATION`·`SUMMARY`가 모두 성공했고 callback이 종결됐다. 요약 4항목을 편집·승인하고 할 일을 수정·완료·재개·취소한 이력을 UI와 DB에서 확인했다. |
| `0RPWCNS6PCGQK` | 최신 server `fa46cd5a…`로 짧은 녹음 뒤 종료 | DB의 회의 상태 `ENDED`, 봉인 `COMPLETE`, `audioRetained=true`, PCM 1객체 213,120 bytes와 합본 FLAC의 S3 HEAD를 확인했다. 세션 저장 시각 차이는 8.304933초이고 UI 재조회는 `00:08`이었다. AI 세 영역은 성공했다. 이 녹음은 전사 0구간이므로 음성 인식 품질의 증거로 사용하지 않는다. |

첫 노트의 server 컨테이너는 재배포로 제거됐다. 그 노트의 server 로그는 당시 직접 관찰한 발췌이고 현재 재추출할 수 없다. DB·S3 HEAD·AI 로그는 2026-09-23 05:00–05:05에 재조회했다. 둘째 노트의 server 로그는 최신 컨테이너에서 재조회했다.

두 lab 실행 모두 **전사 스트림이 `COMPLETED`가 된 다음 회의 종료 요청이 처리됐다.** 따라서 이 실행은 ACTIVE 세션을 서버가 강제로 중단할 때의 `TRUNCATED` 봉인, 뒤늦은 오디오 정산, 워치독 경합을 증명하지 않는다. 둘째 노트의 저장 상태와 UI 재조회는 맞지만 종료 POST 응답 원문과 직후 GET 원문을 직접 보관하지 않아 두 응답의 필드별 동일성도 lab에서는 미확인이다.

## 로그에서 분리해 볼 현상

최신 server 컨테이너에서 04:57:26–04:57:32에 워크스페이스·프로젝트·노트 GET의 `WorkspaceNotFoundException 404`가 연속 발생했다. 같은 시간대 04:57:29에 refresh 쿠키가 없다는 `InvalidRefreshTokenException 401`이 기록됐고 web에는 `AuthRefreshError`와 JSON을 기대했으나 HTML을 받은 `SyntaxError`가 한 번씩 있었다. **인증 세션 문제와 관련됐다는 해석은 추정**이다. 요청자의 쿠키·응답 본문을 보관하지 않았으므로 원인을 확정할 수 없다. 성공한 회의 종료 흐름 이후에 발생했으며, 이를 단순히 회의 종료 코드의 결함이나 무해한 로그로 분류하지 않는다.

AI 로그의 `ValueError` 경고는 프로젝트 `CONCEPT_SUMMARY` 생성에서 빈 설명·요약 불가 사유 형식을 거부한 기록이다. 위 두 회의의 `RELATIONS`·`EVALUATION`·`SUMMARY` 성공과 다른 실행 경로다. `LiveRetryableError` 한 건도 별도로 격리된 기록이다. 로그에 `ERROR` 문자열이 몇 번 나오는지만 세면 `error_type=none` 같은 정상 필드까지 세므로 오류 판정에는 로그 수준·요청 경로·실행 ID를 함께 사용한다.

## 로컬 검사와 CI

server PR [#256](https://github.com/team-minswon/heymoa-server/pull/256)의 당시 HEAD `fa46cd5a…`에서 GitHub Actions `Build and format`과 JUnit 보고가 성공했다. 직전 HEAD `325c7190…`의 CI는 종료 응답·동시 종료·ACTIVE 종료·최초 시작 시각 IT 네 건이 실패했다. DB 마이크로초 정밀도와 응답 시각을 맞춘 후 `fa46cd5a…`의 CI가 통과했다. AI PR [#172](https://github.com/team-minswon/heymoa-ai/pull/172)는 PR 체크 목록이 비어 있다. 이전 `Image` 실행은 테스트 실패가 아니라 AWS OIDC 역할 위임 거절로 실패했다. IAM 역할의 신뢰 정책은 GitHub `dev` 브랜치 주체만 허용하고 실패한 실행은 feature 브랜치였으므로, 이 실패는 브랜치 조건으로 설명된다. web에는 GitHub Actions 워크플로가 없으므로 로컬 테스트 결과를 별도로 확인해야 한다.

로컬 Playwright 71건은 MSW 목 기반이며 lab의 실제 API·Soniox·pyannote·LLM을 검사하지 않는다. 기존 로컬 테스트 통과 보고를 모든 최신 HEAD와 배포 조합의 통과로 승격하지 않는다.

### 병합 전 추가 검토

`fa46cd5a…`의 Codex PR 리뷰에서 종료된 세션의 오디오가 `touchChunk` 15초 간격 동안 업체·S3로 흐를 수 있는 P1, READY 세션의 불필요한 분석 지연과 알림 읽음 operation의 잘못된 커서 문서 P2가 나왔다. AsyncAPI 개요의 구독 거절 설명 P2는 현재 파일에 이미 반영돼 있었다. P1은 프레임 전 ACTIVE 상태 조회, P2는 READY 제외와 DocsTest 수정을 적용했고 로컬 `spotlessCheck build`가 통과했다. **새 커밋 CI와 병합 후 배포 검증은 별도 확인 대상이다.** 알림 읽음 커서 오류는 이미 docs·web OpenAPI 사본에도 들어 있어 생성본부터 다시 미러링해야 한다.

오디오 검사는 조각 시각의 15초 UPDATE 간격과 분리해 프레임마다 DB를 읽는다. DB 조회 실패 시 그 프레임을 업체·S3로 보내지 않고 다음 프레임에서 다시 확인한다. 종료 후 음성 유출을 막기 위한 선택이지만, DB 장애 때 오디오 공백이 생길 수 있고 세션당 프레임 수만큼 읽기 부하가 늘어난다. 이 부하와 장애 시 공백은 lab에서 계측하지 못했으므로 운영 관측 대상이다. 종료 커밋과 이미 진행 중인 프레임 사이의 극히 짧은 경쟁도 분산 락 없이는 완전히 배제하지 못한다.

web `2e17a8b…`는 Node 25의 실험적 Web Storage를 끈 Vitest 1,672건, lint·typecheck, webpack 프로덕션 빌드가 통과했다. 기본 Turbopack 빌드는 이 실행 환경의 하위 프로세스 포트 바인딩 거부로 중단됐다. 첫 Playwright 실행은 설정의 `reuseExistingServer`가 다른 web worktree의 포트 3100 서버를 잡아 결과를 폐기했다. 현재 브랜치 전용 포트 3186에서 재실행한 71건은 모두 통과했다. 이 71건도 MSW 목 검증이다.

## 배포 전 남은 검사

1. 서버 ACTIVE 세션 강제 종료, stale 재시작, 워치독 각각에서 봉인·정지 이벤트·오디오 보존·화자 잡을 같은 노트 ID로 확인한다.
2. 서로 다른 멤버 두 계정으로 종료·재개·검토·분석 권한과 두 탭 실시간 이벤트·구독 거절을 확인한다.
3. 브라우저 네트워크에서 노트 상세 폭포수와 프로젝트별 목록 팬아웃·안전 폴링이 실제로 줄었는지 측정한다.
4. 전사 커서 경계·화자 벌크 실패 갈래, 알림 커서 빈칸·중복·역순을 검증한다.
5. W0 web 선배포 → server 롤링 → web·AI 후속 배포의 구·신 조합을 확인한다. web 배포 SHA와 AI OIDC 정책도 확인한다.
6. 04:57 UTC의 404·401·웹 인증 오류 묶음의 재현 조건을 조사한다.

이 공백 때문에 **대표 성공 동선은 확인했지만 변경 전체의 lab 검증 완료나 운영 배포 안전성을 확정하지 않는다.**

## env-001 종료 상태

2026-09-23 05:18 UTC 무렵 env-001의 web·AI·server·Valkey·PostgreSQL·Ministack 컨테이너 여섯 개를 중지했다. 재조회에서 실행 중인 env-001 컨테이너는 0개, env-002는 6개였다. env-001의 Docker 볼륨 4개는 보존했다. `./lab down 1`은 볼륨까지 삭제하므로 실행하지 않았다. 재사용할 때는 보존된 테스트 데이터와 쿠키 상태를 새 테스트와 섞지 않도록 확인한다.
