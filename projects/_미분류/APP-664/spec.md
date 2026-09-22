# proposal_changes.run_id · diarization_turns.diarization_job_id 인덱스

> 인덱스 없이 남은 외래키 두 열에 인덱스를 만들어, 그 열로 찾는 조회와 CASCADE 삭제가 표 크기와 무관하게 끝나게 한다.

- 이슈: [APP-664](https://linear.app/minswon/issue/APP-664) — [APP-663](https://linear.app/minswon/issue/APP-663)(문장 수)과 짝
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음
- 근거 계약·ADR: 없음. 마이그레이션 번호 규칙은 heymoa-server `harness/rules/data-migration.md`
- 읽은 문서: docs `origin/main @ e9babd1`, 동시성 감사 아티팩트 [F23](https://claude.ai/artifact/8rhmB1LpoZixVZfYwcq5ow)

## 문제

운영 RDS 의 `pg_stat_user_tables`·`pg_stat_user_indexes` 와 `EXPLAIN (ANALYZE, BUFFERS)` 로 확인했다. 표본은 운영 데이터를 로컬 PostgreSQL 18 컨테이너에 복원한 것이고, 「뒤」는 그 로컬에서 인덱스를 만든 뒤 잰 값이다.

| 표 · 열 | 인덱스 | 시퀀셜 스캔 | 조회 한 문장 (앞 → 뒤) |
|---|---|---|---|
| `proposal_changes.run_id` | 없음 (`(note_id, id)` 만 있음) | 45,249회, 읽은 행 1억 7,800만 | 0.26 ms → 0.05 ms |
| `diarization_turns.diarization_job_id` | 없음 (`(note_id, started_at_ms, ended_at_ms)` 만 있음) | 312회, 읽은 행 1,070만 | 2.5 ms → 0.16 ms (잡 하나 3,354행 세기) |

`proposal_changes.run_id` 는 `V44__proposal_ledger.sql` 이 복합 PK `(run_id, output_ordinal)` 를 `id` 단독 PK 로 바꾸면서 인덱스 없이 남은 열이다. 원본 읽기(`MeetingAnalysisSourceQueryDaoImpl`)·발행 스위퍼(`PublishTranscriptAnalysisRunService`)·원장 조회가 이 열로 읽는다. `diarization_turns.diarization_job_id` 는 `DiarizationTurnJpaRepository` 의 두 조회가 쓰고, 노트 삭제가 `diarization_jobs` 를 CASCADE 로 지울 때 자식을 찾는 열이기도 하다.

두 표 모두 지금은 작다(1.5 MB · 7 MB). 차이는 밀리초이고, 검토 조회 1.5초의 본체는 문장 수([APP-663](../APP-663/spec.md))다. 그러나 두 표는 회의마다 수백~수천 행씩만 늘고 삭제·갱신이 없어(`n_tup_upd = 0`) 시퀀셜 스캔 비용이 크기에 정비례로 자란다.

같은 통계에서 시퀀셜 스캔이 많지만 인덱스가 답이 아닌 표도 확인했다: `proposal_citations` 는 인용 피드의 `EXISTS` 를 플래너가 해시 세미조인으로 풀어 표 전체를 읽는 것이고(`origin_change_id` 인덱스는 이미 있다), `audio_objects` 는 그 노트의 오브젝트가 표 대부분이라 전체 읽기가 맞으며, `notes`·`transcription_sessions`·`agent_chat_turns` 는 수십~수백 행이다.

## 설계

Flyway 마이그레이션 하나로 두 인덱스를 만든다. 번호는 시각 번호 규칙을 따른다. 트랜잭션 안에서 만든다 — `CREATE INDEX CONCURRENTLY` 는 트랜잭션 밖이어야 해서 Flyway 스크립트 설정이 하나 더 필요하고, 표가 작아 잠금 시간이 밀리초라 그 대가가 없다.

인덱스 이름은 저장소의 기존 관례(`idx_<표>_<열>`)를 따른다. 마이그레이션 주석에 되돌리는 문장과 이 인덱스가 받쳐 주는 조회(클래스 이름)를 적는다.

`ddl-auto: validate` 는 인덱스를 검사하지 않으므로 엔티티 매핑은 손대지 않는다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| `CREATE INDEX CONCURRENTLY` | 트랜잭션 밖 실행이 필요해 Flyway 스크립트별 설정이 하나 더 생긴다. 표가 작아 일반 생성의 잠금이 밀리초라 얻는 것이 없다. 표가 커진 뒤 새 인덱스를 만들 때는 이 안이 맞다 |
| `proposal_changes(run_id, id)` 복합 | 지금 조회는 전부 `run_id = ?` 단일 조건이거나 `IN` 이고 `id` 정렬은 결과 수가 작다. 열을 더하면 크기만 는다 |
| 인덱스 없이 [APP-663](../APP-663/spec.md) 만 | 문장 수를 줄여도 발행 스위퍼와 원장 조회는 이 열로 계속 읽는다. CASCADE 삭제 경로는 코드로 못 줄인다 |
| `proposal_citations` 에도 인덱스 | 이미 있다. 플래너 선택의 문제라 인덱스를 더해도 계획이 안 바뀐다 |

## 범위 밖

- 인용 피드의 해시 세미조인 — 질의 모양이나 통계로 볼 문제
- 쓰는 질의가 없어진 인덱스 정리(`ix_agent_chat_turns_stale` 등) — 별도
- Hikari 풀 크기 — RDS `max_connections` 실측 뒤

## 실패와 되돌리기

**마이그레이션이 실패하면 배포가 멈춘다.** Flyway 가 기동 시 실행하고 실패하면 컨테이너가 뜨지 않으며, ECS 서킷 브레이커가 이전 리비전으로 되돌린다. 인덱스 생성이 실패할 조건은 이름 충돌뿐이고 운영에는 그 이름이 없다(`pg_indexes` 로 확인).

**쓰기 비용.** 두 표는 INSERT 만 있다. `diarization_turns` 는 잡 하나에 수천 행을 한 트랜잭션에 넣으므로 INSERT 마다 인덱스 갱신이 하나 붙는다 — 표본 기준 잡 하나(3,354행)에 밀리초 수준이고, 화자 분리 결과 수신은 webhook 응답 안이지만 그 응답의 본체는 발화 매핑 UPDATE 다.

**되돌리기.** `DROP INDEX` 두 문장. 데이터는 바뀌지 않는다. 마이그레이션 주석에 적어 둔다.

## 열린 질문

- 없습니다

## 성공 기준

- [ ] `./gradlew spotlessCheck build` 통과 — IT 컨텍스트가 이 마이그레이션을 적용한 채 기동한다
- [ ] 운영 배포 뒤 `pg_indexes` 에 두 인덱스가 있고, `EXPLAIN` 이 실행별 변경 조회와 잡별 turn 조회에 Index Scan 을 고른다 — 이슈 댓글에 배포 전후 계획과 시간을 남긴다
- [ ] 배포 뒤 `pg_stat_user_indexes.idx_scan` 이 두 인덱스에서 0 보다 커진다

---

<!--
규약
- 날짜를 쓰지 않는다. git이 안다.
- 상태·담당·진행률을 쓰지 않는다. Linear이 정본이다.
- 구현 코드 블록을 쓰지 않는다.
- 이 파일은 docs 레포의 projects/_미분류/APP-664/spec.md 에 저장한다.
-->
