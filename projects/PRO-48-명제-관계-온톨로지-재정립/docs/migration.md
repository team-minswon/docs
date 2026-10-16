# 마이그레이션

갱신: 2026-10-03.

> **현재 상태** — 기준: heymoa-ai `origin/dev` @ `7e88aa35`(2026-10-03).
>
> | 대상 | 구현 | 관련 이슈 |
> |---|---|---|
> | 검색 색인 | **일부 다르게 들어감.** 처음 설계와 다른 정리가 먼저 들어갔다. `candidate_index`의 trgm GIN·HNSW를 지웠다(`0021`). `transcript_embeddings`는 아직 있다. 새 임베딩 칼럼·백필은 아직 구현 안 됨 | APP-767 · APP-522 |
> | heymoa DB 온톨로지 데이터 | 미확인. server 현재 코드와 대조하지 않았다 | APP-606 |
> | 기존 관계를 사건 이력으로 백필 | **미확인(전제가 바뀜).** 이력이 server가 아니라 heymoa-ai DB의 진행 중 회의 작업 원장이 되어, 지난 회의의 관계를 옮길 자리가 없어졌다. 폐기로 확정한 기록은 찾지 못했다 | APP-775 |
> | heymoa-ai 작업 원장 → server 원장 이전 | **APP-922 가 흡수했고 heymoa-ai dev 에 병합됐다**(#255, 2026-10-06). 재생 스크립트와 조립 스위치는 두지 않고 진행 중 실시간 회의가 0 일 때 배포하는 쪽으로 바뀌었다. 아래 「작업 원장을 server로 옮기기」는 흡수 전 계획이다 | APP-816(Duplicate → APP-922) · [APP-922 spec](../spec/APP-922/spec.md) |

마이그레이션 대상은 넷이다.

1. heymoa-ai DB 검색 색인
2. heymoa DB 온톨로지 데이터
3. 기존 회의 뒤·승인 관계를 관계 사건 이력의 시작점으로 옮기는 일(처음 설계)
4. heymoa-ai DB 관계 작업 원장을 server로 옮기는 일(구현 뒤 새로 생김)

검색 색인과 server 데이터 이관은 서로 기다리지 않는다.

## 대상과 기준선

| 대상 | 위치 | 지금 (2026-10-03) | 규모 |
|---|---|---|---|
| `transcript_embeddings` | heymoa-ai 마이그레이션 `0003` | 벡터 칼럼과 HNSW. 읽는 검색 경로는 없고 회의 삭제 정리 목록에만 남아 있다(`infrastructure/persistence/deleted_notes.py`) | 미확인 |
| `transcript_units` | `0009` | `text` trgm GIN, `embedding` HNSW, 차원은 `DIMENSIONS`(1536). `transcript_unit_segments`의 `segment_id` 인덱스는 `0021`에서 지웠다 | 미확인 |
| `candidate_index` | `0009`, `0011`, `0021` | `content`·`embedding`·`embedding_model`. **trgm GIN·HNSW 인덱스는 `0021`에서 지웠다.** 늘 `note_id`로 좁혀 전수 계산해서 인덱스를 타지 않았다(운영 `idx_scan` 0, HNSW 44.7MB, APP-767) | 미확인 |
| `project_knowledge_index` | `0016` | `embedding`, `embedding_model`. HNSW 없음 | 미확인 |
| `relation_events` | `0024` | 관계 작업 원장. 키 `(note_id, seq)`. 행이 있으면 downgrade를 거부한다 | 미확인 |
| 명제 원장 | heymoa DB | 일곱 종류 enum, 설명 없음(2026-09-18 확인) | 미확인 |
| `meeting_review_items` | heymoa-server `V46` 151행 | 설명 칸 없음(2026-09-18 확인) | 미확인 |
| `knowledge_relations` | heymoa-server `V46` 198행 | `kind` TEXT, `label`, `definition_version`(2026-09-18 확인) | 미확인 |
| 회의 뒤 `RELATIONS` 결과 | AI→server `MeetingRelationsBody` | 최종 관계. 실시간 원장을 heymoa-ai 안에서 이어받은 뒤 이 본문으로 간다(APP-815) | 미확인 |

규모는 운영 DB에서 행 수와 인덱스 크기를 재서 채운다. 운영 RDS 인스턴스에 1536차원 HNSW 인덱스가 이미 여럿 있다는 점이 APP-580 위험 절에 있다.

## 단계

### 검색 색인

> **아직 구현 안 됨.** 새 벡터 칼럼·새 표면 축 색인·백필은 dev에 없다. 아래는 처음 설계다. 그 사이 `0021`이 인덱스 셋을 지웠다(위 표).

```mermaid
flowchart LR
    SNAPSHOT["기준선<br/>행 수 · 인덱스 크기 · 인스턴스 메모리<br/>현행 판정 셋 점수"] --> DROP_OLD["옛 transcript_embeddings 폐기<br/>APP-522 · 아직 안 됨"]
    DROP_OLD --> SCHEMA["새 벡터 칼럼 · 표면 축 색인 추가<br/>옛 칼럼 유지"]
    SCHEMA --> BACKFILL["새 모델로 백필<br/>배치 · 결측 허용"]
    BACKFILL --> VERIFY["검산<br/>행 수 · 모델 · 인덱스 사용 · 판정 셋"]
    VERIFY --> CUTOVER["정책 전환<br/>새 칼럼 · 새 레인"]
    CUTOVER --> CLEAN["관측 기간 뒤 옛 칼럼 · 인덱스 삭제"]
    VERIFY -->|"불일치 · 점수 하락"| ROLLBACK["정책 유지 · 새 칼럼 삭제"]
```

| 원칙 | 내용 |
|---|---|
| 옛 테이블을 먼저 지운다 | 새 인덱스를 얹기 전에 쓰지 않는 HNSW 메모리를 되돌린다 |
| 옛 칼럼과 새 칼럼을 함께 둔다 | 모델이 바뀌면 벡터 공간이 달라 한 칼럼에 섞을 수 없다. `embedding_model` 칼럼이 행마다 모델을 적지만 순위 계산은 한 모델의 벡터끼리만 한다 |
| 차원을 줄이면 인덱스 타입을 확인한다 | pgvector `vector` 타입의 HNSW 인덱스 한도는 2,000차원이다. 1024차원이면 `vector`로 인덱스를 만들 수 있다 |
| 표면 축 색인은 실험 결과를 따른다 | `pg_bigm`을 채택하면 확장 설치와 GIN 인덱스, 형태소 토큰을 채택하면 토큰 칼럼과 인덱스를 추가한다. `word_similarity`만 바꾸면 기존 trgm GIN을 쓴다 |
| `candidate_index`에는 인덱스를 다시 얹지 않는다 | 회의 하나로 좁혀 전수 계산하므로 인덱스를 타지 않는다(`0021`). 다시 필요해지는 조건은 미확인 |
| term 가중 색인은 `E4` 결론 뒤다 | 채택되면 `sparsevec` 칼럼과 인덱스를 같은 순서 안에 넣어 인덱스 재생성을 한 번으로 줄인다 |

### 온톨로지 데이터

> **미확인.** 관계 종류 정의가 `relations.yml`로 들어갔다(APP-601). 정의 버전을 두 벌 함께 읽는 단계는 확인하지 않았다.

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
- **설명은 채워 넣지 않는다.** 기존 명제·검토 항목의 설명 칸은 비워 둔다. 모델로 과거 설명을 만들어 사실처럼 채우지 않는다.
- **집합 매핑은 사람이 확인한다.** 기존 일곱 종류를 사건·기억 집합으로 나누는 매핑표는 라벨 결과로 만든다. 기존 기억 항목(할 일·지식 노드)을 옮길지는 매핑표 확인 뒤 정하며 미확인이다.

### 기존 관계를 사건 이력으로 시작하기 (처음 설계)

> **미확인(전제가 바뀜).** 이 절은 관계 이력의 정본이 heymoa-server라는 전제였다. 실제 이력은 heymoa-ai DB의 작업 원장이고, 진행 중인 회의만 쌓는다(heymoa-ai `docs/design/live-lane.md` 「관계 흐름」). 끝난 회의의 최종 관계는 `RELATIONS` 본문으로 이미 server에 있다. 그래서 지난 관계를 원장에 옮길 자리가 없다. 폐기를 확정한 기록은 찾지 못했다. 서버 원장 이전(APP-816) 때 server 쪽 시작점을 어떻게 잡을지와 함께 다시 정한다.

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
- 끝점 판이 없으면 지어내지 않고 `미확인`으로 표시한다.
- 기존 `knowledge_relations` 조회를 유지한 채 검산한다. 정확한 전환과 중복 식별 키는 미확인이다.

### 작업 원장을 server로 옮기기 (APP-816)

> **APP-922 가 흡수했다(Linear 에서 APP-816 은 Duplicate).** 아래는 흡수 전 계획이다. APP-922 는 재생(이관) 스크립트와 조립 스위치 `RELATION_LEDGER` 를 두지 않았다. 옮길 대상이 배포 순간 진행 중인 회의뿐이라, 진행 중 실시간 회의가 0 일 때 배포하는 것으로 갈음했다. heymoa-ai DB `relation_events` 쓰기는 멈췄다. 선행으로 둔 server `relation-events` 구현(APP-606 하위의 APP-917)은 APP-921 에 흡수돼 함께 병합됐다. 정본은 [APP-922 spec](../spec/APP-922/spec.md) §4 와 [APP-921 spec](../spec/APP-921/spec.md) §9 다.

```mermaid
flowchart LR
    SRV["server relation-events<br/>APP-606"] --> ADAPT["HttpRelationLedger 를<br/>확정 계약에 맞춤"]
    ADAPT --> REPLAY["이관 스크립트<br/>회의별 순번대로 재생<br/>이미 들어간 순번은 건너뜀"]
    REPLAY --> CHECK["회의별 현재 관계 대조<br/>작업 원장 = server 원장"]
    CHECK --> SWITCH["RELATION_LEDGER=server<br/>작업 원장 쓰기 중단"]
    CHECK -->|"불일치"| STAY["database 유지"]
```

- 원장이 덧붙이기 전용이라 순번대로 재생하면 옮겨진다. 원장은 `RelationLedger` port 뒤에 있어 조립 한 곳(`container/live_lanes.py`의 `relation_ledger`)에서 구현을 바꾼다.
- 진행 중인 회의의 사건을 옮기지 않고 전환하면 이력 길이가 어긋나 그 회의의 덧붙이기가 계속 충돌한다. 그래서 진행 중인 회의가 없을 때 바꾸거나 이관 도구를 그때 만든다(`docs/decisions/2026-10-01-relation-ledger-in-ai-db.md`).
- 사람 판단 보호(D4)를 server가 지키는지 확인하고, heymoa-ai 접기 규칙과 두 벌이 되지 않게 정리한다(APP-816 「하는 것」).

## 검산

| 확인할 것 | 명령·질의 | 통과 기준 | 상태 |
|---|---|---|---|
| 백필 누락 | `SELECT count(*) FILTER (WHERE <새 칼럼> IS NULL), count(*) FROM transcript_units` (다른 색인도 같다) | 결측이 백필 배치 실패 기록과 같다 | 백필 아직 없음 |
| 모델 혼합 | `SELECT embedding_model, count(*) FROM candidate_index GROUP BY 1` | 새 칼럼을 채운 행의 모델이 하나다 | 백필 아직 없음 |
| 인덱스 사용 | `EXPLAIN`으로 검색 질의 실행 계획 확인 | 새 HNSW·표면 축 인덱스가 계획에 나온다 | `candidate_index`는 인덱스를 두지 않는다(`0021`) |
| 인스턴스 메모리 | RDS 지표(freeable memory), `pg_relation_size` | 인덱스 추가 전후 여유가 운영 기준 안이다. 기준은 미확인 | 미확인 |
| 검색 품질 | `E1`·`E2` 판정용 질의로 새 설정 재측정, `tests/evaluation/retrieval/test_quality.py` | 현행보다 떨어지지 않고 기존 `baseline: hit` 질의가 모두 맞는다 | 미확인 |
| 관계 행 불변 | 마이그레이션 전후 `knowledge_relations`의 `kind`·`definition_version`별 행 수 | 같다 | 미확인 |
| 미등록 kind 보존 | 새 정의에 없는 `kind`의 행 조회 | 조회·재전달에서 사라지지 않는다 | 미확인 |
| 관계 이력 건수 (처음 설계) | 원천별 기존 관계와 `ASSERTED`, 승인 관계와 `APPROVED` 수 대조 | 각각 같고 중복이 없다 | 전제가 바뀜 |
| 관계 종류·버전 (처음 설계) | 기존 관계와 백필 사건을 종류·버전으로 대조 | 종류별 건수가 같다 | 전제가 바뀜 |
| 끝점 판 (처음 설계) | 두 `proposalId`·`revision`을 원장과 대조 | 모두 존재하거나 `미확인`으로 격리 | 전제가 바뀜 |
| 원장 이관 멱등 (APP-816) | 이관 스크립트를 두 번 실행 | server 사건 수가 같다 | 아직 구현 안 됨 |
| 원장 이관 일치 (APP-816) | 이관 직후 회의별 현재 관계를 양쪽에서 접어 비교 | 같다 | 아직 구현 안 됨 |

## 되돌리기

| 대상 | 방법 | 되돌릴 수 없는 지점 |
|---|---|---|
| 새 색인 칼럼 (정책 전환 전) | 새 칼럼을 지운다. 운영 경로는 옛 칼럼을 계속 쓴다 | — |
| 새 색인 칼럼 (정책 전환 뒤) | 정책을 되돌린다. 정책 파일은 이미지에 들어가므로 되돌리기도 배포다 | 옛 칼럼 삭제. 삭제 뒤에는 옛 모델로 전량 재임베딩해야 한다. 시간은 미확인 |
| `transcript_embeddings` 폐기 | 되돌리지 않는다. 필요하면 `transcript_units`에서 다시 만든다 | — |
| `0021` 인덱스 삭제 | downgrade가 `0009`·`0010` 정의로 되살린다(`0021` docstring) | — |
| 온톨로지 정의 | 옛 정의로 다시 배포한다. 이미 새 버전으로 저장된 관계는 새 정의로 계속 읽는다 | — |
| 관계 작업 원장 `0024` | 행이 있으면 downgrade를 거부한다. 원장은 다른 곳에서 다시 만들 수 없다 | 행이 쌓인 뒤의 테이블 삭제 |
| 원장 server 이전 (APP-816) | `RELATION_LEDGER=database`로 되돌린다. 전환 뒤 server에 쌓인 사건을 되가져오는 방법은 미확인 | 미확인 |
| 관계 이력 백필 (처음 설계) | 기존 조회를 다시 켜고 백필 사건을 비활성화한다 | 전제가 바뀜 |

## 기존 클라이언트

- 색인 백필 중 heymoa-ai 인스턴스가 섞여 돌아도 운영 검색은 옛 칼럼을 쓰므로 결과가 갈리지 않는다. 새 칼럼은 정책 전환 전까지 읽는 곳이 없다.
- 정책 전환은 배포 한 번에 모든 인스턴스가 바꾼다. 롤링 배포 중에는 두 인스턴스가 서로 다른 레인으로 답할 수 있고, 이 기간의 차이는 허용한다.
- `0021`은 인덱스만 지워 옛 앱이 그대로 돈다(`0021` docstring).
- 온톨로지 정의가 바뀌는 동안 server는 옛 버전과 새 버전 관계를 모두 보존한다. web은 `label`을 표시하므로 모르는 `kind`도 이름표로 보여 준다.
- 원장 전환(APP-816) 중에는 같은 회의의 관계를 두 원장에 나눠 쓰지 않는다. 위 「작업 원장을 server로 옮기기」 참조.
