# 관측 — 배포·장애·연결 시험을 다시 볼 수 있게

> 답하는 질문: 한 녹음이 끊기고 이어진 과정을 운영자와 시험자가 무엇으로 되짚나. 유실 위험은 무엇으로 알림이 오나. 결정은 [D-17](결정.md#d-17).

## 형식 — 지금 쓰는 모양을 그대로 따른다

server 로그는 OTel 자바 에이전트가 Grafana Cloud Loki(`grafanacloud-heymoa-logs`)로 보낸다. 한 줄은 **한국어 사건 이름 + `: ` + `key=value` 쉼표 목록**이다. 예(2026-09-25 운영):

```text
전사 세션 생성 완료: userId=…, noteId=…, sessionId=…, readyExpiresAt=…
세션 오디오 봉인: sessionId=…, seal=COMPLETE, audioSamples=…, finalChunkSeq=886, objectsStored=3, objectsFailed=0
```

> **구현에서 바뀜** (APP-696): 둘째 줄은 `전사 세션 봉인: sessionId=…, seal=…, finalChunkSeq=…, throughSeq=…, audioSamples=…, objectCount=…` 로 이름과 키가 바뀌었다. 위 예는 2026-09-25 운영(재설계 전) 그대로 둔다.

- 거르는 키는 스트림 라벨 `service_name="heymoa-server"` 와 구조화 메타데이터 `scope_name`(클래스 전체 이름), `severity_text` 다. group by 의 정답 키는 `scope_name` 이다(APP-651).
- 이름은 이 모양을 따르고, 키 이름은 코드와 계약의 이름(`sessionId`, `epoch`, `durableThroughSeq`, `clientInstanceId`, `reason`)을 그대로 쓴다. 시간은 `…Ms` 로 끝낸다.
- 레벨은 소음 예산이다. 녹음 한 번에 부착 수만큼 나는 줄은 INFO, 초마다 나는 줄은 두지 않는다. 사람이 곧바로 봐야 하는 유실 위험만 ERROR 다. ERROR 는 Grafana IRM → Slack `#alert` 로 간다(APP-651 정비).

## server 가 남기는 줄

기준 코드: server PRO-51 브랜치 `902fa3a2`(APP-696·697·699). 사건 이름 열이 로그 문자열의 `: ` 앞 그대로다. 키는 코드 순서대로 적는다. 계획과 다른 곳은 「**구현에서 바뀜**」으로 남긴다.

| 사건 | 사건 이름(로그 문자열) | 레벨 | 실리는 키 | 언제 |
|---|---|---|---|---|
| 부착 | `전사 부착` | INFO | `userId, noteId, sessionId, epoch, clientInstanceId, durableThroughSeq, resendFromSeq, reason, disconnectedMs, pendingChunks, taskId` | connect 가 부착을 만들 때. `reason` 이하 셋은 web 이 connect 헤더로 보낸 값(없으면 `initial`, 모르는 값이면 `unknown`). **구현에서 바뀜**: `userId` 가 앞에 붙었다 |
| 부착 끝 | `전사 부착 끝` | INFO | `sessionId, epoch, cause, heldMs, lastAckSeq, providerFinishMs` | 부착이 끝날 때. `cause` = `detach`·`superseded`·`drain`·`buffer_full`·`stop`·`closed`·`protocol_error`. **구현에서 바뀜**: 계획의 다섯에 `closed`(세션이 다른 곳에서 닫힘)·`protocol_error` 가 더해졌다 |
| 드레인 시작 | `서버가 내려가 전사 부착을 옮깁니다` | INFO | `attachments` | ECS 제어면이 이 태스크를 멈추기로 했을 때(D-27, 대상 해제 시작 무렵) 또는 SIGTERM. **구현에서 바뀜**: 계획은 시작 줄에도 `flushMs·reattachDelayMs·providerFinishMs` 를 실었지만 시작에는 부착 수만 있다 — 시간은 끝 줄에 있다 |
| 드레인 중 부착 하나 | `전사 부착을 다른 서버로 넘깁니다` | INFO | `sessionId, epoch, ackedThroughSeq, flushMs, spreadMs` | 부착마다 차례(`spreadMs`)를 기다리고 flush 뒤 reattach(delayMs=0)를 보낼 때(D-27). **구현에서 바뀜**: 계획에 없던 줄 |
| 드레인 끝 | `전사 부착 옮기기 끝` | INFO | `attachments, elapsedMs, flushMs, spreadMs, providerFinishMs` | 옮기기가 끝났을 때. 시간 셋은 부착들 중 **최대**다. **구현에서 바뀜**: `elapsedMs` 가 더해졌다 |
| 드레인 신호 조회 실패 | `태스크가 내려가는지 ECS 에 묻지 못했습니다` | WARN | `errorType` | `DescribeTasks` 실패. 유형이 바뀔 때만 한 줄(D-27). 권한이 빠지면 기동 뒤 첫 주기에 보인다 |
| 업체 갈래 상태 | `전사 업체 상태` | LIVE→DEGRADED **WARN**, DEGRADED→LIVE INFO | 끊김: `sessionId, epoch, from, to, cause, attempt, backoffMs` / 회복: `sessionId, epoch, from, to, cause, attempt, degradedMs` | 상태가 바뀔 때만. `cause` = `connectFailed`·`noResponse`·`keepaliveFailed`·`sendFailed:<예외>`·`providerError:<code>:<type>`·`providerClosed:<status>`, 회복은 `answered`(새 연결이 처음 답했을 때, APP-699). **구현에서 바뀜**: 회복 줄은 `backoffMs` 대신 `degradedMs` 를 싣는다 |
| 업체 연결 실패 | `전사 업체 연결 실패` | WARN | `sessionId, epoch, attempt, backoffMs, exception` | 재연결 시도가 실패할 때마다. **구현에서 바뀜**: 계획에 없던 줄 |
| 업체 멈춤 지속 | `전사 업체가 오래 멈췄습니다` | **ERROR** | `sessionId, epoch, degradedMs, attempts, lastCause` | DEGRADED 가 60초를 넘을 때 에피소드당 한 번. **구현에서 바뀜**: `epoch` 가 더해졌다 |
| 리스 연장 멈춤·재개 | `전사 리스 연장 멈춤` / `전사 리스 연장 재개` | INFO | `sessionId, epoch, lastChunkAgeMs` | 부착에 조각이 `transcription.lease.audio-idle-after`(5초) 넘게 안 오면 연장을 멈출 때 한 번, 조각이 다시 와 재개할 때 한 번. stop·드레인 중에는 멈추지 않는다. **구현에서 바뀜**(lab QA 뒤): 먹통을 하트비트까지 약 42초 못 알던 것을 고쳐 종료 허용이 최대 약 20초 |
| 쉬던 부착이 닫힌 세션을 앎 | `쉬던 전사 부착이 닫힌 세션을 알고 끊습니다` | INFO | `sessionId, epoch, sessionStatus(CLOSED·SUPERSEDED), idleMs` | 5초 넘게 쉬던 부착에 조각이 다시 오면 업체로 보내기 전에 리스로 주인을 확인하고, 닫혔으면 끊는다. 뒤이어 `전사 부착 끝: cause=closed|superseded`. 이 줄 없이 `종료된 세션에 온 발화를 버립니다` ERROR 가 나면 드문 경합 — 진짜 이상 신호. **구현에서 바뀜**(docker 조용한 끊김 판에서 ERROR 9건). **구현에서 바뀜**(lab 20260926T132950Z S5): 회의 종료 뒤 글자를 안 받는 것은 D-10 의도대로라 WARN — 소리는 S3 에 남고 화면이 「못 올린 N초」로 알린다 |
| 유예 안 늦은 발화 | `닫힌 지 유예 안인 세션의 늦은 발화를 저장합니다` | INFO | `sessionId, sessionStatus, closedAgoMs, receivedAfterCloseMs, startedAtMs` | 유예는 저장 시각이 아니라 업체에게서 발화를 받은 시각으로 잰다(astra 2차 P1: DB 가 늦게 돌아와도 stop 전에 받은 발화는 산다). 정상 stop(COMPLETED)이나 같은 탭 새 시작(D-16)이 닫은 세션에 `transcription.late-utterance-grace`(10초) 안에 발화가 왔고 회의가 안 끝났을 때. **구현에서 바뀜**: docker Q9(새로고침마다 ERROR) 뒤 새 시작에, astra 리뷰 P1(재부착 직후 stop 이 옛 부착의 마지막 발화를 버림) 뒤 정상 stop 에도 |
| S3 연결 데우기 | `오디오 S3 연결을 데웠습니다` | INFO, 실패·상한 초과면 WARN | `elapsedMs` | 기동 때 readiness 전에 한 번(`AudioStoreWarmup`, `ApplicationRunner`). 오디오 S3 에 LIST 한 번으로 SDK·자격 증명·TLS 비용을 미리 치르고, 3초까지만 기다리며 실패해도 기동은 막지 않는다. 적재가 꺼진 환경은 부르지 않는다. 배경: 부착은 S3 대조를 `reconcile-before-attach`(2초)까지 기다리는데, 새 태스크의 첫 호출이 294~483ms 걸렸다(데운 뒤 70ms). **구현에서 바뀜**(APP-726 server#276 `919c3b00`, 운영 배포 td:47 2026-09-27 11:18 UTC). 운영 확인: 새 태스크 둘 `elapsedMs=713`·`1095`, 드레인 뒤 새 태스크 첫 재부착 LIST span 207ms — 전(294~483ms)보다 줄었지만 완료 기준 ≤100ms 에는 못 미쳤다(원인 미확인). 후속 server#279 는 `reason=server_reattach` 면 부착 전 대조를 기다리지 않는다 |
| 부착 전 대조 미룸 | `부착 전 오디오 대조가 늦어 뒤로 미룹니다` | WARN | `sessionId, elapsedMs` | 부착 전 S3 목록 대조가 `transcription.audio.reconcile-before-attach`(2초)를 넘을 때. 행만으로 붙으므로 durable 은 실제보다 작을 수만 있다. `reason=server_reattach` 부착은 대조를 기다리지 않으므로 이 줄이 안 난다(APP-726, server#279) |
| 봉인 전 대조 미룸 | `봉인 전 오디오 대조가 늦어 뒤로 미룹니다` | WARN | `caller(end·start·stop·fold·protocol_error), noteId, sessionId, elapsedMs` | 회의 종료나 새 시작이 리스가 식은 ACTIVE 세션을 봉인하기 전 S3 대조가 `reconcile-before-attach`(2초)를 넘을 때. 그 봉인은 행만으로 굳는다. **구현에서 바뀜**(codex 리뷰 P1, 67b09634·7a0672f0) |
| 원점 다시 읽음 | `전사 원점을 행에서 다시 읽었습니다` / `전사 원점을 행에서 못 읽어 받은 조각으로 정합니다` | INFO / WARN | `sessionId, epoch, captureOriginSamples, heldChunks` / `sessionId, exception` | 앞 조각이 있는데(ACK 됐거나, 첫 올리기 전에 전사된 발화가 남음) 행에 원점이 없는 부착만 업체 전송을 들고 있다가, 대조가 끝나면(성공·실패 모두) 행에서 원점을 다시 읽는다. 행에도 없으면 브라우저가 가진 가장 앞 조각(`resendFromSeq`)을 2초까지 기다리고, 안 오면 WARN `가장 앞 조각이 안 와서 받은 것으로 전사 원점을 정합니다`(`sessionId, epoch, firstSeq`). 원점을 이미 아는 부착은 S3 가 늦어도 들지 않는다(astra 2차 P1·P2, 3차 P1) |
| 밀려난 부착의 프로토콜 오류 | `밀려난 전사 부착의 프로토콜 오류라 세션은 두고 이 부착만 끝냅니다` | INFO | `sessionId, epoch, errorCode, detail` | 뒤이어 `전사 부착 끝: cause=superseded`(astra 리뷰 P2) |
| 업체 마무리 시간 초과 | `전사 갈래가 종료 응답을 못 받고 닫습니다` | WARN | `sessionId, timeoutMs` | 업체 finish 가 상한을 넘었을 때 — detach·supersede·드레인은 3초(D-11), stop 은 `final-drain-timeout` 10초. **구현에서 바뀜**: 계획에 없던 줄 |
| 전사 공백 기록 | `전사 공백 기록` | INFO | `sessionId, epoch, kind, fromMs, toMs` | 공백 행을 DB 에 쓸 때(새 행·늘린 행 모두). `kind` = `trim`·`not_sent`·`unanswered`. 쓰기 실패는 WARN `전사 공백 기록 실패, 들고 있다가 다시 씁니다`(`sessionId, exception`). 한 번도 행이 안 생긴 공백은 롤백 뒤 새 엔티티로 다시 쓰고, DB 쓰기는 잠금 밖에서 한다 — 느린 DB 가 오디오 수신을 막지 않는다(astra 2차 P2). `kind=trim` 은 연결 중 전송 정체로 3초를 넘어 자를 때와 끝날 때 줄에 남은 안 보낸 소리도 포함(astra 리뷰 P2) |
| 못 쓴 발화 | `못 쓴 발화를 남기고 전사 부착이 끝납니다` | WARN | `sessionId, epoch, pendingUtterances, cause` | 부착이 끝날 때 DB 줄에 발화가 남았을 때. 줄이 상한(200)을 넘어 버릴 때는 ERROR `DB 에 닿지 못한 발화가 상한을 넘어 가장 오래된 것을 버립니다`(`sessionId`). **구현에서 바뀜**(astra 리뷰 P1): 남은 발화는 끝난 부착의 줄로 넘겨 리스 주기가 DB 가 돌아올 때까지 다시 쓴다 — 아직 유실이 아니라 WARN. 부착이 끝난 뒤 업체 갈래가 뒤늦게 낸 발화·공백도 못 쓰면 같은 줄에 든다(astra 2차 P1) |
| 밀린 발화 저장 끝 | `끝난 전사 부착의 밀린 발화를 저장했습니다` | INFO | `sessionId, epoch` | 위 줄의 부착이 남긴 것을 다 썼을 때 |
| 내려가며 발화 유실 | `서버가 내려가 못 쓴 발화를 잃습니다` | **ERROR** | `orphans, pendingUtterances` | 드레인 끝에도 줄에 발화가 남았을 때(진짜 유실). 급사면 이 줄도 없다 |
| 종료 뒤 거절한 발화 | `종료된 세션에 온 발화를 버립니다` | MEETING_ENDED 면 WARN, 그 밖 **ERROR** | `sessionId, sessionStatus, endReason, startedAtMs` | ACTIVE 가 아닌 세션에 발화가 왔을 때(D-10). 부착 쪽에서 본 같은 거절은 WARN `발화를 받지 않는 세션이라 버립니다`(`sessionId, exception`). **구현에서 바뀜**(lab 20260926T132950Z S5): 회의 종료 뒤 글자를 안 받는 것은 D-10 의도대로라 WARN — 소리는 S3 에 남고 화면이 「못 올린 N초」로 알린다 |
| 회의 종료 판정 | `회의 종료 판정` | INFO | `noteId, recording, sessionId, sessionStatus, leaseHeld, leaseAgeMs` | 종료 요청이 녹음 판정을 볼 때. `leaseHeld` 는 `lease_until` 과 `last_chunk_at + 15초` 중 하나라도 살아 있으면 참 — 롤링 배포 중 옛 server 의 녹음을 새 server 가 끝내지 않게(astra 2차 P1). 새 시작·다른 기기 판정도 같은 함수. 뒤이어 세션을 닫으면 INFO `회의 종료로 전사 세션을 닫습니다`(`noteId, sessionId, wasActive, endReason`). **구현에서 바뀜**: `sessionId` 가 더해졌다 |
| 워치독 닫음 | `버려진 전사 세션을 닫습니다` | WARN | `sessionId, noteId, leaseAgeMs, abandonAfterMs, seal` | 리스가 식고 abandon-after(60초)가 지나 닫을 때. **구현에서 바뀜**: `noteId` 가 더해졌다 |
| 워치독 한 판 건너뜀 | `DB 가 돌아온 첫 판이라 워치독을 한 번 건너뜁니다` | INFO | — | 지난 판이 DB 오류로 실패했으면 조회를 한 번 해 보고, 성공한 판만 닫지 않고 건너뛴다. DB 가 아직 안 되면 표시를 둔 채 계속 실패한다(astra 2차 P2) |
| 새 시작이 옛 세션을 닫음 | `버려진 전사 세션 정리` | INFO | `userId, noteId, sessionId, previousStatus, endReason, clientInstanceId, sameClient` | REST 시작이 같은 탭이거나 리스가 식은 ACTIVE 세션을 봉인해 닫을 때(D-16). **구현에서 바뀜**: 계획에 없던 줄 |
| 봉인 | `전사 세션 봉인` | INFO, `seal=TRUNCATED` 면 **WARN** | `sessionId, seal, finalChunkSeq, throughSeq, audioSamples, objectCount` | 세션이 닫히며 봉인할 때. **구현에서 바뀜**: 계획은 「기존 줄·기존 키」였으나 이름이 `세션 오디오 봉인` → `전사 세션 봉인` 으로, 키가 위처럼 바뀌었다 |
| 닫힌 세션 재봉인 | `닫힌 세션에 늦게 들어온 소리를 봉인에 더합니다` | INFO | `sessionId, noteId, fromSeq, toSeq, audioSamples, previousAudioSamples, captureSpanSamples, meetingStatus` | 봉인된 뒤 닫힌 세션에 오디오 행이 들어와 길이가 바뀔 때. 행을 만드는 두 자리(행 재시도·S3 대조)에서 한 번 센다 — detach·드레인·flush 꼬리 어느 길이든. 판정(seal)은 안 바꾼다. `meetingStatus=ENDED` 면 종료 뒤 봉인 이벤트를 다시 낸다. **구현에서 바뀜**(docker Q8 DROP: `쉬던 전사 부착이 닫힌 세션을 알고 끊습니다` → `cause=detach` 뒤 봉인 줄이 없어 16.9초가 봉인에서 빠짐) |
| 재봉인 실패 | `닫힌 세션의 재봉인 실패` | WARN | `sessionId, fromSeq, toSeq, exception` | 행은 남았는데 봉인 길이를 다시 쓰지 못했을 때. 소리 유실은 아니고 `audio_samples` 가 낡는다 |
| 세션 완료 | `전사 세션 완료` | INFO | `userId, sessionId, epoch, heldMs, audioBytes, segmentCount, pendingUtterances` | stop 으로 completed 를 보낼 때. `heldMs` 는 마지막 부착이 쥔 시간이다. **구현에서 바뀜**: 계획 표에 없던 줄 |
| 저장 미완으로 완료 보류 | `저장이 끝나지 않아 세션을 완료하지 않고 다시 붙게 합니다` | WARN | `sessionId, epoch, finalChunkSeq, ackedThroughSeq` | stop 인데 `finalChunkSeq` 까지 빈칸 없이 S3 에 없어 reattach(STORE_INCOMPLETE)를 보낼 때. **구현에서 바뀜**: 계획에 없던 줄 |
| 닫힌 세션의 저장 미완 | `세션이 닫혔는데 받은 소리를 다 저장하지 못했습니다` | **ERROR** | `sessionId, epoch, endReason, highestChunkSeq, ackedThroughSeq` | 세션이 다른 곳에서 닫혔는데 이 부착이 받은 소리를 다 올리지 못했을 때(completed 대신 error). **구현에서 바뀜**: 계획에 없던 줄. 쉬던 부착 접기에서 받은 것을 다 저장했으면 이 줄 없이 `쉬던 전사 부착이 닫힌 세션을 알고 끊습니다` INFO 만 남는다(09963804) |
| S3 flush 상한 넘김 | `종료 전에 오디오를 다 올리지 못했습니다` | WARN | `sessionId, epoch, ackedThroughSeq` | stop·해제·드레인의 S3 flush 상한(10초)을 넘김. 재부착으로 이어 가므로 아직 유실 아님, `epoch` 로 몇 번째 시도인지 본다. 세션이 닫혀 끝난 유실은 위 ERROR. **구현에서 바뀜**: 처음 ERROR 였다가 느린 S3 판에서 재부착마다 ERROR 가 나 WARN 으로(09963804) |
| S3 부착 상한 넘김 | `S3 에 못 올린 오디오가 상한을 넘어 이 오브젝트를 버리고 다시 붙게 합니다` | WARN | `sessionId, epoch, chunkSeq=a..b, ackedThroughSeq` | 부착당 상한(10MB)을 넘어 reattach(BUFFER_FULL). **구현에서 바뀜**(astra 리뷰 P3): 사건(부착)당 한 줄, 재부착으로 다시 받으므로 아직 유실 아님 |

### 새 태스크 첫 재부착 지연 (APP-726)

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리). 위 표 「S3 연결 데우기」·「부착 전 대조 미룸」 줄의 배경이다.

- 증상: 배포 직후 새 태스크로 옮겨 온 첫 재부착의 서버 처리가 620~915ms 였다(데운 태스크는 145ms).
- 원인: 부착이 S3 대조(`ListObjectsV2`)를 `reconcile.join`(`reconcile-before-attach` 2초)으로 기다린다. 새 태스크에서는 그것이 첫 S3 호출이라 SDK·자격 증명·TLS 비용이 붙는다(표의 294~483ms). 첫 STOMP 처리도 약 150ms 를 더한다(Tempo 트레이스).
- 완료 기준: 새 태스크 첫 재부착의 LIST span 이 데운 태스크 수준(약 100ms 이하). 운영에서 녹음 중 배포 트레이스로 보고, 새 태스크의 INFO `오디오 S3 연결을 데웠습니다: elapsedMs=` 와 APP-716 의 `transcription.reattach.duration` 도 함께 본다.
- 데우기(server#276)는 이슈 본문이 `ApplicationReady` 를 적었지만 `ApplicationRunner` 로 했다. Boot 4.1 순서가 runner → `ApplicationReady` → `ReadinessState.ACCEPTING_TRAFFIC` 이라 둘 다 ALB readiness 전이고 runner 쪽이 순서가 더 분명하다. 부르는 접두어는 `notes/warmup/`(빈 접두어)이고 재부착 대조와 같은 `S3AudioObjectStore` client 라 같은 비용을 여기서 치른다.
- 서버가 보낸 재부착은 대조를 기다리지 않는다(server#279 `42d80702`). connect 헤더 `reason=server_reattach` 면 대기를 0 으로 두고 대조 스레드는 뒤에서 그대로 돈다. 드레인하는 옛 태스크가 flush 로 행까지 남기고 보낸 재부착이라 대조가 찾을 것이 없고, 데우기 뒤에도 남던 첫 LIST 약 207ms 를 끊김 공백에서 뺀다. `reason` 은 브라우저가 보내는 믿을 수 없는 값이라 원래 로그·지표에만 쓰는데 이것이 유일한 예외다 — 거짓이어도 durable 이 작아져 브라우저가 더 보낼 뿐이다.
- 안 한 것: 첫 STOMP 처리(약 150ms) 데우기. 인증·세션을 타는 가짜 STOMP 를 기동에 끼우는 것은 비용 대비 위험이 크다고 봤다.
- 시험: #276 단위 시험 넷(켜짐이면 1회 · 꺼짐이면 안 부름 · 403 이어도 안 던짐 · 응답이 안 오면 상한까지만). #279 는 새 시험이 빨간 것(5,003ms)을 먼저 본 뒤 통과시켰다. 둘 다 로컬 `spotlessCheck build` 를 통과했고 #276 은 codex 적대적 리뷰에서 코드 결함이 없었다. 검사 프로필은 버킷이 비어 실제 S3 호출 경로는 운영에서만 돈다.
- 운영 확인(td:47, 2026-09-27 11:18 UTC, 녹음 10분 유지 중 배포): dev 머리 `e8e6c183` 에는 APP-721 이 섞여 있어 빼고 `919c3b00` 을 냈다. 표의 값 외에 기동 데우기의 LIST span 은 675ms·982ms 였다 — 첫 호출 비용을 기동 때 치렀다. 드레인은 1회(epoch 1→2), 옛 태스크 flush 471ms·`providerFinishMs` 385ms 였고 새 태스크 부착은 0.52초 뒤였다. 데우기 뒤 두 번째 호출도 아직 덜 데워진 것으로 보인다 — 207ms 가 기준에 못 미친 원인은 미확인이다(연결 풀·다른 접두어·자격 갱신 등이 후보). 녹음 중지 `providerFinishMs` 457ms, ERROR 없음.
- #279 는 td:48(`b97bb57c`, 2026-09-27 12:07 UTC 시작·12:14 UTC `COMPLETED`)부터 나갔다. 그 뒤 잰 첫 재부착 LIST span 은 이슈에 없다 — 미확인.

## server 가 내보내는 지표 (APP-713)

로그 regexp 로 재던 SLI 를 메트릭으로 옮겼다(server#268, 운영 td:44 `6152824a` 2026-09-27). 전부 `TranscriptionMetrics` 가 `Metrics.globalRegistry` 로 낸다 — 주입 레지스트리는 운영 Prometheus 에 닿지 않는다(APP-405). Prometheus 이름은 점이 밑줄로, 카운터는 `_total`, 타이머는 native histogram(`histogram_quantile`·`histogram_fraction`)이다.

| 지표 | 타입 · 태그 | 무엇 |
|---|---|---|
| `transcription.reattach.gap` | Timer · `reason` | 다시 붙을 때 web 이 보고한 끊겨 있던 시간(`disconnectedMs`). `initial` 과 값 없는 부착은 뺀다. ⚠ 드레인 재부착은 web 이 reattach 를 받자마자 connect 해 늘 0 에 가깝다 — 체감 시간은 `reattach.duration`, SLO 는 `reattach.completed` 로 본다(APP-716) |
| `transcription.reattach.duration` | Timer · `reason` | 사용자가 기다린 재부착 시간 = web 의 `disconnectedMs` + 이 서버에서 소켓이 열린 뒤 connected 를 보내기까지. 두 구간 모두 한 서버 안의 경과라 서버 간 시계 차가 없다. 과소 추정 — 새 소켓의 TCP·TLS·업그레이드 왕복과 connected 가 브라우저에 닿는 시간이 빠진다. `initial`·드레인이 돌려보낸 부착·밀려난 부착·connected 전송 실패는 재지 않는다(APP-716) |
| `transcription.reattach.completed` | Counter · `reason`, `slo=met\|missed` | 위 시간이 3초 이내면 `met`. SLO 「재연결 ≤3초」 = `met / (met + missed)`, 목표 99%·30일(D-33). 타이머와 달리 기동 때 0 으로 나가므로 배포 직후에도 `increase()` 에 잡힌다(APP-716) |
| `transcription.session.sealed` | Counter · `seal`, `cause`, `traffic` | 세션의 **첫** 봉인에서 한 번, 트랜잭션 커밋 뒤. 워치독과 스트림이 둘 다 봉인해도 한 번. `cause` 는 아래 「봉인 까닭」(APP-755) |
| `transcription.audio.lost` | Counter(ms) | 받았는데(번호가 매겨졌거나 전사됐는데) 봉인 시점에 S3 에 없는 소리. ACK 로 확인된 번호와 캡처만 뛴 구간(백그라운드)은 세지 않는다. `lost > 0` 이면 TRUNCATED 이지만, TRUNCATED 가 곧 유실은 아니다(stop 없이 접힌 세션) |
| `transcription.gap.duration` | Counter(ms) · `kind` | 전사 공백 행이 **새로 늘어난 길이**만 더한다(같은 구간 재기록을 두 번 세지 않게) |
| `transcription.session.active` | Gauge | 이 인스턴스에서 지금 열린 Soniox 연결 수. 인스턴스 합이 동시 스트림 — 동시 한도 50(09-28 상향, D-19). 넘김 동안은 회의당 둘(D-32) |
| `transcription.final.latency` | Timer | 발화 끝 소리를 실은 조각이 서버에 들어온 시각 → 확정 행 저장. 옛 `transcription.completed.latency`(부착 뒤 경과였다)를 바꿨다. ⚠ 끝점(`<end>`) 기준이라 쉼 없는 발화에서 확정이 빨라진 것(D-28)은 이 값에 안 보인다 — td:46 전후 p50 0.73초 그대로 |

비용 `transcription.audio.estimated_cost_usd` 는 td:44 부터 Soniox 단가(시간당 $0.12)다. 받은 바이트를 녹음 시간으로 바꿔 단가를 곱하는데, **APP-779 전까지 그 환산이 초당 48,000 byte(24kHz 시절 값)였다** — 8/18 Soniox 전환부터 녹음은 16kHz·16bit·모노(초당 32,000 byte)라 시간을 1.5배 짧게 쟀다. 그래서 과거 값을 읽을 때 이렇게 고친다.

- td:44 ~ APP-779 배포 전: 실제의 **2/3** 다(1.5 를 곱하면 맞다). 운영 9/28~10/1 실측 비율 0.6667.
- 8/18 ~ td:44 전: 옛 단가($0.0065/분)와 겹쳐 실제의 **약 2.17배** 다(0.0065 ÷ 0.002 × 2/3). 앞서 적었던 「약 3.25배」는 단가 차이만 본 값이다.
- APP-779 배포 뒤: 환산을 `CaptureContract` 에서 계산하므로 녹음 형식이 바뀌어도 따라간다.

⚠ **카운터는 기동 때 알려진 태그 조합마다 0 으로 내보낸다(APP-716)** — 등록만으로는 OTel 이 계열을 안 내보내 `increment(0.0)` 을 한다. 그래서 봉인·중단·유실의 첫 증가도 `increase()` 에 보인다. **타이머(`final.latency`·`session.duration`·`reattach.*`)는 그대로다** — 새 태스크의 첫 기록이 `increase()`/`rate()` 에서 빠지므로 배포 직후에는 `reattach.completed` 카운터나 원값(`histogram_count`·`histogram_sum`)을 본다.

대시보드: Grafana `heymoa` 폴더 「실시간 전사」(APP-715).

#### 대시보드를 만들며 찾은 것 (APP-715)

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

- 2026-09-27 Grafana Cloud `heymoa` 폴더에 넷을 만들었다: 운영 개요(`heymoa-overview`)·실시간 전사(`heymoa-transcription`)·AI 분석(`heymoa-ai-pipeline`)·인프라(`heymoa-infra`). 코드 변경은 없다. 배포 표시선은 Flyway validated·uvicorn startup 로그이고, 쿼리 58개를 전수 점검 스크립트로 검수했다.
- ai `db_client_connections_usage` 는 idle 이 90까지 불어나 믿을 수 없어 패널에서 뺐다.
- server CPU 가 09-27 02시(td:42) 뒤 100% 순간치가 잦다 — 미조사.
- 라우트 `/*` 는 매칭 없는 401·302 다(하루 약 500건).

### 봉인 까닭 `cause` (APP-755)

`transcription_session_sealed_total` 의 `cause` 는 봉인한 자리가 붙인다. 값은 server `SealCause` 한 곳에 있고, 태그는 소문자 이름이다.

| `cause` | `seal` | 붙는 자리 |
|---|---|---|
| `stopped` | COMPLETE | 스트림이 `stop` 을 받아 봉인했고 마지막 조각까지 다 받았다 (`TranscriptionStreamHandler` stop) |
| `stop_incomplete` | TRUNCATED | 같은 `stop` 봉인인데 판정이 TRUNCATED — `SealCause.judged` 가 `stopped` 를 바꾼다 (`TranscriptionSessionLifecycleHandler` 봉인). **0 이 목표인 것은 이것 하나** |
| `ended_while_recording` | TRUNCATED | 녹음 세션이 열린 채 회의가 끝났다. 닫은 사유가 `MEETING_ENDED` 일 때 — `InterruptOpenTranscriptionSessionHandler`(회의 종료) 또는 스트림 `fold` |
| `abandoned` | TRUNCATED | stop 없이 떠났다. 닫은 사유가 그 밖(워치독·같은 탭의 새 시작, `HEARTBEAT_TIMEOUT`)일 때 — `InterruptOpenTranscriptionSessionHandler` 또는 스트림 `fold` |
| `settle_timeout` | TRUNCATED | 회의가 끝난 뒤 스트림 봉인이 끝내 안 와 정산이 대신 봉인했다 (`SettleTimedOutMeetingAudioHandler`) |
| `protocol_error` | TRUNCATED | 브라우저가 잘못된 프레임을 보내 서버가 끊었다 (`TranscriptionStreamHandler` 프로토콜 오류) |

`stop_incomplete` 밖의 TRUNCATED 는 사용자가 stop 없이 떠났거나 회의를 끝낸 것이라 결함이 아니다 — 참고 패널로 본다.

### 시험 트래픽 `traffic` (APP-755)

사용자 SLI 를 먹이는 계측에 `traffic`(`test`·`user`)이 붙는다. 운영검증 스크립트가 쓰는 워크스페이스를 `app.metrics.test-workspace-ids`(env `METRICS_TEST_WORKSPACE_IDS`, 쉼표 구분)에 두면 거기서 난 것이 `test` 다. prod 기본값이 `0R1Q3TMN6P4QY` 라 태스크 정의에 따로 넣을 것은 없다. 목록이 비면 전부 `user` 이고 워크스페이스를 찾는 조회도 안 한다(`TestTraffic`).

| 계측 | 태그 |
|---|---|
| `transcription_session_completed_total` | `traffic` |
| `transcription_session_interrupted_total` | `reason` `traffic` — 세션을 닫은 쪽이 한 번 센다. 워치독·새 시작·회의 종료가 닫은 녹음은 `InterruptOpenTranscriptionSessionHandler` 가 세고, 뒤늦게 접는 스트림은 안 센다 |
| `transcription_session_sealed_total` | `seal` `cause` `traffic` |
| `transcription_audio_lost_total` | `traffic` |
| `transcription_gap_duration_total` | `kind` `traffic` |
| `transcription_reattach_completed_total` | `reason` `slo` `traffic` |
| `transcription_session_duration` · `transcription_reattach_gap` · `transcription_reattach_duration` | 기존 태그 + `traffic` |
| `agentchat_relay_finished_total` (새 카운터) | `outcome` `traffic` — 기동 때 `traffic` × `outcome` 마다 0 으로 등록한다(첫 실패도 `increase()` 에 잡히게) |
| `agentchat_relay_duration` · `agentchat_approval_wait` | 기존 태그 + `traffic` |

위 카운터도 `traffic` 두 값마다 0 으로 등록된다. 사용자 패널은 `traffic="user"` 로 거른다 — 태그를 안 거는 `sum` 은 전처럼 둘을 합친다.

「0 이 목표」 패널은 두 줄이다 — `transcription_session_sealed_total{cause="stop_incomplete",traffic="user"}` 와 `transcription_audio_lost_total{traffic="user"}`. 나머지 까닭은 참고 패널이다.

## web 이 남기는 것

web 은 Vercel 에서 돌고 로그 수집 창구가 없다. 새 의존성은 들이지 않는다.

1. **connect 헤더**(server 부착 줄로 운영에 남는다) — `reconnectReason`, `disconnectedMs`, `pendingChunks`. 기존 헤더 `clientInstanceId`·`resendFromSeq` 와 같은 camelCase.
   - `reconnectReason`: `initial` · `socket_closed` · `no_receive` · `send_stalled` · `server_reattach` · `buffer_full` · `store_incomplete` · `online`
2. **콘솔 구조화 줄** — `console.info("[transcription]", event, fields)` 모양. 사건은 `phase`(상태 전이), `notice`(노랑·멈춤 표시와 해제), `reconnect`(시도·결과·대기), `ack`(10초 없음 시작·끝), `stop`(대기 시간·결과), `offline`/`online`. 오디오 조각 단위 줄은 남기지 않는다. lab·docker Playwright 가 콘솔을 모아 시험 보고서에 넣는다.

## 시험과 운영에서 쓰는 LogQL

한 녹음을 시간순으로:

```logql
{service_name="heymoa-server"} | scope_name=~"com.heymoa.transcription.*" |= "sessionId=<ID>"
```

끊김 이유 분포(7일):

```logql
sum by (reason) (count_over_time({service_name="heymoa-server"} |= "전사 부착: " | regexp "reason=(?P<reason>[a-z_]+)" [7d]))
```

> **구현에서 바뀜**: 거르는 문자열이 `"전사 부착"` 이면 `전사 부착 끝`·`전사 부착을 다른 서버로 넘깁니다`·`전사 부착 옮기기 끝` 까지 걸린다. 콜론까지 붙여 `"전사 부착: "` 로 거른다.

부착이 끝난 까닭 분포(7일):

```logql
sum by (cause) (count_over_time({service_name="heymoa-server"} |= "전사 부착 끝: " | regexp "cause=(?P<cause>[a-z_]+)" [7d]))
```

배포 한 번의 드레인(최대 시간):

```logql
{service_name="heymoa-server"} |~ "서버가 내려가 전사 부착을 옮깁니다|전사 부착을 다른 서버로 넘깁니다|전사 부착 옮기기 끝"
```

업체 상태 전이와 공백:

```logql
{service_name="heymoa-server"} |~ "전사 업체 상태: |전사 업체가 오래 멈췄습니다|전사 공백 기록: " |= "sessionId=<ID>"
```

유실 위험 사건(알림과 같은 것):

```logql
{service_name="heymoa-server"} | severity_text="ERROR" | scope_name=~"com.heymoa.transcription.*"
```

사건 이름의 최종 문자열은 APP-696·697·699(server `902fa3a2`)에서 정했고 위 표가 그것이다. 코드의 `log.` 호출을 바꾸면 이 표를 같이 고친다.
