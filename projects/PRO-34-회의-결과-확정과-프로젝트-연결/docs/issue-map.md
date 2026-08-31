# PRO-34 이슈 지도

갱신: 2026-08-31

> 이 표가 초안 의존 관계의 정본이다. 상태·담당·일정은 Linear에서 관리한다.

## 구현 순서

```mermaid
flowchart LR
    I01["I01 · 프로젝트 레벨 연결 제안<br/>ai"] --> I03["I03 · 제안 수용·검토 조회<br/>server"]
    I02["I02 · 회의 안 연결 제안<br/>ai"] --> I03
    I03 --> I04["I04 · 회의 단위 원자적 확정<br/>server"]
    I03 --> I05["I05 · 확정 검토·수정 화면<br/>web"]
    I04 --> I05
    I04 -. "다음 회의의 비교 대상" .-> I01
```

## 초안

| 초안 | 제품 결과 | 대상 레포 | 선행 초안 | Linear |
|---|---|---|---|---|
| [PRO-34-I01](issues/PRO-34-I01-project-level-links.md) | 이전 확정 명제 대비 프로젝트 레벨 연결 제안 | heymoa-ai | 없음 | [APP-461](https://linear.app/minswon/issue/APP-461) |
| [PRO-34-I02](issues/PRO-34-I02-in-meeting-links.md) | 회의 안 명제 연결 제안 | heymoa-ai | 없음 | [APP-463](https://linear.app/minswon/issue/APP-463) |
| [PRO-34-I03](issues/PRO-34-I03-proposal-store-review.md) | 연결 제안 수용과 검토 조회·수정 | heymoa-server | I01, I02 | [APP-460](https://linear.app/minswon/issue/APP-460) |
| [PRO-34-I04](issues/PRO-34-I04-meeting-commit.md) | 회의 단위 원자적 확정과 프로젝트 기억 반영 | heymoa-server | I03 | [APP-462](https://linear.app/minswon/issue/APP-462) |
| [PRO-34-I05](issues/PRO-34-I05-review-and-commit-ui.md) | 확정 검토·수정 화면 | heymoa-web | I03, I04 | [APP-464](https://linear.app/minswon/issue/APP-464) |

프로젝트 마감은 Linear의 [PRO-34](https://linear.app/minswon/project/pro-34-회의-결과-확정과-프로젝트-연결-565e2db88c6d)가 정본이다.

## 먼저 낼 수 있는 것

**I02가 유일하게 아무것도 기다리지 않고 값이 나오는 축이다.** 회의 안에서 닫히므로 이전 회의 기록이 없는
프로젝트의 첫 회의부터 동작한다. I01은 확정 명제가 쌓인 뒤라야 의미가 생기므로 2회차 회의부터 검증된다.

## 계약 확정 순서

`heymoa-ai` 두 이슈가 제안과 관계의 필요한 모양을 확정한 뒤 `heymoa-server` 이슈의 spec을 쓴다.
근거는 [contracts/README.md](../../../contracts/README.md) 2.1절이다.

## 이번 범위 밖

| 무엇 | 어디 |
|---|---|
| 실시간 감독 — 안건 이탈, 회의 중 충돌 알림, Notifier on/off | 후속 프로젝트 |
| 같은 회의 안 실시간 후보와 후처리 후보의 차이 | APP-458 (PRO-33) |
| 프로젝트 **간** 참조와 hop | PRO-36 |
| 외부 도구(Linear·GitHub) 신호를 할 일 상태 변화의 출처로 쓰기 | PRO-11 계열 |
| 질문·인사이트의 관계 어휘 | 제품 정의 미결 |
