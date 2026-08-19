# PRO-33 회의 맥락을 프로젝트 기억으로 연결하기

갱신: 2026-08-19

> 끝난 발화를 회의 중 논의 상태로 쌓고, 회의 뒤 사람의 확인을 거쳐 근거와 변경 이력이 남는 프로젝트 기억으로 만든다. 챗봇은 승인 기억을 키워드·벡터 검색 후 RRF로 조합하고, 그 기억에 연결된 원 전사를 인용한다.

- 영향 제품: 회의 기록, 회의 결과 정리, 프로젝트 기억, 프로젝트 문답
- 영향 서비스: `heymoa-server`, `heymoa-ai`, `heymoa-web`
- 연결 프로젝트: PRO-34 회의 관리 Push Agent
- 제품 근거: [회의 결과 정리](../../product/definition/domains/회의-결과-정리/README.md), [프로젝트 기억](../../product/definition/domains/프로젝트-기억/README.md), [프로젝트 문답](../../product/definition/domains/프로젝트-문답/README.md)

## 문제와 원하는 결과

회의의 안건·결정·할 일·질문은 한 번의 발화로 완성되지 않는다. 제안, 조건, 반대, 합의가 여러 발화에 걸쳐 붙고, 이전 회의의 결정이 이번 회의에서 유지·분기·대체된다. 전사만으로는 다음을 알 수 없다.

- 이 발화가 새 안건인지, 진행 중인 결정의 조건인지
- 어느 전사가 제안과 합의의 근거였는지
- 이번 결정이 이전 결정을 전체 대체했는지, 일부만 바꾸는지
- 사람이 확인한 현재 상태와 AI 후보가 어디서 나뉘는지
- 챗봇이 왜 그 답을 했는지

사용자는 회의 중에 진행 중인 논의 줄과 근거 전사를 함께 본다. 회의 뒤에는 전체 전사와 첨부 근거를 다시 본 후보를 확인·수정·기각·미룬다. 확인된 항목만 승인 지식 그래프의 노드·관계·근거가 된다.

기본 챗봇 경로는 승인 그래프의 검색 projection을 키워드(`pg_trgm`)와 벡터(`pgvector`)로 병렬 조회한다. 두 순위를 RRF로 합친 뒤 `heymoa-server`가 현재 권한·삭제·승인 revision을 재검사하고, 승인 항목의 `EVIDENCED_BY` citation으로 원 전사를 읽는다. final 전사 projection 전체를 찾는 경로는 사용자가 명시한 “전사 검색”에만 열고 현재 상태 답변의 근거로 승격하지 않는다.

## 하나의 논의가 기억과 답변이 되는 흐름

1. 이전 회의의 승인 결정 `K-41`은 “모바일도 8월 21일 출시”다. 사용자가 회의 시작 맥락으로 `K-41`을 선택하면 server가 시작 snapshot에 고정하고 첫 후보 줄 `L-7`의 참조로 보존한다.
2. 새 회의에서 `S-101` “웹은 21일 가능한데”가 `<end>`로 확정된다. 이 `<end>`는 발화 하나의 끝이지 안건이나 결정의 끝이 아니다.
3. `S-102` “모바일은 QA 때문에 9월 4일로 바꾸죠”와 `S-103` “그렇게 합시다”가 순서대로 확정된다.
4. 상태 델타 추출은 현재 열린 줄, 직전 확정 발화와 그 결과, 이번 발화를 보고 `L-7` 내용을 고친다. LangGraph `END`는 이 한 번의 AI 호출이 끝났다는 뜻뿐이다.
5. 서버는 실제 segment ID `S-101~103`을 `L-7`의 전이와 근거에 붙인다. 후보·전이·근거·사건 원장을 한 transaction으로 저장한 후에만 PRO-34에 전달한다.
6. 회의 뒤 후처리가 전체 전사와 첨부 passage를 보고 누락 후보, 종류 보정, 사람 언급 해소를 제안한다. 실시간 줄을 조용히 덮어쓰지 않고 차이로 보여 준다.
7. 별도 지식 효과 제안 실행이 저장된 후보·차이를 분류·추출해 새 결정 `K-52`, `K-53`, 일부 대체 사건 `R-9`, 각 근거의 typed effect를 만든다. 아직 승인 그래프에는 쓰지 않는다.
8. 사용자가 “웹 8월 21일 유지, 모바일 9월 4일로 변경” 효과와 근거를 선택·수정해 확인한다.
9. 서버는 선택한 효과를 승인 revision `AR-12`의 노드·사건·근거로 원자 저장한다.
10. 승인 revision event가 `heymoa_ai` DB의 검색 projection을 갱신한다. 두 DB 사이에 FK, view, cross-database join, 분산 transaction은 없다.
11. “모바일 출시일이 왜 바뀌었어?”를 물으면 AI가 승인 projection에서 `pg_trgm`과 `pgvector`를 병렬 실행하고 RRF로 합친다. 서버가 현재형·권한·삭제를 재검사해 `K-53`, `R-9`와 citation `S-102`, `S-103`을 챗봇에 넘기고, 챗봇이 이를 인용해 답한다.

```mermaid
flowchart LR
    SEG["STT <end><br/>final segment"] --> DELTA["AI<br/>상태 델타 추출"]
    DELTA --> CAND["server<br/>후보·전이·근거 저장"]
    CAND --> POST["AI<br/>회의 후 보정"]
    POST --> REVIEW["web<br/>근거 검토·수정"]
    REVIEW --> GRAPH["server<br/>승인 지식 그래프"]
    GRAPH --> PROJ["AI DB<br/>검색 projection"]
    PROJ --> HYBRID["pg_trgm + pgvector"]
    HYBRID --> RRF["RRF"]
    RRF --> GUARD["server<br/>권한·삭제·revision 재검사"]
    GUARD --> ANSWER["챗봇<br/>답변+인용"]

    classDef server fill:#dbeafe,stroke:#2563eb,color:#172554,stroke-width:2px
    classDef ai fill:#f3e8ff,stroke:#9333ea,color:#3b0764,stroke-width:2px
    classDef web fill:#f3f4f6,stroke:#6b7280,color:#111827,stroke-width:2px
    class CAND,GRAPH,GUARD server
    class DELTA,POST,PROJ,HYBRID,RRF ai
    class REVIEW,ANSWER web
```

## 소유권과 DB 경계

`heymoa` DB와 `heymoa_ai` DB는 같은 PostgreSQL 18 인스턴스의 서로 다른 논리 DB다.

| 영역 | 소유자 | 저장하는 것 | 저장하지 않는 것 |
|---|---|---|---|
| `heymoa` DB | server | 전사 원본·revision, 후보·전이·근거, 사람 행동, 승인 지식 노드·관계·계보, 권한·삭제, outbox | embedding, RRF 순위 |
| `heymoa_ai` DB | ai | 승인 지식·확정 전사의 재구축 가능한 text/embedding projection, projection revision·tombstone | 승인 여부, 권한 정본, 관계 정본 |
| agent workflow | ai | 분류·추출·델타·embedding·RRF 계산 | server DB 직접 쓰기 |
| 검토 UI | web | 표시 상태 | 후보·승인 정본 |
| PRO-34 | 별도 경계 | Viewer projection·알림 전달 상태 | 전사, 후보, 지식 그래프, 검색 index |

지식 그래프의 정본 소유자는 `heymoa-server`다. PostgreSQL에 노드·관계·사건을 관계형으로 저장한다. AI가 관계 후보를 제안할 수는 있지만, 사람의 승인 없이 현재 프로젝트 상태가 되지 않는다.

## 필수 규칙

### 끝의 종류를 구분한다

- STT `<end>`: 한 발화가 final segment가 되는 신호다.
- LangGraph `END`: 한 번의 델타 추출 실행이 끝난다.
- 안건·결정의 종료: 여러 발화에 걸쳐 바뀌는 제품 상태다.
- 회의 종료: 실시간 입력을 닫고 후처리·검토를 시작할 수 있게 하는 경계다.

### 이전 전사와 승인 기억을 다르게 연결한다

- 같은 회의의 직전 맥락은 `meeting_id + sequence`, 현재 `line_id`, 근거 segment ID로 연결한다. 검색을 거치지 않는다.
- 이전 회의의 확정 맥락은 사용자가 연결한 승인 항목을 회의 시작 때 고정한다.
- 예상하지 못한 이전 기억은 회의 뒤 검색 또는 챗봇 질의에서 RRF 후보로 찾는다. 유사도만으로 관계를 확정하지 않는다.

### 후보와 승인 기억을 섞지 않는다

- 회의 중 `AGREED`는 AI가 합의로 관찰했다는 뜻이지 사람이 승인했다는 뜻이 아니다.
- 사람 행동은 후보 행의 상태를 바꾸지 않고 별도의 불변 기록으로 남긴다.
- 승인 revision이 완전히 적용되기 전에는 현재 상태·검색·다음 회의 맥락에 들어가지 않는다.

### 실시간 반응성을 지켜야 한다

- 실시간 델타 추출은 매 발화마다 전체 RRF·그래프 탐색을 실행하지 않는다.
- 열린 줄은 append/제자리 수정 순서를 유지해 prompt prefix cache를 깨지 않는다.
- 구조화 질문은 server가 바로 답하고, 탐색 질문이 AI retriever를 거친다.
- 정확한 TTFT 목표치는 미확인이며 구간별로 계측한 뒤 정한다.

## 포함 범위

- final segment 수락·병합·멱등 입력 계약
- 상태 델타 기반 실시간 맥락 추출과 code diff 전이
- 후보 줄·전이·근거·사람 언급·사건 원장
- 회의 후 누락 추출·종류 보정·언급 해소·계약 검사
- 사람의 확인·수정·기각·미루기와 승인 revision
- PostgreSQL 승인 지식 그래프와 근거·변경 사건
- `heymoa_ai` 검색 projection, `pg_trgm + pgvector`, RRF
- 권한·삭제·revision 재검사와 인용
- 재처리, 멱등성, 역순, projection lag, tombstone, 재구축

## 범위 밖

- 첨부 원본 업로드·binary 보존·본문 추출
- PRO-27의 STT 전송·final 판정
- PRO-34의 Viewer projection, 알림 강도, 억제, 전달 채널
- 사람 검토 없이 AI 유사도로 회의 간 관계를 확정하는 기능
- 챗봇의 질문 계획·multi-hop 순회·답변 생성·SSE first token
- 무제한 깊이의 그래프 탐색과 전체 그래프 시각화
- BM25. 키워드 경로는 PostgreSQL 18의 `pg_trgm`을 사용한다.

## 완료 판정

- [ ] final segment가 중복 없이 적용되고 병합에 참여한 모든 segment ID가 근거로 남는다.
- [ ] 같은 회의의 이전 전사가 `sequence + line + evidence`로 연결되고, 새 줄과 기존 줄 수정을 구분한다.
- [ ] AI 델타, code diff 전이, server 저장, event 발행이 같은 input·run·revision으로 역추적된다.
- [ ] AI 실패가 전사 저장·회의 진행·종료를 막지 않는다.
- [ ] 후처리가 실시간 줄을 덮어쓰지 않고 차이를 남긴다.
- [ ] 사람 행동과 승인 revision이 분리되고, 승인 항목·관계·근거가 원자적으로 반영된다.
- [ ] 결정의 전체 대체·일부 대체·공존·철회와 할 일의 변경이 사건으로 표현된다.
- [ ] 승인 전 후보가 현재 상태, 승인 검색, 다음 회의 맥락에 섞이지 않는다.
- [ ] projection이 source revision으로 재구축되고 늦은 UPSERT가 tombstone을 되돌리지 않는다.
- [ ] `pg_trgm`과 `pgvector`가 독립 후보 순위를 내고 RRF가 합친다. 한 경로 장애 시 다른 경로로 축소 운영한다.
- [ ] server가 최종 후보의 권한·삭제·승인 revision을 재검사하고 허용된 지식 맥락과 원 전사 citation을 챗봇에 반환한다.

## 미확인

- 사람 화면에 한 번에 노출할 줄 수와 재노출 주기
- 원문 회귀·종류 보정을 상시 활성화할 조건
- vector 차원, embedding model/revision, RRF `k`, 각 검색 경로의 후보 예산
- PRO-33 retrieval 호출·server 재검사 지연 목표치. 최종 답변 TTFT는 챗봇 영역에서 정한다.

이 값들은 구현 이슈에서 부하·품질·사용자 행동을 측정해 정한다.

## 프로젝트 문서

- [읽기 순서](docs/README.md)
- [전사에서 상태 델타까지](docs/context-delta.md)
- [승인 지식 그래프와 RRF 검색](docs/knowledge-graph-retrieval.md)
- [아키텍처](docs/architecture.md)
- [AI agent workflow](docs/agent-workflow.md)
- [ERD와 전체 컬럼 정의](docs/erd.md)
- [계약](docs/contract.md)
- [데이터 흐름](docs/data-flow.md)
- [상태](docs/state.md)
- [보안](docs/security.md)
- [QA](docs/qa.md)
- [AI 평가 루브릭](docs/ai-rubric.md)
- [이슈 지도](docs/issue-map.md)
