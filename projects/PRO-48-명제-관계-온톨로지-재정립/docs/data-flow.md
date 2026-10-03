# 데이터 흐름

갱신: 2026-09-18. 상태: 비교·설계 제안. 실험 결과와 lane별 계약 검증 뒤 채택한다.

## 데이터와 정본

| 데이터 | 생성 | 정본 | 파생·캐시 | 삭제 주체 |
|---|---|---|---|---|
| 확정 전사 | heymoa-server (STT) | `heymoa` DB | `transcript_units`(검색 색인) | heymoa-server 노트 삭제, heymoa-ai 색인 제거 |
| 명제 원장 | heymoa-ai 실시간 lane 적용 | `heymoa` DB | 노트 컨텍스트의 `candidateLedger`, `candidate_index` | heymoa-server 노트 삭제, heymoa-ai 색인 제거 |
| 검토 항목·사람 수정 | heymoa-server (회의 분석 결과·사람) | `heymoa` DB | 없음 | heymoa-server |
| 기억 항목·승인 관계 | heymoa-server (확정) | `heymoa` DB | `project_knowledge_index`, 커뮤니티 | heymoa-server, heymoa-ai 파생 제거 |
| 관계 사건 이력 | AI 관계 호출·회의 끝 분석·사람 판단 | heymoa-server `heymoa` DB | 이력에서 계산한 현재 상태 | server. 무효도 이력 보존 |
| 종류 정의 | 운영자 | heymoa-ai 설정 (위치 미확인) | 출력 스키마, 프롬프트 종류 절 | 새 버전으로 대체, 옛 버전은 보존 |
| 프롬프트 공통 골격 | 운영자 | Langfuse (생성 뒤 정본 미확인) | heymoa-ai 레포 사본 | Langfuse 버전 관리 |
| 사람 라벨·판정 셋 | 라벨러 | heymoa-ai 실험 기계의 `datasets/store/` (커밋 안 함) | 카드·색인(`datasets/cards`·`index`, 커밋) | 데이터셋 소유자 |
| 임베딩 | OpenRouter 임베딩 모델 | 없음 (계산 결과) | 각 색인의 `embedding` 칼럼 | 색인 행과 함께 |
| 커뮤니티 | heymoa-ai 계산 | 없음 (파생) | `heymoa_ai` DB 커뮤니티 테이블(제안) | heymoa-ai |
| 턴 스트림 프레임 | heymoa-ai | Valkey Stream (TTL) | heymoa-server 정산 행(THINKING·TOOL·ASSISTANT) | Valkey TTL, heymoa-server 대화 삭제 |
| 실험 기록 | `benchmarks` 러너 | 레포 밖 결과 폴더 | 보고서 | 실험 실행자 |

실행 소유는 [8개 lane 이슈 지도](issue-proposals/README.md)를 따른다. lane마다 구현 브랜치 하나를 사용하고, 그 안에서 비교 대안은 실험 config와 run으로 구분한다. 구현 코드·config의 git revision, 입력 snapshot, 판정자·모델 버전, 레포 밖 run artifact를 manifest로 연결한다. 실험 대안마다 이슈나 구현 브랜치를 추가하지 않는다.

## 흐름

### 명제 변화가 관계로 전파되는 경로

```mermaid
flowchart LR
    subgraph SRC["변화가 생기는 곳"]
        S1["발화 → 실시간 H<br/>보강 · 재확인 · 해결"]
        S2["발화 → 실시간 H<br/>정정"]
        S3["발화 → 실시간 H<br/>철회"]
        S4["참석자 Viewer<br/>내용 수정 · 종류 변경"]
        S5["참석자 Viewer<br/>병합 · 삭제"]
        S6["발화 → 관계 호출 R<br/>관계 철회"]
        S7["참석자 검토<br/>관계 승인 · 기각"]
        S8["회의 종료"]
    end
    subgraph LEDGER["관계 이력 · heymoa-server"]
        KEEP["유지"]
        FLAG["재확인 필요"]
        INV["무효 · 이력 보존"]
        MOVE["남는 명제로 옮김"]
        WD["철회"]
        PIN["사람 판단 고정"]
    end
    subgraph RE["재처리 · heymoa-ai 비동기"]
        RJ["영향받은 관계만 재판정"]
        ALL["전사 전체로 재판정"]
        DIFF["차이를 검토로"]
    end
    subgraph USE["읽는 곳"]
        SUP["감독 상태 · 알림<br/>PRO-50 예정"]
        SUM["요약 골격 · 결손"]
        ASK["문답 관계 경로<br/>승인 관계만"]
    end
    S1 --> KEEP
    S2 --> FLAG
    S3 --> INV
    S4 --> FLAG
    S4 -->|"허용 끝점 밖으로 바뀜"| INV
    S5 --> MOVE
    S5 --> INV
    S6 --> WD
    S7 --> PIN
    FLAG --> RJ
    RJ -->|"유지"| KEEP
    RJ -->|"무효"| INV
    S8 --> ALL
    ALL --> KEEP
    ALL --> INV
    PIN -. "AI 재판정 · 발화 철회가 와도" .-> DIFF
    KEEP --> SUP
    KEEP --> SUM
    PIN --> ASK
    FLAG -. "읽지 않음" .-> SUP
    INV -. "읽지 않음" .-> SUP
```

```mermaid
flowchart TB
    C["명제 P1 정정"] --> E1["P1에 직접 걸린 관계만<br/>재확인 필요"]
    E1 --> RJ["그 관계만 재판정"]
    RJ -->|"유지"| BACK["감독 계산에 다시 쓰임"]
    RJ -->|"무효"| OUT["감독 계산에서 빠짐<br/>감독 상태가 다시 계산됨"]
    E1 -.-> STOP1["P1의 이웃에 걸린 관계는<br/>건드리지 않음"]
    E1 -.-> STOP2["저장된 관계를<br/>검색 후보로 되먹이지 않음"]
    E1 -.-> STOP3["사람이 판단한 관계는<br/>표시만, 상태는 그대로"]
    style STOP1 stroke-dasharray: 4 3
    style STOP2 stroke-dasharray: 4 3
    style STOP3 stroke-dasharray: 4 3
```

재확인 표시는 명제 정정과 같은 반영 요청에 싣는 제안이다. 이를 이력 사건으로 둘지는 [PRD 열린 결정](../prd.md#열린-결정)이며 재판정 결과는 다음 요청으로 뒤따른다.

### 라벨에서 분석 출력까지

```mermaid
flowchart LR
    MEETING["실제 회의<br/>heymoa DB"] -->|"승인된 비식별 export"| STORE[("datasets/store<br/>본문 · 커밋 안 함")]
    STORE --> LABEL["사람 라벨<br/>자유 연결 · 안건 경계"]
    LABEL --> VOCAB["어휘 후보<br/>정의문 · 반례 · 선택 기준"]
    VOCAB --> DEF[("종류 정의<br/>정의 버전")]
    DEF --> SCHEMA["출력 스키마 생성"]
    DEF --> PROMPT["프롬프트 종류 절 렌더"]
    SCHEMA --> RUN["실시간 분류 · 회의 분석"]
    PROMPT --> RUN
    RUN --> SERVER[("heymoa DB<br/>명제 · 관계 · 정의 버전")]
    LABEL -->|"같은 라벨"| EVAL["관계 정밀도 · 안건 경계 오차<br/>PRO-46 실험 기록"]
    RUN --> EVAL
```

라벨은 어휘를 정하는 근거와 평가 정답에 함께 쓰인다. 같은 라벨로 어휘를 정하고 그 어휘로 채점하면 순환이 생기므로, 어휘 도출에 쓴 회의와 판정에 쓴 회의를 나눠 기록한다. 나누는 비율과 규모는 미확인이다.

### 승인 지식에서 문답 근거까지

```mermaid
flowchart LR
    APPROVE["heymoa-server 확정"] --> SIGNAL["반영 신호"]
    SIGNAL --> CATCHUP["heymoa-ai 색인 따라잡기<br/>승인 버전 기록"]
    CATCHUP --> EMBED["바뀐 revision 만 임베딩"]
    EMBED --> INDEX[("project_knowledge_index")]
    INDEX --> COMM["커뮤니티 계산<br/>플래그 켠 프로젝트"]
    COMM --> COMMUNITY[("커뮤니티")]
    INDEX --> ENTRY["진입점 선택"]
    ENTRY --> GRAPH["GraphRetriever<br/>server 관계 조회"]
    COMMUNITY --> READ["읽기 하위 에이전트"]
    GRAPH --> READ
    READ --> BUNDLE["근거 묶음 → orchestrate → 답"]
    DELETE["삭제 · 권한 회수"] -->|"신호"| PURGE["색인 · 커뮤니티에서 제거"]
    PURGE --> INDEX
```

관계 자체는 heymoa-ai에 사본을 두지 않는다. `GraphRetriever`가 매번 server의 승인 지식 조회(`/internal/v1/projects/{projectId}/knowledge/relations`, PRO-34 계약)로 읽고, heymoa-ai는 항목 본문과 임베딩만 색인에 둔다. 커뮤니티 계산에 필요한 관계 목록도 같은 조회로 한 승인 버전을 고정해 읽는다.

### 실제 회의에서 한국어 판정 셋까지

```mermaid
flowchart LR
    DB["운영 heymoa DB"] -->|"승인된 비식별 export"| RAW["raw 본문<br/>허용된 기계에만"]
    RAW --> MIGRATE["scripts.migrate_datasets<br/>parquet 변환 · 카드 생성"]
    MIGRATE --> STORE[("datasets/store/<이름><br/>sessions · utterances")]
    STORE --> QREL["질문 작성 · 관련 발화 표시<br/>qrels.parquet"]
    QREL --> SPLIT["튜닝용 · 판정용 분리"]
    SPLIT --> EXP["E1 · E2 실험"]
    EXP --> RESULT["레포 밖 결과 폴더<br/>manifest.json · report"]
    RAW -->|"export 승인 철회"| REMOVE["store · 결과 폴더의 본문 삭제"]
```

비식별 export는 PRO-33 APP-452 spec에 적힌 private pilot 체계(`heymoa-ontology/datasets/meetings-sessions-88`의 승인된 비식별 export)를 따른다. 판정 셋은 `source_sequence`로 발화를 가리키므로 본문이 없는 기계에서도 색인의 `content_sha`로 어느 표본을 썼는지 대조한다.

## 유실·중복·정정

- **색인 누락.** 전사 검색 색인에는 실시간 lane이 `PROCESSED`로 끝낸 배치만 들어간다. 진행 중인 회의의 최근 발화는 명제 원장과 노트 전사로 읽고 검색 색인을 기다리지 않는다.
- **임베딩 결측.** 임베딩이 아직 없는 행은 의미 축에 서지 않고 표면 축으로만 순위에 오른다. 결측 수는 `heymoa.candidate_feed.embedding`·`heymoa.embedding.*`로 본다.
- **색인 버전 경합.** 승인 항목 색인은 한 프로젝트에 교체 하나만 기록한다. 교체 중 다른 교체가 시작되면 앞 교체는 승인 버전을 기록하지 않는다(`ProjectKnowledgeIndex.replace_items`).
- **사람 수정 우선.** 사람이 고친 설명·검토 항목은 AI가 다시 만든 값보다 우선한다. AI 결과가 다르면 덮지 않고 차이를 검토 화면에 보낸다.
- **커뮤니티 재계산.** 같은 승인 버전·같은 계산 조건이면 같은 구성원 분할이 나와야 한다. 묶음 키가 달라도 구성원 집합으로 대조한다.
- **판정 셋 오염.** 튜닝에 쓴 질의로 최종 판정을 하지 않는다. 판정용 질의를 본 뒤 레인이나 문턱을 바꾸면 그 판정은 버리고 새 판정용 질의를 만든다.
- **늦은 재판정.** 결과가 기록한 두 끝점 판이 현재 판과 다르면 버리고 최신 판으로 다시 판정한다.
- **중복 run.** 같은 `runId`는 server의 멱등 결과에 수렴하며, 결과가 불명하면 `GET`으로 회수한다.
- **회의 끝 충돌.** 회의 끝 `REJUDGED`는 새 사건으로 남긴다. 승인·기각 관계와 다르면 상태 대신 차이만 검토로 보낸다.

## 보존과 삭제

- 노트 삭제와 권한 회수가 오면 `transcript_units`·`candidate_index`·`project_knowledge_index`·커뮤니티에서 해당 행과 구성원을 지운다. 신호의 전달 방식은 PRO-34 반영 신호를 따른다.
- 턴 스트림 프레임의 보존은 Valkey TTL과 heymoa-server 정산 행 규칙을 따른다. 새 필드가 정산 행에 저장되는지는 미확인이다.
- `datasets/store/`의 실제 회의 본문 보존 기간은 미확인이다. export 승인이 철회되면 그 데이터셋의 store와 실험 결과 폴더의 본문을 지운다.
- 옛 종류 정의 버전은 그 버전으로 저장된 관계가 남아 있는 동안 지우지 않는다.
