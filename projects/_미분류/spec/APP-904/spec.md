# 정밀 판정 버림 사유 기록

> AI가 정밀 판정으로 제외한 후보의 사유를 서버가 원래 이름으로 기록한다.

- 갱신: 2026-10-07
- 이슈: [APP-904](https://linear.app/minswon/issue/APP-904)
- 프로젝트: 없음. 운영 경고를 고치는 독립 이슈다.
- 영향받는 서비스: heymoa-server
- 계약 변경: `contracts/specs/openapi3-server.yml`의 버림 사유 목록
- 근거 계약·ADR: `contracts/README.md`
- 읽은 문서: docs `origin/main @ 83a7326`

## 문제

AI의 `apply_judgements`는 정밀 판정 결과가 DROP이면 `DropReason.SCREENED_PRECISION`을 만들고 `build_apply_request`가 그 문자열을 전송한다. 서버의 `TranscriptAnalysisDropReason`에는 이 값이 없다. 요청 DTO가 모르는 값을 UNKNOWN으로 변환하므로 요청은 성공하지만 원래 사유가 사라지고 경고가 발생한다. 해당 운영 실행의 AI 로그에서도 정밀 판정 제외와 정상 처리 완료를 확인했다.

## 설계

서버 enum이 AI의 정밀 판정 사유를 인식하도록 확장한다. 기존 요청 DTO의 모르는 사유 fallback과 UNKNOWN 경고는 유지한다. HTTP 요청 테스트에서 문자열이 command까지 원래 사유로 전달되는지 확인하고, 기존 통합 테스트에 정밀 판정 사유를 포함해 저장 결과를 확인한다. 노출 enum 계약 검사와 OpenAPI fixture도 함께 갱신하고 생성 계약을 docs에 반영한다. 이번 변경은 내부 API만 영향을 주므로 public web 계약이 변하지 않는지도 비교한다.

## 검토한 다른 안

경고 수준만 낮추면 원래 사유가 계속 소실된다. 모든 사유를 자유 문자열로 바꾸는 안은 이번 누락 수정에 비해 DTO와 저장 계약 변경 범위가 크다. 기존 enum에 이미 AI가 확정한 사유를 추가하는 안을 선택한다.

## 범위 밖

AI 판정 기준, 이미 UNKNOWN으로 저장된 행의 복구, 새 API와 DB 마이그레이션은 다루지 않는다. 과거 행에는 원문 사유가 없어 일괄 복원하지 않는다.

## 실패와 되돌리기

요청 역직렬화·저장 통합 테스트와 전체 build로 실패를 감지한다. 배포 워크플로의 ECS rollout 완료 및 실제 이미지 SHA를 확인한다. 배포 실패 시 직전 이미지 SHA로 같은 워크플로를 실행한다. 추가 사유는 기존 TEXT 배열에 저장하므로 스키마 변경이 없고, 구버전은 새 요청 사유를 기존 UNKNOWN fallback으로 받을 수 있다. 이미 저장된 기록은 롤백 후에도 남는다. 사용자는 해당 enum 수정, 병합, 운영 배포까지 요청했다.

## 열린 질문

없습니다.

## 성공 기준

- 정밀 판정 사유를 포함한 apply 요청이 200이고 command와 저장 행에서 원래 사유를 유지한다.
- 모르는 사유 요청은 기존 UNKNOWN fallback으로 처리한다.
- 전체 검증과 코드 리뷰 후 PR을 병합한다.
- 운영 ECS가 병합 SHA 이미지로 안정화된다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

- 증상의 근거: CloudWatch 에서 run `0RTV7QE63QBPK` 의 `screened_precision=1` 과 정상 `PROCESSED` 를 확인했다.
- 구현: heymoa-server PR #348, dev `6bb2958a`(2026-10-05). `TranscriptAnalysisDropReason` 에 `SCREENED_PRECISION` 을 더하고 기존 UNKNOWN fallback 은 유지했다. plan 은 server 저장소 `docs/issues/APP-904-screened-precision/plan.md`. 생성 계약(`contracts/specs/openapi3-server.yml`)은 83개 경로 그대로이고 `DropReason` 만 바뀌었다. public 계약이 해당 스키마를 참조하지 않아 web 변경은 없다.
- 검증: 수정 전에는 HTTP 요청 회귀 시험이 실패하는 것을 확인했고, 수정 후 `./gradlew clean spotlessCheck build openapi3` 에서 테스트 2,746개가 실패 없이 통과했다. 코드 리뷰에서 기능상 결함은 찾지 못했다.
- 운영: `heymoa-server:78` 로 배포했다(Deploy run 37322971291 성공). 운영 SHA 에서 배포 SHA 까지 APP-904 하나만 들어갔다. ECS COMPLETED, 새 이미지 태스크 2개 RUNNING·HEALTHY, ALB 대상 둘 healthy, 새 태스크 로그에 ERROR 없음.
- 미확인: 배포 뒤 실제 새 `SCREENED_PRECISION` 입력이 들어온 것까지는 확인하지 않았다(요청 처리·저장은 로컬 회귀 시험으로 검증했다). 과거 UNKNOWN 행은 원문 사유가 없어 복구하지 않았다.
- 우선순위는 Medium 이었다(처리 실패 없이 사유 기록과 경고에만 영향을 준다). 관련: APP-768(새 버림 사유를 server 가 400 으로 거절하던 건), APP-773(실시간 명제 분류의 추출·정밀 판정 2단계화).
