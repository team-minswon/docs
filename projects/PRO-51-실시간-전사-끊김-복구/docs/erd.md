# 데이터 관계 변경

> 답하는 질문: PRO-51 이 DB 에 무엇을 더하고 바꾸나. 마이그레이션 둘, 기존 값은 덮지 않는다. 되돌리기는 [출시](rollout.md#되돌리기).

## 요약

| 표 | 변경 | 마이그레이션 | 왜 |
|---|---|---|---|
| `transcription_sessions` | 열 셋 추가: `owner_epoch`, `lease_until`, `owner_client_id` | `V20260925_1611__transcription_attachment_epoch` | 세션(녹음 한 번)과 부착(연결 한 번)을 가른다. 에포크로 옛 부착의 늦은 쓰기를 막고, 리스로 살아 있음을 판정하고, 주인 탭으로 다른 기기의 빼앗기를 막는다 |
| `audio_objects` | 열 `epoch` 추가, 유일 제약 `(세션, 순번)` → `(세션, 에포크, 순번)` | 같은 파일 | 재부착하면 같은 조각 번호가 다른 부착에서 다시 올 수 있다. 겹치면 큰 에포크가 이긴다 |
| `transcript_gaps` | **새 표** | `V20260926_1728__transcript_gaps` | 소리는 S3 에 있는데 업체가 못 들은 구간(D-15). 글자가 빈 자리는 침묵과 구분되지 않아 유도할 수 없으므로 기록한다 |

안 바뀐 것: `transcript_segments`, `notes`, 소리 공백(오디오 오브젝트에서 유도, 표 없음). `transcription_sessions.last_chunk_at`(V25)은 있던 열이지만 쓰임이 늘었다 — 롤링 배포 동안 녹음 판정과 워치독이 `lease_until` 과 함께 본다.

## 관계

```mermaid
erDiagram
    NOTES ||--o{ TRANSCRIPTION_SESSIONS : "회의 하나에 녹음 여럿"
    TRANSCRIPTION_SESSIONS ||--o{ AUDIO_OBJECTS : "S3 조각 묶음"
    TRANSCRIPTION_SESSIONS ||--o{ TRANSCRIPT_SEGMENTS : "발화"
    TRANSCRIPTION_SESSIONS ||--o{ TRANSCRIPT_GAPS : "전사 공백 (새 표)"
    TRANSCRIPTION_SESSIONS {
        varchar id PK
        varchar note_id FK
        varchar status
        timestamp last_chunk_at "V25, 쓰임 늘어남"
        int owner_epoch "새 열, 붙을 때마다 1 증가"
        timestamp lease_until "새 열, 5초마다 now+15초"
        varchar owner_client_id "새 열, 부착한 탭"
    }
    AUDIO_OBJECTS {
        varchar id PK
        varchar transcription_session_id FK
        int epoch "새 열, 기존 행 0"
        int object_seq
    }
    TRANSCRIPT_GAPS {
        varchar id PK
        varchar transcription_session_id FK "ON DELETE CASCADE"
        int epoch
        varchar kind "TRIM, NOT_SENT, UNANSWERED"
        bigint started_at_ms "회의 축"
        bigint ended_at_ms
        timestamp created_at
        timestamp updated_at
    }
```

## 제약과 색인

| 이름 | 내용 |
|---|---|
| `uk_audio_objects_session_epoch_seq` | `UNIQUE (transcription_session_id, epoch, object_seq)` — 옛 `uk_audio_objects_session_seq` 대체 |
| `fk_transcript_gaps_session` | `ON DELETE CASCADE` — 노트 삭제가 세션을 타고 내려온다(V28 이 `audio_objects` 로 같은 일을 겪었다) |
| `ck_transcript_gaps_kind` | 세 종류만 |
| `ck_transcript_gaps_span` | `started_at_ms >= 0 AND ended_at_ms > started_at_ms` |
| `idx_transcript_gaps_session` | 세션별 조회(노트 전사 응답의 `transcriptGaps`) |

같은 세션·에포크·종류에서 이어진 공백은 새 행 대신 한 행을 늘린다(`updated_at` 이 바뀐다).

## 구현에서 바뀐 것

- 마이그레이션 주석의 「`lease_until` + 재개 창(300초)이 지나면 워치독이 닫는다」는 낡았다. 실제는 `greatest(lease_until, last_chunk_at, started_at)` + 60초(`transcription.watchdog.abandon-after`)다. lab DB 에 이미 적용돼 있어 체크섬을 깨지 않으려고 파일은 고치지 않는다 — 이 문서가 정본이다.
