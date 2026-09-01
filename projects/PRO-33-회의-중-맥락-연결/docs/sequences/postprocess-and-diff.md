# 케이스 5 — 종료 분석 인계와 미구현 diff

갱신: 2026-08-28

## `dev`에서 확인한 구현

```mermaid
sequenceDiagram
    participant S as heymoa-server
    participant A as heymoa-ai
    S->>S: 분석 요청 시 후보 원장 snapshot 동결
    S->>A: 전체 전사 + candidateLedger
    alt 원장이 유효함
        A->>A: 전사를 먼저 분석하고 참고 후보를 연결
        A-->>S: 결과 items + sourceCandidates
        S->>S: 결과 항목과 후보 revision 출처 저장
    else 원장이 잘못됐거나 없음
        A->>A: 원장을 격리하고 전사만 분석
        A-->>S: 전사 기반 결과
    end
```

이 구현은 종료 분석의 근거 추적을 보강한다. 별도 전체 재분류 run이나 실시간 결과와의 `ADDED`·`MODIFIED`·`UNCHANGED` 비교를 만들지는 않는다.

## 아직 필요한 흐름

1. 종료 경계까지의 전체 전사를 새 분석 기준으로 고정한다.
2. 실시간 후보의 비교 기준 revision을 고정한다.
3. 종료 결과를 새 후보, 내용 변경, 유지, 철회 제안으로 대응시킨다.
4. 사람이 고친 revision은 덮지 않고 충돌 검토 항목을 만든다.
5. public 조회와 Viewer가 전후 revision과 근거를 함께 보여 준다.

이 다섯 단계의 소유권과 schema가 정해지기 전에는 `POSTPROCESS`를 OpenAPI·AsyncAPI enum에 예약하지 않는다.
