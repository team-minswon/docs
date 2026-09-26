# QA — 여러 이슈가 함께 쓰는 시험

> 답하는 질문: 무엇으로 「다 됐다」를 판정하나. 시험은 결론을 바꾸는 판만, 반복 1~3회로 가볍게 돈다.

## 세 층

| 층 | 무엇 | 어디서 | 누가 부르나 |
|---|---|---|---|
| 단위·통합 | 기대 동작을 먼저 쓰고 빨간 것을 본 뒤 구현한다. 목은 기다림·던짐까지 흉내 낸다 | `./gradlew spotlessCheck build`, `pnpm test:run && pnpm verify` | 이슈마다 |
| docker 재현기 | server 두 대 + nginx + 가짜 Soniox + toxiproxy, Node·Chromium 녹음기 | 로컬 `heymoa/실시간-전사-장애복구/인프라/run2.py <시나리오>` | 프로젝트 마감 전 |
| lab | 실제 도메인·진짜 브라우저·진짜 Soniox 1~3회 | `lab qa` 키트(Playwright 대표 동선, 영상·DB·로그 report) | 프로젝트 마감 전 |

## 시나리오

판정은 모두 **S3 조각 번호 연속 + 세션 봉인 COMPLETE**(소리)와 **공백 줄·발화**(글자), **화면 문구**, **server 로그 줄**로 한다.

| # | 시나리오 | 층 | 기대 |
|---|---|---|---|
| Q1 | 배포 `deploy-handoff`(DesiredStatus 드레인 경로) | docker | 소리 유실 0, reattach 로그, 드레인 조각이 옛 갈래로 감(글자 빔 ≤ 약 0.5초) |
| Q2 | SIGTERM · SIGKILL | docker | 소리 유실 0, 재부착 ≤ 약 3초 |
| Q3 | 망 전환 RST | docker(Chromium) | 소리 0, 3초 이하 밀림 글자 0(가짜 Soniox) |
| Q4 | 와이파이 먹통 25초 | docker(Chromium) | 창 안: 같은 세션, 노랑 → 해제, 가장 새 3초 전사, 공백 줄 |
| Q5 | 와이파이 먹통 55초 | docker(Chromium) | 창 밖: 알아챈 뒤 30초에 멈춤 문구 한 번, 연결이 돌아와도 녹음 안 켜짐, [다시 녹음]이 새 세션, 끊긴 시간이 축에 LOST |
| Q6 | offline → online | docker(Chromium) | offline 즉시 시계·화면, online 즉시 재시도 |
| Q7 | Soniox mute 30초 · 다운 60초 | docker | 녹음 유실 0, 약 20초·5초에 알림, 공백 줄, 60초 넘으면 ERROR |
| Q8 | 녹음자 끊긴 채 다른 참가자 회의 종료 | docker + lab | 리스가 식기 전 409, 식은 뒤 종료, ai lane `BLOCKED_CONTRACT` 없음, 녹음자에게 「못 올린 N초」 |
| Q9 | 새로고침 뒤 곧바로 다시 녹음 | docker(Chromium) | 409 없이 새 세션 |
| Q10 | 진짜 Soniox 망 전환 · kill | lab 1~3회 | 걸친 문장이 남는지, 이음매 누락·중복 수 |
| Q11 | 옛 web + 새 server | docker | 끊기면 지금처럼 녹음 끝, 세션은 60초 뒤 워치독이 닫음, `commit` 조용히 버림 |
| Q12 | stop 이 오래 걸리는 판(S3 지연 8초) | docker | 25초 안에 completed, 시간 초과 문구 없음 |

## 기록

- 판 결과는 재현기 `보고서/data/runs.js` 와 lab report 에 남긴다. 무효 판(다른 빌드와 겹침)은 `invalid_reason`.
- 프로젝트 마감 PR 에 시나리오별 결과 표를 붙인다.
