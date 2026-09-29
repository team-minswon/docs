# 노트 삭제 FK 검사용 인덱스와 안 쓰는 인덱스 정리

> 노트를 지우면 발화가 CASCADE 로 지워지고, 발화 한 행마다 그 발화를 가리키는 표를 FK 로 검사한다. 그 검사가 인덱스 없이 표를 훑어 삭제 한 건이 수백 ms, 동시에 몰리면 수 초가 되어 커넥션 풀을 막았다. FK 자식 열마다 선두 열 인덱스를 달고, 두 DB 에서 안 쓰이거나 다른 인덱스에 덮이는 인덱스를 지운다.

- 이슈: [APP-767](https://linear.app/minswon/issue/APP-767) (관련: [APP-759](../APP-759/spec.md), [APP-711](../APP-711/spec.md))
- 프로젝트: 없음(미분류)
- 영향받는 서비스: heymoa-server · heymoa-ai (DB 스키마만)
- 계약 변경: 없음 — API 응답은 그대로
- 근거: 운영 롤백 EXPLAIN(2026-09-29 22:1x KST) · 두 DB 카탈로그·통계 점검(22:20) · Linear 이슈 본문·댓글
- 구현: heymoa-server PR #303 (머지 `065bef5d`) · heymoa-ai PR #198 (머지 `d5240bd1`)

## 문제

2026-09-29 21:03 KST 운영(td:62)에 시험 노트 DELETE 약 45건이 동시에 들어가자 25건이 500 `CannotCreateTransactionException` 이었다.

- 태스크 둘 다 Hikari `total=10, active=10, waiting=15`, `connection-timeout` 5초 초과
- 같은 순간 ai 의 1초 폴링 `GET /internal/v1/notes/transcript-cursors` 도 500 2건 → ai 실시간 경로가 두 번 끊겼다
- Tempo: 삭제 한 건 9.2초 중 `DELETE notes` 한 문장이 9.1초. 그 앞 스팬은 2~12ms
- RDS(db.t4g.small, 2 vCPU) CPU 6% → 33%, 읽기 IO 는 0 에 가깝다

삭제 트랜잭션 경계는 맞다. 안에 ai HTTP·S3·SQS 호출이 없고(아웃박스로 커밋 뒤), OSIV 는 꺼져 있다.

## 원인 (운영 롤백 EXPLAIN 으로 확정)

발화 175개 노트를 트랜잭션 안에서 `EXPLAIN (ANALYZE, BUFFERS) DELETE FROM notes …` 한 뒤 ROLLBACK 했다. 355ms 의 대부분이 FK 검사였다.

| FK (자식 표 · 열) | 시간 | 호출 |
|---|---|---|
| `fk_proposal_citations_segment` (`proposal_citations.transcript_segment_id`) | 157.8ms | 175 |
| `fk_meeting_review_item_citations_segment` (`segment_id`) | 76.2ms | 175 |
| `fk_diarization_segment_mappings_segment` (`segment_id`) | 33.9ms | 175 |
| `fk_project_summary_statement_source_evidence_segment` (`segment_id`) | 24.0ms | 175 |
| `fk_transcript_segments_session` (`transcription_session_id`) | 16.7ms | 1 |
| `fk_meeting_review_items_proposal` (`proposal_id, proposal_revision`) | 12.9ms | 32 |
| `fk_knowledge_relation_evidence_segment` (`segment_id`) | 11.4ms | 175 |

자식 열이 어떤 인덱스의 선두 열도 아니라, 발화 한 행을 지울 때마다 자식 표 전체를 훑는다. 비용은 자식 표 크기에 비례해 계속 늘고, 2 vCPU 에서 동시 k 건이면 k 배로 늘어진다. `transcript_segments(transcription_session_id)` 는 V25 가 그 열을 덮던 유니크를 `(note_id, sequence)` 로 바꾸면서 선두 인덱스를 잃었다.

풀 크기나 `connection-timeout` 을 키우지 않는다. CPU 경합만 늘고 실패 시점이 늦춰질 뿐이다.

## 결정

- **추가 7 (server)**: 위 FK 자식 열마다 선두 열 인덱스.
- **삭제 7 (server)**: 같은 선두 열의 유니크·복합 인덱스에 덮이는 다섯(`idx_agent_chats_user_id` · `idx_tool_connections_workspace_id` · `idx_speaker_assignments_note` · `idx_meeting_item_evidence_item` · `idx_meeting_items_analysis`)과 워치독이 없어진 부분 인덱스 둘(`ix_agent_chat_turns_stale` · `idx_analysis_jobs_watchdog`). 각 수십 kB 라 성능보다 정리 목적이다.
- **삭제 3 (ai)**: 11일 동안 한 번도 안 쓰인 `ix_candidate_index_hnsw`(44.7MB, UPDATE 마다 갱신 비용) · `ix_candidate_index_trgm`(3.2MB) · `ix_transcript_unit_segments_segment`(1.4MB). 조회는 모두 `note_id` 로 좁힌 뒤 전수 계산이다.
- **server 는 일반 `CREATE INDEX`**: `V20260922_1257` 과 같은 판단. 가장 큰 표가 수십 MB 라 생성이 짧다. 앞선 긴 트랜잭션 뒤에서 줄을 서지 않게 `SET LOCAL lock_timeout = '5s'` — 넘으면 마이그레이션 전체가 롤백되고 새 태스크 기동만 실패한다.
- **ai 는 `DROP INDEX CONCURRENTLY`**: 일반 DROP 은 1초 폴링을 막고 노트 삭제와 교착할 수 있어서(codex 지적 반영). alembic `autocommit_block` 안에서 돈다.

관측 기간: 두 DB 모두 `stats_reset` 이 없고 가장 오래된 `last_idx_scan` 이 09-18 이라 약 11일로 본다. `pg_stat_statements` 는 없어서 `seq_scan` 통계와 코드를 대조했다.

## 남긴 것 (사용자 판단)

- ai `transcript_embeddings` 표 전체(0행, 인덱스 약 26MB) DROP 여부
- ai `transcript_units` HNSW 39.2MB · trgm 12.6MB — 안 쓰였지만 회의 간 검색용. 운영 호출 여부부터
- server `analysis_request_candidate_ledgers` · `meeting_item_source_candidates` — 코드 참조 0 인 표
- `project_summary_statement_source_evidence` · `knowledge_relation_evidence` 의 발화 FK 가 NO ACTION — 정합성 문제로 인덱스와 별개([APP-759](../APP-759/spec.md) 「남긴 것」과 같은 줄)
- `notes` 는 ai 1초 `transcript-cursors` 로 seq_scan 이 많지만 106행이라 비용 0. 노트가 수만 건이 되면 부분 인덱스를 검토한다

## 시험

| 단 | 무엇 |
|---|---|
| 빨강 먼저 | server `IndexCoverageIT`: 카탈로그에서 notes 부터 CASCADE 로 닿는 표를 찾아 ① 그 표를 가리키는 FK 자식 열이 인덱스 선두 열인지 ② 다른 인덱스의 앞부분과 같은 일반 인덱스가 없는지 ③ 워치독 부분 인덱스 둘이 없는지. 마이그레이션 없이 셋 다 빨강 — ① 은 위 표의 7 FK 와 정확히 같았다 |
| 빨강 먼저 | ai: 「후보 인덱스가 있다」 시험을 「없다」로 바꿔 빨강 → `0021` 뒤 초록. downgrade→upgrade 왕복 시험 추가 |
| 빌드 | server `./gradlew spotlessCheck build` 2,295건 실패 0 · ai 3,291 통과(unit + integration), ruff · mypy · lint-imports |

EXPLAIN 계획 모양 시험은 넣지 않았다. FK 검사는 트리거 내부 쿼리라 EXPLAIN 에 `Trigger for constraint … time/calls` 만 나오고 Seq Scan 여부가 안 보인다. 시간 단언은 금지라 카탈로그 불변식으로 대신했다.

## 성공 기준

- [x] 운영 롤백 EXPLAIN 으로 같은 크기 노트 삭제의 발화 FK 검사 합이 수 ms 수준 — 같은 노트(발화 175) 355ms → 44.7ms, 발화 FK 검사 합 333ms → 약 20ms(각 1~4ms)
- [x] 운영에서 노트 삭제 12건 동시에 5xx 0 · `hikaricp_connections_timeout_total` 증가 0 — 12/12 204
- [ ] 배포 뒤 10분 server · ai ERROR 0 — server 0. ai 는 교체 4분 동안 옛 태스크에서 ERROR 2(아래 구현 기록), 새 태스크 0

## 구현 기록

- 운영 반영: server `065bef5d` → td:63, ai `d5240bd1` → td:34 (2026-09-29 22:47~22:56 KST). flyway `20260929.2224` 성공, alembic `0021`. 추가 7 모두 있음, 지운 10 남은 것 0, invalid 인덱스 0.
- 함께 나간 변경: ai `d5240bd1` 에 22:19 머지된 APP-600 #197(실시간 명제 lane, 마이그레이션 `0020`)이 들어 있어 이 배포로 운영에 나갔다. 배포 전에 운영본 `eb91800f` 과의 차이를 보지 않았다. 교체 4분(22:48~22:52) 동안 옛 태스크 둘이 새 스키마를 못 읽어 「명제 변경 피드가 활성 회의를 못 읽었습니다: UndefinedColumn」 ERROR 2 · WARN 약 88. 녹음 중 회의는 없었다. 사용자 결정: 그대로 둔다.
- 동시 삭제 시험은 시험 워크스페이스 「테스트」 프로젝트 노트 12개 정리를 겸했다. 삭제 뒤 server 노트·발화·세션 0, ai 노트 표 0(삭제 기록 12 는 설계), S3 `heymoa-audio` 12 폴더 0.
