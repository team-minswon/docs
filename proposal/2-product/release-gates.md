# 릴리스 게이트 — MVP 단계별 진입/종료 조건

갱신: 2026-07-25 · 로드맵 본문: [1-vision/roadmap.md](../1-vision/roadmap.md)

각 MVP는 3주. 단계 전환 시 이 표를 판정하고, 결과를 [6-sprints/](../6-sprints/README.md)의 스프린트 리뷰로 기록한다.

| 단계 | 진입 게이트 | 종료 판정 |
|---|---|---|
| **MVP 1** ✅ | — | APP-102 하위 완료 + F1~F7 성공 기준 충족 (28/30 Done, 잔여: chatKind·초대 이메일) |
| **MVP 2** | MVP 1 잔여 해소 계획 확정 | 화자 분리·Slack·초대 이메일 실사용 가능, 품질 eval(ragas) 가동, 지표 수집 시작 |
| **MVP 3** | 추출 품질 지표(정밀도) 기준선 확보 — ragas 결과 | 결정·Action Item 구조화 저장 + 확정 UX + 이력 질의 동작. **확인 부담 지표**(확정까지 클릭 수/시간) 측정 |
| **MVP 4** | 구조화 데이터 축적량이 충돌 감지 검증에 충분 | 자동 개입 3종 동작 + 수락률 측정 가능. GraphRAG 도입 여부 판정 기록 |
| **MVP 5** | 승인 실행 오실행 0건 검증 | Jira·Calendar 연동 + 실행 환류 + 음성 확인 데모. 팀 요금제 골격 |
| **MVP 6** | — | 실팀 지표 리포트([success-metrics](../1-vision/success-metrics.md) 축별) + 통합·보안 테스트 + 최종 산출물 |

## 게이트 운영 규칙

- 게이트 미충족 시: 단계를 늦추지 말고 **범위를 줄인다** (3주 리듬 유지 우선). 줄인 항목은 expansion-backlog로.
- 종료 판정에서 나온 배움은 [insight 템플릿](../0-operations/templates/insight.md)으로 기록 → 해당 문서 갱신.
- 전략 리스크 상기: MVP 3~4 지연은 경쟁 시간 창(Gemini·Granola 수렴)을 좁힌다 — [competitive/summary.md](../5-research/competitive/summary.md)
