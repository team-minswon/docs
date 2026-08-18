# PRO-33 프로젝트 문서

현재는 PRD와 이슈 초안을 검토하는 단계다. 구현 세부를 확정하기 전에 PRD에서 선택한 아키텍처·계약·ERD·상태·데이터 흐름·보안·마이그레이션·출시·관측·QA 문서를 더 작성해야 한다.

```mermaid
flowchart LR
    PRD["prd.md"] --> EVIDENCE["experiments/<br/>판단 근거·루브릭"]
    PRD --> MAP["docs/issue-map.md<br/>이슈 순서·연결"]
    COMMON["공통 프로젝트 문서<br/>작성 예정"] --> MAP
```

- [이슈 지도](issue-map.md)
- [이슈 초안](issues/)
- [실험 근거와 루브릭](../experiments/README.md)
