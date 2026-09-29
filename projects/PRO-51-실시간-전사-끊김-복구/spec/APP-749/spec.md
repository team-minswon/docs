# 화자 분리 조립의 즉시 깨움과 이어 집기

> 회의가 몰려 끝나도 조립 잡이 한 건씩 10초 쉬며 줄을 서지 않는다. 잡이 생기면 곧바로 집고, 밀린 잡은 쉬지 않고 이어 집는다.

- 이슈: [APP-749](https://linear.app/minswon/issue/APP-749)
- 프로젝트: [PRO-51 실시간 전사 끊김 복구](../../prd.md)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음
- 근거 계약·ADR: 없음. 기준은 [slo.md](../../docs/slo.md) 「화자 분리」 줄(H1 · H2 · 집음 p95)
- 읽은 문서: docs `origin/main @ 944b58f`

## 문제

`DiarizationScheduler.run()` 이 `diarization.assemble-interval` 마다 잡 하나를 집어 조립·제출한 뒤 다음 주기까지 쉰다. 밀린 잡이 있어도 쉬고, 조립이 공용 스케줄러 스레드 위에서 돈다.

| 실측 | 값 | 어떻게 |
|---|---|---|
| 22분 녹음 12노트 동시 종료(09-28 20:11) | 잡 생성→제출 1번째 11.7초 · 12번째 63초 | Loki 「화자 분리 잡 생성」→「화자 분리 제출 완료」 |
| 조립 한 건 | 3~5초, 제출 1초. 나머지는 쉬는 시간 | 같은 판 |
| 30일 조립 63건 | 녹음 중앙 18.7분 · 조립 중앙 3.4초 · 최대 50.6초. 60분 이상 9건 중앙 23초 | Loki `elapsedMs` |

코드 검토에서 드러난 기존 구멍 둘. 배포(SIGTERM)로 끊긴 조립이 catch-all 에서 `finish(FAILED)` 로 굳어 사람이 손으로 화자를 단다(H1). lease 를 잃은 작업자의 늦은 `finish` 가 다시 집은 작업자의 잡을 확인 대기로 바꾼다.

## 설계

```mermaid
flowchart LR
    E["회의 종료 트랜잭션<br/>잡 생성 + DiarizationJobCreatedEvent"] -->|AFTER_COMMIT| K["DiarizationAssemblyKick"]
    S["DiarizationScheduler<br/>assemble-interval"] -->|wake| D
    K -->|wake| D["DiarizationAssemblyDrainer"]
    D -->|"슬롯 ≤ assemble-concurrency"| X["diarization-assembly 실행기"]
    X -->|"AssembleDiarizationJobService() = true 인 동안"| X
```

- **깨움.** 잡을 만든 트랜잭션이 커밋된 뒤 `DiarizationAssemblyKick` 이 드레이너를 깨운다(`@TransactionalEventListener(AFTER_COMMIT)`). 롤백이면 안 깨운다. 스케줄러는 같은 드레이너를 깨우기만 하는 안전망이다 — 깨움이 유실돼도 한 주기 안에 줍는다.
- **이어 집기.** 드레이너는 슬롯(`diarization.assemble-concurrency`)만큼 전용 실행기에 루프를 올린다. 루프는 `AssembleDiarizationJobService` 가 `true`(집어서 끝까지 처리)를 주는 동안 쉬지 않고 다음 잡을 집는다. 미뤘거나 집을 것이 없으면 `false` 로 멈춘다.
- **미룸은 `false`.** 차단기가 제출을 막아 lease 를 놓은 경우 `true` 를 주면 놓은 잡을 곧바로 되집어 쉬지 않고 돈다.
- **종료는 실패가 아니다(H1).** 원인 사슬에 `InterruptedException` · `ClosedByInterruptException` · `InterruptedIOException`(단 `SocketTimeoutException` 은 아님)이 있으면 `finish(FAILED)` 하지 않고 lease 를 놓고 인터럽트 상태를 되살린다. lease 를 못 놓으면(DB 가 먼저 닫힘) WARN 만 — 만료 뒤 다시 집힌다. `SocketTimeoutException` 을 종료로 보면 업체가 이미 받은 제출을 다시 내 과금이 두 번 난다(H2).
- **lease 주인만 마감한다.** `DiarizationJobStateHandler.finish` 가 owner 를 받아 행 잠금 아래 현재 `leaseOwner` 와 다르면 아무것도 안 한다.
- **인코딩 상한 < lease.** `FlacEncoder.ENCODE_TIMEOUT` 이 `diarization.lease-duration` 보다 짧아야 기동한다(`DiarizationProperties`).
- 시험 프로필은 `diarization.assemble-kick: false` — 백그라운드 조립이 다른 IT 를 흔들지 않게.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 주기를 1초로 줄인다 | 쉬는 시간이 줄 뿐 줄 서기는 그대로이고, 빈 주기마다 DB 를 친다 |
| 큐(`heymoa-media`, 아웃박스)로 깨운다 | 아웃박스 발행 주기(10초)가 곧 지연이라 지금과 같다. 잡 행이 이미 내구 신호다(APP-591 실험 판정) |
| 동시성을 크게(8+) | 조립은 CPU(ffmpeg)·S3 대역을 쓴다. 태스크 vCPU 1 에서 녹음 실시간 처리와 겹친다. 1..4 로 묶고 2 에서 시작 |

## 범위 밖

- lease 갱신. 조립 전체(S3 읽기 + 인코딩 + 업로드)가 lease 를 넘기면 다른 태스크가 다시 조립할 수 있다. 늦은 작업자의 `recordMerged` 가 제출을 막아 과금은 한 번(H2)이고, 중복 인코딩만 남는다. 30일 최대 조립 50.6초라 받는다.
- 제출 응답만 타임아웃인 경우의 중복 제출. 이 변경 전부터 있던 경로이고, 여기서는 종료로 오인하지 않게만 했다.

## 실패와 되돌리기

- 감지: Loki ERROR 「화자 분리 조립 실패」, WARN 「lease 를 잃어」·「얹지 못했다」, `executor_*{name=diarization-assembly}`.
- 되돌리기: 이전 태스크 정의로 롤백. 잡은 lease 기반이라 옛 스케줄러가 한 주기 안에 남은 잡을 집는다. 스키마 변경 없음.

## 열린 질문

- [ ] 동시 조립 2 에서 긴 회의(60분+) 여러 개가 겹칠 때 태스크 CPU·임시 디스크 — 운영 판에서 잰다

## 성공 기준

- [x] 동시 12노트 종료 판에서 12번째 잡의 생성→집음이 15초 이하(기준선 63초) — 09-29 운영 7.9초
- [x] 같은 판에서 `diarization_jobs` 가 모두 제출 이후 단계, `AWAITING_REVIEW` + `FAILED` 0 — 12/12 「화자 분리 완료」, 종료 후 20초
- [x] 배포 창에 ERROR 「화자 분리 조립 실패」 0
- [x] `./gradlew spotlessCheck build` 통과
