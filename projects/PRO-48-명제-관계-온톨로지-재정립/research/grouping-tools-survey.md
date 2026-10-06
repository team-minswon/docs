# 묶음·마인드맵을 만드는 오픈소스와 서비스 — 조사

조사: 2026-09-18. 문서·소스·README에서 확인한 것만 적었고, 확인하지 못한 것은 「미확인」으로 남겼다.
우리가 물은 것은 넷이다 — 묶음을 어떻게 만드나, 정체성을 어떻게 유지하나, 계층을 어떻게 만드나,
이름·요약에 LLM을 얼마나 부르나.

## 결론부터

| 물음 | 업계의 실제 답 | 실시간을 하는 곳 |
|---|---|---|
| 묶음을 어떻게 만드나 | 그래프 커뮤니티 검출(Leiden·Louvain·label propagation)이 주류. 임베딩 군집은 배치 전제 | Graphiti = label propagation |
| 정체성을 어떻게 유지하나 | **seed 또는 label propagation 둘뿐.** 재군집은 전부 id가 바뀐다 | Neo4j GDS `seedProperty`, Graphiti `update_communities=True` |
| 계층을 어떻게 만드나 | 재귀 Leiden(깊이·가지 수 모두 비고정) 또는 LLM 2단(상위 → 하위) | GraphRAG·BERTopic·TopicGPT 전부 **배치** |
| 이름·요약 호출 | 배치 계열은 커뮤니티 전수 재생성. 증분 계열은 **바뀐 것만** | Graphiti: 노드 1개 합류당 LLM 2회 |

**우리와 모양이 같은 구현은 사실상 Graphiti 하나다.** 나머지는 전부 한 번 돌리는 배치이고, 그쪽의
증분은 재계산 비용을 줄이는 최적화지 화면 안정성을 위한 설계가 아니다.

## 1. 그래프 RAG · 커뮤니티 요약

| 이름 | 라이선스 | 무엇을 하나 | 우리에게 | 증분 |
|---|---|---|---|---|
| [Microsoft GraphRAG](https://github.com/microsoft/graphrag) | MIT | 엔티티·관계 추출 → **계층적 Leiden** 재귀 분할 → 리프부터 bottom-up 커뮤니티 리포트 | 커뮤니티 요약의 프롬프트와 **bottom-up 순서**가 우리 묶음 요약과 같은 모양. 깊이를 고정하지 않고 더 못 쪼갤 때까지 재귀 | **부분.** [`graphrag update`](https://microsoft.github.io/graphrag/cli/)의 `standard-update`/`fast-update`가 멤버십이 바뀐 커뮤니티만 재요약. [#2540](https://github.com/microsoft/graphrag/issues/2540) 증분 후 dangling id 버그 열림 |
| [Graphiti (Zep)](https://github.com/getzep/graphiti) | Apache-2.0 | 에피소드를 하나씩 먹으며 엔티티·관계·**커뮤니티를 즉시 갱신** | 아래에 따로 | **예 — 유일하게 설계상 실시간** |
| [LightRAG](https://github.com/HKUDS/LightRAG) | MIT | 그래프 + 벡터 이중 검색. **커뮤니티 리포트를 안 씀** | 「증분 비용을 줄이려면 묶음 층을 버린다」는 반대 선택지 | 예. 단 묶음 층이 없어 우리 문제를 안 푼다 |
| [nano-graphrag](https://github.com/gusye1234/nano-graphrag) | MIT | GraphRAG 최소 구현(~1100줄) | 파이프라인을 통째로 읽기에 가장 짧다 | **아니오.** README: 삽입할 때마다 커뮤니티를 다시 계산하고 리포트를 다시 만든다 — 우리가 피해야 할 반례 |
| [Neo4j LLM Graph Builder](https://neo4j.com/labs/genai-ecosystem/llm-graph-builder/) | 미확인 | 후처리에서 GDS Leiden으로 계층 커뮤니티 + LLM 요약 | `includeIntermediateCommunities`로 여러 해상도를 한 번에 | 미확인(배치로 보임) |
| [Neo4j GDS Leiden](https://neo4j.com/docs/graph-data-science/current/algorithms/leiden/) | 상용 | 커뮤니티 검출 | **정체성 문제의 가장 직접적인 답.** 문서 원문: *"It is possible to run the Leiden algorithm incrementally, by providing a seed property"* — 직전 묶음 id를 seed로 주면 재군집해도 id가 보존된다. 함정: `consecutiveIds`와 seeding은 **같이 못 쓴다** | 예(seed) |
| [LlamaIndex PropertyGraphIndex](https://www.llamaindex.ai/blog/introducing-the-property-graph-index-a-powerful-new-way-to-build-knowledge-graphs-with-llms) | MIT | [GraphRAG v2 쿡북](https://developers.llamaindex.ai/python/examples/cookbooks/graphrag_v2/)이 Hierarchical Leiden + LLM 요약 | 우리는 원장을 이미 가지니 추출 단계는 불필요. 쓸 곳은 커뮤니티→요약 배선 | 미확인 |
| [txtai](https://github.com/neuml/txtai) | Apache-2.0 | 임베딩으로 시맨틱 그래프를 만들고 Louvain으로 토픽 군집. 라벨은 군집별 **BM25 상위 용어** | **LLM 없이 묶음 이름을 붙이는 가장 싼 방법.** 임시 라벨을 즉시 붙이고 LLM 요약을 뒤에 얹는 2단 전략의 선례 | 미확인 |

### Graphiti를 따로 보는 이유

[`community_operations.py`](https://raw.githubusercontent.com/getzep/graphiti/main/graphiti_core/utils/maintenance/community_operations.py)를 직접 읽은 결과다.

| 무엇 | 실제 동작 |
|---|---|
| 묶기 | `label_propagation()` — 이웃 다수결로 배정, 동률은 큰 커뮤니티 우선, 변화가 없을 때까지 반복. (문서는 Leiden이라 적혀 있으나 코드는 label propagation) |
| 요약 | `build_community()`가 `summarize_pair()`를 **토너먼트식 쌍 병합**으로 반복 호출. 남은 하나가 커뮤니티 요약. 그 뒤 `generate_summary_description()`이 이름을 뽑는다 |
| 새 항목 | `update_communities=True`면 새 노드를 **주변의 최다 커뮤니티**에 배정한 뒤 `summarize_pair(새 요약, 기존 요약)` + 이름 재생성 — **합류당 LLM 정확히 2회** |
| 재배치 | `build_communities()`는 기존 커뮤니티를 **전부 지우고** 새로 만든다. 공식 권고: 주기적으로 재구축하라 |

우리 네 물음 중 셋에 답이 있다. 계층이 없다는 것이 유일한 결손이고 그건 우리가 얹어야 한다.

## 2. 주제 모델링·계층 군집

| 이름 | 라이선스 | 우리에게 | 증분 |
|---|---|---|---|
| [BERTopic](https://github.com/MaartenGr/BERTopic) | MIT | 계층은 [c-TF-IDF 행렬 위의 scipy 계층 군집](https://maartengr.github.io/BERTopic/getting_started/hierarchicaltopics/hierarchicaltopics.html) — 묶음을 만든 뒤 묶음끼리 다시 묶는 2단. 우리 300개에 그대로 적용 가능 | **조건부.** [online 모드](https://maartengr.github.io/BERTopic/getting_started/online/online.html)는 UMAP→IncrementalPCA, HDBSCAN→**MiniBatchKMeans**, CountVectorizer→OnlineCountVectorizer로 셋 다 갈아야 한다. 즉 **k를 미리 정해야 하고 새 주제가 안 생긴다.** 토픽 id 안정성은 문서에 없음 |
| [HDBSCAN `approximate_predict`](https://hdbscan.readthedocs.io/en/latest/prediction_tutorial.html) | BSD-3 | 임베딩 쪽의 정체성 답. *"no new clusters will be considered – instead the new points will be labelled according to the clusters already labelled"* → 묶음 id가 안 흔들린다. 주기적 재적합과 짝지으면 Graphiti와 같은 패턴 | 예(배정만) |
| [TopicGPT](https://aclanthology.org/2024.naacl-long.164.pdf) | 미확인 | **계층 방식이 우리에게 맞다** — 정제 후 남은 것을 상위로 두고 LLM에 하위 주제를 다시 묻는다. 깊이·가지 수 비고정. 인간 분류와의 일치도 purity 0.74(BERTopic·LDA 최강 베이스라인 0.64) | 아니오 |
| [Top2Vec](https://arxiv.org/pdf/2008.09470) | 미확인 | BERTopic이 대체. 추가 이득 없음 | 미확인 |
| [TextTiling 회의 적용](https://www.isca-archive.org/interspeech_2006/banerjee06_interspeech.pdf) | 미확인 | 회의판은 화자별 발화량 중첩도 피처로 쓴다. 명제가 아니라 **전사에 경계를 긋는** 보조 신호 | 온라인 변형 연구는 있으나 구현체 미확인 |

## 3. 렌더링·레이아웃

| 이름 | 라이선스 | 우리에게 | 증분·안정성 |
|---|---|---|---|
| [markmap](https://github.com/markmap/markmap) | MIT | 마크다운 → 마인드맵. 계층 = 헤딩 깊이. 트리를 문자열로 뱉으면 렌더가 공짜 | 부분 갱신(`setData`) 지원 **미확인**. 트리 레이아웃이라 힘 기반처럼 요동치진 않는다 |
| [mind-elixir](https://github.com/SSShooter/mind-elixir-core) | MIT | **증분 삽입 API가 문서화된 유일한 코어** — `addChild()`·`refresh()`·operation 이벤트 | **예** |
| [jsMind](https://github.com/hizzgdev/jsmind) | BSD | mind-elixir 대비 추가 이득 없음 | 미확인 |
| [mermaid mindmap](https://mermaid.js.org/syntax/mindmap.html) | MIT | 문서용으로만. 교차 링크 불가, 위치 제어 불가, 실험적 렌더 | 아니오 |
| [Cytoscape.js](https://blog.js.cytoscape.org/2020/05/11/layouts/) | MIT | 관계 그래프 자체를 보일 때. 실무 기법은 기존 노드 lock → 새 노드만 unlock → 레이아웃 재시작 | 부분. [잠긴 노드도 움직이는 문제](https://github.com/cytoscape/cytoscape.js/issues/978) 알려짐 |
| [cytoscape.js-layout-utilities](https://github.com/iVis-at-Bilkent/cytoscape.js-layout-utilities) | MIT | **화면 흔들림에 대한 가장 구체적인 처방** — `placeNewNodes()`가 새 노드를 이웃의 덜 붐비는 사분면이나 이웃들의 기하 중심에 먼저 놓는다 | **예** |
| [d3-force](https://d3js.org/d3-force/simulation) | 미확인 | 흔들림 억제 셋: `fx`/`fy` 고정, `alphaTarget`으로 완만한 전이, collision을 soft constraint로 | 예(수동) |
| [elkjs](https://github.com/kieler/elkjs) | 미확인 | React Flow 공식 예제 있음 | **문서화된 증분 API 없음** |

## 4. 지식 도구 — 대부분 자동으로 안 묶는다

| 이름 | 자동 묶기 | 우리에게 |
|---|---|---|
| [InfraNodus](https://infranodus.com/about/how-it-works) | **예** — 단어 공기 네트워크에 Louvain | 이 갈래에서 유일하게 우리와 같은 일을 한다. **구조적 공백**(클러스터 사이 빈 곳)을 찾아 연결을 제안하는 기능은 회의 분석에 그대로 옮길 만하다 |
| Obsidian · Logseq | 아니오 — 사람이 그은 링크를 그릴 뿐 | 자동 묶기가 필요하면 InfraNodus를 붙이는 것이 이 생태계의 표준 답 |
| [Scrapbox/Cosense](https://scrapbox.io/help/2-hop_link) | 준자동 — 링크 2홉 이내를 자동 표시 | **군집을 만들지 않고 이웃만 보여 주는 우회로.** 묶음 id 문제가 통째로 사라진다 |
| [Kumu](https://docs.kumu.io/guides/clustering) | 예/아니오 둘 다 | 묶음 사이 **브리지 요소**를 따로 표시하는 UI 패턴 |
| Heptabase | 아니오(카드를 사람이 배치) | 자동 클러스터링 유무 미확인 |

## 5. 회의 AI 제품 — 몇 개를 내놓나

**항목 개수를 공개한 제품은 하나도 없다.** 전부 「찾은 만큼」 내놓는다. 구조는 확인됐다.

| 제품 | 산출물 구조 | 묶음 층 |
|---|---|---|
| [Fireflies](https://docs.fireflies.ai/schema/summary) | `gist`·`short_summary`·`overview`·`bullet_gist`·`notes`·`outline`·`action_items`·`keywords`·**`topics_discussed`**·`transcript_chapters` | 있음. 단 문자열 목록일 뿐 명제를 주제에 매다는 구조가 아니다 |
| [Otter](https://otter.ai/) | overview + action items + outline | 아니오. insight 하나는 128자 제한 |
| [Granola](https://www.granola.ai/blog/meeting-action-items-ai-extraction) | 헤더 · 논의 주제 · 결정 · 액션 아이템 | 템플릿 고정 섹션. **규칙 명시: 담당자와 기한이 둘 다 없으면 액션 아이템으로 치지 않는다** |
| [Zoom AI Companion](https://www.zoom.com/en/products/ai-assistant/features/ai-note-taking/) | **주제 기반 요약** + next steps | 있음 |
| [Teams Intelligent Recap](https://support.microsoft.com/en-us/teams/meetings/recap-in-microsoft-teams) | AI chapters로 녹화를 구간 분할 | 있음 — **시간축 기반** |

읽어야 할 신호 둘이다.

1. 묶음 층을 가진 둘(Zoom·Teams)은 **시간축 챕터**이지 의미 군집이 아니다. 「명제 300개 → 의미 묶음
   24개」는 이 시장에 아직 없다
2. Granola의 규칙은 **개수를 줄이는 방법이 알고리즘이 아니라 정의**임을 보여 준다. 묶음 수를 24개로
   유지하고 싶다면 묶기 파라미터보다 「무엇을 묶음으로 칠 것인가」가 먼저다

실시간 마인드맵을 파는 쪽([MyMap](https://www.mymap.ai/)·[Mapify](https://mapify.so/) 등)도 있으나
증분 유지인지 매번 재생성인지는 전부 미확인이다. 마케팅 문구만 있고 기술 문서가 없다.

## 6. 스트리밍 군집

| 이름 | 우리에게 |
|---|---|
| [river](https://github.com/online-ml/river) (BSD-3) | CluStream · DenStream · DBSTREAM · STREAMKMeans · evoStream. **DBSTREAM·DenStream은 k를 안 정해도 새 군집이 생긴다.** BERTopic 문서가 "새 주제를 계속 발견하려면 river를 쓰라"고 가리킨다 |
| 성능 함정 | `predict_one`이 호출마다 전체 마이크로클러스터를 다시 훑어 **모델이 안 변해도 느리다**. CluStream은 병합 시 쌍별 거리 O(n²). 명제 300개 규모면 감당되나 예측 캐싱이 필요하다 |
| [동적 Leiden 연구](https://arxiv.org/html/2410.15451v1) | 변경으로 영향받은 정점만 재계산하는 **Dynamic Frontier**가 참조 알고리즘. **바로 쓸 파이썬 구현체는 못 찾았다** |

## 7. 우리 제약에서 바로 쓸 수 있는 것 다섯

1. **Graphiti의 갱신 패턴(알고리즘만 이식).** 새 명제 → 이웃의 최다 묶음에 배정(LLM 0회) →
   `summarize_pair(새 요약, 기존 묶음 요약)` + 이름 재생성(LLM 2회). 주기적으로만 전면 재구축.
   라이브러리 도입도 Neo4j도 필요 없다 — 우리는 관계 그래프와 원장을 이미 갖고 있다
2. **seed 규약(개념만).** 재배치할 때 직전 회차의 묶음 id를 seed로 주입한다. 정체성에 대해 검증된
   유일한 규약이다. 함정도 문서화돼 있다 — **연속 id 재부여와 seeding은 같이 못 쓴다.** 묶음 id를
   표시 순서와 분리해야 한다
3. **`placeNewNodes` 규칙.** 새 노드를 이웃의 덜 붐비는 사분면에 먼저 놓고 증분 레이아웃을 돌린다.
   알고리즘이 두 줄이라 렌더러를 무엇으로 고르든 이식된다
4. **mind-elixir.** 증분 삽입 API가 문서화된 유일한 마인드맵 코어. 초안 화면은 markmap, 실시간
   화면은 mind-elixir로 갈라도 된다
5. **2단 라벨링.** 묶음이 생기거나 바뀌면 BM25 상위 용어로 **임시 이름을 즉시** 붙이고 LLM 요약은
   디바운스해 뒤에 얹는다. 사용자는 15초 안에 라벨을 보고 좋은 이름은 몇 초 뒤 갈린다

**쓰지 않기로 판단한 것**: nano-graphrag(삽입마다 전체 재계산), mermaid mindmap(실험적 렌더·위치
제어 불가), BERTopic의 online 경로(MiniBatchKMeans 강제 = k 고정 = 새 주제가 안 생김. 우리 회의에선
주제가 계속 생긴다).

## 미확인

- 제품들이 회의 하나에 내놓는 **항목 개수** — 전부 비공개. 실측하려면 직접 돌려야 한다
- markmap의 부분 갱신 지원 여부, elkjs·Top2Vec·TopicGPT·Neo4j LLM Graph Builder의 라이선스
- BERTopic online 모드의 **토픽 id 안정성** — 문서에 서술 없음
- 실시간 마인드맵 제품이 증분 유지인지 매번 재생성인지
- Dynamic Leiden의 바로 쓸 수 있는 파이썬 구현체
