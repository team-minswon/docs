# 노트 화면이 확정 발화마다 전사 전체를 다시 받지 않게

> 노트 화면이 `transcript.final` 마다 전사 전체를 무효화해 보는 사람 수만큼 DB 조회가 늘었다. 번호가 건너뛸 때만 다시 받는다.

- 이슈: [APP-746](https://linear.app/minswon/issue/APP-746) (관련: [APP-748](../APP-748/spec.md))
- 프로젝트: [PRO-51 실시간 전사 끊김 복구](../../prd.md)
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음
- 근거: Linear 이슈 본문·댓글, 2026-09-28 동시 12노트 판 Tempo 실측
- 구현: heymoa-web `1a5c95b` · `627b1dd` (dev squash → main ff)

## 문제

09-28 동시 12노트 판(17:40~17:44 KST) 녹음 중 server DB 조회 약 160 SQL/초 중 `GET /v1/notes/{noteId}/transcript` 가 43 SQL/초(요청 5.2/초 × 요청당 8.3, 27%)였다. `note-realtime-provider.tsx` 가 `transcript.final` 마다 0.5초 뒤 전사 전체를 무효화했다. 이벤트가 이미 발화 필드를 모두 싣고, 녹음 중에는 `speakerLabel` 도 비어 REST 가 더 주는 것이 없다.

## 결정

- `transcript.final` 로 전사를 무효화하지 않는다. 노트 안 번호가 건너뛸 때만 0.5초 디바운스로 다시 받는다.
- 기준 번호는 첫 final 이 아니라 REST 캐시의 마지막 번호다(codex P2 — 따라잡기 직후 첫 발화 유실을 못 보던 경로).
- 60초 안전 따라잡기, 재연결 catch-up, `recording.stopped`·`meeting.ended` 재조회는 그대로.
- 부작용(받아들임): 녹음 중 전사 공백 행은 REST 로만 와서 최대 60초 늦게 보인다.

## 성공 기준

- [x] 시험 먼저 빨강 2건, vitest · lint · typecheck · build 통과
- [x] 운영 재측정 — 2026-09-29 00:02~00:08 KST 녹음 1판 5분, 노트 `0RRM8Q65474ZJ`: 6.5분 동안 8건(0.021 req/s). 수정 전 노트당 약 0.43 req/s → 약 20분의 1. 겹친 번호 0, transcriptGaps 0

## 구현 기록

- 1차 `1a5c95b` 2026-09-28 23:33 KST main·Vercel: 노트 토픽 경로만 뺐다.
- 배포 뒤 적대 리뷰: 녹음자 브라우저의 `recording-provider.tsx` 가 자기 소켓 final 마다 같은 쿼리를 따로 무효화해 효과가 절반이었다.
- 2차 `627b1dd` Vercel 23:59 KST: 녹음자 경로도 뺐다. 병합 순서는 저장본 먼저, 이벤트 final 은 저장본에 없는 것만 뒤에. catch-up 때 비우는 것은 partial 과 저장본이 가진 번호 이하 final 뿐. 전사 조회가 실패한 상태면 다음 final 에서 다시 받는다. vitest 1,876 · e2e 71.
- codex 지적 「같은 segmentId 교정본이면 로컬 사본이 이긴다」는 해당 없음: server `TranscriptSegment.text` 는 `val` 이다. `transcript-view` 의 「교정본」 주석이 낡았다.
- 재측정 8건 중 2건(00:03:36 · 00:03:40, 첫 분석 반영 직후)은 원인 미확인.
