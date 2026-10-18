# 회의 분석을 큐에서 자리가 날 때만 꺼내 처리

> 분석 자리가 차도 요청이 조용히 머무르지 않는다. ai 는 자리가 날 때만 큐에서 꺼내고, 도중에 죽으면 메시지가 다시 나타나 다른 태스크가 받는다.

- 이슈: [APP-751](https://linear.app/minswon/issue/APP-751)
- 프로젝트: [PRO-51 실시간 전사 끊김 복구](../../prd.md)
- 영향받는 서비스: heymoa-ai (server 쪽 발행·되묻기는 APP-752)
- 계약 변경: 있음 — SQS 큐 하나, 메시지 봉투, server 내부 GET 하나. 모양은 아래 「계약」이 정본이고 server 가 APP-752 에서 만든다
- 근거: [slo.md](../../docs/slo.md) 회의 분석 A1·A2, 대기 p95 ≤ 5분(임시). 순서 ⑤ — APP-711 이 세운 ai 소비자 위
- 구현: heymoa-ai PR #191 (머지 `08dd31c5`) · #192 (`c2ef9a4a`) · #193 (`eb91800f`, 옛 HTTP 접수 제거)

## 문제

| 무엇 | 사실(코드 확인) | 깨는 기준 |
|---|---|---|
| 자리 부족 | `LimitedSingleFlight.claim` 이 자리가 없으면 곧바로 `False`. run 은 `ACCEPTED` 로 남고 결과를 안 보낸다. server 는 다시 안 보내 7분 뒤 「분석 실패」 | A1 |
| ai 배포 | `BackgroundTasks` 안의 실행이 죽으면 run 이 `RUNNING` 으로 남고, 같은 요청이 다시 와야 `EXECUTION_INTERRUPTED` 로 닫힌다. 다시 오지 않는다 | A1 |
| 계측 | 「회의 분석 실행 시작」 줄이 `run_id` 만 싣는다 | SLI ① 을 못 잰다 |

30일 Loki: 실행 시작 78 · 자리 부족 9, 9건 모두 실행 안 됨(09-28 12노트 시험).

## 계약

| 무엇 | 값 |
|---|---|
| 큐 | `heymoa-meeting-analysis`, DLQ `heymoa-meeting-analysis-dlq`, maxReceiveCount 5, 기본 가시성 120초, long poll 20초 |
| 메시지 본문 | server 아웃박스 봉투 `{eventId, eventType: "MEETING_ANALYSIS_REQUESTED", aggregateId: <requestId>, payload: {requestId, noteId, requestedAt}}`. `requestedAt` 은 시간대 있는 ISO-8601. **전사는 싣지 않는다** |
| 본문 되묻기 | `GET {server}/internal/v1/meeting-analyses/{requestId}`, 헤더 `X-Internal-Token`. 200 이면 지금 `POST /internal/v1/meeting-analyses` 로 보내던 본문 그대로. 404 면 요청이나 노트가 사라진 것 |
| 결과 | 지금 그대로 HTTP callback |
| ai 설정 | `ANALYSIS_CONSUMER_ENABLED`(기본 false, 운영 태스크 정의에서 true) · `ANALYSIS_QUEUE_NAME`(기본 `heymoa-meeting-analysis`) |

## 설계

```mermaid
sequenceDiagram
    participant Q as 분석 큐
    participant A as ai 소비자
    participant S as server
    A->>A: 자리 잡기(없으면 기다림)
    A->>Q: ReceiveMessage(1개, 20초)
    Note over A,Q: 빈 응답이면 자리 반환
    A->>S: GET /internal/v1/meeting-analyses/{requestId}
    loop 30초마다
        A->>Q: 가시성 120초
    end
    A->>S: 결과 callback
    A->>Q: callback 성공 뒤에만 DeleteMessage
```

- **자리를 먼저 잡고 받는다.** 회의·프로젝트 분석이 나눠 쓰는 같은 `LimitedSingleFlight` 에서 기다려 잡는다(`reserve`). 받은 메시지는 그 자리 안에서 잠금만 잡아 자리를 두 번 세지 않는다. 받는 루프는 하나라 long poll 동안 쥐는 자리는 하나다.
- **지우는 때는 결과를 보낸 뒤뿐.** callback 실패·잠금에 막힘·예외는 남긴다 → 다시 나타남 → 5회 뒤 DLQ.

| 받은 요청의 상태 | 동작 |
|---|---|
| 새 요청 | 생성 → callback → 삭제 |
| 같은 요청을 다른 쪽이 도는 중 | 잠금에 막혀 남김(INFO) |
| `TERMINAL` | 보관 결과를 다시 보내고 삭제 |
| 끊긴 `RUNNING` | 부분 결과를 버리고 처음부터 한 번 다시(`meeting_analysis_runs.restarted`). 두 번째로 끊기면 지금처럼 `EXECUTION_INTERRUPTED` 로 종결·전달 |
| 우리 종료(SIGTERM)로 취소됨 | run 을 새 접수로 되돌리고(`restarted` 그대로) 가시성 0 으로 곧바로 다시 받게 한다. 재시작 한 번은 크래시 몫이라 쓰지 않는다 — 배포가 연달아 와도 실패로 굳지 않는다. 둘 다 3초 상한, 실패하면 WARN 후 위 「끊긴 `RUNNING`」으로 물러선다 |
| server 404 + `error.code == MEETING_ANALYSIS_REQUEST_NOT_FOUND` · 지운 노트 | INFO 후 삭제 |
| 그 밖의 404(다른 코드·HTML·빈 본문 — 롤링 배포 중 경로 없는 옛 server) | status·code 만 WARN, 남김 → 가시성 120초 × 5회 ≈ 10분 안에 다시 받는다 |
| 봉투·payload 모양이 틀림 | 남김 → DLQ |

- **HTTP 접수는 롤아웃 동안 남긴다.** ai 가 먼저 나가 둘 다 받고, APP-752 로 server 가 큐로 옮겨 간 뒤 지운다. HTTP 경로의 끊긴 `RUNNING` 은 지금처럼 중단 종결이다.
- 본문(전사)은 큐·DLQ·로그에 없다. 소비자는 `error_type` 만 남긴다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 자리 수만큼 받는 루프를 둔다 | 한가할 때 루프들이 long poll 로 자리를 다 쥐어 HTTP 프로젝트 분석이 늘 「자리 부족」이 된다 |
| 받은 뒤 자리를 본다 | 자리가 없으면 도로 놓아야 하고, 그동안 다른 태스크가 못 받는다 |
| 메시지에 본문을 싣는다 | A2. 전사가 큐·DLQ 에 남는다. SQS 256KB 한도도 있다 |
| `ApproximateReceiveCount` 로 재시작 한 번을 센다 | 잠금에 막힌 수신도 센다. run 행의 열이 정확하다 |

## 범위 밖

- 결과를 큐로 돌려보내기
- 프로젝트 분석의 큐 이전(같은 자리를 쓰지만 HTTP 로 남는다)
- 자리 수·오토스케일 조정

## 실패와 되돌리기

- 감지: 아래 신호. 큐가 없거나 권한이 없으면 「큐 수신에 실패했습니다: queue=heymoa-meeting-analysis」 WARN 한 번, 회복하면 WARN 한 번.
- 되돌리기: `ANALYSIS_CONSUMER_ENABLED=false` 로 다시 배포하면 HTTP 접수만 남는다(server 가 큐로 옮겨 가기 전까지). 마이그레이션 0019 는 열 하나 추가라 그대로 둬도 된다.

## 신호

| 신호 | 어디 | 판정 |
|---|---|---|
| `queued_ms` | ai 「회의 분석 실행 시작: run_id=… queued_ms=…」. HTTP 경로는 `-` | SLI ① p95 ≤ 5분(임시) |
| 결과 전달 | ai 「회의 분석 결과 전달 완료」 | 받은 요청마다 한 줄 |
| 재시작 | ai 「끊긴 회의 분석을 처음부터 다시 돌립니다」(WARN) · 「회의 분석 중단 종결」(WARN) | 배포 때만 |
| 잠금에 막힘 | ai 「다른 쪽이 처리 중이라 남깁니다」(INFO) | 중복 수신 |
| 되묻기 404 | ai 「server 에 없는 회의 분석 요청이라 지웁니다」(INFO) | 삭제된 노트 |
| 처리 실패 | ai 「큐 메시지 처리에 실패해 남깁니다」(WARN) | 0 에 가깝게 |
| 가시성 연장 실패 | ai 「큐 메시지 가시성을 못 늘렸습니다」(WARN) | 0 |
| 쌓인 요청 | SQS `ApproximateNumberOfMessagesVisible` | 자리보다 몰리면 오르고 곧 내려온다 |
| 가장 오래 기다린 요청 | SQS `ApproximateAgeOfOldestMessage` | 5분(임시) 아래 |
| DLQ 깊이 | `heymoa-meeting-analysis-dlq` `ApproximateNumberOfMessagesVisible` | 0. 1 이상이면 조사 |

## 시험 계획

| 단 | 무엇 |
|---|---|
| 단위 | 자리를 잡은 뒤에만 받는다(한 개·20초) · 자리가 없으면 안 받는다 · 빈 응답이면 자리 반환 · 참일 때만 삭제(거짓·예외는 남김) · 30초마다 120초 연장, 연장 실패해도 처리 계속 · 도중 취소면 안 지우고 자리 반환 · 되묻기 404 · 지운 노트 · 모양 틀린 payload · 되물은 본문의 요청 ID 불일치 · 본문을 HTTP 와 같은 스키마·출처 검사로 읽기 · `restart` 한 번만. 가짜 long poll 은 정말 기다리고, 시계·sleep 은 주입 |
| 통합(DB) | 새 요청 생성·전달·`queued_ms` · 잠금에 막힘 · `TERMINAL` 재전달 · 끊긴 `RUNNING` 처음부터 · 두 번째 끊김은 중단 종결 · callback 실패는 예외 · HTTP 경로의 끊긴 실행은 지금처럼 중단 종결 |
| lab | 자리를 2로 줄이고 노트 8개를 동시에 종료 → 8개 모두 결과(기준 코드에서 일부 `ACCEPTED` 로 남는 것을 먼저 재현). ministack SQS |
| 배포 중 | 동시 12노트 판을 걸고 ai `force-new-deployment` → 도는 요청이 다른 태스크에서 다시 돌아 결과가 난다(「처음부터 다시」 줄) |
| 배포 뒤 | 위 신호 표로 판정. DLQ 0, `ApproximateAgeOfOldestMessage` 5분 아래, 로그에 본문 없음 |

## 열린 질문

- `queued_ms` 는 로그 키를 기존 줄(`lag_ms`)처럼 snake_case 로 쓴다. SLI 이름 `queuedMs` 와 같은 값이다.

## 성공 기준

- [x] 단위·통합 시험(먼저 빨강) 통과, verify(`ruff`·`mypy`·`lint-imports`·`pytest`) 통과, 시계에 고정한 시험 없음 — 단위 2,885 · 통합 407 통과. codex 검토 지적 둘 고침: 정상 종료가 재시작 예산을 쓰던 것, 롤링 배포 중 404 유실(`MEETING_ANALYSIS_REQUEST_NOT_FOUND` 404 만 메시지를 지운다)
- [ ] lab 에서 자리 2·노트 8개 동시 종료 → 8개 모두 결과 — 대신 운영 12노트 판(09-29 18:49:02 동시 종료, 자리 10 = 태스크당 5 × 2)에서 넘친 2건이 큐에서 기다렸다가 결과, 12/12. 넘친 요청은 자리가 빈 지 0.16초 뒤 시작
- [ ] 분석 중 ai 태스크를 내리면 그 요청이 다른 태스크에서 다시 돌아 결과가 난다 — 대신 통합 시험: 연속 두 번 종료해도 결과가 나고, 크래시 재시작은 한 번. 운영에서 태스크를 내리는 판은 후속
- [x] 요청 본문(전사)이 큐·DLQ·로그에 실리지 않는다 — 운영 12노트 판에서 메시지·로그에 전사 없음
- [x] 배포 뒤 DLQ 0, `queued_ms` p95 ≤ 5분(임시) — ai:31(09-29 18:22) 운영 12노트 판: 큐·DLQ 0, ERROR 0, `queued_ms` 10건 0.6–5.2초 · 넘친 2건 49.5 · 51.3초, p95 ≈ 51초. ai CPU 최고 39%
- [x] APP-752 뒤 HTTP 접수 경로 제거 — ai#193 `eb91800f`, deploy 2026-09-29 20:31 KST 성공. 계약 미러 docs#124(`openapi3-ai.yml` 에서 뺌)

## 구현 기록

### 이 spec (APP-751)

- 인프라 2026-09-29 17:41 KST: 큐 `heymoa-meeting-analysis`(가시성 120초, maxReceiveCount 5 → DLQ `heymoa-meeting-analysis-dlq`), IAM server 보내기 · ai 받기.
- 운영 반영: ai#191 `08dd31c5` ai:30 18:09 KST. 배포 뒤 두 태스크가 새 큐를 long poll(빈 수신 5분 28회), WARN·ERROR 0.
- ai#192 `c2ef9a4a` ai:31 18:22 KST: 롤링 중 옛 server 의 경로 없음 404 에 메시지를 버리지 않게 `MEETING_ANALYSIS_REQUEST_NOT_FOUND` 404 만 버린다(codex 지적).
- codex 지적 반영: 우리 종료(SIGTERM)로 끊긴 실행은 재시작 횟수를 쓰지 않고 ACCEPTED 로 돌린 뒤 가시성 0.
- 끊긴 실행을 한 번 처음부터 돌리는 표시는 `restarted` 열(마이그레이션 0019).
- 대가: 큐가 한가해도 자리 하나를 쥐고 기다려 HTTP 프로젝트 분석 자리는 대당 4 → [APP-756](../APP-756/spec.md) A 가 고쳤다.
- 뒤에 바뀐 값: `maxReceiveCount` 5 → 20, 대당 큐 몫 전체−1 = 4 ([APP-756](../APP-756/spec.md)).

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

### pair 시험에 큐를 둠 (APP-758)

- 증상: 큐 전환 뒤 `infra/compose.pair.yml` 에 SQS 가 없어 09-29 dev(server `aba32cd9` · ai `b0dffb36`)의 `pytest -m pair` 가 28건 중 14 통과·7 실패·7 셋업 에러(10분 23초)였다. server 는 `queue-not-found-strategy: FAIL` 로 큐를 못 찾았고, ai 소비자는 `ANALYSIS_CONSUMER_ENABLED` 기본 false 라 받은 것이 0이었다. pair 는 CI 에도 기본 pytest(`-m 'not pair'`)에도 없어 아무도 몰랐다.
- 고침(ai#195 `22c811c4`, 09-29): pair compose 에 lab 과 같은 ministack 1.5.11 을 두고, init 이 `heymoa-meeting-analysis`(+DLQ, maxReceiveCount 20, 가시성 120)와 server 발행 큐 셋을 만든 뒤 server·ai 를 띄운다. 더미 자격 증명이라 실제 AWS·유료 LLM 호출은 0(fake-model). 분석이 큐를 거쳤는지(그 회의의 `MEETING_ANALYSIS_REQUESTED` 아웃박스 행 PUBLISHED) 단언을 더했다.
- 결과: 29/29, 10분 23초 → 2분 23초. 시험 환경만 바뀌어 운영 배포는 없다. pair 는 여전히 CI 밖이다.
- `ANALYSIS_AI_BASE_URL` 은 server 채팅(`AgentChatAiClient`)이 써서 남겼다.
- 남은 관찰: fake-model 출력으로 프로젝트 분석 CONCEPT_SUMMARY 생성 WARNING 이 난다. 시험은 통과하고 원인은 미확인.

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-751/회의-분석-요청의-큐-소비-전환-자리가-날-때-처리)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

````markdown
## 배경

회의 분석은 server 가 ai 에 `POST /internal/v1/meeting-analyses` 로 직접 보내고, ai 가 그 자리에서 실행했습니다. ai 한 대의 분석 자리(동시에 돌 수 있는 분석 수, 회의·프로젝트 합산 5)가 차면 요청은 실행되지 않고 `ACCEPTED` 에 머물렀습니다. server 는 다시 보내지 않아 7분 뒤 화면에 「분석 실패」가 떴습니다. 30일 Loki 기록에서 실행 시작 78건 중 자리 부족 9건이 모두 실행되지 않았습니다. ai 배포로 도는 실행이 죽어도 같은 일이 났습니다.

## 바뀐 것

```mermaid
flowchart LR
    subgraph before["전"]
        A1["server"] -->|"직접 POST"| A2["ai 분석 자리"]
        A2 -->|"자리 없음"| A3["ACCEPTED 에 머묾"]
        A3 --> A4["7분 뒤 분석 실패"]
    end
    subgraph after["후"]
        B1["server"] -->|"요청 ID 발행"| B2["SQS 큐"]
        B2 -->|"자리가 날 때 꺼냄"| B3["ai 소비자"]
        B3 -->|"본문 되묻기"| B1
        B3 -->|"결과 콜백 성공 뒤 삭제"| B2
    end
```

* ai 는 분석 자리를 먼저 잡은 뒤에만 큐 `heymoa-meeting-analysis` 에서 메시지를 하나씩 받습니다. 자리가 없으면 요청은 큐에서 기다립니다.
* 메시지에는 요청 ID 만 있고, 본문은 server `GET /internal/v1/meeting-analyses/{requestId}` 로 되묻습니다.
* 처리 중에는 30초마다 가시성(다른 소비자에게 안 보이는 시간)을 120초로 늘리고, 결과 콜백이 성공한 뒤에만 메시지를 지웁니다.
* 끊긴 실행은 한 번 처음부터 다시 돕니다(`restarted` 열, 마이그레이션 0019). 우리 종료(SIGTERM)로 끊긴 실행은 재시작 횟수를 쓰지 않습니다.
* 요청 없음 404(`MEETING_ANALYSIS_REQUEST_NOT_FOUND`)만 메시지를 버리고, 경로 없음 404 는 다시 받습니다(#192). 옛 HTTP 접수 경로는 지웠습니다(#193).

## 결과

* 운영 반영: ai:30, 2026-09-29 18:09 KST, dev `08dd31c5`. 배포 뒤 두 태스크가 새 큐를 long poll 했고 WARN·ERROR 는 0건이었습니다.
* 검증: 단위 시험 2,881건, 통합 시험 407건, ruff·mypy·lint-imports 통과.
* 로그 키는 `queued_ms` 로 정했습니다. slo.md 의 `queuedMs` 를 이 이름에 맞춥니다.
* 대가: 큐가 한가해도 소비자가 자리 하나를 쥐고 기다려, HTTP 프로젝트 분석 자리가 대당 4로 줄었습니다. 이 문제는 <issue id="10daefac-5314-46c0-8469-1afa7271b890" href="https://linear.app/minswon/issue/APP-756/회의-분석-큐가-몰리거나-배포가-겹치면-프로젝트-분석이-버려지고-요청이-dlq-로-사라진다">APP-756</issue> 이 다뤘습니다.
* 운영 12노트 동시 종료와 태스크 중단 시험은 <issue id="10daefac-5314-46c0-8469-1afa7271b890" href="https://linear.app/minswon/issue/APP-756/회의-분석-큐가-몰리거나-배포가-겹치면-프로젝트-분석이-버려지고-요청이-dlq-로-사라진다">APP-756</issue> 에서 12/12 결과로 확인했습니다.

## 남은 것

- [ ] lab 에서 자리를 2로 줄이고 노트 8개를 동시에 종료하는 시험: 미확인
- [ ] 요청 본문이 큐·DLQ·로그에 실리지 않는지 확인: 미확인

---

* PR: #191 `08dd31c5` · #192 `c2ef9a4a` · #193 `eb91800f` · docs #120 · docs #124
* 관련: <issue id="6ce9f572-a50e-4ee6-a6df-ec2f52438e96" href="https://linear.app/minswon/issue/APP-711/노트를-지워도-녹음-파일과-ai-데이터가-남고-지울-때마다-알람이-울립니다">APP-711</issue>(선행) · <issue id="83a8a3c5-a4e7-4779-b918-0392c01a5f92" href="https://linear.app/minswon/issue/APP-752/회의-분석-요청을-큐로-보내기-직접-호출-제거-대기-상한-12분">APP-752</issue>(server 쪽 큐 발행) · <issue id="10daefac-5314-46c0-8469-1afa7271b890" href="https://linear.app/minswon/issue/APP-756/회의-분석-큐가-몰리거나-배포가-겹치면-프로젝트-분석이-버려지고-요청이-dlq-로-사라진다">APP-756</issue>
* 기준: docs `projects/PRO-51-실시간-전사-끊김-복구/docs/slo.md` 「회의 분석」

>>> 이전 본문

## 배경

회의 분석은 server 가 `POST /internal/v1/meeting-analyses` 로 보내고 ai 가 BackgroundTasks 로 돌립니다. ai 한 대의 분석 자리(`LimitedSingleFlight`, 회의·프로젝트 분석 합산 5)가 차면 `claim` 이 곧바로 끝나 run 이 `ACCEPTED` 로 머물고 결과를 보내지 않습니다. server 는 다시 보내지 않아 7분(`analysis.request-timeout`) 뒤 화면이 「분석 실패」가 됩니다. 30일 Loki: 실행 시작 78 · 자리 부족 9, 9건 모두 실행 안 됨(09-28 12노트 시험). ai 배포로 도는 실행이 죽어도 같습니다.

이 이슈가 끝나면 ai 는 분석 요청을 큐에서 **자리가 있을 때만** 꺼내고, 자리가 없으면 요청이 큐에서 기다립니다. 실행 중 ai 가 죽으면 메시지가 다시 나타나 다른 태스크가 이어 받습니다.

## 하는 것

- [ ] 분석 요청 큐 소비자: 자리를 먼저 잡은 뒤에만 받는다(long poll). 메시지에는 요청 ID 만 있고 본문은 server `GET /internal/v1/meeting-analyses/{requestId}` 로 되묻는다
- [ ] 처리 중 가시성을 연장하고, 결과 콜백이 성공한 뒤에만 메시지를 지운다. 같은 요청이 두 번 와도 run(`request_id`)·잠금으로 한 번만 돈다 — 잠금에 막힌 쪽은 메시지를 지우지 않는다
- [ ] 이미 `TERMINAL` 인 요청이 다시 오면 보관한 결과를 다시 보내고 지운다. 끊긴 `RUNNING` 은 처음부터 다시(이어받기 한 번)
- [ ] server 가 404(요청·노트 삭제)를 주면 INFO 로 지운다
- [ ] 로그 「회의 분석 실행 시작」에 큐 대기 `queuedMs` 를 싣는다(SLI)
- [ ] HTTP 접수 경로는 server 가 옮겨 간 뒤 지운다(같은 PR 에서 기능 스위치로 끄거나 후속)

## 안 하는 것

* 결과를 큐로 돌려보내기. 결과는 지금처럼 HTTP 콜백이고, 콜백 실패는 메시지가 다시 나타나 재전송된다
* 프로젝트 분석의 큐 이전. 같은 자리를 쓰지만 HTTP 로 남긴다(자리 경합은 소비자가 자리를 먼저 잡아 막는다)
* 자리 수·오토스케일 조정(「LLM 자리 늘리기」 대기 항목)

## 완료 기준

- [ ] lab 에서 자리를 2로 줄이고 노트 8개를 동시에 종료하면 8개 모두 결과가 난다(기준 코드에서는 일부가 `ACCEPTED` 로 남는 것을 먼저 재현)
- [ ] 분석 중 ai 태스크를 내리면 그 요청이 다른 태스크에서 다시 돌아 결과가 난다
- [ ] 요청 본문(전사)이 큐·DLQ·로그에 실리지 않는다
- [ ] verify(`ruff`·`mypy`·`lint-imports`·`pytest`) 통과, 시계에 고정한 시험 없음

---

* 선행: <issue id="6ce9f572-a50e-4ee6-a6df-ec2f52438e96" href="https://linear.app/minswon/issue/APP-711/%EB%85%B8%ED%8A%B8%EB%A5%BC-%EC%A7%80%EC%9B%8C%EB%8F%84-%EB%85%B9%EC%9D%8C%EA%B3%BC-ai-%ED%96%89%EC%9D%B4-%EB%82%A8%EA%B3%A0-ai-%EA%B0%80-%EC%A7%80%EC%9B%8C%EC%A7%84-%EB%85%B8%ED%8A%B8%EB%A5%BC-error-%EB%A1%9C-%EB%82%A8%EA%B2%A8-%EC%95%8C%EB%9E%8C%EC%9D%B4-%EC%9A%B8%EB%A6%B0%EB%8B%A4">APP-711</issue>(ai 큐 소비 바닥 · 큐·DLQ·IAM)
* 후속: server 쪽 요청 발행 이슈
* 기준: docs `projects/PRO-51-실시간-전사-끊김-복구/docs/slo.md` 「회의 분석」 — 불변식 A1·A2, 대기 p95 ≤ 5분(임시)

>>>
````

### Linear 댓글 원문

#### 댓글 c918f3ea-ad73-4afe-95d7-73020db3380b

```json
{
  "id": "c918f3ea-ad73-4afe-95d7-73020db3380b",
  "attachments": [],
  "createdAt": "2026-10-01T15:44:31.435Z",
  "updatedAt": "2026-10-01T15:44:31.409Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
정리: 제목과 본문을 쉬운 말로 다시 썼습니다. 이전 본문은 맨 아래 접힌 절에 그대로 있습니다.
```

#### 댓글 621944f0-25e3-4907-a026-32fe9f4666aa

```json
{
  "id": "621944f0-25e3-4907-a026-32fe9f4666aa",
  "attachments": [],
  "createdAt": "2026-09-29T09:10:43.924Z",
  "updatedAt": "2026-09-29T09:10:43.437Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
운영 반영 — ai:30 (2026-09-29 18:09 KST, dev `08dd31c5`, ai#191)

- 큐 `heymoa-meeting-analysis`(가시성 120초 · 5회 → `heymoa-meeting-analysis-dlq`)와 IAM(server 보내기 · ai 받기)은 17:41 에 만들었다
- 자리를 먼저 잡고 한 개씩 long poll, 30초마다 가시성 120초 연장, 결과 콜백이 성공한 뒤 삭제. 끊긴 실행은 한 번 처음부터(`restarted` 열, 마이그레이션 0019)
- codex 지적 반영: 우리 종료(SIGTERM)로 끊긴 실행은 재시작 횟수를 쓰지 않고 ACCEPTED 로 돌린 뒤 가시성 0 — 배포 두 번 연달아에도 결과가 난다
- 로그 키는 `queued_ms`(같은 줄 `lag_ms` 에 맞춤). slo.md 의 `queuedMs` 는 이 이름으로 맞춘다
- 검증: 단위 2,881 (12.6초) · 통합 407 (69.9초), ruff · mypy · lint-imports 통과
- 배포 뒤: 두 태스크가 새 큐를 long poll(빈 수신 5분 28회), WARN · ERROR 0
- 대가: 큐가 한가해도 자리 하나를 쥐고 기다려 HTTP 프로젝트 분석 자리는 대당 4

남은 것: server 롤링 중 옛 태스크의 경로 없음 404 에 메시지를 버리지 않도록 `MEETING_ANALYSIS_REQUEST_NOT_FOUND` 404 만 버리는 후속 PR → 그다음 APP-752 배포, 동시 12노트 판
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-751",
  "uuid": "b5cdffb7-a535-4df0-b584-d81655fd1a9e",
  "title": "회의 분석 요청의 큐 소비 전환 — 자리가 날 때 처리",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-751/회의-분석-요청의-큐-소비-전환-자리가-날-때-처리",
  "gitBranchName": "feature/app-751-회의-분석-요청의-큐-소비-전환-자리가-날-때-처리",
  "createdAt": "2026-09-29T06:23:20.647Z",
  "updatedAt": "2026-10-01T15:48:10.248Z",
  "archivedAt": null,
  "completedAt": "2026-09-29T09:58:30.933Z",
  "startedAt": "2026-09-29T06:43:22.581Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-ai",
    "Improvement"
  ],
  "attachments": [
    {
      "id": "f032b93b-acfd-4073-b780-d0066136dfbc",
      "title": "[APP-756][APP-751] 계약: ai 회의 분석 HTTP 접수 제거 · 본문 GET 404 조건 · 큐 메시지 둘",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/124"
    },
    {
      "id": "d7e16255-f0ca-4b5f-bbb0-f15ce641d83f",
      "title": "[APP-751] 옛 HTTP 분석 접수 경로 제거",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/193"
    },
    {
      "id": "983b7680-55a3-4d89-ab6c-3e138ffb71bd",
      "title": "[APP-751] 요청 없음 404 만 버리고 경로 없음 404 는 다시 받기",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/192"
    },
    {
      "id": "9ca6d65a-2290-4645-9c42-67f73de41ee1",
      "title": "[APP-751] 회의 분석 큐 소비 spec",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/120"
    },
    {
      "id": "943fb60e-a36c-47dc-87c2-fe2a4504dea9",
      "title": "[APP-751] 회의 분석을 큐에서 자리가 날 때만 꺼내 처리",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/191"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-09-29T06:23:20.647Z",
      "endedAt": "2026-09-29T06:43:22.590Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-09-29T06:43:22.590Z",
      "endedAt": "2026-09-29T09:58:30.959Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-09-29T09:58:30.959Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f7d3137b-2703-4c4e-bee9-dcf68d952b97",
  "relations": {
    "blocks": [
      {
        "id": "APP-752",
        "title": "회의 분석 요청을 큐로 보내기 — 직접 호출 제거 · 대기 상한 12분"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-756",
        "title": "큐 전환 뒤 회의 분석이 몰리거나 배포가 겹치면 프로젝트 분석이 버려지고 요청이 DLQ로 사라집니다"
      }
    ],
    "duplicateOf": null
  }
}
```
