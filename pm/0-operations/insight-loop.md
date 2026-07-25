# 인사이트 루프 — 스프린트 배움을 문서로 환류하는 절차

갱신: 2026-07-25

## 왜

이 체계(pm/)는 한 번 쓰고 끝나는 기획서가 아니라 **살아있는 방향성 문서**다.
매 MVP 스프린트(3주)에서 얻은 인사이트 — 사용자 반응, 품질 지표, 경쟁 동향, 개발 중 발견 — 를 문서에 되먹여야 기획과 실물이 벌어지지 않는다. (MVP 1에서 문서화가 개발을 못 따라간 것이 이 체계를 만든 계기다.)

## 루프

```mermaid
flowchart LR
    A[스프린트 실행] --> B[인사이트 수집<br/>templates/insight.md]
    B --> C[스프린트 리뷰<br/>templates/sprint-review.md]
    C --> D{층위 분류}
    D -->|비전·전략| E[1-vision 갱신]
    D -->|요구사항| F[2-product 갱신]
    D -->|화면·UX| G[3-screens 갱신]
    D -->|스토리·검증| H[4-user-stories 검증 메모]
    D -->|시장·경쟁| I[5-research 갱신]
    D -->|새 구현안| J[6-sprints/expansion-backlog]
    E & F & G & H & I & J --> K[다음 스프린트 계획]
    K --> A
```

## 절차 (스프린트 종료 시, 소요 ~1시간)

1. **수집**: 스프린트 중 쌓인 insight 파일(`6-sprints/insights/`)과 Linear 완료·취소 이슈, 지표를 모은다.
2. **리뷰 작성**: [sprint-review 템플릿](templates/sprint-review.md)으로 `6-sprints/mvp-N-review.md` 작성.
3. **환류**: 리뷰의 "문서 반영" 표를 따라 각 층위 문서를 갱신한다. 갱신한 문서에는 날짜와 근거를 남긴다.
   - 스토리 검증 결과 → 해당 에픽 파일의 "검증 메모" 표
   - 새 기능 아이디어 → [feature-proposal 템플릿](templates/feature-proposal.md) 작성 후 expansion-backlog 등재
   - 경쟁 신호 → 5-research 해당 파일 + differentiation.md 동기화
4. **다음 계획**: [release-gates](../2-product/release-gates.md) 판정 → 다음 MVP 범위 확정 → [sprint-plan 템플릿](templates/sprint-plan.md)으로 `6-sprints/mvp-N+1-plan.md`.
   - 캐파는 이번 리뷰의 "캐파 실적"을 velocity 근거로 쓴다 (추정치를 반복하지 않는다).
   - **계획 확정 전 red-team 1회** — 하중 받는 가정을 공격하고 이번 주 확보할 근거·kill 기준을 남긴다.
   - 게이트 종료 판정 항목마다 검증 시나리오를 미리 적는다. 시나리오 없는 항목은 판정 불가 = 미충족.

## 층위 분류 기준

| 인사이트 성격 | 반영 위치 |
|---|---|
| "타깃/문제/차별화가 틀렸거나 바뀌었다" | 1-vision (신중히 — 원칙 개정은 팀 합의) |
| "이 기능이 필요하다/불필요하다/동작이 달라야 한다" | 2-product FR + 4-user-stories |
| "화면이 이렇게 바뀌어야 한다" | 3-screens (해당 표면 문서의 개선 백로그) |
| "경쟁사가 이걸 냈다 / 시장 수치가 바뀌었다" | 5-research + 1-vision/differentiation |
| "당장은 아니지만 언젠가" | 6-sprints/expansion-backlog |
| "아키텍처·구현 방식" | pm/이 아니라 각 repo의 설계 문서 (여기엔 제품 함의만) |

## 규칙

- **인사이트는 수시 기록, 환류는 스프린트 경계에서 일괄** — 문서를 매일 고치지 않는다 (노이즈 방지).
- 근거 없는 갱신 금지: 모든 갱신에는 인사이트 파일·이슈·지표 링크를 남긴다.
- 문서와 실물이 어긋난 것을 발견하면 [open-issues](../2-product/open-issues.md)에 즉시 등재 (환류를 기다리지 않음).
- PM 도구(Linear) 반영: 확정된 확장안은 expansion-backlog에서 Linear 이슈로 전환하고 백로그 행에 이슈 번호를 남긴다.
