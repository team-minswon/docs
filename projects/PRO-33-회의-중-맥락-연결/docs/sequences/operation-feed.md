# 케이스 6 — 후보 증분 operation feed 제안

갱신: 2026-08-28

상태: 제안. APP-497은 아직 구현과 OpenAPI가 없다.

현재 AI shortlist가 후보 전체를 매 배치 다시 받으면 후보가 늘수록 입력 비용이 커진다. revision cursor만으로 줄일 수 없는 이유는 `REAFFIRM`이 새 revision 없이 근거만 추가하기 때문이다.

```mermaid
sequenceDiagram
    participant A as heymoa-ai
    participant S as heymoa-server
    A->>S: 마지막 operation cursor 이후 변경 조회
    S-->>A: CREATE/AMEND/CORRECT/RETRACT/RESOLVE/REAFFIRM와 다음 cursor
    A->>A: 로컬 후보 index에 순서대로 적용
    A->>S: 다음 page 조회
```

cursor는 생성된 run 순서나 후보 revision 하나가 아니라 operation event의 안정된 정렬축을 사용해야 한다. `REAFFIRM` evidence와 RESOLVE 결과 계보를 재현할 수 있어야 하며, 권한·보존·초기 전체 snapshot과의 연결을 먼저 결정해야 한다.

이 제안은 현재 성공 기준에 포함하지 않으며 [계약 안내](../contracts/README.md)의 원문 YAML에도 넣지 않는다.
