# INDEX — pm/5-research/competitive/2026-08-01/

**2026-08-01 경쟁 분석 세트.** 정체성 확정(`P-001`) 이후 최종 제품 관점에서 다시 수행한 조사다.

> ⚠️ 이 폴더는 **날짜 스냅숏**이다. 기존 파일을 덮어쓰지 않는다 — 언제 무엇을 알았는지가 정보다.
> 갱신이 필요하면 새 날짜 폴더(`competitive/YYYY-MM-DD/`)를 만든다.

## 읽는 순서

```
00-METHOD ──→ 06-capability-axes ──→ 01~05 (기업별) ──→ 07~08 (종합)
  방법론          좌표계                  사실 조사          판정
```

**전략 논의는 `06-capability-axes.md`부터 읽는다.** 좌표계 없이 기업별 문서를 읽으면 비교가 안 된다.

## 프레임 문서

| 파일 | 내용 | 이럴 때 읽는다 | 상태 |
|---|---|---|---|
| [00-METHOD.md](00-METHOD.md) | 조사 목적·범위·**경쟁사 공통 템플릿**·출처 등급·미확인 표기·위협도 척도 | 새 경쟁사를 조사할 때, 조사 품질을 검수할 때 | ✅ |
| [06-capability-axes.md](06-capability-axes.md) | **분석 좌표계** — 기능 축 A1~A9 · 횡단 축 X1~X5 · 경쟁 지형 | **전략 논의 시작점.** 기능 판정·차별화 주장 검증 | ✅ |

## 기업별 심층 (Tier 1 — 플랫폼 번들)

| 파일 | 대상 | 위협도 | 상태 |
|---|---|---|---|
| [01-microsoft.md](01-microsoft.md) | Teams · M365 Copilot · Facilitator · Cowork · Notebooks · Planner Agent · Work IQ | **4/5** | ✅ |
| [02-google.md](02-google.md) | Meet · Gemini · Drive Projects · Gemini Notebook · Workspace Studio | 조사 중 | 🔧 |
| [03-zoom.md](03-zoom.md) | AI Companion · ZoomMate | 조사 중 | 🔧 |

## 기업별 심층 (Tier 2·3)

| 파일 | 대상 | 상태 |
|---|---|---|
| [04-korea-local.md](04-korea-local.md) | tiro · 클로바노트 · **SKT 에이닷 노트** · **Knoi** · Callabo · 다글로 · 캐럿 · 하이퍼노트 · AI레포토 · 회의록 · 두레이 AI | 🔧 |
| [05-global-notetakers.md](05-global-notetakers.md) | Otter · Fireflies · Granola · Fathom · Read AI · Circleback · Fellow · Spinach · Notion AI 등 | 🔧 |

## 종합·판정

| 파일 | 내용 | 상태 |
|---|---|---|
| 07-matrix.md | 전 기업 × 축 A1~A9·X1~X5 통합 매트릭스 · 가격 비교 · 차트 | 📋 |
| 08-positioning.md | 포지셔닝 맵 · 공백 지도 · 경쟁 포인트 · 위협 순위 · 시간 창 | 📋 |

**상태**: ✅ 완료 · 🔧 진행 중 · 📋 예정

## 이 조사가 바꾼 것

조사 결과는 결정·가설 원장에 환류한다. **문서에 결론을 묻어두지 않는다.**

| 발견 | 반영 |
|---|---|
| MS·Google·Zoom 모두 회의 간 결정 추적 없음 | [`F-004`](../../../HYPOTHESES.md) |
| Google Decisions 섹션 **영어 전용** | [`F-005`](../../../HYPOTHESES.md) · `P-012` 근거 |
| MS "Accept to sync"는 Planner 단일·AI추출만 게이트 | [`F-006`](../../../HYPOTHESES.md) · `P-009` 근거 |
| MS Audio Recap 한국어 미지원 | [`F-007`](../../../HYPOTHESES.md) |
| Zoom은 승인 게이트 없이 자율 실행을 마케팅 | [`F-008`](../../../HYPOTHESES.md) |
| **봇 없는 캡처는 축에서 탈락** (Otter 데스크톱 · MS Capture) | [`F-009`](../../../HYPOTHESES.md) · [`F-013`](../../../HYPOTHESES.md) |
| **tiro Wiki가 결정을 엔티티로 추출** | [`F-010`](../../../HYPOTHESES.md) ⚠️ 최대 위험 |
| **MS Cowork가 완전한 HITL 승인 게이트 GA** | [`F-012`](../../../HYPOTHESES.md) ⚠️ `P-009` 강화 |
| **Facilitator 한국어 공백은 구조적** (단일 언어 강제) | [`F-014`](../../../HYPOTHESES.md) ✅ `P-012` 실증 |

## 이전 조사

| 파일 | 조사일 | 관계 |
|---|---|---|
| [../2026-08-01-competitive-refresh.md](../2026-08-01-competitive-refresh.md) | 2026-08-01 | 이 세트의 **선행 조사**. 기존 4종 재평가 + 누락 업체 발굴 |
| [../summary.md](../summary.md) · [../korean.md](../korean.md) · [../global-notetakers.md](../global-notetakers.md) · [../meeting-agents.md](../meeting-agents.md) · [../platform-bundles.md](../platform-bundles.md) | 2026-07-25 | **구 정체성 전제.** 일부 판정 무효화됨 — 위 리프레시 §1 참조 |

⚠️ **미완 동기화**: `../summary.md`의 위협 순위가 Microsoft를 차점으로 두고 있으나, Cowork GA(`F-012`) 반영 시 **4/5로 상향**되어야 한다. 07-08 작성 시 함께 정리한다.

---

> **인덱스 갱신 의무** — 이 폴더의 문서를 추가·이동·삭제·개명하면 **같은 커밋에서** 위 표를 고친다. 상위 폴더 INDEX의 항목 수·설명도 함께 본다. 규칙: [AGENTS.md](../../../../../AGENTS.md)
