# PRO-36 이슈 지도

갱신: 2026-10-06

> 이 표가 초안 의존 관계의 정본이다. 상태·담당·일정은 Linear에서 관리한다.

## 구현 순서

```mermaid
flowchart LR
    I01["I01 · 회의 간 연결 도메인<br/>server"] -->|"먼저 배포"| I02["I02 · 연결 판정 · teacher-student 개선<br/>ai"]
    I01 --> I03["I03 · 회의 간 연결 보기<br/>web"]
    I02 -.->|"실데이터"| I03
```

벤치마크(I02 앞부분)는 계약이 없어도 돌므로 I01 과 나란히 시작한다.

## 초안

| 초안 | 제품 결과 | 대상 레포 | 선행 초안 | 흡수 |
|---|---|---|---|---|
| [PRO-36-I01](issues/PRO-36-I01-meeting-link-domain.md) | 앞선 회의 명제를 끝점으로 하는 연결의 저장·검증·조회 | heymoa-server | — | APP-606 의 빈자리 |
| [PRO-36-I02](issues/PRO-36-I02-meeting-link-judgment.md) | 회의 간·안건 간 연결 판정과 최종 요약, teacher-student 반복 개선 | heymoa-ai | I01 배포 | APP-604 의 회의 사이 연결 몫, APP-827 |
| [PRO-36-I03](issues/PRO-36-I03-meeting-link-view.md) | 회의를 시간 순서로 놓고 그 사이 연결을 따라가는 화면 | heymoa-web | I01 | APP-607 의 해당 몫 |
