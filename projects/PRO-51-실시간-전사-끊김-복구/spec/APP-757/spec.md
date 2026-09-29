# 제출 도중 배포 종료가 와도 화자 분리를 두 번 제출하지 않기

> 배포 종료가 업체 제출 호출에 걸리면 lease 를 놓지 않고 실패로 마감한다. 제출 전(조립·업로드·URL 서명)에 끊긴 조립은 지금처럼 다른 태스크가 이어 집는다. 한 회의는 업체에 한 번만 낸다.

- 이슈: [APP-757](https://linear.app/minswon/issue/APP-757)
- 프로젝트: [PRO-51 실시간 전사 끊김 복구](../../prd.md)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음
- 근거: [slo.md](../../docs/slo.md) 「화자 분리」 — H1 배포·종료가 조립 잡을 영구 실패로 굳히지 않는다 · H2 같은 회의를 업체에 두 번 내지 않는다(과금). 둘이 부딪히는 제출 호출 구간에서는 H2 를 지킨다. 원인 커밋 [APP-749](../APP-749/spec.md) `11cd57cb`
- 읽은 문서: docs `origin/main @ a94d2ac`, server `fix/app-757/no-double-diarization-submit @ 462376d2`
- 구현: heymoa-server PR #301 (머지 `aba32cd9`)

## 문제

APP-749 가 종료(SIGTERM) 인터럽트를 「실패가 아니라 lease 반납」으로 바꿨다. 인터럽트가 `api.diarize` 응답을 기다리는 중에 오면 JDK 클라이언트가 `InterruptedException` 을 단 `IOException` 을 던지고, `isInterruption()` 이 lease 를 놓아 잡이 `READY` 로 돌아간다. 다른 태스크가 합본을 다시 만들어 **다시 제출**한다.

| 무엇 | 결과 | 깨는 기준 |
|---|---|---|
| 업체가 첫 요청을 받았으면 | 과금 두 번 | H2 |
| 첫 `providerJobId` 는 기록되지 않음 | 첫 결과는 받을 곳이 없다 | — (결과는 두 번째 제출로 난다) |

749 전에는 이 경로가 `FAILED` 였다. 확률은 제출 구간(1초 미만) / 조립(30~50초)만큼 낮다.

## 설계

```mermaid
flowchart TD
    C["claim: ASSEMBLING"] --> A["조각 → FLAC → S3"]
    A --> M["recordMerged"]
    M --> P["presign URL · 요청 본문"]
    P --> F["Attempt.submitStarted = true"]
    F --> S["api.diarize"]
    S --> R["recordSubmitted → SUBMITTED"]
    A -. 종료 인터럽트 .-> I{"DiarizationJob.interrupt<br/>(잡 행 잠금 아래)"}
    P -. 종료 인터럽트 .-> I
    S -. 종료 인터럽트 .-> I
    I -- "submitStarted = false" --> RL["lease 놓음 → READY<br/>다시 집혀 이어서"]
    I -- "submitStarted = true" --> FA["AWAITING_REVIEW / FAILED<br/>ERROR 로그, 다시 안 냄"]
    I -- "남의 lease" --> N["아무것도 안 바꿈"]
```

- **제출 시작 표시는 이번 시도의 메모리 표시다.** `AssembleDiarizationJobService` 가 시도마다 `Attempt` 를 만들고, `api.diarize` 를 부르기 **바로 직전**에 `submitStarted = true` 를 세운다. 종료 인터럽트는 같은 스레드에서 오므로 메모리 표시로 충분하다. 합본 기록(`merged_s3_key`)을 표시로 쓰던 첫 구현은 URL 서명 중·HTTP 전송 전 인터럽트도 실패로 굳혀 결과를 잃어서 되돌렸다(검토 반영 `462376d2`).
- **운명은 잡의 잠금 아래에서 가른다.** `DiarizationJobStateHandler.interrupted(jobId, owner, reason, submitStarted)` 가 `findByIdForUpdate` 로 행을 잠그고 순수 도메인 함수 `DiarizationJob.interrupt(owner, reason, submitStarted)` 를 부른다.

| `interrupt` 결과 | 조건 | 동작 | 로그 |
|---|---|---|---|
| `NOT_OWNER` | lease 주인이 아님 | 아무것도 안 바꿈 | WARN 「종료 신호로 끊겼지만 이미 남이 집었거나 잡이 없습니다」 |
| `RELEASED` | 주인이고 제출 전 | `releaseLease` → `READY`, 다시 집힘 | WARN 「종료 신호로 화자 분리 조립이 끊겨 다시 집히게 둡니다」 |
| `FAILED` | 주인이고 제출 시작 뒤 | `awaitReview(FAILED, "업체 제출 도중 종료 신호로 끊김")` → 확인 대기 | **ERROR** 「업체 제출 도중 종료 신호로 끊겨 다시 내지 않고 실패로 마감합니다」 → #alert |

- **상태를 쓰는 동안 인터럽트 표시를 내렸다 되살린다.** Spring 의 JDK 클라이언트가 표시를 다시 세운 채 던지므로, 남겨 두면 커넥션을 기다리다 또 끊겨 `FAILED` 를 못 쓰고 lease 만료로 다시 집힐 수 있다. 쓴 뒤 `Thread.currentThread().interrupt()` 로 되살려 드레이너가 멈춘다.
- 종료 중 DB 가 이미 닫혀 상태를 못 쓰면 WARN 「종료 중이라 잡 상태를 못 남겼습니다. 만료 뒤 다시 집힙니다」 — ERROR 알람은 울리지 않는다.
- 종료가 아닌 실패(소켓 타임아웃 포함)는 그대로 `finish(FAILED)`. 차단기 미룸(`CallNotPermittedException`)의 `releaseLease` 도 그대로다 — 차단기는 호출 자체를 막아 제출이 안 나간다.

## 기준 방어표

| 기준 | 코드 | 테스트 |
|---|---|---|
| **H2** 회의 하나에 업체 제출은 한 번 | `DiarizationJob.interrupt` — `submitStarted` 면 놓지 않고 `FAILED`. `DiarizationJobStateHandler.interrupted` 가 행 잠금 아래에서 부른다. 표시는 `api.diarize` 직전 | `AssembleDiarizationJobServiceIT` 「제출 호출 도중 종료 인터럽트를 맞으면 다시 제출하지 않고 실패로 마감한다」(MockWebServer 가 응답을 30초 붙잡는 동안 실제 `Thread.interrupt`, 다음 주기가 아무것도 안 집고 두 번째 요청 0건) · `DiarizationJobInterruptTest` 「업체 제출 호출에 들어간 뒤 끊기면」 — 「놓지 않고 실패로 확인 대기에 보낸다」 |
| **H1** 제출 전 끊김은 실패로 굳지 않고 이어서 끝난다 | 표시 전이면 `releaseLease` → `READY` | IT 「합본 기록 뒤 제출 전에 종료 인터럽트를 맞으면 lease 를 놓고 다시 집혀 한 번만 제출한다」(URL 서명에서 끊김) · IT 「조립 중 종료 인터럽트는 앞선 시도가 합본을 남겼어도 lease 를 놓고 다시 집혀 한 번만 제출한다」(READY → 다시 집혀 SUBMITTED, 요청 정확히 1건) · `DiarizationJobInterruptTest` 「업체 제출 호출에 들어가기 전에 끊기면」 — 「합본을 기록했어도 lease 를 놓고 READY 로 되돌려 다시 집히게 한다」 |
| 제출 뒤 끊김은 조용히 멈추지 않는다 (H1 을 이 구간에서만 내준다) | `FAILED` 로 확인 대기까지 보내 흐름이 끝나고, ERROR 로그로 사람에게 알린다(업체가 받았다면 그 결과는 받을 곳이 없다) | 위 IT 의 `AWAITING_REVIEW`/`FAILED` 단언 |
| 남의 잡을 덮지 않는다 | `interrupt` 가 lease 주인이 아니면 `NOT_OWNER` | `DiarizationJobInterruptTest` 「아무것도 안 바꾼다」 |
| 종료 판정은 잠금 아래로 넘긴다 | `AssembleDiarizationJobService` 가 `Thread.interrupted()` → `state.interrupted(...)` → 표시 되살림 | `AssembleDiarizationJobServiceFailureTest` 「종료로 보고 잡의 잠금 아래 판정에 맡긴 뒤 종료 신호를 되살린다. 다시 제출하지 않는다」 |

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 합본 기록(`merged_s3_key`)을 제출 시작으로 본다 | 합본 기록이 URL 서명·HTTP 전송보다 먼저라 제출 전 인터럽트도 실패로 굳어 결과를 잃는다(첫 구현, 검토에서 되돌림) |
| 새 단계 `SUBMITTING` 이나 새 열 | CHECK 제약·집기 쿼리·워치독을 같이 건드려야 한다 |

## 범위 밖

- **제출 뒤 SIGKILL · DB 끊김 → 두 번 제출.** 제출 호출에 들어간 뒤 SIGKILL 로 죽거나, 끊긴 뒤 `state.interrupted()` 까지 실패하면(종료 중 DB 연결이 닫힘) lease 가 만료돼 다시 집히고 다시 제출한다. 표시가 메모리에만 있어서다.
  **사용자 결정 09-29: 장애를 모두 막을 수는 없다. 피해는 회의 한 건 요금 한 번 더·결과 지연이라 영속 표시를 만들지 않는다.**
- 제출 응답만 타임아웃인 경우의 중복 제출(APP-749 범위 밖과 같음)
- lease 갱신

## 실패와 되돌리기

- 감지: 아래 「신호」.
- 되돌리기: server 를 이전 판으로. 스키마 변경 없음. 되돌리면 제출 중 종료가 다시 lease 반납(두 번 제출 가능)이 된다.

## 신호

| 신호 | 어디 | 판정 |
|---|---|---|
| ERROR 「업체 제출 도중 종료 신호로 끊겨 다시 내지 않고 실패로 마감합니다」 | Loki server → #alert | 배포가 몇 초짜리 제출 호출과 겹칠 때만. 뜨면 그 회의는 확인 대기에서 사람이 화자를 단다 |
| 같은 `jobId` 의 두 번째 「화자 분리 제출 완료」 | Loki server | 0 |
| WARN 「종료 신호로 화자 분리 조립이 끊겨 다시 집히게 둡니다」 | Loki server | 배포 창에만, 뒤이어 다른 태스크의 제출 완료 한 번 |
| WARN 「종료 중이라 잡 상태를 못 남겼습니다」 | Loki server | 드묾. 뜨면 위 「범위 밖」 창을 탄 것일 수 있다 |

## 시험 계획

| 단 | 무엇 |
|---|---|
| 단위·통합(먼저 빨강) | `interrupt` 를 「늘 놓는다」(지금 동작)로만 만든 상태에서 IT 「제출 호출 도중…」(`expected: AWAITING_REVIEW but was: READY`)과 도메인 「합본을 기록한 뒤…」 2건 실패 확인 뒤 구현. 검토 반영에서 IT 「합본 기록 뒤 제출 전에…」가 `expected READY but was AWAITING_REVIEW` → 통과 |
| 운영 | 배포 창에 위 ERROR 가 뜨면 같은 `jobId` 의 두 번째 제출 완료가 없어야 한다. 일부러 겹치는 판은 두지 않는다(확률이 낮고 업체 과금이 난다) |

## 열린 질문

없습니다

## 성공 기준

- [x] 단위·통합(먼저 빨강) 통과 — 제출 중 인터럽트 → 재제출 없음·`FAILED`, 제출 전 인터럽트 → 이어 집기 한 번 제출
- [x] `./gradlew spotlessCheck build` — `462376d2` 기준 2,255건 실패 0, 2분 14초
- [x] 기준 방어표를 spec 에 — 위
- [ ] 운영 배포 뒤 배포 창에서 같은 `jobId` 두 번째 「화자 분리 제출 완료」 0

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

- server#301 로 `aba32cd9` 에 들어가 td:61(2026-09-29 20:13 KST)로 운영 반영. 제출 시작 표시는 영속 표시가 아니라 `api.diarize` 직전 메모리 표시(`Attempt.submitStarted`)다. IT: 제출 뒤 인터럽트 → 두 번째 요청 0, 제출 전 인터럽트 → READY 로 돌아가 한 번만 제출. build 2,255 통과, codex 재검토 결함 없음.
- 운영에서 종료 인터럽트가 제출 창에 겹치는 판은 따로 만들지 않았다(타이밍 재현 불가). 배포와 겹친 12노트 판에서 ERROR 0.
- 남은 틈은 「범위 밖」과 같다: 제출 뒤 SIGKILL·DB 끊김이면 두 번 제출될 수 있다.
