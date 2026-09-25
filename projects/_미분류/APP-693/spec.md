# 화자 분리·실시간 전사 업체 옵션의 설정화와 화자 분리 원문 보존

> pyannote 제출 옵션과 Soniox 시작 설정을 배포 없이 환경변수로 바꿀 수 있고, 화자 분리 업체가 돌려준 결과 원문이 회의마다 DB 에 남는다.

- 이슈: [APP-693](https://linear.app/minswon/issue/APP-693)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음 (외부 API·WebSocket 계약 무변경)
- 근거 계약: pyannote [diarize](https://docs.pyannote.ai/api-reference/diarize) · Soniox [WebSocket API](https://soniox.com/docs/api-reference/stt/websocket-api) · Soniox [endpoint detection](https://soniox.com/docs/stt/rt/endpoint-detection)
- 앞선 설계: [APP-419 spec](../../PRO-32-화자-분리/spec/APP-419/spec.md)(제출·webhook·워치독) · [APP-417 spec](../../PRO-31-실시간-전사/spec/APP-417/spec.md)(Soniox 시작 설정)
- 읽은 코드: server `3eed21b6` (구현 뒤 기록)

이 문서는 구현이 끝난 뒤 확정된 설계를 남긴다. 구현 PR 은 [heymoa-server#261](https://github.com/team-minswon/heymoa-server/pull/261).

## 문제

- pyannote `POST /diarize` 에 `url`·`webhook`·`model`·`numSpeakers`(항상 null) 넷만 보냈다. `model` 외에는 코드에 박혀 있어, 화자 수 범위·`exclusive`·신뢰도·precision-3 전용 옵션을 시험하려면 배포가 필요했다. APP-419 spec 의 열린 질문(`model`, `numSpeakers` 힌트, `exclusive`)이 실측 없이 남아 있었다.
- 결과는 `diarization` 구간만 `diarization_turns` 에 남기고 원문을 버렸다. `warning`·`exclusiveDiarization`·구간 신뢰도가 사라졌고, 업체는 결과를 24시간 뒤 지운다. 매핑을 바꾸거나 품질을 되짚을 원본이 없었다.
- Soniox 시작 설정 중 `enable_endpoint_detection`·`enable_language_identification`·`enable_speaker_diarization`·`language_hints` 가 코드에 박혀 있었다. 긴 발화가 몇 분씩 이어 붙고 겹친 말에서 무너지는 문제를 lab 에서 설정을 바꿔 가며 실험할 수 없었다.

## 설계

### 업체 옵션은 설정 한 묶음, 비운 값은 안 보낸다

- pyannote: `diarization.pyannote.options.*`(`DiarizationProperties.DiarizeOptions`). 요청 DTO `DiarizeApiRequest` 가 이 묶음을 `@JsonUnwrapped` 로 싣고, `@JsonInclude(NON_NULL)` 이라 비운 값은 키째 나가지 않는다.
- Soniox: `transcription.soniox.*`(`TranscriptionProperties.SonioxProperties`·`EndpointDetectionProperties`·`ContextProperties`). `SonioxRealtimeMessageCodec.configure` 가 null 인 옵션을 키째 뺀다.
- 키마다 `${PYANNOTE_*}`·`${SONIOX_*}` 환경변수로 재정의한다. 키·기본값·설명의 정본은 server `application.yml` 이다. 여기 옮겨 적지 않는다.

**기본값은 운영 동작을 바꾸지 않는다.** pyannote 는 출력만 늘리는 `exclusive`·`turnLevelConfidence` 둘만 켰다. 매핑(`MapSpeakersToSegmentsHandler`)은 여전히 `diarization` 만 읽는다. Soniox 는 기본값으로 만든 시작 메시지가 설정화 전 운영 메시지와 바이트까지 같다. `SonioxConfigMessageSnapshotTest` 가 그 문자열을 고정하고, 설정화 전 코드에서 먼저 초록으로 커밋했다.

### 업체가 거절할 조합은 기동에서 실패한다

업체 400 은 회의가 끝나고 제출할 때에야 난다. 그 사이 끝난 회의가 전부 화자 없이 남는다. 그래서 바인딩 때 `require` 로 던져 컨텍스트 기동을 막는다.

- pyannote(`DiarizeOptions` init): 알려진 모델만 받는다. precision-3 전용 옵션(민감도 둘·확률 셋)은 다른 모델에 줄 수 없다. `confidence` 는 precision-3 에 줄 수 없다. `numSpeakers` 는 min/max 와 같이 줄 수 없고, min 은 max 이하여야 한다. 민감도는 문서 범위 안이어야 한다.
- Soniox(`SonioxProperties` init): v5 전용 두 값(`endpoint_latency_adjustment_level`·`endpoint_sensitivity`)은 모델 이름에 `-v5` 가 없으면 비워야 한다. 엔드포인트 세 값의 범위는 기존대로 `EndpointDetectionProperties` 가 본다.

### 화자 분리 원문

`diarization_jobs` 에 열 셋을 더했다(`V20260925_2141__diarization_job_raw_result.sql`).

| 열 | 무엇 |
|---|---|
| `raw_result` jsonb | 업체 결과 원문 |
| `raw_result_origin` text | `webhook` · `poll` · `shadow-rerun` (CHECK) |
| `raw_result_at` timestamptz | 남긴 시각 |

- webhook 은 서명 검증을 통과한 원문 본문을, 워치독은 조회 응답 원문(`PyannoteApi.job` 이 `String` 을 받는다)을 `ReceiveDiarizationResultHandler.receive` 에 넘긴다. 구간 저장·매핑과 같은 트랜잭션에서 `DiarizationJob.keepRawResult` 로 남긴다. 종료 상태(성공·실패)일 때만 남기고, 상태만 온 성공 응답은 남기지 않는다.
- `shadow-rerun` 은 코드가 쓰지 않는다. 이 열이 생기기 전 노트를 운영자가 다시 돌려 손으로 넣는 값이고, 매핑에 쓰인 결과가 아니라 **다른 실행**이다. 출처를 가르지 않으면 매핑과 원문이 어긋나 보여도 이유를 알 수 없다.
- 엔티티는 `raw_result_origin` 을 enum 이 아니라 문자열로 읽는다. enum 이면 코드가 모르는 `shadow-rerun` 행을 읽는 순간 매핑이 던져 잡 전체를 못 읽는다.
- 크기 상한은 `DiarizationJob.RAW_RESULT_MAX_BYTES`. 넘으면 원문을 남기지 않고 WARN 에 바이트 수만 남기며 결과 처리는 이어 간다. 프레임 단위 확률(`confidence`·`*Probability`)을 켜면 원문이 수 MB 가 되고, 잡 행을 읽을 때마다 딸려 온다.
- 노트 삭제는 기존 `fk_diarization_jobs_note` CASCADE 로 같이 지워진다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 모델과 안 맞는 옵션을 조용히 빼고 보낸다 | 환경변수를 바꾼 사람은 그 옵션이 먹었다고 믿는다. 실험 결과가 설정과 어긋나도 아무도 모른다 |
| 업체 400 을 런타임에 받고 로그로 알린다 | 회의가 끝난 뒤에야 드러나고, 그 사이 회의가 화자 없이 남는다 |
| 원문을 별도 표에 둔다 | 잡당 한 벌이라 1:1 이고, 표를 나누면 삭제 cascade·조회가 한 단계 는다. 상한으로 행 크기를 막았다 |
| 원문을 S3 에 둔다 | 상한 안의 원문은 수백 KB 수준이라 DB 로 충분하다. 쓰기 경로에 외부 호출 하나가 늘면 같은 트랜잭션으로 묶을 수 없다 |
| `raw_result_origin` 을 enum 으로 | 위 설계의 이유 — 수작업 값 하나로 잡 조회가 깨진다 |
| Soniox 옵션 기본값을 업체 권장으로 바꾼다 | 이번 범위는 설정화다. 기본 메시지가 한 바이트라도 바뀌면 운영 전사 동작이 바뀐다. 엔드포인트 세 값은 이미 권장값과 같다 |

## 범위 밖

- `exclusiveDiarization` 을 매핑 입력으로 쓸지. 원문이 쌓인 뒤 비교해서 정한다
- pyannote `transcription`·`webhookStatusOnly`. 전사는 이미 Soniox 가 한다
- Soniox `translation`·`client_reference_id`·`context.general`·`context.translation_terms`. 지금 실험 대상이 아니다
- 실시간 화자 분리(`enable_speaker_diarization`)를 켰을 때 토큰의 `speaker` 를 읽는 일. 켜는 것은 실험용이고 서버는 그 값을 안 읽는다

## 실패와 되돌리기

- **잘못된 환경변수 조합**: 기동 실패 → 서킷 브레이커 롤백. Flyway 는 기동 실패보다 먼저 돌지만 이 마이그레이션은 열 추가뿐이라 옛 코드와 공존한다.
- **Soniox `max_non_final_tokens_duration_ms`**: 문서 본문에 없고 오류 메시지로만 존재가 드러나 범위를 검증하지 않는다. 범위 밖이면 세션마다 업체가 거절한다. 기본은 비어 있어 보내지 않는다.
- **v5 판정**: 모델 이름의 `-v5` 로 한다. v5 가 아닌 새 모델이 같은 옵션을 지원해도 기동이 막힌다 — 그때 판정을 고친다.
- **원문이 jsonb 로 안 들어가는 경우**: 원문 저장은 구간 저장과 같은 트랜잭션이라, 원문 INSERT 가 실패하면 그 결과 전체가 롤백되고 워치독이 24시간 안에 다시 주워 온다. 업체 원문은 서명·파싱을 통과한 JSON 이라 이 경로는 확인된 적 없다.
- **되돌리기**: 코드는 이전 SHA 로 재배포. 열은 마이그레이션 SQL 주석의 DROP 문. 쌓인 원문은 잃는다.

## 성공 기준

- 기본 설정의 pyannote 요청에 `exclusive`·`turnLevelConfidence` 가 실리고 `null` 키가 없다 (`AssembleDiarizationJobServiceIT`)
- 기본 설정의 Soniox 시작 메시지가 설정화 전과 같다 (`SonioxConfigMessageSnapshotTest`)
- 잘못된 조합에서 컨텍스트 기동이 실패한다 (`DiarizationPropertiesTest`·`SonioxConfigMessageSnapshotTest`)
- webhook·워치독 두 경로 모두 원문이 출처와 함께 남는다 (`PyannoteWebhookApiTest`·`RecoverStaleDiarizationJobsServiceIT`)
- 운영: 다음 회의가 끝난 뒤 그 노트의 `diarization_jobs.raw_result_origin` 이 `webhook` 또는 `poll` 이다
