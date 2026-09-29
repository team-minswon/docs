# 화자 분리 잡 조회가 원본 결과를 매핑 줄 수만큼 복제하지 않게

> 긴 회의의 화자 분리 잡을 읽으면 `raw_result` 가 매핑 줄 수만큼 복제돼 server 태스크가 멈췄다. 잡 조회에서 매핑 JOIN 을 걷고, 부르는 곳마다 필요한 것만 읽게 했다.

- 이슈: [APP-744](https://linear.app/minswon/issue/APP-744) (원인 열: [APP-693](../../../_미분류/APP-693/spec.md) `raw_result`)
- 프로젝트: [PRO-51 실시간 전사 끊김 복구](../../prd.md)
- 영향받는 서비스: heymoa-server · 인프라(태스크 정의 `JAVA_OPTS`)
- 계약 변경: 없음
- 근거: Linear 이슈 본문·댓글
- 구현: heymoa-server PR #289 (머지 `1210fd7f`)

## 문제

2026-09-28 22:14 KST(td:52) 실제 2시간 회의(note `0RRJJE351QRZM`, 세션 3·오디오 1,501개·참가자 4)가 끝난 뒤 매핑 2,574줄이 저장되자 server 태스크 CPU 100%, JVM 79초 멈춤 → health 실패 → ECS 교체가 22:17 · 22:34 · 22:39 세 번. 그 사이 DB 연결 깨짐 ERROR 다수. RDS 는 정상.

`DiarizationJobJpaRepository.findByNoteId` 의 `@EntityGraph(attributePaths = ["mappings"])` 가 잡 행과 `diarization_segment_mappings` 를 LEFT JOIN 해, 잡 행의 `raw_result`(jsonb) 가 매핑 줄 수만큼 넘어왔다. 653KB × 2,574줄 ≈ 1.7GB 가 한 쿼리. `GET /v1/notes/{id}/analyses/flow` 의 이 SELECT 가 17초.

## 결정

- JOIN 만 걷는다. 원본 결과를 S3 로 옮기지 않는다 — `raw_result` 있는 잡 7건 저장 합계 494KB(건당 약 70KB, 압축), 회의 1만 건이어도 약 700MB. 원인은 저장 위치가 아니라 JOIN 이다.
- 부르는 곳 셋: `CreateDiarizationJobOnMeetingEnd` → `existsByNoteId`, flow·분석 요청 → `DiarizationViewQueryDao.jobStatus`(id·stage·outcome 만). 매핑은 지연 로딩(open-in-view false 확인).
- 태스크 정의 `JAVA_OPTS=-XX:MaxRAMPercentage=70 -XX:+ExitOnOutOfMemoryError`(힙 1GB → 약 2.8GiB).

## 성공 기준

- [x] 시험 먼저 빨강 — Hibernate statistics 로 매핑 미적재·따로 한 문장
- [x] `./gradlew spotlessCheck build` 2,136건 통과, codex sol 2회 P1·P2 0
- [x] 운영 배포 뒤 해당 노트 flow 1초 안, 태스크 교체 0 — `GET analyses/flow` 최대 67ms(배포 전 p99 34초), 교체 0

## 구현 기록

- 운영 반영: deploy run 36433470251, `heymoa-server:53` 2/2, 2026-09-28 23:14 KST. `JAVA_OPTS` 반영 확인.
- 이 노트는 22:17 자동 분석 요청이 장애로 실패해 요청 행이 0건이었다(재시도 장치 없음). 화면의 분석 재요청으로 채웠다(`POST /analyses` 4.3초, 본문 547KB).
