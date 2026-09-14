# APP-591 — 화자 분리 조립·제출을 큐로 옮긴다 (heymoa-server)

저장소 `heymoa-server` · [prd](../../prd.md) · [아웃박스](../../docs/아웃박스.md) · [큐 규격](../../docs/큐-규격.md)
선행 [APP-596](../APP-596/spec.md)

> ⚠ **리스너에서 조립을 직접 돌리면 안 된다.** Spring Cloud AWS 의 Standard 경로에는 처리 중 visibility 를 미는 장치가 **없다**(그건 FIFO 경로에 있다). 큐의 visibility 는 2분이고 조립은 몇 분이라, 직접 돌리면 **처리 중에 재배달된다.** executor 로 넘기면 APP-589 가 남긴 미정(큐 용량 · 가득 찼을 때 ACK · 종료 시 대기 작업 · lease 만료)이 그대로 되살아난다. **둘 중 무엇으로 갈지가 이 이슈의 첫 결정이다.**

---

## 0. 한 줄

`stage` 전이가 아웃박스 행을 같이 남기고 `heymoa-media` 리스너가 즉시 집는다. `DiarizationScheduler` 는 **백스톱으로 남는다.**

## 1. 큐가 주는 것은 내구성이 아니다

`diarization_jobs` 가 이미 lease(15분)로 죽은 서버의 잡을 줍는다. 얻는 것은 둘이다.

| | |
|---|---|
| **즉시성** | 1분 폴링이 즉시가 된다 |
| **스레드 격리** | 조립(ffmpeg, 최대 20분)이 `taskScheduler` 대신 **리스너의 전용 executor** 에서 돈다 |

둘째가 [APP-588](../APP-588/spec.md) 와 같은 곳을 고친다. APP-588 은 keepalive 를 빼내고, 여기는 조립을 빼낸다.

## 2. 메시지는 kick 만이다

```
리스너 수신
  → lease 를 건다 (조건부 UPDATE)
  → 메시지를 지운다
  → 전용 executor 에서 실행 (수 분)
```

**메시지를 먼저 지운다.** 실행 중 죽으면 lease 만료를 1분 백스톱이 줍는다 — 지금과 같은 복구 경로다.

visibility 를 조립 길이(최대 20분)에 맞추지 않는다. 그러면 죽은 워커의 메시지가 20분 묶이고, 그동안 lease 백스톱과 큐가 서로 다른 판정을 든다.

**이 순서가 맞는지는 착수 전에 한 번 더 본다** — lease 를 못 걸었을 때(남이 먼저 집었을 때) 메시지를 지울지 남길지가 갈린다.

## 3. 하는 것

- [ ] `stage` 전이 커밋에서 아웃박스 행을 같이 넣는다 — `DIARIZATION_ASSEMBLY_REQUESTED` · `DIARIZATION_SUBMIT_REQUESTED`, `group_key` = `noteId`, `aggregate_id` = `jobId`
- [ ] `heymoa-media` 리스너 **하나**. SQS 는 종류로 배정해 주지 않으므로 하나가 받아 `event_type` 으로 가른다. 받자마자 lease → 삭제 → 전용 executor
- [ ] `DiarizationScheduler` 두 주기를 1분 그대로 **백스톱으로 남긴다**

## 4. 안 하는 것

- `diarization_jobs` 스키마 변경
- 조립을 별도 ECS 서비스로 빼기
- **`SUBMITTED` 를 조립 큐에 넣기.** 다시 조립되고 다시 제출되면 **과금이 두 배**이고 `provider_job_id` 가 덮여 먼저 보낸 잡의 결과를 영영 못 받는다. 코드 주석이 이미 그 이유를 적어 뒀다
- 백스톱 제거

## 5. 완료 기준

- [ ] 회의 종료 뒤 조립이 **1분을 안 기다리고** 시작한다
- [ ] 조립 도중 프로세스를 내리면 lease 만료를 백스톱이 줍는다 (지금과 같은 경로)
- [ ] 조립이 도는 동안 **keepalive 로그 간격이 8초를 안 넘는다**
- [ ] 같은 노트의 조립이 **동시에 두 번 안 돈다** — `MessageGroupId` 와 lease 둘 다
- [ ] **큐를 비운 채로도** 백스톱만으로 잡이 끝까지 간다
- [ ] 제출이 두 번 안 나간다 — `provider_job_id` 조건부 UPDATE
- [ ] `./gradlew spotlessCheck build` 초록
