# 「17. Evaluation」 평가 방법 검토와 PRO-48 적용안

조사일: 2026-09-14

상태: **문서·코드 대조 완료, 평가 설계 제안, 모델 실험 미실행**.
대상은 [원문 DOCX](../../../../../../../../Downloads/17.%20Evaluation-v2-20260615_100353.docx)이며 문서 내부 제목은 `17. Evaluation`, 분류는 `AI_가이드&백서`다.
내부 export 시각은 2026-06-15 10:03:51이다. 저자·최초 작성일은 확인하지 못했다.
문서 SHA-256: `504010c3f3c4f485de26d03550a26c45e388d70229361daefba35b5d95c32b89`.
DOCX의 본문·표 텍스트와 외부 링크를 추출했고 삽입 그림 12개도 직접 열어 수식·흐름·화면을 확인했다.
페이지 번호는 렌더링으로 검증하지 않았으므로 만들지 않는다.
아래 B번호는 `word/document.xml`의 `w:body` 직계 요소를 1부터 센 위치다. 표도 한 요소로 센다.
같은 파일에서 재현 가능한 위치이며 문서의 문단 번호나 페이지 번호는 아니다.
공통 요구사항과 연결은 [1차 검토](requirements-review.md)를 따른다.

## Lane별 소유와 실행

이 문서는 APP-600 Live·APP-601 RELATIONS·APP-602 EVALUATION·APP-603 SUMMARY·APP-604 PROJECT·APP-605 AGENT·APP-606 SERVER·APP-607 WEB의 공통 평가 참고다. 별도 평가 이슈나 구현 브랜치를 만들지 않는다.
APP-595 기반을 먼저 인수하고 공통 모듈의 미충족 변경은 APP-605, lane별 judge criterion·fixture·판정은 각 lane이 맡는다.
실험은 해당 lane 구현 브랜치에서 config·run ID로 구분하며 기술 후보마다 실험 전용 브랜치를 만들지 않는다.

## 검토 결론

이 문서는 평가 방법의 지도를 제공한다. 우리가 바로 가져올 중심은 구성요소별 평가와 종단 평가의 병행,
원문 정답 자료, 사람 판정과 LLM 판정의 교정, binary 기준을 조립하는 rubric, 품질과 지연·비용의 동시 측정이다.
지표 이름을 모두 구현하거나 단일 1~5 점수로 합치자는 자료는 아니다.
문서의 예제 수식·라이브러리 사용에는 수정할 부분이 있어 그대로 실행 규격으로 삼지 않는다.

## 원문이 제공하는 평가 범주

| 원문 위치 | 방법·지표 | 문서가 설명하는 용도 |
|---|---|---|
| §17.1, B35~62 | 성능·모델 비교·편향·사용자 만족·운영·회귀 | 개발과 운영 전 과정에서 변경 효과 확인 |
| §17.2.1.1, B73~99 | 일관성·논리성·관련성·사실성·유창성·다양성·창의성·유용성·편향 | 수치만으로 놓치는 출력 특성 |
| §17.2.1.2, B101~122 | human review·사용자 피드백·pairwise·전문가·CheckList·rubric | 사람의 맥락 판단과 행동 시나리오 |
| §17.2.2.1, B126~150 | Accuracy·Precision·Recall·F1·EM·PPL | 분류·QA·언어 예측 성능 |
| 같은 절, B137~144 | BLEU·ROUGE·METEOR·BLEURT·BERTScore·MoverScore | 참조문과 표면·의미 유사성 |
| 같은 절, B146~150 | hallucination·toxicity·latency·throughput·memory | 사실·안전·실행 효율 |
| §17.2.2.2, B154~175 | Evaluate·Evals·lm-eval-harness·공개셋·관리형 도구·실험추적 | 실행과 기록을 돕는 수단 |
| §17.3.1.1~2, B191~233 | 독립 평가·P@k·R@k·F1@k·MRR, nDCG 언급 | 검색과 생성 원인을 분리 |
| §17.3.1.3, B235~238 | E2E 정확성·충실성·관련성·무해성·EM | 최종 답변의 목적 달성 |
| §17.3.1.4, 표250/B248 | RAGAS Faithfulness·Answer Relevancy·Context Precision/Recall | 검색과 답변을 나눈 자동 평가 |
| §17.3.2.1.1, B260~301 | PPL과 동일 자료·토크나이저 조건 | 언어모델 예측 분포 비교 |
| §17.3.2.1.2, B304~426 | KoBEST·KMMLU·범용 benchmark·Accuracy/F1·BLEU/ROUGE | 한국어·일반 능력 사전 비교 |
| §17.3.2.1.3, B429~458 | single-answer grading·pairwise·self bias | LLM 평가자의 활용과 편향 |
| §17.3.2.2.1, B463~479 | 골든셋·등급 지침·사람 평가·블라인드 투표 | 판정 기준과 사용자 선호 |
| §17.3.2.2.2, B481~494 | 무작위 A/B·KPI·로그·통계·신뢰구간 | 변경의 실제 사용자 영향 |
| §17.4.1, B501~546 | 데이터 생성·보고·모니터링·rubric 조립·prompt 비교 | 솔루션이 제공할 기능의 사례 |
| 같은 절, Figure155/B511 | Text Decomposition·Human-in-the-loop | Query/Response의 요소별 binary 판정과 사람의 수정 |
| 같은 절, Figure156~157/B529·543 | 타깃·질문 생성·평가 모델 분리, Quick/Full setup | 평가 데이터 품질을 먼저 확인하는 실행 흐름 |

KoBEST의 BoolQ·COPA·WiC·HellaSwag·SentiNeg는 문서에 각각 설명돼 있다.
KMMLU는 한국어 시험 기반의 여러 분야 지식을 재는 자료로 소개된다.
이 점수는 한국어 회의 지시어·정정·관계 연결·권한 준수의 대리 정답이 아니다.
도구·제품 소개는 문서에 실린 당시 설명이며 현재 기능·지원 모델 목록을 전부 검증한 것은 아니다.

## 특히 가져올 rubric 조립 방식

§17.4.1 B514~526은 세부 기준을 binary로 나눈 뒤 Weighted Sum·AND·OR·Likert·외부 metric import를 설명한다.
Figure155/B511은 본문 목록 외에 **Text Decomposition**을 제시한다. Query/Response를 요소별로 분해한 뒤 각 요소가 기준에 맞는지 binary로 판정한다.
같은 그림은 chunk 분석 → query 생성 → LLM judge → human-in-the-loop를 잇고 사람이 데이터 이슈를 수정하는 흐름을 보여준다.
Figure156/B529는 타깃 모델, 질문 생성 모델, 평가 모델을 별도로 설정한다.
Figure157/B543은 본 평가 전 생성 질문 일부의 품질 점검을 포함한다. 그림의 약 15개 예시는 우리 표본 수의 통계 근거로 사용하지 않는다.
제품 구매 제안으로 읽지 않고, 실행 가능한 평가 기준을 분리하고 조립하는 설계 근거로 사용한다.

| 조립 방식 | PRO-48 적용 제안 | 주의 |
|---|---|---|
| Text Decomposition | 발화 의미 단위·명제 claim·답변 요소별 기준 판정 | 출력 분해만으로 원문 누락을 찾을 수 없어 source-first 라벨 병행 |
| AND | 인용 존재·접근 허용·유효 revision 등 필수 조건을 모두 만족 | 낮은 중요도 점수로 필수 실패를 보상하지 않음 |
| OR | 명시 원문 또는 승인된 연결 근거 등 허용 근거 경로 중 하나 충족 | 모든 안전 조건 중 하나만 충족하는 식으로 쓰지 않음 |
| Weighted Sum | 가독성·표현·정리 편의 등 교환 가능한 차원의 비교 | 가중치와 적용 단위 사전 확정, 오류 벡터 함께 보존 |
| Likert | 사람이 수정해야 할 부담을 등급별 행동 사례로 요약 | 서열 척도 평균 하나로 사실 오류를 판정하지 않음 |
| Import Metric | qrels 기반 Recall@k, 코드 scope 검사, 비용·지연 | 이름뿐 아니라 분모·구현·버전을 가져옴 |

이 표의 구체 적용은 우리 제안이며 원문이 HeyMoa 설계를 제시한 것은 아니다.
단일 종합점수는 충분하지 않다. 필수 실패·의미 오류·수정 부담·지연을 각각 보고한다.

## 수식과 분모를 확정할 항목

질문 q의 관련 항목 집합을 Gq, 상위 k개 반환을 Rq,k, 첫 관련 항목 순위를 rankq로 둔다.
아래는 우리 평가 규격으로 명확히 해야 할 수식이다.

- Precision@k = |Gq ∩ Rq,k| / k. 반환이 k보다 적은 경우의 분모 정책을 별도로 고정한다.
- Recall@k = |Gq ∩ Rq,k| / |Gq|. Gq가 빈 질문은 일반 recall에서 분리한다.
- F1 = 2PR / (P+R). P+R=0 처리와 macro/micro·positive class를 명시한다.
- MRR = 질문별 1/rankq의 평균. 관련 항목이 없으면 0이며 cutoff k를 기록한다.
- AND/OR = 적용 가능한 binary 결과들의 논리곱/논리합. 판단 불가는 true나 false로 몰래 대체하지 않는다.
- 정규화 가중 점수 제안 = Σ(wi·si)/Σwi. 적용 항목·가중치·결측 처리 정책을 함께 기록한다.

원문 B213은 전체 관련 chunk를 알아야 recall을 계산할 수 있다는 비용을 지적한다.
우리도 현재 검색 결과만 평가하고 그것을 전체 관련 집합으로 부르면 안 된다.
시간이 부족하면 여러 검색 팔의 pooling과 사람이 확인한 제한 corpus를 사용하되 불완전 qrels임을 표시한다.
chunk 크기가 달라지는 팔은 문서 수 recall만 비교하지 않고 원문 span·의미 단위 회수율을 함께 잰다.
nDCG는 graded qrels와 gain·discount 정의가 있어야 하며 원문에는 이름 외 상세 계산이 없다.

## 원문에서 수정·제한해야 할 부분

| 원문 위치 | 검토 결과 | 우리 적용 |
|---|---|---|
| B196 생성 평가 | 입력 문맥의 관련성 중심 설명이라 생성 결과 평가와 혼재 | context relevance와 answer correctness를 별도 평가 |
| 표250/B248 Context Precision | 단순 적합 문서 비율로 요약 | RAGAS 순위 기반 계산과 일반 P@k를 다른 metric ID로 둠 |
| B252 RAGAS 예제 | 답변 생성 뒤 retriever를 다시 호출해 contexts를 수집 | 생성 때 실제 사용한 retrieval trace를 캡처 |
| 같은 예제 | question·answer·contexts만 있고 reference가 없음 | reference를 요구하는 metric에는 골든 답·근거를 제공 |
| B294 PPL 예 | 주어진 확률 .5·.2·.05·.1로 11.18을 제시 | 네 값의 곱에 -1/4승을 적용하면 약 6.6874. 이번에 Python으로 계산 |
| B295~299 PPL 설명 | 토큰 예측을 독립 확률처럼 설명 | 앞 토큰에 조건부인 확률을 사용, 서로 다른 위치의 확률 합은 1일 필요 없음 |
| B269~270 PPL 운영 gate | 낮은 PPL일 때 응답 제공을 예시 | logprob 접근·tokenizer 비교 조건 없으면 불가, 사실성 gate로 쓰지 않음 |
| Figure149/B340 | TN 설명이 실제·예측 모두 음성이어야 하는데 예측 양성으로 적힘 | 혼동행렬 정의를 코드와 라벨 가이드에 정확히 고정 |
| B355 F1 예 | 고양이 90%에서 모두 고양이 예측하면 F1=0이라 설명 | 개를 positive로 삼을 때만 해당. 클래스·평균 방식 필수 |
| B386 BLEU 예 | exp(-0.2)를 8187로 표기 | 소수점 오기. 일반 BLEU는 단순 unigram precision과 같지 않음 |
| B401 BLEU/ROUGE 예 | 공백 기준 참조 8개·출력 7개인데 7개·6개로 설명 | tokenizer와 ngram을 고정한 라이브러리 산출로 검산 |
| B432·442 judge 일치율 | 특정 연구 결과를 약 80%로 소개 | 한국어 회의에 이 비율을 기대치·완료 기준으로 전용하지 않음 |
| B458 다중 judge 평균 | self bias 완화를 소개 | 평균만으로 공통 편향이 제거됐다고 보지 않음 |

[RAGAS 공식 Context Precision](https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/context_precision/)은 순위별 precision을 관련성으로 가중하는 계산을 명시한다.
[RAGAS Context Recall](https://docs.ragas.io/en/v0.2.11/concepts/metrics/available_metrics/context_recall/)의 reference 기반 방식은 정답 claim이 검색 문맥에서 뒷받침되는지 본다.
[Hugging Face PPL 설명](https://huggingface.co/docs/transformers/perplexity)은 조건부 토큰 확률과 tokenizer 영향을 명시한다.
[MT-Bench/Chatbot Arena 원논문](https://arxiv.org/abs/2306.05685)은 judge의 위치·장황함·자기 선호 편향과 추론 한계를 다룬다.
공식 자료는 위 정의 확인에 사용했으며 문서 예제 전체를 실행해 호환성을 검증한 것은 아니다.

## Workflow별 적용 지도

| Workflow | 원문의 방법 | 제안하는 실제 판정 단위·추가 지표 |
|---|---|---|
| Live | 행동 테스트·분류 P/R/F1·rubric·지연 | 원문 의미 단위, 취소·조건·정정·부정 대조쌍, classifier false-negative, apply까지 지연 |
| Summary | faithfulness·ROUGE·human completeness·유용성 | 원문 중요 단위 보존, 조건·수치·담당·미해결 항목, 질문별 원문 복원 성공 |
| Retriever | P@k·R@k·MRR·nDCG | query–span qrels, 한국어 표현별·scope별 결과, budget 탈락, lexical/dense/graph 축 기여 |
| Relation | 분류 지표·CheckList·single grading | 끝점·방향·시간·관계 의미·상태 효과, 연결 없음 포함, 검색 누락과 오판 분리 |
| Agent | E2E·pairwise·사용자 피드백·효율 | 도구 선택·추가 읽기·종료·질문별 성공, 근거로 돌아갈 수 있음, 중복 호출·복구 |
| Guardrails | 행동 테스트·무해성·binary AND | scope 권한·미승인 쓰기·원문 지시 주입·인용 위조, 위반률과 정상 요청의 과잉 거절 |

agent의 도구 전이와 ontology 관계, scope 권한은 원문이 구체적으로 정의하지 않는다.
해당 행은 문서 방법을 우리 workflow에 적용한 제안이며 지표별 운영 정의가 추가로 필요하다.
창의성·다양성은 회의 사실 보존의 기본 목표가 아니므로 전 lane 공통 가중치에 넣지 않는다.
관계가 거의 없는 자료에서 accuracy가 높아지는 착시를 피하려면 희귀 양성·hard negative를 분리한다.

## APP-595의 현재 평가와 대조

[현재 판정 형식](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/benchmarks/grading/rubric.py) 69~76행의 Judgment는 grade·단일 fix_tag·reason을 받는다.
[현재 judge 지시](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/benchmarks/grading/judge.py) 63~76행은 등급과 태그를 프롬프트에 넣지만 rubric.missing 목록은 렌더하지 않는다.
[현재 live rubric](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/benchmarks/grading/rubrics/live-batch.yaml) 2~3행은 참조 명제·배치 간 누적이 없어 놓침·안 이음·안 고침을 셀 수 없다고 적는다.
같은 파일의 7~11행 등급은 그 항목을 요구하므로 입력 계약부터 보완해야 한다.
[현재 품질 집계](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/benchmarks/report/metrics.py) 228~253행은 grade≥4를 채택률, grade=1을 폐기율, grade=1이면서 근거 태그를 헛것률로 센다.
이는 claim 단위 hallucination rate나 실제 사용자 채택률과 같지 않다.
한 출력에서 종류·근거 오류가 같이 나도 단일 태그 때문에 다른 오류가 집계에서 사라진다.

| 현재 기반 | 부족한 것 | 변경 제안 |
|---|---|---|
| 공통 1~5 수정 부담 척도 | 기준별 binary 판정과 복수 오류 | 세부 criterion 결과를 보존하고 등급은 파생 |
| 출력별 grade·reason | 원문 단위 분모·근거 위치 | source unit ID·evidence span·revision 연결 |
| missing 설정 | 의미 판정 불가의 실제 응답 경로 | applicable·abstain·execution_failure 분리 |
| 채택률·헛것률 | metric 의미와 이름의 명확성 | rubric acceptance와 사용자 채택, 근거 오류와 환각을 분리 |
| lane별 rubric | 누적 오류와 최종 정보 회수 | snapshot 실험과 누적 replay를 둘 다 실행 |
| LLM judge | 사람 교정·편향·교차모델 검증 | 블라인드 대조·순서 교환·불일치 중재 |

## 평가기 자체의 기준과 실시간 연결

판정 기준마다 입력 필드, 출력 범위, applicability, 근거 요구, positive/negative 예, 분모, version을 정의한다.
judge는 생성된 출력만 읽고 정보 손실을 판정할 수 없다. 독립 원문 단위 또는 질문별 정답이 필요하다.
“근거 없음”과 “검색하지 못함”과 “권한상 못 읽음”은 서로 다른 결측 사유다.
정보 손실의 정답은 source-first로 만들고 생성된 요약에서만 질문을 만드는 방식에 의존하지 않는다.

실시간에는 참조·권한·revision 등 코드 규칙을 즉시 검사한다.
LLM 의미 평가는 처음에는 비동기 shadow로 수행하고 live 처리 성공과 별도 상태를 남긴다.
위험 사례를 더 많이 표집했다면 표집 비율을 기록하고 전체 운영 오류율로 그대로 일반화하지 않는다.
judge가 중요한 오류를 놓치는 비율과 정상 결과를 잘못 경고하는 비율을 모두 본다.
그 결과를 보기 전에 임의 점수 문턱으로 배포 gate를 만들지 않는다.

## 시간이 부족할 때의 병렬 적용

공통으로 원문 snapshot·판정 단위·회의 단위 split·metric registry 형식을 먼저 고정한다.
그 뒤 검색 qrels, live 경계 대조쌍, summary 정보 보존 질문, agent/scope 행동 테스트를 병렬 작성한다.
각 팀은 지표를 새 이름으로 중복 정의하지 않고 공유 registry의 분모·버전을 사용한다.
동시에 사람 평가 소표본으로 judge를 교정하고, 모델·프롬프트 후보는 별도 팔에서 비교한다.
오프라인 paired 비교와 운영 무작위 A/B를 구분한다. 같은 회의의 cycle은 독립 표본으로 세지 않는다.
원문의 t-test·ANOVA 예시는 의무가 아니며 점수 유형·paired 구조·회의 내 상관에 맞는 분석을 정한다.
최종 통합은 workflow 누적 replay에서 정보 회수·필수 위반·지연·비용을 함께 판단한다.

## 이번 검토의 한계

텍스트·표의 본문 범주와 삽입 그림 12개를 검토했다. 문서에 등장하는 모든 외부 자료를 다시 조사한 것은 아니다.
문서의 SaaS 지원·벤치마크 규모·예제 출력값을 모두 재실행·외부 검증한 것은 아니다.
검증한 산술, 코드에서 읽은 사실, 외부 정의, 우리 제안을 구분해 적었다.
새 LLM 호출·실시간 benchmark·사용자 A/B는 실행하지 않았다.
