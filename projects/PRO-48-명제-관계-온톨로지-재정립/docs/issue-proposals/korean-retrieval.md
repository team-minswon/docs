# 한국어 검색과 query–document 표현 개선 참고 설계

소속 lane: APP-605 AGENT. 한국어 lexical·임베딩·fusion·graph retriever를 이 lane에서 구현·검증하고, Live 적용은 APP-600에서 검증한다.
이 문서는 기술별 참고 설계이며 별도 이슈나 구현 브랜치가 아니다. 실험은 소속 lane 구현 브랜치에서 config·run ID로 구분한다.

갱신·조사: 2026-09-14. 상태: 1차 제안·미실험. 이 문서는 APP-605의 설계 입력이며 모델·검색 방식 채택 결정이 아니다.

## 해결할 문제와 경계

검색 품질을 하나로 합치지 않는다. live의 기존 명제 연결, 회의 간 원문 회수, 승인 지식 진입점 검색은 질의·대상·최신성 요구가 다르다.
요약에서 빠진 정보는 요약 임베딩을 개선하는 것만으로 복구할 수 없다. 원문 근거를 별도로 색인하고, 요약에서 원문으로 돌아가는 경로를 평가한다.
발화 군집의 임베딩과 query–document 검색 임베딩도 구분한다. 군집 설계는 [온톨로지·군집 제안](ontology-clustering.md)을 따른다.
공통 라벨·판정자·실험 분리는 [요구사항 검토](../research/requirements-review.md), 기존 실험과의 대응은 [QA](../qa.md)를 따른다.

## 확인한 기준선과 부족한 점

| 코드 근거 | 확인한 동작 | 이번에 검증할 공백 |
|---|---|---|
| [live shortlist](../../../../../../../../Projects/HeyMoa/heymoa-ai/src/heymoa/application/services/live/retrieval.py) | trigram·명제 cosine·마지막 근거 sequence·원전사 revival의 RRF, k=60 | 각 축의 독립 기여, 상관된 의미 축 중복, 후보 깊이와 토큰 예산 영향 |
| [회의 간 검색 정책](../../../../../../../../Projects/HeyMoa/heymoa-ai/src/heymoa/infrastructure/policies/retrieval.py) | 배포 설정은 VECTOR 단독, trigram은 미측정이라 비활성 | 회의 간 한국어 lexical의 이득과 회귀 |
| [검색 정책 타입](../../../../../../../../Projects/HeyMoa/heymoa-ai/src/heymoa/application/policies/retrieval.py) | 회의 내 shortlist와 회의 간 전사 검색을 분리 | 경로별 최적 설정을 따로 결정할 판정 셋 |
| [전사 RRF](../../../../../../../../Projects/HeyMoa/heymoa-ai/src/heymoa/infrastructure/persistence/search/rrf.py) | 축별 후보 깊이 limit×축 수, 일부 축 실패 시 나머지 결과 반환 | 후보 부족과 장애를 정상 품질에 섞지 않는 계측 |
| [모델·운영 설정](../../../../../../../../Projects/HeyMoa/heymoa-ai/src/heymoa/infrastructure/policies/heymoa.yml) | 현재 text-embedding-3-small, provider 제한, live cycle 8초 | 새 모델의 입력 규약·허용 provider·실시간 예산 충족 |
| [후보 색인 행](../../../../../../../../Projects/HeyMoa/heymoa-ai/src/heymoa/infrastructure/persistence/search/rows/proposal.py) | Vector(DIMENSIONS), 모델명 저장 | 차원뿐 아니라 모델 공간·입력 규약 버전별 색인 분리 |

현재 코드가 있다는 사실과 운영에서 측정됐다는 사실은 다르다. 위 표는 로컬 코드 읽기 결과다.
PRO-34 수정 중 브랜치와 비교할 때는 양쪽 SHA·미커밋 diff·데이터 snapshot을 실행 manifest에 기록한다.

## 기존 검색 과제의 인수 경계

[APP-578](https://linear.app/minswon/issue/APP-578)의 문제를 APP-605 회귀 셋에 남긴다.
짧은 고유명사·약어를 포함한 긴 문서와 무관한 짧은 문서를 대조한다. word_similarity는 비교 후보이며
채택한다면 질의 방향·GUC·실행 계획을 확인한다. 배포의 VECTOR 단독 기준선과 lexical을 활성화한
실험 기준선을 구분하고, 문서 길이 때문에 관련 근거가 탈락하는지 별도로 판정한다.

[APP-580](https://linear.app/minswon/issue/APP-580)의 희귀어·term 가중 요구는 같은 lane의
BM25·형태소·learned sparse 비교에 포함한다. sparsevec을 유일한 해법으로 고정하지 않는다.
sparse 후보를 채택한다면 모델 제공 경로·차원·non-zero 상한·절단 손실·색인 메모리·백필과
검색 축 하나의 실패를 검증한다. 후보를 기각하더라도 희귀어 회수의 품질 요구는 남긴다.
두 이슈의 통합은 구현 완료나 실측 성공을 뜻하지 않는다.

옛 transcript_embeddings 표·인덱스 폐기는 [APP-522](https://linear.app/minswon/issue/APP-522)의
후속 migration에서 처리한다. 새 색인 증설 전에 실제 잔재와 용량을 확인하되 모든 검색 실험을
이 삭제에 묶지는 않는다. 배포 전 필수 설정 검사와 dev 배포 연결은
[APP-525](https://linear.app/minswon/issue/APP-525)가 맡고, 검색 lane은 그 배포 경로를 사용한다.
회의 안 shortlist 적용은 APP-600에서 별도로 검증한다.

## Lane 내부 변경안: 과제별 query–document 판정 셋과 검색 추적

- live query는 현재 batch, window+batch, 지시대상을 보완한 질의 후보를 구분한다. 미래 발화는 넣지 않는다.
- document는 명제 본문, 근거 발화 단위, 승인 지식 항목으로 타입을 보존한다.
- 관련도는 문서 ID만 표시하지 않고 허용 evidence span, 시점, 상태, scope와 함께 저장한다.
- 원문에 없는 정답, 허용 범위 밖 정답, 아직 색인되지 않은 정답을 서로 다른 실패로 기록한다.
- 후보 풀은 비교할 여러 검색기의 결과를 합쳐 사람이 판정한다. 미판정 문서를 자동으로 무관한 문서로 취급하지 않는다.
- tokenizer·query formatter·chunker·embedding revision·색인 revision·fusion 설정을 trace에 연결한다.
- raw rank, fusion rank, budget 탈락, 최종 전달 근거 ID를 보존해 어느 단계에서 빠졌는지 계산한다.

완료 조건은 원문이 존재하는데 요약에서 누락된 항목의 회수 실패를 검색 실패·예산 실패·생성 실패로 나눌 수 있는 것이다.
라벨 규모와 최소 검출 차이는 파일럿 분산·중요 실패 빈도로 정한다. 임의 표본 수를 배포 게이트로 박지 않는다.

## Lane 내부 변경안: 한국어 lexical 후보의 독립 비교

| arm | 바꾸는 것 | 고정하는 것 | 판정 |
|---|---|---|---|
| 현행 | pg_trgm similarity | corpus·query·scope·cutoff | 기준선 |
| 구절 검색 | word_similarity와 질의 단위 | 같은 후보 예산 | 긴 발화 속 짧은 구절 회수 |
| 공백 BM25 | 어절 단위 TF·IDF | 같은 BM25 구현 | 형태소 분석의 순증가분을 재는 대조군 |
| 형태소 BM25 | Kiwi 또는 가용 분석기·사용자 사전 | BM25·분리 데이터 | 조사·어미·복합어·제품명 관련도 |
| Nori 비교 | none/discard/mixed와 사전 | 동일 엔진·랭킹 | 배포 엔진이 가용할 때만 추가 |
| learned sparse | BGE-M3 sparse | dense와 독립 출력 | 전통 BM25 대비 고유 회수·저장 비용 |

분석기 선택과 엔진 교체를 한 실험에서 동시에 바꾸지 않는다. Nori를 재기 위해 운영 Elasticsearch 도입을 확정하지 않는다.
형태소 사전에는 평가용 정답을 보고 추가한 용어를 넣지 않는다. 사전도 dev에서 고정한다.
한국어 층은 조사·활용, 띄어쓰기, 복합명사, 1~2음절어, 영한 혼용, 숫자·단위, 사내 약어, STT 변형으로 나눈다.
형태소 제거가 부정 표현·수량·시점을 훼손하는지도 최소 대조쌍으로 확인한다.
`pg_trgm`의 LIKE 패턴 한계를 similarity 함수의 실패 조건으로 일반화하지 않는다. 실제 질의와 EXPLAIN으로 확인한다.

## Lane 내부 변경안: 임베딩 모델·입력 표현 비교

| arm | 공식 모델카드의 입력·출력 | 실험에서 별도 기록 |
|---|---|---|
| 현행 모델 | 현재 코드 경로 유지 | 기준선 embedding·chunk revision |
| Qwen3-Embedding-0.6B | 32K, 최대 1024차원, query instruction 지원 | instruction·pooling·정규화·dtype·차원 |
| Qwen3-Embedding-4B/8B | 32K, 최대 2560/4096차원 | 소형 후보의 이득 확인 뒤 비용 상한 내 추가 |
| BGE-M3 | 8192, dense 1024차원, sparse·multi-vector 지원 | dense-only와 추가 출력 arm 분리 |
| multilingual-e5-large | 512, query:/passage: prefix | 긴 입력 잘림·모델별 tokenizer 토큰 수 |

모든 모델에 동일 문자열 prefix를 강요하지 않는다. 공식 사용법을 따른 정상 구성끼리 비교한다.
검색에서는 query와 document 역할을 구분하고, 군집에서는 해당 모델의 대칭 표현 사용법을 따른다.
긴 입력 비교는 동일 원문 범위를 사용한 비교와 모델별 최적 chunk 비교를 분리한다.
Qwen 차원 축소는 지원 규격을 확인하고 축소 뒤 정규화를 기록한다. 임의 벡터 절단은 다른 모델에 확대하지 않는다.
BGE-M3의 learned sparse는 형태소 BM25가 아니며 multi-vector는 단일 dense vector 저장 경로에 들어가지 않는다.
공식 벤치마크 순위만으로 한국어 회의의 우승 모델을 정하지 않는다. MIRACL-ko는 외부 sanity check로만 쓴다.

## Lane 내부 변경안: fusion과 컨텍스트 예산 정책

| 비교 | 독립 변수 | 실패 진단 |
|---|---|---|
| 현재 RRF / 튜닝 RRF | k, 축 가중치, 후보 깊이 | 약한 축이 강한 축 순위를 떨어뜨리는가 |
| RRF / 정규화 CC | dev에서만 정한 가중치·정규화 | 점수 격차 정보의 추가 이득이 있는가 |
| 축별 제거 | lexical·dense·recency·revival | 각 축만 회수한 gold가 최종 결과에 살아남는가 |
| 상위 순서 / budget 조립 | 항목 수·token 예산·중복 제거 | 긴 핵심 근거가 밀리는가 |
| 정상 / 단일 축 장애 | 실패·지연·미색인 | partial 결과가 성공으로 오인되는가 |

같은 tuning 예산을 사용한다. 검색 결과를 캐시하면 fusion sweep은 임베딩·LLM 재호출 없이 병렬 계산할 수 있다.
recency를 semantic relevance와 동일한 gold로 취급하지 않는다. 상태 변경·지시대상 연결에 기여하는지 최종 연결 결과로 확인한다.
전체 목록 질의는 top-k 검색만으로 평가하지 않는다. 원장 enumeration·pagination 경로와 전체 건수·미처리 구간을 함께 확인한다.

## 지표·분모와 채택 규칙

| 지표 | 분모·집계 | 용도 |
|---|---|---|
| Recall@k | 질의별 허용 관련 document 수, macro 평균 | 검색 단계 회수 |
| nDCG@k | 같은 qrels의 이상적 순위 DCG | 등급 관련도 순위 |
| all-evidence success | 여러 근거가 필요한 질의 수 | 필요한 근거 집합 하나를 완전히 회수 |
| live target recall@budget | 현재 시점에 허용된 연결 대상 수 | 후보·토큰 예산의 결합 효과 |
| summary-loss recovery | 요약에 없고 원문에는 있는 gold 정보 수 | 원문 fallback의 복구 효과 |
| budget loss | fusion 후보에 있는 gold 근거 수 | 컨텍스트 조립에서 탈락한 비율 |
| freshness lag | 색인할 신규·수정 항목 전체 | 원문 revision 반영 지연 분포 |

답 없음 질의는 recall 분모에서 빼고 잘못된 근거 반환·무근거 답변 비율로 별도 평가한다.
회의·프로젝트 단위로 train/dev/test를 분리하고 시간 cutoff를 지킨다. 질의만 무작위 분리해 같은 회의가 새지 않게 한다.
동일 질의의 paired 차이와 회의 단위 신뢰구간을 보고한다. 중요한 실패 층은 전체 평균의 개선으로 덮지 않는다.
품질 비열등 한계·최소 개선폭·p95 지연·비용 상한은 파일럿과 제품 위험으로 정하고 test 전에 고정한다.
미확정 게이트는 미확정으로 남긴다. p값이나 LLM 점수 하나만으로 채택하지 않는다.

## 배포·백필·되돌리기

[마이그레이션](../migration.md)에 모델 revision과 query/document formatter version까지 포함한 색인 세대 구분을 보완한다.
새 벡터를 기존 모델 공간에 섞지 않는다. 새 칼럼 또는 별도 색인 세대를 만들고 dimension·인덱스 타입·설치 확장을 확인한다.
백필 시작 snapshot 이후 신규·수정·삭제 변경분은 이중 기록 또는 change log 재처리로 따라잡는다.
행 수 외에 source revision 일치, 삭제 반영, 누락 사유, 재처리 완료 watermark를 검산한다.
rollback 기간에는 옛 색인도 갱신한다. 옛 모델 제공 중단·백필 비용 때문에 복구가 불가능한지 별도로 확인한다.
shadow 검색 → 제한 전환 → 전환 검산 → 관측 뒤 옛 색인 제거 순으로 진행한다.
실시간 query embedding·검색·판정 LLM의 합산 지연을 기존 cycle deadline과 대조한다. 연구 호출량은 운영 트래픽과 분리한다.
원문과 query는 승인된 provider에만 보낸다. 현재 allowlist로 실행 못 하는 모델은 로컬/허용 환경 가용성부터 확인한다.

## Lane 내부 병렬 작업과 소비 경계

판정 셋·trace 계약을 먼저 고정한 뒤 lexical, dense, 군집, 판정자 검증은 병렬로 진행한다.
각 검색 arm은 같은 형태의 ranked-list artifact를 반환하며 fusion 담당은 완료된 arm부터 비교한다.
APP-605 안에서 기반 채점·색인 adapter 변경과 비교 실행을 구분한다. 실험 결과 없이 모델 교체를 확정하지 않는다. 비교 팔마다 별도 이슈나 구현 브랜치를 만들지 않는다.
최종 채택 조합은 live 연결과 agent 문답 replay에서 다시 검증한 뒤 [출시 계획](../rollout.md)에 반영한다.

## 외부 근거와 적용 한계

- [Qwen3 공식 모델카드](https://huggingface.co/Qwen/Qwen3-Embedding-0.6B): 입력 지시문·차원·길이 확인. HeyMoa 성능 보장 아님.
- [BGE-M3 공식 모델카드](https://huggingface.co/BAAI/bge-m3): dense/sparse/multi-vector 구분과 입력 길이.
- [multilingual-e5-large 공식 모델카드](https://huggingface.co/intfloat/multilingual-e5-large): 역할 prefix, 길이 제한, 군집 입력 방식.
- [Fusion 함수 비교 연구](https://arxiv.org/abs/2210.11934): RRF 파라미터 민감성과 CC 비교 근거. 특정 fusion의 보편적 우위로 쓰지 않음.
- [Nori 공식 문서](https://www.elastic.co/docs/reference/elasticsearch/plugins/analysis-nori-tokenizer): discard 기본·mixed 원형 보존. 분석기 우위의 실측 근거는 아님.
- [MIRACL 논문](https://aclanthology.org/2023.tacl-1.63/): 한국어를 포함한 인간 판정 retrieval 자료. 회의 특수성을 대신하지 않음.
