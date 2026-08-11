# 5-research — 시장·경쟁 리서치

> 파일 목록: [INDEX.md](INDEX.md) — 문서를 추가·이동·삭제하면 INDEX.md를 같은 커밋에서 갱신한다.

제품 판단의 **외부 근거**. 조사일 기준의 스냅숏이며, 빠르게 낡는다 — 문서마다 조사일을 명시하고 스프린트 리뷰에서 갱신한다.

| 문서 | 내용 | 조사일 |
|---|---|---|
| [market-and-trends.md](market-and-trends.md) | 시장 규모(글로벌/세그먼트/국내) · 4대 트렌드 · 가격 벤치마크 · 한국 특수성 · 리스크 | 2026-07-25 |
| [competitive/korean.md](competitive/korean.md) | Tiro · 클로바노트 · 다글로 · 리턴제로(Callabo) | 2026-07-25 |
| [competitive/global-notetakers.md](competitive/global-notetakers.md) | Otter · Fireflies · Granola · Fathom | 2026-07-25 |
| [competitive/meeting-agents.md](competitive/meeting-agents.md) | Fellow · Spinach · Circleback · Read · Acta | 2026-07-25 |
| [competitive/platform-bundles.md](competitive/platform-bundles.md) | Zoom AI Companion · Gemini in Meet · Copilot Teams · Notion · Slack | 2026-07-25 |
| [competitive/summary.md](competitive/summary.md) | **기능 매트릭스 · 공백 검증 · 최대 위협 3 · 전략 시사점 · 모니터링 계획** | 2026-07-25 |
| [insights/](insights/INDEX.md) | 개발자가 공유한 외부 자료의 source metadata·요약·HeyMoa 인사이트 | 자료별 확인일 |

## 핵심 결론 (2026-07-25)

1. AI 미팅 세그먼트는 협업 SW 전체보다 2~3배 빠르게 성장(18~35% CAGR) — 단 "전사·요약"은 커모디티화.
2. **결정 변경 이력·변경 영향 분석·승인 기반 GitHub/Linear 실행의 한국어 결합은 실증된 공백** — 현존 제품 없음.
3. 시간 창은 좁다: Gemini "Decisions"(2026-04), Granola $1.5B(2026-03)가 같은 방향으로 수렴 중.
4. 최대 위협: Tiro(정면) · Gemini in Meet(번들) · Granola(비전+자본).

## 운영 규칙

- 리서치 갱신은 웹 서치 서브에이전트로 수행하고, 결과는 조사일과 출처 URL을 반드시 병기.
- 새 발견이 [1-vision/differentiation.md](../1-vision/differentiation.md)의 차별화 논리를 흔들면 insight-loop 절차로 비전 계층에 전파.
- 사용자 인터뷰·설문 등 1차 리서치가 시작되면 `user-research/` 하위 폴더를 신설한다.
- 외부 자료는 [insights/](insights/README.md)에 자료당 Markdown 한 장으로 저장한다. 원문 binary와 자동 검색 cache는 기본적으로 Git에 넣지 않는다.
