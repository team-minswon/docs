# HeyMoa 프로젝트 컨텍스트 (메모리)

> 이 파일은 이 저장소에서 일하는 모든 에이전트가 **가장 먼저** 읽는 전제다.
> 저장소 운영 규칙은 [AGENTS.md](AGENTS.md), 결정 정본은 [product/ledger/decisions.md](product/ledger/decisions.md) (이관 전 원본은 [legacy/pm/DECISIONS.md](legacy/pm/DECISIONS.md)).

## 0. 최우선 전제 — 현재 단계

**MVP 1은 베타테스트·PoC였다. 완성된 제품이 아니었다.**

| | 무엇이었나 | 어떻게 다뤄야 하나 |
|---|---|---|
| **MVP 1 (완료)** | **PoC / 베타테스트용 구현.** 기술 검증과 "만들 수 있는가"의 확인이 목적이었다 | 기능이 ✅라고 해서 **제품 방향의 근거가 되지 않는다.** 매몰비용으로 취급하지 않는다 |
| **지금 (2026-08)** | **제대로 된 기획을 처음부터 다시 하는 구간** | 기존 구현을 정당화하지 말고 최종 제품 관점에서 **전수 재판정**한다 |
| **MVP 2 이후** | 최종 기획에서 **파생된** 실행 조각 | 최종 방향이 바뀌면 따라 바뀐다 |

**MVP 1에서 실제로 일어난 일**: 기능이 먼저 만들어지고 기획이 뒤따라 붙었다. 그 결과 13개의 ✅ 화면을 갖고 있지만 "이 중 무엇이 실제로 가치를 만드는가"에 답할 수 없는 상태가 되었다. **지금의 기획은 그 역전을 바로잡는 작업이다.**

## 1. 문서의 층위 — 정본의 위치

> **`product/` 문서는 최종 제품의 기획이다. MVP 범위는 그 최종 방향에서 파생된 산출물이지, 기획의 목적이 아니다.**

이 구분을 놓치면 "MVP 2에 안 들어가니까 안 정한다"가 된다. 최종 제품은 영원히 설계되지 않는다.

```
P (제품 결정)  최종 HeyMoa는 무엇인가        ← 거의 안 바뀜. 바뀌면 S 전체 무효
     ↓
S (범위 결정)  지금 무엇을 먼저 만드나        ← 자주 바뀜
     ↓
MVP N 계획     이번 스프린트에 무엇을 하나
```

**의존은 단방향(P → S)이다.** "일정이 빠듯하니 정체성을 바꾸자"는 금지된 추론이다.

## 2. 제품 한 줄

프로젝트 회의의 **결정·변경·Action Item을 근거와 함께 축적**하고 이전 결정과의 **충돌을 감지**하며 승인된 업무를 외부 도구에 실행하는 **한국어 AI Project Agent**.

- **정체성**: [프로젝트 중심 · 읽기 우선](product/ledger/decisions.md#정체성). 회의 전사는 입력 채널의 하나다
- **타깃**: 소규모 개발자·학생 팀 (SW마에스트로·캡스톤·개발스터디·사이드프로젝트). [대기업은 제외한다](product/ledger/decisions.md#대기업-제외)
- **경쟁 좌표**: [전사 품질이 아니라 A5~A7·A9에서 경쟁한다](product/ledger/decisions.md#경쟁-좌표) — 구조화·확정 / 축적·회상 / 판단·개입 / 환류. A1~A3(캡처·이해·압축)은 패리티만 맞춘다

좌표계 A1~A9의 정의는 [product/market/landscape.md](product/market/landscape.md)에 있다.

## 3. 작업 규칙

| 규칙 | 내용 |
|---|---|
| **[결정은 한 곳에](product/ledger/decisions.md#결정-원장-단일)** | 모든 결정은 [product/ledger/decisions.md](product/ledger/decisions.md)에만 기록. 다른 문서는 **결정 이름으로 링크**한다 — 번호를 본문에 노출하지 않는다 |
| **가설과 사실을 섞지 않는다** | 근거의 종류로 판정 — 관측·코드·공개자료 = 사실, 우리 추론 = 가설 |
| **출처 없는 수치 금지** | 확인 못 한 것은 **"미확인 (unverified)"**. 지어낸 숫자는 문서 전체를 무효화한다 |
| **기존 구현을 근거로 쓰지 않는다** | MVP 1이 PoC였으므로 "이미 만들었다"는 유지 사유가 아니다 |
| **구체적 = 판정 가능** | 길게 쓰는 게 아니라 그대로 테스트 시나리오가 되는 것 |
| **[AI는 결정하지 않는다](product/ledger/decisions.md#사람이-결정)** | 조사·초안은 AI 병렬, **결정과 통합은 사람** |

## 4. 자주 쓰는 경로

**2026-08-11에 기존 문서 전부가 `legacy/`로 내려갔다.** `product/`를 새로 쓰는 중이라 아직 없는 것은 `legacy/`에서 읽되 **지금도 참인지 확인하고** 쓴다. 배경은 [README.md](README.md).

`product/`는 문서·폴더 하나가 질문 하나를 진다. 읽는 순서는 `foundation.md` → `market/` → `definition/` → `roadmap/`이고 의존도 그 방향이다. `ledger/`는 순서 밖에서 전방위로 참조된다.

| 찾는 것 | 지금 | 원본 (동결) |
|---|---|---|
| **결정 정본** | `product/ledger/decisions.md` | `legacy/pm/DECISIONS.md` |
| 가설 원장 | `product/ledger/hypotheses.md` | `legacy/pm/HYPOTHESES.md` |
| 성공 정의 (판정 기준) | `product/foundation.md` §1 목적과 판단 기준 | `legacy/pm/1-vision/project-goals.md` |
| 문제 | `product/foundation.md` §2 문제 | `legacy/pm/1-vision/problem.md` |
| 타깃·회의 유형 | `product/foundation.md` §3 사용자 | `legacy/pm/1-vision/target-users.md` |
| 비전·원칙 | `product/foundation.md` §4 지향 | `legacy/pm/1-vision/vision-and-principles.md` · `as-is-to-be.md` |
| 좌표계(A1~A9)·경쟁 지형 | `product/market/landscape.md` | `legacy/pm/5-research/competitive/2026-08-01/06-capability-axes.md` |
| 경쟁사별 관측 | `product/market/competitors/` | `legacy/pm/5-research/competitive/` |
| 차별화·심사 방어 | `product/market/strategy.md` | `legacy/pm/1-vision/differentiation.md` · `positioning-defense.md` |
| 축적 구조·결정 온톨로지 | `product/definition/model.md` | `legacy/pm/2-product/domain-model.md` · `decision-ontology.md` |
| 기능별 범위 (축 A0~A9) | `product/definition/features/` | `legacy/pm/2-product/functional-requirements.md` |
| 지표 정의 | `product/definition/metrics.md` | `legacy/pm/1-vision/success-metrics.md` |
| 로드맵·단계 (MVP 1~6) | `product/roadmap/` | `legacy/pm/1-vision/roadmap.md` |
| 유저 플로우 | `product/definition/journey.md` · 기능별 `userflow.md` | `legacy/pm/3-screens/user-flows.md` |
| 계약·아키텍처 | — (별도 작업) | `legacy/develop/MVP2/` |
| 저장소 운영 규칙 | `AGENTS.md` | — |

## 5. 금지 사항

- ❌ MVP 2를 기준점으로 최종 기획을 재단하기 — 순서가 거꾸로다
- ❌ MVP 1 구현물을 "이미 있으니 유지"로 정당화하기
- ❌ 결정을 개별 문서의 "변경 이력" 표에 흩뿌리기 — 우리 제품이 푸는 문제(P1 결정 근거 단절)를 우리가 겪게 된다
- ❌ [승인 게이트](product/ledger/decisions.md#승인-게이트-비차별화)·[프로젝트 자료 문답](product/ledger/decisions.md#자료-문답-배관)을 차별화로 서술하기 — 경쟁사가 이미 보유
- ❌ 출처 없이 시장 수치·경쟁사 사실 쓰기
