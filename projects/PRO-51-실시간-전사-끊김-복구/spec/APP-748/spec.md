# transcript-cursors 회의별 마지막 번호를 인덱스 한 칸으로

> ai 가 1초마다 부르는 `transcript-cursors` 가 회의의 발화를 전부 읽어 `max(sequence)` 를 구하던 것을, 회의별 상관 서브쿼리로 바꿔 인덱스를 거꾸로 한 칸만 읽게 했다.

- 이슈: [APP-748](https://linear.app/minswon/issue/APP-748) (관련: [APP-746](../APP-746/spec.md), [APP-747](../APP-747/spec.md))
- 프로젝트: [PRO-51 실시간 전사 끊김 복구](../../prd.md)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음 — 응답 모양·대상 회의 조건 그대로
- 근거: Linear 이슈 본문·댓글, 운영 RDS 읽기 전용 EXPLAIN(2026-09-29)
- 구현: heymoa-server PR #293 (머지 `264103b0`)

## 문제

`InternalTranscriptSyncQueryDaoImpl.updateQuery()` 가 `notes` 에 `transcript_segments` 를 LEFT JOIN 하고 `GROUP BY` 로 `max(sequence)` 를 구했다. 비용이 동시 회의 수 × 회의 길이 × ai 태스크 수로 곱해진다.

운영 RDS `EXPLAIN (ANALYZE, BUFFERS)`, 발화 있는 노트 82개·발화 40,503줄을 녹음 중이라 치고:

| | JOIN + GROUP BY | 회의별 서브쿼리 max |
|---|---|---|
| 발화 인덱스에서 읽은 줄 | 40,503 | 82 |
| 버퍼 | 2,605 | 274 |
| 그 부분 시간 | 약 24ms | 약 0.8ms |

## 결정

- 마지막 번호를 `coalesce((select max(sequence) … where note_id = note.id), 0)` 로 구한다. `findActiveAndRecentlyEnded`·`findUpdate` 둘 다.
- 이미 있는 `uk_transcript_segments_note_sequence (note_id, sequence)` 를 거꾸로 읽는다(`Index Only Scan Backward` + `Limit`). 인덱스·마이그레이션 추가 없음.
- 안 한 것: 마지막 번호를 노트·세션 행에 들고 있기(쓰기 경로를 바꾸는 더 큰 처방), 호출 주기·ai 변경.

## 성공 기준

- [x] 동작 고정 DB 시험 먼저 — 새 `InternalTranscriptSyncQueryDaoImplIT` 2건: 바꾸기 전 초록 → 바꾼 뒤 초록, `max`→`min` 뮤테이션 빨강. 목록 중복 행 단언 포함
- [x] `./gradlew spotlessCheck build` — 2,192건 통과
- [x] 생성 SQL 로 운영 EXPLAIN — 회의마다 `Index Only Scan Backward` + `Limit` 1행. 발화 2,171개 노트 하나 0.17ms
- [ ] 녹음 중 효과(회의 길이와 무관해짐) — 운영 확인 시점에 녹음 중인 회의가 0 이라 못 봤다

## 구현 기록

- 운영 반영: td:55 롤아웃 완료 2026-09-29 13:23 KST, 태스크 2/2. 같은 배포에 #292(전사 판단 순수 함수 분리, `8f0d8634`)가 같이 나갔다.
- 운영 트레이스 `db.statement` 로 새 문장(JOIN·GROUP BY 없음)이 도는 것을 확인했다. cursors 요청 전부 200, DB 스팬 0.8~2.3ms. 배포 뒤 20분 server·ai ERROR 0.
- codex 적대 리뷰 P1·P2 없음, P3 둘 처리(EXPLAIN 확인, 중복 단언 추가).
