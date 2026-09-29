# 전사 조회의 화자 패널이 쓰는 열만 읽는다

> `DiarizationViewHandler` 가 화자 패널을 그리려고 발화를 엔티티로 통째로 읽던 것을 네 값(`id`·`speakerLabel`·`startedAtMs`·`endedAtMs`)만 뽑는 projection 으로 바꿨다.

- 이슈: [APP-680](https://linear.app/minswon/issue/APP-680) (관련: [APP-663](../APP-663/spec.md) · [APP-682](../APP-682/spec.md))
- 프로젝트: 없음(미분류)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음
- 구현: heymoa-server PR #253 (dev `a36cd1cf`)

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

- 증상: `GET /v1/notes/{noteId}/transcript` 가 큰 회의록에서 1초를 넘었다. 운영 24시간 평균 133ms, p99 660ms, 최악 1,920ms. 400ms 넘는 14건이 회의록 다섯에 몰렸고 `0RNAA4XFM5MZR` 가 6건이었다.
- 원인: 쿼리 수가 아니라 읽는 양이었다. 요청당 스팬은 19~20개로 일정해 N+1 은 없었다(APP-663 재발 아님). 1,145ms 트레이스에서 JDBC 스팬 합은 283ms(25%)였다. 발화 조회가 322ms(그중 SQL 144ms)였고, 안 쓰는 `tokens`(jsonb, `String` 으로 받아 파싱은 없고 전송·디코딩·할당 비용)와 `text` 를 같이 읽었다.
- 고친 방식: Querydsl `@QueryProjection` 질의를 붙이고 엔티티 적재 0 을 Hibernate `Statistics` 로 못 박았다. 이 검사가 지키는 것은 「엔티티로 안 만든다」 하나다 — 열을 다시 늘려도 빨개지지 않는다.
- codex 검토가 깬 것: ① projection 으로 옮기며 `ORDER BY startedAtMs` 를 잃어 같은 길이 발화 둘이면 대표가 DB 행 순서를 따랐다(머지 블로커). 순위를 길이 내림차순, 같으면 시작 시각 오름차순으로 끝까지 매겼다. 이 회귀는 수정 전에도 Postgres 가 맞는 순서를 줘 빨간 검사를 못 만들었다. ② 「SQL 뒤 변환 177ms」는 repository 스팬과 JDBC 스팬의 차이일 뿐 선점·GC·계측이 섞여 추측이었다. ③ 「300ms 안팎 줄어든다」는 평균 133ms 와 안 맞고 본문 재조회가 남아 과장이었다. 절감치는 적지 않았다.
- 운영: 배포 뒤 같은 회의록에서 발화 조회가 322ms → 33ms(SQL 144ms → 33ms)가 됐다([APP-682](../APP-682/spec.md) 이슈의 표).
- 정정: 착수 때 화자 턴 343ms 를 「이상치(20건 중앙값 55ms)」로 접었는데, 회의록을 섞은 표본이었다. APP-682 에서 바로잡았다.
- 남은 것: 같은 회의록 안에서 414ms ~ 1,920ms 로 4.6배 흔들린다. CPU 1~8%. codex 는 풀 대기·DB 캐시·GC, 특히 outbox 가 외부 dispatch 동안 커넥션을 쥐는 것을 지목했다. 확인하지 않았다.
