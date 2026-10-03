# 마이그레이션

갱신: 2026-09-18.

마이그레이션 대상은 셋이다. heymoa-ai DB 검색 색인, heymoa DB 온톨로지 데이터, 기존 회의 뒤·승인 관계를 관계 사건 이력의 시작점으로 옮기는 일이다. 검색 색인과 server 데이터 이관은 서로 기다리지 않는다.

## 대상과 기준선

| 대상 | 위치 | 지금 | 규모 |
|---|---|---|---|
| `transcript_embeddings` | heymoa-ai 마이그레이션 `0003` | 벡터 칼럼과 HNSW. 읽는 곳이 없다 | 미확인 |
| `transcript_units` | `0009` | `text` trgm GIN, `embedding` HNSW, 차원은 `DIMENSIONS` | 미확인 |
| `candidate_index` | `0009` | `content` trgm GIN, `embedding` HNSW, `embedding_model` | 미확인 |
| `project_knowledge_index` | `0016` | `embedding`, `embedding_model`. HNSW 없음 | 미확인 |
| 명제 원장 | heymoa DB | 일곱 종류 enum, 설명 없음 | 미확인 |
| `meeting_review_items` | heymoa-server `V46` 151행 | 설명 칸 없음 | 미확인 |
| `knowledge_relations` | heymoa-server `V46` 198행 | `kind` TEXT, `label`, `definition_version` | 미확인 |
| 회의 뒤 `RELATIONS` 결과 | AI→server `MeetingRelationsBody` | 회의 뒤 관계 원천 | 미확인 |
| 관계 사건 이력 | heymoa DB, 위치 미확인 | 신설 제안 | 0 |

규모는 운영 DB에서 행 수와 인덱스 크기를 재서 채운다. 운영 RDS 인스턴스에 1536차원 HNSW 인덱스가 이미 여럿 있다는 점이 APP-580 위험 절에 있다.

## 단계

### 검색 색인

```mermaid
flowchart LR
    SNAPSHOT["기준선<br/>행 수 · 인덱스 크기 · 인스턴스 메모리<br/>현행 판정 셋 점수"] --> DROP_OLD["옛 transcript_embeddings 폐기<br/>APP-522"]
    DROP_OLD --> SCHEMA["새 벡터 칼럼 · 표면 축 색인 추가<br/>옛 칼럼 유지"]
    SCHEMA --> BACKFILL["새 모델로 백필<br/>배치 · 결측 허용"]
    BACKFILL --> VERIFY["검산<br/>행 수 · 모델 · 인덱스 사용 · 판정 셋"]
    VERIFY --> CUTOVER["정책 전환<br/>새 칼럼 · 새 레인"]
    CUTOVER --> CLEAN["관측 기간 뒤 옛 칼럼 · 인덱스 삭제"]
    VERIFY -->|"불일치 · 점수 하락"| ROLLBACK["정책 유지 · 새 칼럼 삭제"]
```

- **옛 테이블을 먼저 지운다.** 새 인덱스를 얹기 전에 쓰지 않는 HNSW 메모리를 되돌린다.
- **옛 칼럼과 새 칼럼을 함께 둔다.** 모델이 바뀌면 벡터 공간이 달라 한 칼럼에 섞을 수 없다. `embedding_model` 칼럼이 행마다 모델을 적지만, 순위 계산은 한 모델의 벡터끼리만 한다.
- **차원을 줄이면 인덱스 타입을 확인한다.** pgvector `vector` 타입의 HNSW 인덱스 한도는 2,000차원이다. 1024차원이면 `vector`로 인덱스를 만들 수 있다.
- **표면 축 색인은 실험 결과를 따른다.** `pg_bigm`을 채택하면 확장 설치와 GIN 인덱스, 형태소 토큰을 채택하면 토큰 칼럼과 인덱스를 추가한다. `word_similarity`만 바꾸면 기존 trgm GIN을 그대로 쓴다.
- **term 가중 색인은 `E4` 결론 뒤다.** 채택되면 `sparsevec` 칼럼과 인덱스를 같은 순서 안에 넣어 인덱스 재생성을 한 번으로 줄인다.

### 온톨로지 데이터

```mermaid
flowchart LR
    DEF_OLD["옛 정의를 버전으로 등록<br/>기존 kind · label · definition_version"] --> DEF_NEW["새 정의 버전 추가"]
    DEF_NEW --> READ_BOTH["조회가 두 버전을 모두 읽음"]
    READ_BOTH --> NEW_WRITE["새 분석부터 새 버전으로 기록"]
    NEW_WRITE --> MAP["기존 항목의 사건 · 기억 집합 매핑표<br/>사람 확인"]
    MAP --> VERIFY2["검산<br/>행 수 불변 · 미등록 kind 보존"]
    VERIFY2 -->|"불일치"| KEEP["매핑 적용 안 함 · 옛 버전으로 읽기"]
```

- **저장된 관계는 고쳐 쓰지 않는다.** 옛 `definition_version`의 관계는 옛 정의로 읽는다. 새 뜻으로 다시 해석해 행을 바꾸지 않는다.
- **설명은 채워 넣지 않는다.** 기존 명제·검토 항목의 설명 칸은 비어 있는 채로 둔다. 모델로 과거 설명을 만들어 사실처럼 채우지 않는다.
- **집합 매핑은 사람이 확인한다.** 기존 일곱 종류를 사건·기억 집합으로 나누는 매핑표는 라벨 결과로 만들고, 기존 기억 항목(할 일·지식 노드)을 옮길지는 매핑표 확인 뒤 정한다. 옮길지 여부는 미확인이다.

### 기존 관계를 사건 이력으로 시작하기 (제안)

```mermaid
flowchart LR
    BASE["기존 회의 뒤 관계 · 승인 관계<br/>건수 · 종류 기준선"] --> ASSERT["기존 관계마다 ASSERTED 사건"]
    ASSERT --> APPROVE["승인 관계에는 APPROVED 사건 추가"]
    APPROVE --> REV["끝점 판 대조"]
    REV -->|"판 확인"| VERIFY3["건수 · 종류 · 현재 상태 검산"]
    REV -->|"판 없음"| UNKNOWN["미확인 표시<br/>매핑 전 활성화하지 않음"]
    VERIFY3 --> CUT["새 이력 조회 전환"]
    VERIFY3 -->|"불일치"| BACK["기존 조회 유지 · 백필 제거"]
```

- 기존 회의 뒤 관계는 종류·정의 버전·근거를 보존한 `ASSERTED` 사건으로 옮기고, 승인 관계에는 `APPROVED` 사건을 함께 적재한다.
- 끝점 판이 없으면 지어내지 않고 `미확인`으로 표시한다. 저장된 명제와 판을 확인하기 전에는 현재 상태 계산에 쓰지 않는다.
- 기존 `knowledge_relations` 조회를 유지한 채 검산한다. 정확한 전환과 중복 식별 키는 미확인이다.

## 검산

| 확인할 것 | 명령·질의 | 통과 기준 |
|---|---|---|
| 백필 누락 | `SELECT count(*) FILTER (WHERE <새 칼럼> IS NULL), count(*) FROM transcript_units` (다른 색인도 같다) | 결측이 백필 배치 실패 기록과 같다 |
| 모델 혼합 | `SELECT embedding_model, count(*) FROM candidate_index GROUP BY 1` | 새 칼럼을 채운 행의 모델이 하나다 |
| 인덱스 사용 | `EXPLAIN` 으로 검색 질의 실행 계획 확인 | 새 HNSW·표면 축 인덱스가 계획에 나온다 |
| 인스턴스 메모리 | RDS 지표(freeable memory), 인덱스 크기 `pg_relation_size` | 인덱스 추가 전후 여유가 운영 기준 안이다. 기준은 미확인 |
| 검색 품질 | `E1`·`E2` 판정용 질의로 새 설정 재측정, `tests/evaluation/retrieval/test_quality.py` | 현행보다 떨어지지 않고 기존 `baseline: hit` 질의가 모두 맞는다 |
| 관계 행 불변 | 마이그레이션 전후 `knowledge_relations`의 `kind`·`definition_version`별 행 수 | 같다 |
| 미등록 kind 보존 | 새 정의에 없는 `kind`의 행 조회 | 조회·재전달에서 사라지지 않는다 |
| 관계 이력 건수 | 원천별 기존 관계와 `ASSERTED`, 승인 관계와 `APPROVED` 수 대조 | 각각 같고 중복이 없다 |
| 관계 종류·버전 | 기존 관계와 백필 사건을 종류·버전으로 대조 | 종류별 건수가 같고 미등록 kind도 보존 |
| 끝점 판 | 두 `proposalId`·`revision`을 원장과 대조 | 모두 존재하거나 `미확인`으로 격리 |

## 되돌리기

- **정책 전환 전에는 새 칼럼을 지우면 끝이다.** 운영 경로는 옛 칼럼을 계속 쓴다.
- **정책 전환 뒤에는 정책을 되돌린다.** 정책 파일은 이미지에 들어가므로 되돌리기도 배포다. 옛 칼럼을 지우기 전까지는 즉시 되돌릴 수 있다.
- **옛 칼럼 삭제가 되돌릴 수 없는 지점이다.** 삭제 뒤 되돌리려면 옛 모델로 전량 재임베딩해야 한다. 재임베딩 시간은 행 수와 게이트웨이 속도로 추정하며 미확인이다.
- **`transcript_embeddings` 폐기는 되돌리지 않는다.** 읽는 곳이 없어 되돌릴 이유가 없다. 필요하면 `transcript_units`에서 다시 만든다.
- **온톨로지 정의는 버전으로 되돌린다.** heymoa-ai가 옛 정의 버전으로 다시 내면 새 분석이 옛 어휘로 돌아온다. 이미 새 버전으로 저장된 관계는 새 정의로 계속 읽는다.
- **관계 이력은 조회부터 되돌린다.** 기존 조회를 다시 켜고 백필 사건을 비활성화한다. 새로 쌓인 사건과 사람 판단은 보존한다. 물리 삭제 시점은 미확인이다.

## 기존 클라이언트

- 색인 백필 중 heymoa-ai 인스턴스가 섞여 돌아도 운영 검색은 옛 칼럼을 쓰므로 결과가 갈리지 않는다. 새 칼럼은 정책 전환 전까지 읽는 곳이 없다.
- 정책 전환은 배포 한 번에 모든 인스턴스가 바꾼다. 롤링 배포 중에는 두 인스턴스가 서로 다른 레인으로 답할 수 있고, 이 기간의 차이는 허용한다.
- 온톨로지 정의가 바뀌는 동안 server는 옛 버전과 새 버전 관계를 모두 보존한다. web은 `label`을 표시하므로 모르는 `kind`도 이름표로 보여 준다.
