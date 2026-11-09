# PRO-68 프로젝트 문서

갱신: 2026-11-09

> PRD: [`../prd.md`](../prd.md)

현재 범위는 MCP 검색·읽기 보강·허용한 위임의 할 일 변경과 이를 보여 주는 웹 화면입니다. Desktop CLI와 직접 화면 이동은 PRD의 제외 범위를 따릅니다.

## 문서

| 문서 | 답하는 질문 |
|---|---|
| [`issue-map.md`](issue-map.md) | 어떤 이슈를 어떤 순서로 구현하는가 |

만들지 않은 문서: 계약(바뀌는 MCP 도구·위임 API·server↔ai 검색 경로는 각 이슈의 spec에서 정하고 `contracts/` 미러에 반영), 보안(위임 범위·ai 내부 인증은 PRD의 "영향과 위험"과 각 이슈 완료 기준에 둠), 구조(새 서비스 없이 기존 server·ai·web 경계 안에서 확장), ERD(위임에 허용 여부 하나와 변경 주체 값 하나가 늘 뿐), 운영·QA(검증 시나리오는 이슈별 완료 기준에 둠).

## 관계

```mermaid
flowchart LR
    PRD["PRD · 제품 범위"] --> ISSUES["issue-map.md · 구현 순서"]
```
