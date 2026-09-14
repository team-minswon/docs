---
draftId: PRO-47-I05
title: 화자 분리 조립·제출을 큐로 옮긴다
repository: heymoa-server
dependsOn: [PRO-47-I03]
---

# PRO-47-I05 — 화자 분리 조립·제출을 큐로 옮긴다

갱신: 2026-09-14

## 제품 결과

회의가 끝나면 화자 분리가 **즉시** 시작된다. 지금은 최대 1분을 기다린다.

## 왜 필요한가

`diarization_jobs` 가 이미 lease(15분)로 죽은 서버의 잡을 줍는다 — **내구성은 이미 있다.** 큐가 주는 것은 둘이다. 1분 폴링이 즉시가 되는 것, 그리고 조립이 `taskScheduler` 대신 **리스너의 전용 executor** 에서 돌아 keepalive 를 안 굶는 것.

## 하는 것

- [ ] `stage` 전이 커밋에서 아웃박스 행을 같이 넣는다 — `DIARIZATION_ASSEMBLY_REQUESTED` · `DIARIZATION_SUBMIT_REQUESTED`, `group_key` = `noteId`, `aggregate_id` = `jobId`
- [ ] `heymoa-media.fifo` 리스너가 받아 **lease 를 걸고 메시지를 지운 뒤** 전용 executor 에서 실행한다
- [ ] `DiarizationScheduler` 두 주기를 **백스톱으로 남긴다** (1분 그대로)

## 안 하는 것

- `diarization_jobs` 스키마를 안 바꾼다
- 조립을 별도 ECS 서비스로 안 뺀다
- `SUBMITTED` 를 조립 큐에 안 넣는다. 다시 조립되고 다시 제출되면 과금이 두 배이고 먼저 보낸 잡의 결과를 영영 못 받는다
- visibility 를 조립 길이(최대 20분)에 맞추지 않는다. 죽은 워커의 메시지가 그만큼 묶인다 — 진행 보장은 lease 가 한다

## 완료 기준

- [ ] 회의 종료 뒤 조립이 1분을 안 기다리고 시작한다
- [ ] 조립 도중 프로세스를 내리면 lease 만료를 백스톱이 줍는다 (지금과 같은 경로)
- [ ] 조립이 도는 동안 keepalive 로그 간격이 8초를 안 넘는다
- [ ] 같은 노트의 조립이 동시에 두 번 안 돈다
- [ ] 큐를 비운 채로도 백스톱만으로 잡이 끝까지 간다

## 관련 문서

- PRD: [projects/PRO-47-SQS-도입/prd.md](../../../prd.md)
