# ai 가 프로젝트 분석을 큐에서 꺼내 처리하고 분석 자리 풀을 나눈다

> ai 는 프로젝트 요약 요청을 전용 큐에서 자리가 날 때 꺼내고, 회의 분석과 자리를 나눠 쓰지 않는다. HTTP 접수는 없앤다.

- 이슈: [APP-786](https://linear.app/minswon/issue/APP-786) (하위 [APP-788](https://linear.app/minswon/issue/APP-788) 소비자 · [APP-789](https://linear.app/minswon/issue/APP-789) 풀 분리 · [APP-790](https://linear.app/minswon/issue/APP-790) HTTP 제거와 pair)
- 프로젝트: [PRO-53 프로젝트 분석 SQS 전환](../../prd.md)
- 영향받는 서비스: heymoa-ai (server 쪽은 [APP-787](../APP-787/spec.md))
- 계약 변경: 있음 — `openapi3-ai.yml` 에서 `POST /internal/v1/project-analyses` 와 접수 응답 스키마 제거. 큐 메시지는 `contracts/server-ai.md` §7
- 구현: heymoa-ai PR #201

## 문제

| 무엇 | 사실(코드 확인) | 깨지는 것 |
|---|---|---|
| 자리 공유 | 회의 큐 소비자와 HTTP 프로젝트 분석이 `LimitedSingleFlight` 하나를 나눠 쓴다. 회의 소비자는 큐 몫(전체−1)까지만 받아 프로젝트 몫 한 자리를 남긴다(APP-756) | 프로젝트도 큐가 되면 한 풀에서 큐 둘이 경쟁하고, 큐 몫 규칙은 한쪽만 지킨다 |
| 작업 길이 | 회의 분석은 영역 여럿을 오래 돌고 프로젝트 요약은 생성 한 번이다 | 한 풀이면 긴 회의 분석이 짧은 요약을 막는다 |
| 접수 유실 | HTTP 접수는 자리가 차면 `ACCEPTED` 로 버리고 배포 중 끊기면 재전달이 없다 | 요약이 멈춘다 |

## 설계

- **전용 소비자.** `AnalysisQueueConsumer` 의 회의 전용 하드코딩(이벤트 이름, 로그 문구)을 인자(`event_type`, `label`)로 일반화하고 프로젝트용 인스턴스를 추가한다(`PROJECT_CONSUMER_ENABLED`, `PROJECT_QUEUE_NAME`). 회의 소비자 로그는 그대로다.
- **처리기.** `QueuedProjectAnalysis` 가 payload 를 검증하고 `HttpProjectAnalysisRequests` 로 본문을 되묻는다. 404 중 `PROJECT_ANALYSIS_REQUEST_NOT_FOUND` 만 메시지를 지우고 그 밖의 404 는 남긴다(롤링 배포 중 경로 없음). 모양이 틀린 메시지는 `ValueError` 라 남아 DLQ 로 간다.
- **`ProjectExecution.execute_queued`.** 새 요청은 생성 → callback → 삭제, `TERMINAL` 은 callback 만 다시 보내고 삭제, 다른 태스크가 임대를 쥔 `RUNNING` 은 남긴다. 임대가 지난 `RUNNING` 은 **한 번 처음부터 다시** 돌린다(`restarted` 열, 마이그레이션 `0023`). 두 번째로 끊기면 `EXECUTION_INTERRUPTED` 로 종결해 callback 을 보낸다 — 프로세스를 죽이는 요청이 DLQ(20회)까지 태스크를 계속 죽이지 않게 하려는 상한이다. 프로젝트는 부분 결과가 없어 다시 돌려도 안전하다. SIGTERM 취소는 임대를 놓고 접수로 되돌린다(재시작 횟수는 쓰지 않는다).
- **자리 풀 분리.** `build_analysis_running` 이 `AnalysisSlots(meeting, project)` 를 돌려준다. 총 자리는 `analysis_share // 2` 이고 회의는 총−1, 프로젝트는 1 이다(총이 1 이면 각각 1). 연결 예산 합은 그대로다. 용량 지표에 `pool` 라벨이 붙는다.
- **큐 몫(전체−1) 장치 제거.** 풀을 소비자 하나가 쓰게 되어 마지막 자리를 남길 이유가 없다. 남겨 두면 자리 N 개 중 N−1 개만 쓰는 낭비다. `queue_turn` 은 「빈 자리를 기다리되 쥐지 않기」만 남는다.
- **HTTP 접수 제거.** 라우트, 프로젝트 전용 의존(`ProjectAnalysisDep`, `BackgroundRunsDep`), `ProjectAnalysisResponse`, `ProjectExecution.accept/execute` 를 지운다. 되묻기 응답 파싱은 회의처럼 `parse` 를 주입한다.

## 풀 분리 판정

| 근거 | 한 풀 유지 | 풀 분리(채택) |
|---|---|---|
| 큐 둘이 한 풀 | 큐 몫 규칙이 한쪽만 보호하고, 회의가 몰리면 프로젝트 큐가 받은 뒤 `no_seat` 되돌림을 반복 | 서로 자리를 빼앗지 못한다 |
| DB 연결 예산 | 합이 같다 | 합이 같다(현재 정책 analysis_share 6 → 총 3 → 회의 2 + 프로젝트 1) |
| 작업 성격 | 긴 회의 분석이 짧은 요약을 막는다 | 막히지 않는다 |
| 코드 | 소비자가 이벤트 이름을 하드코딩 | 인자화하면 인스턴스 하나 추가 |

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 한 풀을 두 큐가 나눠 쓰고 큐 몫을 큐 수로 나눈다 | 큐가 늘 때마다 몫 규칙을 고쳐야 한다 |
| 프로젝트 큐를 자리 없이 즉시 처리한다 | 요약도 LLM 호출이라 연결·CPU 예산 밖으로 샌다 |

## 범위 밖

- 자리 수·오토스케일 조정
- 프로젝트 요약 생성 품질(가짜 모델 출력에서 개념 요약 생성 WARNING 이 나는 관찰은 원인 미확인)

## 실패와 되돌리기

- 감지: 로그 「프로젝트 분석 실행 시작 … queued_ms」, 「끊긴 프로젝트 분석을 처음부터 다시 돌립니다」(WARN, 배포 때만), 큐·DLQ 깊이, 소비자 수신 실패 5분 ERROR.
- 되돌리기: `PROJECT_CONSUMER_ENABLED=false` 로 두면 큐만 쌓인다. HTTP 접수는 지웠으므로 server(APP-787)와 함께 되돌려야 한다. 마이그레이션 `0023` 은 열 하나 추가라 그대로 둬도 된다.

## 열린 질문

- 없음.

## 성공 기준

- [x] 검사 넷 통과, 단위·통합 시험 통과, 계약 시험 통과(docs 미러 반영 뒤)
- [x] `pytest -m "pair and not eval"` 34건 통과 — 프로젝트 개념 요약이 큐를 거쳐 callback 까지 오는 시험 2건 추가
- [x] 회의 소비자 동작·로그 키 변화 없음
- [x] lab 시험: 기본·밀림·재시작(SIGKILL) 통과, 풀 분리 부하(회의 5건 이상 동시 종료)는 업체 비용 때문에 못 쟀다
- [x] 운영 배포(2026-10-01 ai `ae5986e3`, task def 35 → 36, 마이그레이션 0023 적용) 뒤 ECS 2/2·ERROR 0·DLQ 0, 프로젝트 큐 빈 수신 27건/5분(소비 중)
- [x] 운영 실제 동선(2026-10-01 14:37 KST, 검증 워크스페이스 테스트 프로젝트): 녹음 → 회의 종료 → 검토 확정 → 프로젝트 지식 변경 → 큐 발행 → ai 실행(`queued_ms=584`, 생성 9.2초) → callback success, 큐·DLQ 0

## 구현 기록

- ai PR #201 → dev `ae5986e3`. 코드와 같이 pair 시험 환경(`infra/sqs-init-pair.sh`, `compose.pair.yml`)에 프로젝트 큐와 DLQ(가시성 120초, maxReceiveCount 20)를 더했다.
- 계약 시험 2건은 docs 사본에서 `POST /internal/v1/project-analyses` 와 접수 응답 스키마를 걷은 뒤 통과했다.
### lab 시험 결과 (2026-10-01, env-001, server `0b60b9c0` · ai `ae5986e3`)

- 기본: 설명 수정 2초 뒤 요청 행과 아웃박스 PUBLISHED, `queued_ms=2291`, 결과 callback 1135자, 요약 SUCCEEDED, 큐·DLQ 0, 설명 문구는 로그에 0회.
- 밀림: 같은 초에 5번 수정해도 요청 행은 2개(판이 같으면 요청하지 않음). 옛 요청은 되묻기 404 로 LLM 없이 지워졌고 최신 요청만 완료.
- 재시작: SIGKILL 뒤 메시지가 다시 나타나도 임대(150초)가 남아 있어 두 번 건드리지 않았고, 임대 만료 뒤 `끊긴 프로젝트 분석을 처음부터 다시 돌립니다` 와 함께 새 태스크가 완료(`restarted=t`). 완전 복구까지 약 4분(가시성 120초 × 2)이다. SIGTERM 은 실행이 끝나길 기다리고 상한(90초)에서 종결해 callback 한다.
- 미시험: 회의 분석이 풀을 가득 채운 상태에서의 프로젝트 요약(분리 효과). 풀은 코드·단위 시험으로만 확인했다.

### 설명 주석 정정(APP-795)과 자리 분배의 그 뒤

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

- 풀 분리(APP-789) 때 고치지 못한 설명 주석은 APP-795(heymoa-ai#204 `173b296f`, 2026-10-01)가 정정했다. `DatabasePolicy.analysis_share` 설명과 `heymoa.yml`·`pair.yml` 주석이 「회의·프로젝트 분석이 함께 쓰는 연결 수」로 남아 자리 수를 잘못 계산하기 쉬웠다. 연결 풀은 하나이고 연결 몫만 합산하며 자리는 둘로 나뉜다는 구조(당시 `analysis_share` 6 → 총 3자리, 회의 2·프로젝트 1)로 고쳤다. 동작 변경은 없고 주석만 바꿨다.
- 자리 분배는 그 뒤 두 번 바뀌었다. 위 설계의 「회의는 총−1, 프로젝트는 1」과 `analysis_share` 6은 구현 당시 값이다. [APP-813](../APP-813/spec.md)(2026-10-01)이 프로젝트 `max(1, 총//2)`·회의 나머지(2:2, `analysis_share` 8)로 바꿨고, APP-845(2026-10-03, heymoa-ai#238)가 자리 풀과 `analysis_share`를 없애 분석 동시 수를 큐별 일꾼 수(`ANALYSIS_WORKERS`, 기본 2)로 정했다.
