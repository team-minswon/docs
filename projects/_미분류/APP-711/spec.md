# 노트 삭제를 녹음 파일과 ai 데이터까지 번지게 하고, 지운 노트로 알람이 울리지 않게

> 사용자가 노트를 지우면 server DB 뿐 아니라 S3 녹음과 ai DB 의 그 노트 행도 끝내 지워진다. 지운 노트 때문에 ai 가 ERROR 를 내지 않는다.

- 이슈: [APP-711](https://linear.app/minswon/issue/APP-711)
- 프로젝트: 없음(미분류)
- 영향받는 서비스: heymoa-server · heymoa-ai · AWS(SQS · IAM)
- 계약 변경: 새 큐 메시지 `NOTE_DELETED`(server → ai). HTTP 계약 없음
- 근거 계약·ADR: 아웃박스(PRO-47 [큐 규격](../../PRO-47-SQS-도입/docs/큐-규격.md), [APP-589 인프라](../../PRO-47-SQS-도입/spec/APP-589/infra.md)). 기준은 [slo.md](../../PRO-51-실시간-전사-끊김-복구/docs/slo.md) 「노트 삭제」 D1 · D2 · D3, 정리 p99 ≤ 10분
- 읽은 문서: docs `origin/main`
- 구현: heymoa-server PR #297 (머지 `4dbdb136`) · heymoa-ai PR #190 (머지 `9e8fb732`)

## 문제

| 사실 | 근거 |
|---|---|
| `DeleteNoteService` 는 한 트랜잭션에서 `notes` 행을 지우고 FK cascade 가 server 행을 지운다. S3 삭제 코드는 server 어디에도 없다 | 코드 |
| S3 `notes/{noteId}/sessions/…pcm` · `notes/{noteId}/merged/{jobId}.flac` 가 남는다 | 09-27 노트 13개에 805개 약 128MB |
| ai `live_context_progress` · `live_context_attempts` · `transcript_units`(→ `transcript_unit_segments`) · `candidate_index` · `transcript_embeddings` · `meeting_analysis_runs`(note_id 열 없음, `request_id` 로만) 행이 남는다 | 09-27 1,038행 |
| 삭제 순간 조립 중이면 합본을 올린 뒤 잡이 사라져 고아 `merged/*.flac` 가 생긴다 | 코드 |
| ai 가 404 `NOTE_NOT_FOUND` 를 노트당 첫 번 ERROR 로 남긴다 → #alert | `observability/live_dispatch.py:74-76` · `proposal_changes.py:216-221`, 09-27 13줄 · 09-29 1줄 |

## 설계

```mermaid
flowchart LR
    D["DeleteNoteService<br/>한 트랜잭션"] -->|"outbox NOTE_AUDIO_PURGE ×2<br/>곧바로 · lease+여유 뒤"| P["발행기<br/>S3 목록→1,000개씩 삭제"]
    D -->|"outbox NOTE_DELETED"| Q["SQS heymoa-ai<br/>→ heymoa-ai-dlq"]
    Q --> C["ai 소비자<br/>tombstone + 행 삭제 한 트랜잭션"]
```

**server**
- 삭제 트랜잭션 안(기존 잠금 · 검사 뒤, 행 삭제 앞)에서 그 노트의 회의 분석 요청 ID 를 모으고 아웃박스 세 행을 쓴다. 롤백이면 셋 다 없다.
  - `NOTE_AUDIO_PURGE` 곧바로 한 행, `deferUntil(now + diarization.lease-duration + 여유)` 한 행 — 둘째가 고아 합본을 줍는다.
  - `NOTE_DELETED`(`{noteId, deletedAt, analysisRequestIds}`) → 새 `Destination.AI`(큐 `heymoa-ai`).
- `NOTE_AUDIO_PURGE` 디스패처는 큐로 보내지 않고 server 가 직접 S3 `notes/{noteId}/` 를 목록 → `DeleteObjects` 1,000개씩. 멱등(빈 접두어면 성공). 실패는 발행기 재시도(10초 → 10분, 10회 뒤 FAILED + ERROR)로 수렴. 끝나면 INFO 「노트 오디오 정리 완료」(noteId · objects · lagMs).
- 페이로드 2,048자 상한: 요청 ID(26자) 약 70개. 넘으면 ID 목록을 비우고 `analysisRequestIdsTruncated=true` — ai 는 스냅샷 안 note id 로 찾는다(느린 길).

**ai**
- SQS 소비 바닥: boto3 long poll(20초), 한 번에 최대 10, 처리 성공 뒤에만 삭제, 실패는 그대로 두어 재배달 → 3회 뒤 DLQ. 모르는 `eventType` 은 WARN 후 삭제. APP-751 이 같은 바닥을 쓴다.
- `NOTE_DELETED`: 새 표 `deleted_notes(note_id PK, deleted_at, purged_at)` 에 표식을 남기고, 같은 트랜잭션에 위 표들의 그 노트 행과 `meeting_analysis_runs`(요청 ID 로)를 지운다. 두 번 받아도 같다. INFO 「삭제된 노트 정리 완료」(noteId · rows · lagMs).
- 404 `NOTE_NOT_FOUND`: 표식이 있으면 INFO + 다시 정리(메시지 뒤 되살아난 행), 없으면 WARN(메시지가 아직 안 온 정상 경합). ERROR 없음.

**인프라** — APP-589 절차 그대로: DLQ 먼저(`heymoa-ai-dlq`, 14일) → 본 큐 `heymoa-ai`(Standard, vis 2분, long poll 20초, maxReceive 3, SSE). server 태스크 롤 인라인 정책에 `heymoa-ai` Send · GetQueueUrl, ai 태스크 롤에 Receive · Delete · ChangeVisibility · GetQueueAttributes · GetQueueUrl. lab ministack 에 같은 이름.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 트랜잭션 안에서 S3 를 지우고 실패면 롤백 | S3 는 트랜잭션에 못 들어간다. 지운 뒤 커밋이 실패하면 노트는 남고 녹음만 사라진다 |
| ai 가 server 404 를 보고 스스로 지운다 | 404 는 권한·일시 오류와 섞이고, 멈춘 회의는 영영 안 묻는다(APP-710) |
| S3 수명주기 규칙 | 접두어 단위 즉시 삭제가 안 되고 규칙이 0개인 버킷에 첫 규칙을 이 일로 세우지 않는다 |
| ai 가 S3 까지 지운다 | 녹음은 server 소유. 권한을 넓히지 않는다 |

## 범위 밖

- 휴지통 · 복구, 녹음 보존 정책, 버킷 버전 관리
- 회의 분석 요청의 큐 이전 → APP-751 · 752
- Soniox · pyannote 쪽 보관 삭제(열린 질문)

## 실패와 되돌리기

- 감지: 아웃박스 `FAILED` + ERROR 「아웃박스 발행 실패」, DLQ `ApproximateNumberOfMessagesVisible`, ai WARN 「삭제 표식 없는 404」 빈도.
- 되돌리기: server 를 되돌려도 이미 쓴 아웃박스 행은 옛 코드가 모르는 eventType 이라 FAILED 로 남는다(데이터 손실 없음, 다시 배포하면 수동 PENDING). ai 를 되돌리면 큐에 쌓였다가 보존 4일 안에 다시 소비. 표 `deleted_notes` 는 남겨도 무해.
- 배포 순서: 인프라 → ai(소비자, 404 로그) → server(발행). 거꾸로면 메시지가 큐에 쌓일 뿐.

## 열린 질문

- [ ] Soniox · pyannote 가 받은 음성을 얼마나 보관하나

## 성공 기준

- [x] server 시험(먼저 빨강): 삭제하면 아웃박스 세 행이 같은 트랜잭션에 생기고 롤백이면 없다 · 정리 디스패처가 1,000개 넘는 접두어를 비우고 실패는 재시도로 남긴다 · 빈 접두어는 성공 — server #297, `./gradlew spotlessCheck build` 2,230건 통과
- [x] ai 시험(먼저 빨강): 소비자가 표들의 그 노트 행을 지우고 두 번 받아도 같다 · 표식 있는 404 는 INFO, 없으면 WARN · 처리 실패면 메시지를 지우지 않는다 — ai #190, pytest 3,249 통과(통합 포함), ruff · mypy · lint-imports 통과
- [ ] lab: 녹음 · 종료 · 분석 뒤 UI 로 삭제 → server · S3 · ai 모두 0, ERROR 0 — 대신 운영에서 실제 노트 삭제로 확인(아래 줄)
- [ ] 운영: 시험 노트 하나를 앱으로 지우고 10분 안에 S3 · ai 행 0, 아웃박스 FAILED 0, DLQ 0, 24시간 「지워진 노트」 ERROR 0 — 09-29 server td:59 · ai #190 운영에서 노트 `0RRTV937R315G` 삭제: S3 객체 71개를 2.5초에 비움(`lagMs=2545`), 20분 뒤 두 번째 정리는 0개, ai `deleted_notes` 는 삭제 3초 뒤 정리. DLQ(ai · outbound · media) 0, 2시간 ERROR 는 ai OTel 트레이스 내보내기 429 한 건뿐(앱 아님). 후속: 아웃박스 `FAILED` 행 개수 · 24시간 ERROR 관측
- [x] 이미 남은 고아를 드라이런 개수 확인 뒤 한 번 정리 — 09-29 읽기 전용 개수: S3 `notes/` 접두어 93개 모두 살아 있는 노트, ai `transcript_units` · `embeddings` · `candidate_index` · `live_context` 고아 0. 711 이전 삭제로 남은 `meeting_analysis_runs` 2행만 개수를 확인한 트랜잭션으로 지움

## 구현 기록

- 방향(2026-09-29 사용자 합의)은 처음 「S3 는 삭제 트랜잭션 안에서」였다. codex 설계 검토 P1(S3 삭제는 DB 롤백과 원자적이지 않다, 진행 중인 조립이 삭제 뒤 합본을 다시 만든다, ai `meeting_analysis_runs` 가 남는다)로 「아웃박스 → 커밋 → S3 삭제 재시도」로 뒤집었다. 위 설계가 뒤집은 쪽이다.
- 결정(09-29): 버킷 버전 관리는 하지 않는다. S3 삭제는 `ListObjectsV2` + `DeleteObjects`.
- 인프라 2026-09-29 16:00 KST: 큐 `heymoa-ai`(Standard, 가시성 120초, long poll 20초, maxReceiveCount 3, SSE) + `heymoa-ai-dlq`(14일). IAM: server 롤 인라인 `SqsAiQueueSend`, ai 롤 새 인라인 `heymoa-ai-task-runtime`. 정책 시뮬레이션으로 server Send 허용·Receive 거부, ai Receive 허용·Send 거부, 둘 다 DLQ 거부를 확인했다.
- 운영 반영: ai `9e8fb732` heymoa-ai:29 17:14 KST(마이그레이션 0018, `SQS_CONSUMER_ENABLED=true`) → server `4dbdb136` td:59 17:36 KST.
- 운영 시험: 노트 `0RRTV937R315G` 를 앱 API 로 17:36:52 삭제 → 「노트 오디오 정리 완료」 objects=71 · lagMs=2545, `NOTE_DELETED` 발행 227ms → ai 「삭제된 노트 정리 완료」 rows=87 · lag_ms=2855. D1 정리 p99 ≤ 10분 대비 3초.
- codex 적대 검토 P1 셋(피드 경합 되살아남 · 늦은 분석 접수 · 두 번째 정리 뒤 합본 고아), P2 둘(조립 중 조각 삭제 ERROR · 10분 기준)을 고친 뒤 배포했다.
- 분석이 끝난 노트 삭제가 FK 위반 500 인 것은 이 이슈가 만든 것이 아니다 → [APP-759](../APP-759/spec.md).
