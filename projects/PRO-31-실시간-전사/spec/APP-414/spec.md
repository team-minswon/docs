# APP-414 — 데이터 모델과 STOMP 계약

> [PRO-31 실시간 전사](../../prd.md) · 담당 heymoa-server · **나머지 넷이 전부 이 위에 올라간다**

회의 하나가 여러 세션으로 갈려도 좌표가 안 밀리게 **스키마와 계약을 먼저 놓는다.**
`APP-415`~`APP-418`은 이 문서가 정한 열과 메시지를 쓴다.

**선행 없음.** 형식을 유지하기로 해서 실측 관문이 사라졌다 — 지금 바로 착수할 수 있다.

## 정한 것

| 무엇 | 어떻게 | 왜 |
|---|---|---|
| **형식을 안 바꾼다** | PCM16 **16 kHz** mono. 지금 24 kHz에서 내리기만 한다 | 컨테이너를 들이면 헤더·재시작·파싱·브라우저 차이가 전부 따라온다. 상행도 **394 → 266 kbps로 오히려 준다** |
| **좌표 정본** | `바이트 ÷ 2` = 샘플 수 | 파싱도 실측도 없다. **바이트 오프셋이 곧 샘플 오프셋** |
| **조각이 자기 자리를 싣는다** | `chunkSeq`(몇 번째) + `captureSamples`(언제) | 번호만으로는 백그라운드로 못 잡은 20초를 못 잡아낸다 — 번호는 이어진다 |
| **`sample_rate`를 세션에 둔다** | 열로 저장하고 좌표 변환이 그 값을 읽는다 | 나중에 값을 바꿔도 **옛 세션의 좌표가 안 밀린다** |
| **총 샘플 수를 클라이언트가 안 보낸다** | 종료 시 **마지막 `chunkSeq`만** | 브라우저에게 물으면 추측이 계약으로 굳는다 |
| **상태 전이는 단일 조건부 UPDATE** | `UPDATE … WHERE id = ? AND status = 'ACTIVE'`. 0행이면 남이 먼저 닫았다 | 읽고 비교하고 쓰면 그 사이가 비어 TOCTOU다 |
| **~~S3 key에 generation~~** | `…/{sessionId}/{objectSeq}` | **2026-08-18 철회.** 세션당 쓰는 사람이 하나뿐이라 갈릴 일이 없다 |
| **공백 표를 안 만든다** | 셋 다 세션·오브젝트에서 유도 | 유도되는 것을 저장하면 두 곳이 갈라진다 |
| **기존 데이터를 안 지운다** | 벽시계로 좌표 재구성 | `meeting_item_evidence` **718건**이 산다 |

## 스키마

```sql
-- 확장 ─────────────────────────────────────────────
ALTER TABLE notes
  ADD COLUMN recording_seal VARCHAR(16);   -- NULL(판정 전) | COMPLETE | TRUNCATED
ALTER TABLE notes ADD CONSTRAINT ck_notes_recording_seal
  CHECK (recording_seal IS NULL OR recording_seal IN ('COMPLETE','TRUNCATED'));
-- recording_manifest 를 두지 않는다. audio_objects 가 불변이라 다시 읽으면 같은 답이다

ALTER TABLE transcription_sessions
  ADD COLUMN sample_rate           INT,           -- 16000
  ADD COLUMN channel_count         INT,           -- 1
  ADD COLUMN note_offset_ms        BIGINT,        -- 회의 축에서 이 세션이 시작한 자리
  ADD COLUMN audio_samples         BIGINT,        -- 소리가 있는 샘플 수. 받은 바이트 ÷ 2
  ADD COLUMN capture_span_samples  BIGINT,        -- ★ 회의 축 길이. audio_samples + 그 안의 공백
  ADD COLUMN final_chunk_seq       INT,           -- 정상 종료 때 클라이언트가 준 값
  ADD COLUMN anchor_at             TIMESTAMPTZ,   -- 회의 축 원점의 실제 시각
  ADD COLUMN anchor_uncertainty_ms BIGINT,
  ADD COLUMN last_chunk_at         TIMESTAMPTZ;   -- 워치독이 읽는다

ALTER TABLE transcript_segments
  ADD COLUMN note_id      VARCHAR(13),   -- 소속이 세션 → 노트로 옮겨진다
  ADD COLUMN utterance_id VARCHAR(13),   -- partial 을 이어 붙일 키
  ADD COLUMN tokens       JSONB;         -- 원본 토큰. 단어별 시각과 confidence
-- started_at_ms · ended_at_ms 의 의미가 세션 기준 → 회의 기준으로 바뀐다
-- sequence 의 범위도 세션 내 → 노트 내로 바뀐다
-- uncertainty_ms 를 두지 않는다 — captureSamples 로 좌표가 정확해졌다

-- 신설 ─────────────────────────────────────────────
CREATE TABLE audio_objects (
  id                       VARCHAR(13) PRIMARY KEY,
  transcription_session_id VARCHAR(13) NOT NULL REFERENCES transcription_sessions(id),
  object_seq               INT    NOT NULL,
  s3_key                   TEXT   NOT NULL UNIQUE,
  bytes                    BIGINT NOT NULL,
  checksum                 TEXT   NOT NULL,
  first_chunk_seq          INT    NOT NULL,
  last_chunk_seq           INT    NOT NULL,
  capture_start_samples    BIGINT NOT NULL,          -- ★ 캡처 축에서 시작한 자리
  state                    VARCHAR(16) NOT NULL,     -- PENDING | UPLOADED | COMMITTED
  UNIQUE (transcription_session_id, object_seq),
  CHECK (bytes % 2 = 0),
  CHECK (state IN ('PENDING','UPLOADED','COMMITTED'))
);
CREATE INDEX ix_audio_objects_session_capture
  ON audio_objects (transcription_session_id, capture_start_samples);
```

**신설이 하나뿐이다.** 초안의 `media_epochs`·`media_spans`·`media_gaps`가 전부 사라졌다 —
앞의 둘은 컨테이너 때문에 생긴 표였고, `media_gaps`는 셋 다 유도된다는 걸 뒤늦게 알았다.

### 세션의 길이가 둘인 이유

| 값 | 무엇 | 쓰는 곳 |
|---|---|---|
| `audio_samples` | **소리가 있는** 샘플 수 | S3 · 조립 · 과금 |
| `capture_span_samples` | 캡처 시작부터 끝까지 | **회의 축 길이** |

```
capture_span_samples ≥ audio_samples
차이 = 그 세션이 잃은 소리 (capture · upload 공백의 합)
```

**다음 세션의 `note_offset_ms`는 `capture_span_samples` 합에서 나온다.** `audio_samples`로
더하면 잃은 만큼 뒤가 당겨진다.

### 좌표 변환

```
세션 내 캡처 샘플 s ↦ 회의 축 ms = session.note_offset_ms + s × 1000 / session.sample_rate
```

`s`가 **오디오 샘플이 아니라 캡처 샘플**이다. 역변환은 항상 `floor`.

### 공백은 표가 아니라 빈칸이다

```
공백 = 다음.capture_start_samples − (이전.capture_start_samples + 이전.bytes ÷ 2)

  chunk_seq 가 이어져 있다  →  CAPTURE   (브라우저가 못 잡았다)
  chunk_seq 에 구멍이 있다  →  UPLOAD    (우리가 못 받았다)
  세션과 세션 사이          →  PAUSE     (사람이 중지했다)
```

`gapId`는 저장된 행이 없으므로 **유도한 구간에서 결정적으로** 만든다 — 같은 회의를 두 번
조회하면 같은 값이어야 화면의 key가 안 흔들린다. 권장: `{sessionId}:{kind}:{startSamples}`의 해시.

## STOMP 계약

원본은 [`contracts/specs/asyncapi-web-server.yml`](../../../../contracts/specs/asyncapi-web-server.yml).
지금 채널에서 **바뀌는 것만** 적는다.

### 클라이언트 → 서버

**`/app/transcription-sessions/{sessionId}/audio`** — 헤더가 **둘**이다.

| 헤더 | 타입 | 무엇 |
|---|---|---|
| `chunkSeq` | int ≥ 0 | 세션 안에서 0부터 1씩. **몇 번째 조각인가** |
| `captureSamples` | int ≥ 0 | 이 조각의 첫 샘플이 세션에서 몇 번째인가. **언제인가** |

본문은 PCM16 little-endian. **짝수 바이트 제약이 살아 있다.**

**`/app/transcription-sessions/{sessionId}/stop`** — 본문이 생긴다.

```json
{ "finalChunkSeq": 421 }
```

**`/app/transcription-sessions/{sessionId}/commit`은 사라진다** — 커밋 단위가 없어졌다.

### 서버 → 클라이언트

`/user/queue/transcription-sessions/{replyId}/events`에 둘을 더한다.

```json
{ "type": "ack", "throughChunkSeq": 300 }
```
`throughChunkSeq`까지 **내구 쓰기가 끝났다.** 누적값이라 조각마다 안 보내도 된다.
**ACK는 소리의 내구성만 증명한다** — 그 구간의 전사가 저장됐다는 뜻이 아니다.

```json
{ "type": "capture_state", "state": "DEGRADED" }
```
`LIVE` · `DEGRADED`(소리는 남고 전사만 끊김) 둘. ~~`LOST`~~ 는 **2026-08-18 뺐다** — 조각을 안 보내는 당사자가 그 브라우저라 이미 알고 있고, 정말 네트워크가 끊긴 경우엔 그 말이 닿지도 않는다.
**`DEGRADED`는 살아 있는 동안만 존재한다** — 회복하면 사라지고 조회 응답에 안 남는다.

`final` 이벤트도 바뀐다.

| 필드 | 변화 |
|---|---|
| `transcriptionSessionId` | **제거.** 화면이 세션을 알 필요가 없다 |
| `startedAtMs` · `endedAtMs` | 의미가 **세션 기준 → 회의 기준** |
| `sequence` | 범위가 **세션 내 → 노트 내** |
| `speakerLabel` | **추가.** PRO-32가 채운다. `null` 허용 |

**`encoder_restart`와 `epoch_end`는 없다.** 인코더가 없어서 재시작할 것이 없고, 세션 종료가 곧 `epoch_end`다.

## `GET /v1/notes/{noteId}/transcript`

원본은 [`contracts/specs/openapi3-server.yml`](../../../../contracts/specs/openapi3-server.yml).
전체 스키마는 [api.md](api.md)에 있다. **응답 하나에 다 담는 이유**는 화면이 필요한 것이
한 회의의 시간축 전체이기 때문이다 — 따로 조회하면 네 응답의 시각이 어긋난 순간이 그려진다.

| 필드 | 지금 | 개정 |
|---|---|---|
| `segments[].transcriptionSessionId` | 있다 | **제거** |
| `segments[].startedAtMs` · `endedAtMs` | 세션 기준 | **회의 기준** |
| `segments[].sequence` | 세션 내 | **노트 내** |
| `segments[].speakerLabel` | — | 신설 |
| `gaps[]` · `recording` · `diarization` | — | 신설 |

**오류 코드를 새로 만들지 않는다.** 봉인 안 된 회의도 `seal: OPEN`으로 정상 응답한다.

## 마이그레이션 — Flyway `V25`

### 지금 무엇이 틀려 있나

2026-08-17 운영 RDS(`heymoa-postgres`, Postgres 18.4) 실측이다.

| | |
|---|---|
| notes · sessions | 43 · 102 (COMPLETED 55 · **INTERRUPTED 47**) |
| transcript_segments | **11,240** |
| meeting_items · **meeting_item_evidence** | 370 · **718** |
| 전사 있는 노트 | 37 — 그중 **21개가 다세션** |
| `started_at`·`ended_at` NULL · 역전 · 겹침 | **0 · 0 · 0** |

다세션 노트는 **세션마다 시각이 00:00으로 되돌아간다.** 세션 10개짜리 노트에서 1시간짜리와
35분짜리가 화면에 겹쳐 그려지고 있다.

### 무엇을 하나

```sql
-- 1. 열 추가 (위 스키마)

-- 2. 세션마다 회의 축 원점
--    note_offset_ms(N) = Σ (session_i.ended_at − session_i.started_at)  for i<N
--    세션 길이만 더하고 사이는 안 더한다 — 중지는 회의 축에서 제외다

-- 3. 세그먼트 좌표 이동 + 노트 내 sequence 재번호
--    started_at_ms += 그 세션의 note_offset_ms
--    sequence = row_number() OVER (PARTITION BY note_id ORDER BY session.started_at, sequence)
```

**`id`를 안 건드린다.** `meeting_item_evidence`가 `transcript_segment_id`를 참조하므로
id가 바뀌면 근거가 끊긴다.

| 옮기는 것 | |
|---|---|
| `anchor_at` | `session_0.started_at` |
| 봉인 | `COMPLETE` + `audioRetained=false` — 「전사는 있고 소리는 없다」 |
| `diarization` | `NOT_REQUESTED` |
| `tokens` · `utterance_id` · `capture_span_samples` | NULL |

**공백 행은 안 만든다.** 세션 사이 공백 64건 중 하루 이상이 3건(최대 2.5일)이고,
옛 데이터는 `end_reason`이 있어도 「사람이 눌러 멈춤」과 「끊겨서 죽음」이 안 갈린다.
좌표는 안전하다 — 중지는 축에서 빠지므로 2.5일이 좌표를 안 부풀린다.

### 되돌리기

```sql
-- transcript_segments.transcription_session_id 가 남으므로 역산된다
UPDATE transcript_segments g SET started_at_ms = g.started_at_ms - s.note_offset_ms, …
  FROM transcription_sessions s WHERE s.id = g.transcription_session_id;
```

이 SQL을 **마이그레이션 파일 주석에 같이 적는다.** Flyway 커뮤니티판에는 undo가 없다.

### 배포 절차

```bash
# 1. 배포 직전에 스냅샷 (미리 찍으면 그때까지 데이터가 바뀌어 쓸모없다)
aws rds create-db-snapshot \
  --db-instance-identifier heymoa-postgres \
  --db-snapshot-identifier heymoa-pre-pro31-v25
```

| | |
|---|---|
| 스냅샷 비용 | 할당 20 GB의 100%까지 무료인데 **DB가 15 MB**다. 사실상 0원 |
| **지울 것** | 수동 스냅샷은 **지울 때까지 남는다.** 안정되면 지운다 |
| 체크섬 | 한 번 돌면 파일을 못 고친다. **스냅샷을 복원해 먼저 돌려 본다** |
| 11,240행 | UPDATE 한 방이면 끝난다. 앱 기동을 안 막는다 |

## 하는 것

1. 위 DDL을 Flyway `V25`로 (마이그레이션 포함)
2. 상태 전이 단일 조건부 UPDATE 헬퍼
3. `asyncapi-web-server.yml` 개정 — `captureSamples` 헤더 · `ack` · `capture_state` · `stop` 본문 · `commit` 제거
4. `openapi3-server.yml` 개정 — `TranscriptResponse` 전면 교체
5. 좌표 변환 유틸 (캡처 샘플 ↔ 회의 축 ms) + 단위 테스트

## 안 하는 것

- **`media_epochs`·`media_spans`를 만들지 않는다** — 인코더가 없으니 「인코더 한 실행」이 없다
- **유실량을 열로 저장하지 않는다** — `chunk_seq` 구멍에서 유도한다
- **확정 토큰 저널을 만들지 않는다** — 소리가 S3에 남아 다시 전사할 수 있다
- **공급자 추상화를 두지 않는다** — Soniox에 붙여 짜고 바꿀 때 고친다

## 다 됐다고 판단하는 기준

| | 해 본다 | 이렇게 나와야 한다 |
|---|---|---|
| D1 | `V25`를 스냅샷 복원본에 돌린다 | 11,240행이 전부 옮겨지고 **evidence 718건이 그대로** |
| D2 | 다세션 노트 21개의 좌표를 본다 | 세션이 **겹치지 않고** 시각이 단조 증가 |
| D3 | 역산 SQL을 돌린다 | 마이그레이션 전 값과 **정확히 일치** |
| D4 | 옛 세대로 `UPDATE`를 시도한다 | **0행.** 즉시 중단 |
| D5 | `GET /transcript`를 옛 노트로 부른다 | `audioRetained: false` · `gaps: []` · `diarization.status: NOT_REQUESTED` |

## 확인 못 한 것

| 무엇 | 어떻게 닫나 |
|---|---|
| ~~`generation`을 언제 올리나~~ | **2026-08-18 닫힘 — 안 만든다.** 한 세션의 쓰는 사람이 하나뿐이라 펜싱할 대상이 없다. [APP-416](../APP-416/spec.md#세대-펜싱을-두지-않는다-2026-08-18) |
| `ack` 주기 | 30초 적재마다인지 더 자주인지. `APP-416`이 정한다 |
| `gapId` 해시 방식 | 결정적이기만 하면 된다. 구현 때 고른다 |
