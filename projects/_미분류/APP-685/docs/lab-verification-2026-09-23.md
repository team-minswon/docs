# APP-685/686 lab 검증과 운영 배포 기록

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

server PR [#256](https://github.com/team-minswon/heymoa-server/pull/256)의 당시 HEAD `fa46cd5a…`에서 GitHub Actions `Build and format`과 JUnit 보고가 성공했다. 직전 HEAD `325c7190…`의 CI는 종료 응답·동시 종료·ACTIVE 종료·최초 시작 시각 IT 네 건이 실패했다. DB 마이크로초 정밀도와 응답 시각을 맞춘 후 `fa46cd5a…`의 CI가 통과했다. AI PR [#172](https://github.com/team-minswon/heymoa-ai/pull/172)에는 PR 체크가 없었다. feature 브랜치의 이전 `Image` 실행은 테스트 실패가 아니라 AWS OIDC 역할 위임 거절로 실패했다. IAM 역할의 신뢰 정책은 GitHub `dev` 브랜치 주체만 허용하고 실패한 실행은 feature 브랜치였다. #172 병합 뒤 [dev Image run 35826076287](https://github.com/team-minswon/heymoa-ai/actions/runs/35826076287)은 OIDC·ECR 업로드를 모두 통과했고, `152e807d…` 태그 이미지가 ECR에 있음을 확인했다. web에는 GitHub Actions 워크플로가 없으므로 로컬 테스트 결과를 별도로 확인해야 한다.

로컬 Playwright 71건은 MSW 목 기반이며 lab의 실제 API·Soniox·pyannote·LLM을 검사하지 않는다. 기존 로컬 테스트 통과 보고를 모든 최신 HEAD와 배포 조합의 통과로 승격하지 않는다.

### 병합 전 추가 검토

`fa46cd5a…`의 Codex PR 리뷰에서 종료된 세션의 오디오가 `touchChunk` 15초 간격 동안 업체·S3로 흐를 수 있는 P1, READY 세션의 불필요한 분석 지연과 알림 읽음 operation의 잘못된 커서 문서 P2가 나왔다. AsyncAPI 개요의 구독 거절 설명 P2는 현재 파일에 이미 반영돼 있었다. P1은 프레임 전 ACTIVE 상태 조회, P2는 READY 제외와 DocsTest 수정을 적용했다. `1a45110b…`의 로컬 `spotlessCheck build`·`clean openapi3` 및 PR CI가 통과했고, 해당 변경을 담은 PR #256은 `641a820a…`로 `dev`에 병합됐다. 병합 후 [CI run 35823949451](https://github.com/team-minswon/heymoa-server/actions/runs/35823949451)의 빌드·JUnit·ECR 이미지 업로드도 성공했다. 알림 읽음 커서 오류는 서버에서 재생성한 OpenAPI를 docs에 그대로 미러링한 PR #101로 고쳤고, web Orval 사본도 재생성했다.

오디오 검사는 조각 시각의 15초 UPDATE 간격과 분리해 프레임마다 DB를 읽는다. DB 조회 실패 시 그 프레임을 업체·S3로 보내지 않고 다음 프레임에서 다시 확인한다. 종료 후 음성 유출을 막기 위한 선택이지만, DB 장애 때 오디오 공백이 생길 수 있고 세션당 프레임 수만큼 읽기 부하가 늘어난다. 이 부하와 장애 시 공백은 lab에서 계측하지 못했으므로 운영 관측 대상이다. 종료 커밋과 이미 진행 중인 프레임 사이의 극히 짧은 경쟁도 분산 락 없이는 완전히 배제하지 못한다.

web 최종 feature 브랜치 `79500aaa…`는 Node 25의 실험적 Web Storage를 끈 Vitest 1,672건, lint·typecheck, webpack 프로덕션 빌드가 통과했다. 기본 Turbopack 빌드는 이 실행 환경의 하위 프로세스 포트 바인딩 거부로 중단됐다. 첫 Playwright 실행은 설정의 `reuseExistingServer`가 다른 web worktree의 포트 3100 서버를 잡아 결과를 폐기했다. 현재 브랜치 전용 포트 3186에서 재실행한 71건은 모두 통과했다. 이 71건도 MSW 목 검증이다.

web W0 `fd1749ac…`만 먼저 `dev`에 squash 병합한 `b640ed9c…`는 Vitest 1,656건·lint·typecheck·webpack 빌드와 전용 포트 3188의 Playwright 69건을 통과했다. 이 커밋을 `main`에도 fast-forward 했고 2026-09-23 05:47 UTC Vercel Production 배포가 성공했다. W0는 새 payload 네 필드를 optional로 파싱하는 호환 준비분이다.

server·AI 배포 뒤 web 전체 변경을 최신 `dev`에 squash 병합하면서 W0 이후의 목록 로딩 가드와 첫 채팅 응답 수정은 보존했다. 네 파일의 충돌을 해결한 실제 병합 트리에서 Vitest **1,677/1,677**, lint, typecheck, webpack 프로덕션 빌드, 전용 포트 3189의 Playwright **71/71**이 통과했다. Playwright의 첫 시작은 임시 설정이 기본 포트 3100을 그대로 받아 다른 개발 서버와 충돌했으므로 결과를 사용하지 않았고, 설정을 바로잡아 독립 포트에서 재실행했다. 해당 임시 설정은 커밋에서 제거했다. 병합 커밋 `85c234a6cbd9158ab905f6f129733cc19b314cf5`를 `dev`에 push하고 `main`을 같은 커밋으로 fast-forward 했다. 06:49:52 UTC GitHub의 이 커밋 [Vercel 상태](https://vercel.com/minswon/heymoa-web/H7G8WkfCbotDp8jWMmSt4NagHiRM)는 `Deployment has completed`/success였고 `https://heymoa.app/` GET은 HTTP 200이었다. 실제 화면의 배포 SHA를 별도 빌드 메타데이터로 읽지는 못했고, 로그인 이후 기능을 운영에서 재실행하지 않았다.

### server–AI pair와 추가 중복 수정

AI feature 브랜치 `98446ab1…`에서 Ruff·format·mypy 1,019파일·import-linter 11계약과 pytest 3,074 passed / 1 xfailed가 통과했다. 2026-09-23 06:17 UTC AI PR #172를 `152e807d…`로 `dev`에 병합했고 Image 워크플로가 시작됐다. 로컬 pair Compose는 server의 SQS 리스너가 새로 켜진 뒤 큐 없이 부팅에 실패했으므로, **pair 환경에만** `AWS_SQS_LISTENER_ENABLED=false`를 추가했다. 처음 사용한 `heymoa-ai:local` 이미지는 2026-09-14 생성본으로 현재 정책 형식보다 오래되어 기동에 실패했다. 현재 AI 소스로 이미지를 다시 빌드해 해결했다. 이 둘은 처음 27건이 모두 setup 오류가 난 원인이며, 제품 기능 실패로 분류하지 않는다.

현재 소스의 두 이미지를 맞댄 pair 27건은 첫 실행에서 **26 passed / 1 failed**였다. 같은 노트의 `EVALUATION`·`RELATIONS`·`SUMMARY` callback이 각 두 번 저장돼 “영역별 한 번” 검사에 걸렸다. 단일 재현은 1/1, 전체 재실행은 27/27 통과했다. server `RequestMeetingAnalysisHandler.request`에는 종료·봉인·화자·발화 완료 계기가 동시 도착하면 요청 행이 둘 생길 수 있다고 명시돼 있었다. 이 불규칙한 실패를 통과로 덮지 않고 server 후속 PR [#257](https://github.com/team-minswon/heymoa-server/pull/257)에서 자동 요청 저장 시 Note 행을 잠근 뒤 기존 요청을 재확인하도록 고쳤다. 동시 호출 IT와 로컬 `spotlessCheck build`가 통과했다. 수정된 server 이미지와 현재 AI 이미지의 pair 재검사는 **27/27 통과**했다. #257 PR CI의 빌드·JUnit은 성공했고 06:16 UTC `5d03122a…`로 `dev`에 병합했다. 병합 후 [dev CI run 35826004133](https://github.com/team-minswon/heymoa-server/actions/runs/35826004133)의 빌드·JUnit·ECR 이미지 업로드도 모두 성공했다. 06:29 UTC [배포 run 35826991454](https://github.com/team-minswon/heymoa-server/actions/runs/35826991454)를 시작했다.

### 운영 배포 관찰

2026-09-23 06:29 UTC에 server `dev`의 `5d03122a27352222e6d32a1ecb49bcd21fa45390`을 [Actions run 35826991454](https://github.com/team-minswon/heymoa-server/actions/runs/35826991454)로 ECS에 배포했고 워크플로가 성공했다. 서비스는 `heymoa-server:33` 단일 PRIMARY 배포 COMPLETED, 2/2 태스크 RUNNING이었다. ALB의 두 대상 `10.30.0.157`, `10.30.25.209`는 healthy였다. 태스크 정의 이미지 태그가 해당 SHA인지 확인했다. 두 신규 태스크의 CloudWatch 로그에서 서버 시작, SQS listener 시작, Flyway 마이그레이션 2건 성공을 확인했고 ERROR 수준 필터 결과는 빈 배열이었다. 이전 태스크 정의 `heymoa-server:32`의 이미지 태그 `921ded57…`를 롤백 기준으로 기록했다.

server 안정화 뒤 AI `dev`의 `152e807d501ebe2f7c8f239f4d72b87a32853abd`를 [Actions run 35827657148](https://github.com/team-minswon/heymoa-ai/actions/runs/35827657148)로 배포했고 워크플로가 성공했다. `Register prompts` 일회성 태스크도 `exit=0`이었다. ECS 서비스는 `heymoa-ai:17` 단일 PRIMARY 배포 COMPLETED, 2/2 태스크 RUNNING이었다. 태스크 정의 이미지 태그가 해당 SHA이고 `EXTERNAL_WRITES_ENABLED=true`인지 확인했다. 두 신규 태스크의 CloudWatch ERROR 수준 필터 결과는 빈 배열이었다. 이전 `heymoa-ai:16` 이미지 `a4430dfd…`를 롤백 기준으로 기록했다.

이 관찰은 배포·기동·헬스와 로그 수준 검사다. 운영에서 새 회의나 콜백의 기능을 실제로 실행한 증거는 아니다. Grafana MCP는 현재 Codex 도구에 연결되지 않아 CloudWatch 로그를 직접 조회했다.

## 남은 검증

1. 서버 ACTIVE 세션 강제 종료, stale 재시작, 워치독 각각에서 봉인·정지 이벤트·오디오 보존·화자 잡을 같은 노트 ID로 확인한다.
2. 서로 다른 멤버 두 계정으로 종료·재개·검토·분석 권한과 두 탭 실시간 이벤트·구독 거절을 확인한다.
3. 브라우저 네트워크에서 노트 상세 폭포수와 프로젝트별 목록 팬아웃·안전 폴링이 실제로 줄었는지 측정한다.
4. 전사 커서 경계·화자 벌크 실패 갈래, 알림 커서 빈칸·중복·역순을 검증한다.
5. W0 web 선배포 → server 롤링 → AI·web 후속 배포의 구·신 조합을 확인한다. 각 커밋의 배포 성공은 확인했으나 전체 롤링 조합의 기능 검사는 수행하지 못했다. web 응답 자체에 포함된 SHA도 별도 확인하지 못했다.
6. 04:57 UTC의 404·401·웹 인증 오류 묶음의 재현 조건을 조사한다.

이 공백 때문에 **대표 성공 동선과 운영 배포의 기동 상태는 확인했지만 변경 전체의 lab 기능 검증 완료를 확정하지 않는다.**

## env-001 종료 상태

2026-09-23 05:18 UTC 무렵 env-001의 web·AI·server·Valkey·PostgreSQL·Ministack 컨테이너 여섯 개를 중지했다. 재조회에서 실행 중인 env-001 컨테이너는 0개, env-002는 6개였다. env-001의 Docker 볼륨 4개는 보존했다. `./lab down 1`은 볼륨까지 삭제하므로 실행하지 않았다. 재사용할 때는 보존된 테스트 데이터와 쿠키 상태를 새 테스트와 섞지 않도록 확인한다.
