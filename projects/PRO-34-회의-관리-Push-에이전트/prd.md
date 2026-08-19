# PRO-34 회의 관리 Push 에이전트

갱신: 2026-08-19

> **무엇을 바꾸는가**: 회의 중 감지된 사건을 각 화면과 후속 분석이 따로 해석한다 → Push Agent가 공동 Viewer 상태와 제한적인 강조 여부를 한 흐름으로 정리한다

- 닿는 곳: `server` · `web` · `ai`
- 계약 변경: 있음 — 회의 사건 입력, 공동 Viewer 상태, 강조 후보, Notifier on/off·닫기, 회의 후 인계
- 관련 제품 결정: [회의 감독자는 진행 상태와 이전 프로젝트 맥락을 계속 정리한다](../../product/ledger/decisions.md#push-모델)

## 왜 지금

제품 정의에는 모든 참석자가 같은 안건·질문·답·결정 후보를 보고, 즉시 확인할 가치가 큰 사건만 작게 강조한다는 원칙이 있다. 그러나 현재 구현 기준선에서는 이 흐름을 찾지 못했고, 어떤 사건이 Viewer에만 남고 어떤 사건이 Notifier가 되는지 프로젝트 단위의 완료 경계도 없다.

연구 자료는 더 좁은 범위를 요구한다. 이탈과 안건 전환은 알림을 내야 하는 시점에 구분되지 않았고, 조사한 결정 쌍에서도 실시간 충돌 알림을 열 만큼 사례와 품질 근거가 쌓이지 않았다. 따라서 Push Agent는 새로운 지식 사건을 만들거나 불확실한 판단을 경고로 포장하지 않는다. 이미 감지·구조화된 사건을 공동 상태로 전달하고, 근거가 검증된 제한적 강조만 허용한다.

## 시나리오

회의가 시작되면 모든 참석자는 같은 안건 진행, 질문, 결정 후보와 빠진 후속 정보를 공동 Viewer에서 본다. 일반 변화는 조용히 갱신되고, 허용된 강조 조건을 충족한 사건만 근거와 함께 한 번 나타난다.

회의 시작자가 Notifier를 끄거나 참석자가 Viewer를 접어도 분석과 공동 상태 갱신은 계속된다. 전달이 늦거나 일부 화면이 끊겨도 복구 뒤 중복·역순 사건이 사람의 수정이나 이미 처리한 알림을 되돌리지 않는다.

## 흐름

1. `ai`는 발화에서 감지·구조화한 안건·질문·답·결정 후보와 근거를 넘긴다.
2. `server`는 권한과 회의 상태를 확인하고 사건 순서, 중복, 사람 수정과 Notifier 설정을 반영한다.
3. Push Agent는 공동 Viewer에 남길 상태와 강조 가능한 후보를 구분한다.
4. `web`은 모든 참석자에게 같은 공동 상태를 보여 주고, 허용된 강조만 중복 없이 표시한다.
5. 종료 시 마지막 공동 상태와 실패 범위를 회의 후 분석에 넘기며, Push 실패가 기록과 분석을 막지 않는다.

## 서비스·데이터 소유 경계

```mermaid
flowchart LR
    subgraph SERVER["heymoa-server · 정본"]
        direction TB
        SDB[("heymoa DB<br/>전사·권한·live 사건·승인 지식")]
        PUSH["Push Agent<br/>Viewer·Notifier 투영"]
        REL["관계 조회<br/>PostgreSQL CTE"]
        SDB --> PUSH
        SDB --> REL
    end

    subgraph AI["heymoa-ai · 파생 상태"]
        direction TB
        EXTRACT["근거가 있는<br/>사건 후보 제안"]
        ADB[("heymoa_ai DB<br/>재생성 가능한 검색 투영")]
        RET["Retriever<br/>검색 결합·답변 생성"]
        ADB --> RET
    end

    WEB["web<br/>공동 Viewer·검토"]

    EXTRACT -->|"후보·근거"| SDB
    SDB -->|"revision 동기화"| ADB
    RET -->|"관계 조회 요청"| REL
    REL -->|"제한된 최신 맥락"| RET
    PUSH -->|"Viewer·Notifier Push"| WEB
    WEB -->|"수정·검토·승인"| SDB

    classDef server fill:#dbeafe,stroke:#2563eb,color:#172554,stroke-width:2px
    classDef ai fill:#f3e8ff,stroke:#9333ea,color:#3b0764,stroke-width:2px
    classDef web fill:#f3f4f6,stroke:#6b7280,color:#111827,stroke-width:2px
    class SDB,PUSH,REL server
    class EXTRACT,ADB,RET ai
    class WEB web
    style SERVER fill:#eff6ff,stroke:#2563eb,stroke-width:2px
    style AI fill:#faf5ff,stroke:#9333ea,stroke-width:2px
```

파란색은 server가 소유하는 정본과 Push 투영, 보라색은 ai가 소유하는 재생성 가능한 파생 상태다. 두 DB는 현재 같은 RDS 인스턴스를 쓰지만 외래 키·교차 DB 조인 없이 분리하며, 부하가 확인되면 ai DB만 별도 인스턴스로 옮길 수 있다. 세부 배치와 동기화 규칙은 [데이터 관계 변경 제안](docs/erd.md)에서 다룬다.

## 하는 것

- 안건·질문·답·결정 후보·할 일 누락·이월 맥락을 모든 참석자의 공동 Viewer에 같은 상태로 전달한다.
- 일반 변화와 낮은 확신의 사건은 Viewer에만 남기고, 강조 허용 조건을 충족한 후보만 Notifier로 보낸다.
- 같은 회의·근거·내용의 강조를 반복하지 않고, 닫기·on/off 상태와 처리 결과를 보존한다.
- Notifier를 꺼도 사건 감지와 Viewer 갱신을 계속하며, 꺼진 상태를 모든 참석자에게 알린다.
- 권한 상실, 중복·역순 전달, 연결 복구 뒤에도 허용되지 않은 근거를 노출하거나 사람 수정을 되돌리지 않는다.
- Push 일부가 실패해도 회의 기록과 사건 추출을 계속하고, 놓친 범위는 회의 후 분석으로 넘긴다.
- Viewer 노출 정확성, 중복 강조, 닫기·on/off 보존, 권한 위반과 전달 실패를 본문 없이 관측한다.

## 안 하는 것

- Push Agent가 발화에서 지식 사건을 새로 감지·분류하거나 프로젝트 기억을 직접 갱신하지 않는다.
- 잠정 결정과 충돌 후보를 최종 결정으로 확정하거나 회의를 중단·종료하지 않는다.
- 사람의 성과·감정·태도와 발언 순서를 평가하지 않는다.
- 연구에서 구분 가능성이 확인되지 않은 실시간 이탈 알림을 열지 않는다. 이탈은 후속 연구 전까지 Viewer의 안건 변화와 사후 분석으로만 다룬다.
- 근거와 품질 기준이 없는 충돌·누락·시간 알림의 임계값을 임의로 만들지 않는다.
- 화면 위치, 시각 표현, 전송 기술과 구현 스키마를 PRD에서 정하지 않는다.

## 다 됐다고 판단하는 기준

- [ ] 같은 회의의 모든 참석자가 안건·질문·답·결정 후보와 처리 상태의 동일한 최신 유효본을 본다.
- [ ] Notifier를 끄거나 Viewer를 접어도 분석·사건 추출·공동 상태 갱신이 멈추지 않고, Notifier 상태가 참석자 사이에서 갈라지지 않는다.
- [ ] 같은 근거와 내용의 강조가 중복·재연결·재시도 뒤 반복되지 않는다.
- [ ] 중복·역순 사건과 늦은 자동 결과가 사람의 삭제·병합·이름 변경이나 이미 처리한 강조를 되돌리지 않는다.
- [ ] 권한 밖 프로젝트·자료·사람의 존재와 내용이 Viewer, Notifier, 오류에 노출되지 않는다.
- [ ] Push와 Viewer 일부가 실패해도 기록·사건 추출·회의 종료·후속 분석이 계속되고, 실패 범위와 복구 상태를 확인할 수 있다.
- [ ] 실시간 이탈 알림은 생성되지 않으며, 충돌 등 제한적 강조는 별도 품질 게이트를 통과한 사건에만 적용된다.
- [ ] Viewer나 Notifier를 확인·닫은 행동만으로 후보가 검토됨·승인됨으로 바뀌지 않는다.

## 이슈

Linear 이슈는 프로젝트 문서와 이슈 초안이 검토된 뒤 연결한다.

## 프로젝트 문서

- [데이터 관계 변경 제안](docs/erd.md)
- [계약 변경 제안](docs/contract.md)
- [AsyncAPI 초안](docs/asyncapi.yml)
- [OpenAPI 초안](docs/openapi3.yml)
