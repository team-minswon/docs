# 봉인 판정과 S3 적재 결과가 로그에 안 남아 되짚을 수 없다

> Linear APP-424 · Done · heymoa-server, Improvement · 생성 2026-08-18 · 완료 2026-08-18
> 프로젝트: [PRO-32] 화자 분리

## 현상

봉인(`COMPLETE`/`TRUNCATED`) 결과가 `notes.recording_seal` **행에만** 남고 판정 과정이 안 남습니다. 나중에 `TRUNCATED`를 보고도 **브라우저가 멈춘 것인지 우리가 조각을 못 받은 것인지** 되짚을 방법이 없습니다.

그리고 세션 완료 로그의 `audioBytes`는 **받은** 바이트라, S3 적재가 통째로 실패해도 그대로 오릅니다 — 「소리가 실제로 남았나」에 답하지 못합니다. `audio_retained`만 보면 0/1이고 몇 개가 실패했는지는 어디에도 없습니다.

## 왜 PRO-32에 다나

코드는 PRO-31([APP-416](https://linear.app/minswon/issue/APP-416/s3-30초-조각-적재와-ack-공백-3종-유도)·417)의 것이지만 **읽을 사람이 PRO-32**입니다. [APP-419](<https://linear.app/minswon/issue/APP-419>)의 조립이 「이 회의는 조립할 게 있나 · 어디까지 왔나」를 물을 때 지금은 답할 로그가 없습니다.

PRO-31은 dev에 들어가고 프로젝트가 닫혔으므로 되열지 않습니다.

## 할 일

세션당 오브젝트 적재 성공·실패 수를 세어 **봉인 시점에 한 줄**로 남깁니다.

```
세션 오디오 봉인: sessionId=…, seal=TRUNCATED, audioSamples=…,
  captureSpanSamples=…, finalChunkSeq=null, highestChunkSeq=421,
  objectsStored=59, objectsFailed=3
```

`finalChunkSeq=null`이면 `stop`을 못 받은 것이고, 숫자가 있는데 `highestChunkSeq`가 그보다 작으면 뒤쪽 조각을 놓친 것입니다. `objectsFailed`가 그 둘과 적재 장애를 가릅니다.

**적재가 꺼진 환경(로컬)에서도 부릅니다** — `objectsStored=0`이 정상입니다.
