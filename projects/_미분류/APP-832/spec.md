# 밀린 프로젝트 분석 요청의 404 구분

> 더 새 요청에 밀린 프로젝트 분석 요청의 404가 요청 없음·프로젝트 삭제와 로그에서 구분된다. 응답 상태와 오류 코드는 그대로다.

- 이슈: [APP-832](https://linear.app/minswon/issue/APP-832)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음 (`contracts/specs/openapi3-server.yml`에 내부 경로는 같은 응답 코드로 이미 문서화돼 있고 바뀌지 않는다)
- 근거 계약·ADR: 없음
- 읽은 문서: docs `origin/main @ 147227e` · server `dev @ a36b0b2c` · ai `dev @ 0bc75429`
- 구현: heymoa-server PR #329 (`dev` 병합 후 `70d24678`)

## 문제

heymoa-ai는 큐에서 받은 프로젝트 분석 요청의 본문을 `GET /internal/v1/project-analyses/{requestId}`로 server에 되묻는다. server(`GetProjectAnalysisRequestBodyService`)는 두 경우에 같은 `ProjectAnalysisRequestNotFoundException`을 던진다.

- 요청 행이 없다(프로젝트를 지워 CASCADE로 사라진 경우 포함).
- 같은 프로젝트·같은 목적에 더 새 요청이 있다(밀림).

두 번째는 [APP-787](https://linear.app/minswon/issue/APP-787)이 의도한 설계다. 옛 요청을 돌리면 LLM만 한 번 더 돌고 결과는 버려지므로 ai가 이 404에서 메시지를 지운다. ai는 오류 코드 `PROJECT_ANALYSIS_REQUEST_NOT_FOUND`로 "없어졌으니 지운다"를 판단한다(`project_requests.py`의 `REQUEST_GONE`). 그 밖의 404는 롤링 배포 중 옛 server가 경로를 몰라 준 것으로 보고 다시 받는다.

문제는 로그다. 두 경우가 같은 예외 이름과 같은 문장("보관한 프로젝트 분석 요청을 찾을 수 없습니다.")으로 남는다. 로그 한 줄(`GlobalExceptionHandler`)은 예외 클래스명과 `e.message`로 조립된다. 2026-10-02 08:47 KST 버스트에서 이 INFO가 15분 동안 157건 나왔다(ai의 "밀려 지웁니다" INFO도 157건). 로그만 읽으면 요청이 사라진 것처럼 읽힌다.

## 설계

- 밀림 전용 예외 `ProjectAnalysisRequestSupersededException`을 만든다. `BaseException`을 잇고 메시지는 "더 새 요청에 밀려 처리하지 않습니다"의 뜻으로 쓴다. `GetProjectAnalysisRequestBodyService`의 두 `throw` 중 최신 요청 판정 쪽만 이 예외를 던진다.
- `GlobalExceptionHandler`의 매핑은 새 예외를 기존 `ProjectAnalysisRequestNotFoundException`과 **같은** `AppErrorType.PROJECT_ANALYSIS_REQUEST_NOT_FOUND`로 보낸다. 응답 본문 메시지는 `AppErrorType`에서 오므로 응답은 한 글자도 바뀌지 않고, 로그 줄의 예외 이름과 `e.message`만 달라진다.
- 로그 수준은 지금 경로(`logsStackTrace=false`, 4xx → INFO)를 그대로 쓴다. 예외 이름과 메시지가 구분되므로 수준은 바꾸지 않는다. 157건 INFO가 소음으로 남는지는 구분된 뒤에 다시 본다.
- 매핑 누락은 `BaseExceptionMappingTest`가 소스를 훑어 잡는다. 새 예외가 `GlobalExceptionHandler`의 `when`에 없으면 이 시험이 빨개지고, 응답이 500·ERROR가 되는 것은 `GlobalExceptionHandlerLevelTest`가 잡는다. 둘 다 구현 전에 빨간 것을 확인했다.
- 응답이 같다는 것은 실제 DB 시험(`InternalProjectAnalysisControllerApiTest`)이 밀린 요청도 같은 404·같은 오류 코드로 지키는 것으로 고정한다. `./gradlew clean openapi3` 산출물의 해당 경로 블록이 docs 사본과 같고 경로 수도 같다.

ai는 바꾸지 않는다. 오류 코드와 상태가 같아서 배포 순서 제약도 없다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 밀림에 새 오류 코드(`…_SUPERSEDED`)를 준다 | ai가 코드로 삭제를 판단하므로 ai를 먼저 배포해야 한다. 안 그러면 새 코드를 "다른 404"로 보고 재수신해 DLQ로 간다. 얻는 것은 로그 구분뿐이라 비용이 맞지 않는다 |
| 밀림을 409·410으로 바꾼다 | 같은 이유로 ai 변경과 배포 순서가 생긴다. 계약도 바뀐다 |
| 예외는 그대로 두고 메시지만 두 개로 나눈다 | 예외 하나에 메시지를 바꿔 끼우면 시험과 로그 검색(예외 이름)에서 구분이 안 된다. 예외 이름이 구분의 단위여야 한다 |
| 밀림 로그를 DEBUG로 낮춘다 | 구분이 먼저다. 낮추면 운영에서 밀림이 얼마나 나는지 볼 수 없다. 구분한 뒤 필요하면 후속으로 낮춘다 |

## 범위 밖

- heymoa-ai 변경, 오류 코드·HTTP 상태 변경.
- 밀림 판정 기준(`created_at` 순) 변경. 코드의 `ponytail` 주석이 시계 어긋남 한계를 이미 적고 있다.
- 요약 접수 경합의 로그 수준: [APP-831](https://linear.app/minswon/issue/APP-831)이 다룬다. 두 이슈는 서로 독립이다.

## 실패와 되돌리기

- 매핑이 빠지면 새 예외가 `INTERNAL_SERVER_ERROR`(500·ERROR)로 떨어져 ai가 404를 못 받는다. `BaseExceptionMappingTest`와 컨트롤러 API 시험이 이 응답을 고정해 배포 전에 잡는다. 배포 뒤에는 ai의 "밀려 지웁니다" INFO가 server 404 건수와 같은지, ai 쪽에 "요청 없음이 아닌 404" WARN이 없는지로 본다.
- 되돌리기: 코드 변경만 있다. 직전 이미지 태그로 되돌리면 끝나고 데이터·계약 변경이 없다. 못 되돌리는 지점은 없다.

## 열린 질문

없음.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

- 운영: server `heymoa-server:69`(이미지 `70d24678`)로 배포했다. APP-831 과 같은 배포이고 2/2 롤아웃을 마쳤다.
- 검증: `./gradlew spotlessCheck build` 2,552건 실패 0. `clean openapi3` 산출물은 경로 78개이고 해당 경로 블록이 docs 사본과 같다. lab 연속 완료 시험에서 server 로그 `ProjectAnalysisRequestSupersededException 404 GET /internal/v1/project-analyses/…: 더 새 요청에 밀려 처리하지 않습니다.` 가 64건으로 ai 의 「밀려 지웁니다」 64건과 같았다. ai 의 「요청 없음이 아닌 404」 재수신 WARN 과 옛 이름(`ProjectAnalysisRequestNotFoundException`) 로그는 0건이었다.
- 설계와 달라진 것은 없다. ai 는 바꾸지 않았고 배포 순서 제약도 없었다.
- 미확인: 운영에서 새 로그를 직접 보지 못했다(밀림은 연속 변경이 있을 때만 나온다). 이 예외 이름으로 건 Loki 검색·알람이 있으면 같이 고쳐야 하는데 그런 규칙은 확인하지 못했다.
- 후속: 밀림 로그 수준은 INFO 그대로다. 소음이 거슬리면 구분된 지금 이름으로 DEBUG 로 낮춘다(이슈 없음).
- plan 은 server 저장소 `docs/issues/APP-832-superseded-analysis-log/plan.md`(브랜치 `refactor/app-832/superseded-analysis-log`). 우선순위는 Low 였다(사용자 영향 없이 로그 가독성만 걸린다). 관련: APP-662(예외 핸들러의 ERROR·WARN 소음 정비).
