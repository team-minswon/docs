# Soniox 예상 비용 지표가 실제의 2/3로 집계되는 문제

> server 의 `transcription.audio.estimated_cost_usd` 는 받은 오디오 바이트를 녹음 시간으로 바꿔 Soniox 단가를 곱한다. 그 환산 값이 24kHz 시절 초당 48,000 byte 로 남아 있어, 16kHz 로 바뀐 뒤 시간을 1.5배 짧게 쟀다. 환산 값을 녹음 계약에서 계산하게 고친다.

- 이슈: [APP-779](https://linear.app/minswon/issue/APP-779)
- 프로젝트: 없음(미분류)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음
- 구현: heymoa-server PR #308
- 관측 문서 정정: [PRO-51 observability.md](../../PRO-51-실시간-전사-끊김-복구/docs/observability.md) 「비용」 문단

## 문제

`TranscriptionMetrics.audioReceived` 가 녹음 조각을 받을 때마다 `받은 byte ÷ (초당 byte × 60) × 분당 단가` 를 카운터에 더한다. 초당 byte 가 `PCM_BYTES_PER_SECOND = 48_000` 으로 박혀 있었다.

| 시기 | 녹음 형식 | 환산 값 | 단가 | 지표 ÷ 실제 |
|---|---|---|---|---|
| 7/15 OpenAI 도입(`dd1ac49b`) | 24kHz | 48,000 | $0.017/분 | 1 |
| 7/17 ElevenLabs(`9dcff383`, `pcm_24000`) | 24kHz | 48,000 | $0.0065/분 | 1 |
| 8/18 Soniox 전환(`ec83f627`) ~ | 16kHz·16bit·모노 | 48,000 | $0.0065/분 | 약 2.17 |
| 9/27 단가 수정(`42fd6070`, PRO-51) ~ 이 수정 | 16kHz·16bit·모노 | 48,000 | $0.002/분 | **0.6667** |

- 실측: 운영 Grafana 에서 9/28~10/1 `sum(increase(estimated_cost_usd_total[3d])) / (sum(increase(audio_bytes_total[3d])) / 1920000 * 0.002)` = 0.6667. 그 3일 실제 녹음 약 2,356분 — 지표는 $3.1, 실제 약 $4.7.
- 8/18~9/27 의 2.17 은 계산값이다(0.0065 ÷ 0.002 × 2/3). 따로 재지 않았다.
- 실제 Soniox 청구액과는 무관하다. 틀린 것은 「heymoa · 운영 개요」·「heymoa · 실시간 전사」의 「Soniox 비용」 패널이 보여 주는 추정치다. 이 지표를 쓰는 알람은 없다.

## 고친 방식

- 환산 값을 `CaptureContract.SAMPLE_RATE × CHANNEL_COUNT × BYTES_PER_SAMPLE` 에서 계산한다. 녹음 형식을 바꾸면 지표가 따라간다 — 이번 버그가 「형식은 바꾸고 지표는 남은」 것이라 같은 자리를 다시 밟지 않게 했다.
- 검사 `TranscriptionMetricsTest` 는 같은 상수로 만든 「1분」(`48_000 * 60`)을 넣어 되읽기만 했다. 실제 1분 `1_920_000` byte 를 넣도록 바꿨다. 고치기 전 코드에서 `0.0013333` 으로 실패하는 것을 먼저 확인했다.

## 안 한 것

- 지난 데이터 보정 — 카운터라 되돌릴 수 없다. 관측 문서에 시기별로 곱할 비율을 적었다.
- 바이트 대신 업체 스트림 시간으로 비용을 재는 방식 — 맞는 환산 값이면 지금 방식으로 충분하다.

## 확인할 것 (배포 뒤)

위 비율 쿼리를 `[1d]` 로 돌려 1.0 이 나오는지 본다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

- 오차의 크기: 실제 녹음 1시간(115.2MB)을 40분으로 보고 비용을 $0.08 로 셌다. 실제 단가로는 $0.12 다.
- 구현: heymoa-server PR #308 → dev squash `4ba3444e`. 바뀐 파일은 `TranscriptionMetrics.kt` 와 `TranscriptionMetricsTest.kt` 둘이다.
- 고친 순서: 검사부터 바꿨다 — `audioReceived(1_920_000)`(실제 1분)이면 $0.002. 옛 코드에서 $0.00133 으로 실패하는 것을 확인한 뒤 `PCM_BYTES_PER_SECOND` 를 `CaptureContract` 의 곱(32,000)으로 바꾸자 같은 검사가 통과했다(8/8).
- 시험: 로컬 `spotlessCheck build`(JDK 25 컨테이너)는 2,327건 중 실패 1건이다. 무관한 `DeleteNoteServiceIT` 로, 손대지 않은 origin/dev 에서도 2/2 실패한다(기대 나노초와 DB 마이크로초 비교). PR CI 「Build and format」 통과. codex 리뷰 2회(`gpt-5.5` · `gpt-6-sol`) 지적 0건.
- docs: docs#132 가 PRO-51 `observability.md` 「비용」 문단에 시기별로 과거 값을 읽는 법(9/27~배포 전 ×1.5, 8/18~9/27 ÷ 약 2.17)을 적고 기존 「약 3.25배」를 바로잡았다.
- 남은 것: 배포 뒤 확인(위 비율 쿼리가 1.0 인지)이 남았다. 이슈를 닫은 2026-10-01 에는 아직 배포 전이었다(배포는 손으로 한다). 이후 확인했는지는 기록이 없다 — 미확인. 지난 데이터는 카운터라 보정하지 않았다.
