# 회의에서 결정·할 일·이슈·보고를 뽑는 문제 — 문헌 조사

조사: 2026-09-18. 웹 검색과 원문으로 확인했다. 수치는 원문에서 직접 옮겼고, 확인하지 못한 것은
「미확인」에 모았다. 이 문서는 PRD의 결정을 대신하지 않는다 — 결정의 근거를 모은 자리다.

조사한 이유는 넷이다.

1. 배치 안에서는 정상인데 회의 전체 맥락에서는 아닌 판정이 많다
2. 2시간 반 회의에서 명제가 300개를 넘어 「요약」이라 부르기 어렵다
3. INSIGHT의 범위가 모호하다 — 원인·제약·판단 기준·시사점을 한 종류가 겸한다
4. 방침(계속 적용되는 기준)의 자리가 어휘에 없다

## 1. 「무엇을 결정으로 셀 것인가」는 전문가끼리도 안 맞는다

같은 AMI 17개 회의를 두 연구팀이 각자의 정의로 표시했더니 겹치는 발화가 **12.22%**였고 kappa가
음수였다. 한쪽은 회의당 30개, 다른 쪽은 40개를 표시했으니 **양은 비슷한데 자리가 달랐다.**
세부적으로 resolution 계열은 32%, issue는 7%, agreement는 1.5%만 겹쳤다.

- [Fernández, Frampton, Ehlen, Purver, Peters (2008), *Modelling and Detecting Decisions in Multi-party Dialogue*, SIGdial, pp.156–163](https://aclanthology.org/W08-0125.pdf)
- 비교 대상: [Hsueh & Moore (2007), *Automatic Decision Detection in Meeting Speech*, MLMI, LNCS 4892](https://link.springer.com/chapter/10.1007/978-3-540-78155-4_15)

**우리에게**: 판정의 정확도를 논하기 전에 우리 기준이 사람 둘 사이에서 재현되는지를 먼저 재야 한다.

## 2. 결정은 하위대화에 흩어지고, 창에서 번복하는 구조가 이긴다

Fernández 2008은 결정을 네 역할로 쪼갰다 — issue(쟁점 제기) · resolution proposal(채택된 안의
제안) · resolution restatement(확인·재진술) · agreement(동의). 그 위에 super-classifier를 얹어
**25발화 창의 역할 패턴으로 하위 분류기의 판정을 번복**시켰다.

| 방식 | Recall | Precision | F1 |
|---|---|---|---|
| flat 분류 (AMI 단일 decision 라벨) | .97 | .21 | .34 |
| flat 분류 (CALO 라벨 병합) | .96 | .34 | .50 |
| 계층 + super-classifier (agreement 제외) | .91 | .36 | .52 |
| 계층 + super-classifier (agreement 포함) | .88 | **.43** | **.58** |

하위 분류기 단독 F1은 낮았다(issue .28, proposal .38, restatement .16, agreement .39). 그런데도
상위에서 합치면 .58이 나온다. **agreement를 빼면 .58 → .52로 유의하게 떨어진다** — 동의 자체는
요약에 안 쓰이는데도 그것이 있어야 결정 구간이 잡힌다. ASR(WER 26.9%)을 넣어도 .58 → .51로,
통계적으로 유의하지 않은 하락이었다.

선행 연구 Purver et al. (2007)은 할 일에 같은 구조(과업 서술 / 기한 / 담당 / 동의)를 써서
flat .35 → 계층 .39를 얻었다.

**우리에게**: 「배치 안에서 뽑되 더 넓은 창에서 뒤집는다」가 2008년에 +0.08 F1로 측정된 구조다.
그리고 우리가 맞장구를 버리고 있다면 그것이 결정 탐지 정밀도를 깎고 있을 수 있다.

## 3. 실제 회의의 할 일은 회의당 3.5~3.8개다

| 코퍼스 | 회의 수 | 총 발화 | 총 할 일 | 회의당 평균 | 발화 대비 | 주석자 kappa |
|---|---|---|---|---|---|---|
| AMI (영어, ~30분) | 101 | 80,298 | 381 | **3.77** (std 1.95) | 0.47% | — |
| AMC-A (중국어, 15~30분) | 424 | 306,846 | 1,506 | **3.55** (std 3.97) | 0.49% | **0.47** |
| ICSI | 18 | — | — | — | — | **0.36** |

Fernández 2008의 결정 관련 대화 행위도 30분 회의당 약 40개, 전체 발화의 **4.3%**였다(issue
<0.9%, resolution ~1.4%, agreement ~2%). 사람이 쓴 회의록은 ELITR Minuting Corpus 기준 평균
**279단어·36줄**이다.

- [Liu, Deng, Zhang, Chen, Wang (2023), *Meeting Action Item Detection with Regularized Context Modeling*, ICASSP](https://arxiv.org/pdf/2303.16763)
- [Nedoluzhko, Singh, Hledíková, Ghosal, Bojar (2022), *ELITR Minuting Corpus*, LREC, pp.3174–3182](https://aclanthology.org/2022.lrec-1.340.pdf)

**우리에게**: 60분 회의의 표면은 40줄 안쪽이고 할 일은 한 자릿수가 정상이다. 300개는 요약이 아니라
색인이다. 다만 「덜 뽑아야 한다」가 아니라 **「원장에 두되 표면에 40줄만 올린다」**로 읽는 것이 맞다(§7).

## 4. 이 과제의 사람 상한이 낮다

같은 논문이 할 일 주석을 "high subjectivity and low consistency"라 적고, ICSI에서 kappa 0.36을
보고한다. AMC-A는 상세 가이드라인 + 후보 사전 필터 + 3인 독립 주석 + 전문가 재판정을 넣고서야
kappa 0.47에 도달했다. 성능도 StructBERT 최고 설정이 AMC-A에서 positive F1 약 70.8인데 **AMI에서는
41.5**다. Longformer로 긴 문맥을 통째로 넣어도 BERT 대비 +0.59에 그쳤다.

**우리에게**: 「판정 품질을 올려서 해결한다」는 천장이 낮다. 사람 상한이 κ 0.4~0.5대인 과제다.
되돌릴 수 있게 만드는 쪽이 비용 대비 효과가 크다.

## 5. 지역 문맥은 이득이 작고, 필요한 것은 비연속 전역 문맥이다

Liu et al. 2023의 주장이다. 인접 발화를 이어붙이는 방식은 "only achieve limited gains"였고, 관련
있으나 **비연속적인** 발화가 진짜 정보를 가졌다. 그런데 지역·전역 문맥 둘 다 무관한 정보를 섞어
분류기를 흐트러뜨리므로, 이들은 문맥을 확률적으로 떨어뜨리고 KL 정규화로 두 경로를 맞추는
Context-Drop을 제안했다. 논문 Figure 1의 예시가 우리 상황 그대로다 — 지역 문맥이 기한을 주고,
전역 문맥이 과업 서술을 준다.

**우리에게**: 전사를 더 붙이는 것으로는 이득이 작다. 우리 명제 원장이 비연속 전역 문맥의 압축본이니,
전사가 아니라 **원장을 잘 넣어야** 한다.

## 6. 표준 화행 체계 어디에도 「결정」이라는 함수가 없다

**ISO 24617-2**는 9차원 × 56개 communicative function이다.

- 9차원: Task / Auto-Feedback / Allo-Feedback / Turn Management / Time Management /
  Discourse Structuring / Own Communication Management / Partner Communication Management /
  Social Obligations Management
- Commissive: Offer, Address Offer, Accept Offer, Decline Offer, **Promise**
- Directive: Request, Address Request, Accept Request, Decline Request, Suggest, Address Suggest,
  Accept Suggest, Decline Suggest, **Instruct**
- **목록에 Decision이 없다.** 결정은 `Suggest` + `Accept Suggest` 같은 **함수 의존 관계**로 표현된다
- 한정어가 따로 있다: conditionality는 commissive·directive에만, certainty는 정보 제공 함수에만 붙는다

DAMSL도 같다. Forward-Looking Function에 **Committing-speaker-future-action**(약속)과
**Influencing-addressee-future-action**(지시)이 나뉘고, 결정은 제안(FLF)과 수락(BLF)의 짝이다.
AMI 대화 행위 태그셋은 15개다(Backchannel, Stall, Fragment, Inform, Elicit-Inform, Suggest,
Elicit-Offer-Or-Suggestion, Offer, Assess, Elicit-Assessment, Comment-About-Understanding,
Elicit-Comment-About-Understanding, Be-Positive, Be-Negative, Other).

- [Bunt, Petukhova, Traum, Alexandersson (2017), *Dialogue Act Annotation with the ISO 24617-2 Standard*](https://people.ict.usc.edu/~traum/Papers/iso-2017.pdf)
- [Core & Allen (1997), *Coding Dialogs with the DAMSL Annotation Scheme*](https://www.cs.rochester.edu/research/speech/damsl/RevisedManual/)
- [AMI 주석 개요](https://groups.inf.ed.ac.uk/ami/corpus/annotation.shtml) · [AMI 대화 행위 가이드라인 v1.0](https://groups.inf.ed.ac.uk/ami/corpus/Guidelines/dialogue_acts_manual_1.0.pdf)

## 7. 예시가 항목이 아니라는 것은 담화 이론이 관계로 푼 문제다

**RST**의 핵-위성에서 예시는 언제나 위성이다. **Twente Argument Schema(TAS)**는 AMI 회의용으로
만들어진 것이라 우리에게 가장 가깝다.

| 노드 | 관계 |
|---|---|
| Statement / Weak statement | Positive / Negative / Uncertain |
| Open issue / A-B issue / Yes-No issue | Request / Specialization / Elaboration |
| | Option / Option exclusion / Subject-to |

RST + 화행 체계 + Toulmin + IBIS를 합친 것이고, IBIS 하나로는 부족해서 직접 만들었다고 밝힌다.
AMI 위에 256개 다이어그램, 5,000+ 단위 라벨, 5,000+ 관계 라벨이 붙었다. 주석 신뢰도는 초기
κ 0.50(`other`와 `statement` 혼동)에서 **합의 정의를 쓴 뒤 κ 0.87**로 올랐다.

Toulmin 모델(claim / grounds / warrant / backing / qualifier / rebuttal)은 실무에서 갈렸다.
Habernal & Gurevych는 실제 담화에 적용하며 **warrant와 qualifier를 버렸다** — Toulmin 자신이
"data are appealed to explicitly, warrants implicitly"라 했고, warrant의 구분은 실제에서 실패한다는
이유였다. 그렇게 줄이고도 Krippendorff αU는 0.48(전체), 11종 자동 분류 최고 Macro-F1은 0.251이었다.

- [Verbree, Rienks, Heylen (2006), *First Steps Towards the Automatic Construction of Argument-Diagrams from Real Discussions*, COMMA](https://ris.utwente.nl/ws/files/5303983/comma2006.pdf) · [TAS 주석 매뉴얼](https://groups.inf.ed.ac.uk/ami/corpus/Guidelines/TAS-annotation-manual.pdf)
- [Habernal & Gurevych (2017), *Argumentation Mining in User-Generated Web Discourse*, Computational Linguistics 43(1)](https://arxiv.org/pdf/1601.02403)
- [RST 개관](https://en.wikipedia.org/wiki/Rhetorical_structure_theory)

**우리에게**: 예시·근거·구체화는 TAS에서 전부 **관계**이지 노드 유형이 아니다. 우리 관계 판정 호출이
이미 있으니 추가 호출 없이 옮길 수 있다. 그리고 경고가 하나 붙는다 — INSIGHT의 「원인·판단 기준」은
Toulmin의 warrant에 해당하고, 이 문헌은 그것을 **항목으로 뽑지 말라**고 말한다.

## 8. 「판단 기준」과 「방침」에는 이미 자리가 있다

**(a) 설계 근거 체계의 기준(Criterion)**

- IBIS (Kunz & Rittel 1970): Issue / Position / Argument. **기준이 없다**
- QOC (MacLean, Young, Bellotti, Moran): Question / Option / **Criterion**. 옵션을 평가하는 요건을
  1급 항목으로 분리한다
- DRL (Lee 1991): alternative / argument / evaluation / **criteria** 공간으로 나눈다
- QOC는 **IBIS로 기록된 이력을 사후에 응축한 것**이고, 진행 중이 아니라 국면 사이에서 회고적으로
  구성된다

**(b) 상황 개체 유형 — 일회성과 상시를 가르는 언어학적 기준**

Friedrich & Palmer의 유형은 STATE / EVENT / GENERALIZING SENTENCE / GENERIC SENTENCE / FACT /
PROPOSITION / QUESTION / IMPERATIVE이고, 핵심은 **유형을 직접 묻지 않고 세 자질로 파생시킨다**는 것이다.

| 자질 | 값 |
|---|---|
| 주 지시체 | specific / generic / expletive |
| 기본 상적 부류 | stative / dynamic / both |
| 습관성 | episodic / habitual / static |

"Mary ate oatmeal this morning"은 episodic → EVENT, "Mary eats oatmeal for breakfast"는 habitual
→ GENERALIZING SENTENCE다. 부정·양상·미래·조건이 붙으면 EVENT가 STATE로 강제된다. 자질로 물으니
상적 부류와 습관성에서 좋은 일치를 얻었고, **불일치가 나도 어느 자질에서 갈렸는지가 드러났다.**
다만 specific/generic 주 지시체는 분포가 치우쳐 어려웠다(generic 후보 122개 중 합의 43개).

- [Kunz & Rittel (1970), *Issues as elements of information systems*, Working Paper 131, UC Berkeley]
- MacLean, Young, Bellotti, Moran (1996), *Questions, Options, and Criteria*, in Moran & Carroll (eds.), *Design Rationale: Concepts, Techniques, and Use*, LEA, pp.53–106 · [개관](https://en.wikipedia.org/wiki/Design_rationale)
- Lee (1991), *Extending the Potts and Bruns model for recording design rationale*, ICSE, pp.114–125
- [Friedrich & Palmer (2014), *Situation Entity Annotation*, LAW VIII, pp.149–158](https://aclanthology.org/W14-4921.pdf)

**우리에게**: 방침은 **상시 적용되는 지시**다. "이번 스프린트는 A로 간다"(일회성)와 "앞으로 PR은 두
명이 승인한다"(상시)는 언어적으로 구분 가능한 자질을 갖는다. 「결정이냐 기준이냐」를 묻지 말고
「일회성이냐 반복 적용이냐」를 물어야 한다. 그리고 INSIGHT를 QOC로 쪼개면 판단 기준은 Criterion으로
남고, 원인·근거는 관계로 내려가고, 관찰 결과는 STATUS_REPORT다.

## 9. 접기에는 실측된 도구가 있고 한계도 측정돼 있다

**Key Point Analysis**는 수백 개 의견을 소수의 핵심으로 접고 비중을 붙이는 과제다. 전문가는 주제와
입장당 **7개**를 쓴다. 자동 추출이 전문가와 비슷했다 — 커버리지 100%에서 정밀도 0.696(자동) 대
0.708(수동), 80%에서 0.80 대 0.808. **커버리지를 60%에서 100%로 올리면 정밀도가 0.731 → 0.568로
떨어진다.** 선택 알고리즘은 커버리지 순 정렬 → 상위와 매칭 점수가 임계 이상인 후보 제거 → 제거된
것의 의견을 남은 후보에 재배정이다.

- [Bar-Haim, Kantor, Eden, Friedman, Lahav, Slonim (2020), *Quantitative Argument Summarization and Beyond: Cross-Domain Key Point Analysis*, EMNLP](https://arxiv.org/pdf/2010.05369)

**점진 갱신과 계층 병합의 차이도 측정돼 있다.** GPT-4로 100권을 요약하고 사람이 1,193건을 주석했다.

| 오류 유형 | 점진 갱신 (문장당 %) | 계층 병합 (문장당 %) |
|---|---|---|
| 개체 누락 | 7.30 | 3.71 |
| 사건 누락 | 4.25 | 2.27 |
| 인과 누락 | 2.75 | 1.21 |
| 단절 | 2.23 | 1.56 |
| **중복** | **2.12** | **1.18** |
| **불필요한 세부** | **1.42** | **1.03** |
| 불일치 | 0.97 | 1.03 |
| 언어 | 0.82 | 0.71 |
| 총 오류 | **840** | **353** |

계층 병합이 불일치를 뺀 모든 유형에서 오류가 적다. 대신 점진 갱신이 세부를 더 남긴다.

- [Chang, Lo, Goyal, Iyyer (2024), *BooookScore*, ICLR](https://arxiv.org/abs/2310.00785)
- [Zhang et al. (2022), *Summ^N*, ACL](https://aclanthology.org/2022.acl-long.112/)
- [Murray, Carenini, Ng (2012), *Using the omega index for evaluating abstractive community detection*, NAACL Workshop](https://www.semanticscholar.org/paper/59d65d5aa09d789408fd9fd3c009a1b070ff5859)
- [Qin, Wang, Kim (2017), *Joint Modeling of Content and Discourse Relations in Dialogues*, ACL, pp.974–984](https://aclanthology.org/P17-1090/) — TAS 관계로 내용 선별과 담화 관계를 함께 풀어 AMI ROUGE-SU4 F1 21.3, 그룹 결정 이해 일치 예측 F1 63.1

**우리에게**: 우리 lane은 점진 갱신이다. 이 표가 그 대가를 유형별로 알려준다 — 중복과 불필요한
세부가 우리 문제 2의 두 증상이다. 처방도 같다. 회의가 끝난 뒤 계층 병합으로 한 번 더 지나가는 것이
오류를 절반 이하로 줄인다. 우리는 원장에 원본을 남기므로 「세부가 준다」는 대가를 안 낸다.

## 우리 일곱 종류와 기존 체계의 대응

| 우리 | ISO 24617-2 | DAMSL | AMI 15종 | TAS | 회의 코퍼스 산출물 |
|---|---|---|---|---|---|
| **DECISION** | 단일 함수 **없음**. `Suggest`+`Accept Suggest`의 함수 의존 쌍 | FLF `Open-option`·`Action-directive` + BLF `Accept`·`Agreement` | `Suggest` + `Be-Positive`·`Assess` | `Yes/No issue` + `Positive` | AMI 추상 요약의 DECISIONS 절 |
| **ACTION_ITEM** | Commissive `Promise`·`Accept Request` / Directive `Request`·`Instruct` | Committing-speaker-future-action / Influencing-addressee-future-action | `Offer`, `Suggest` | 전용 라벨 **없음** | AMI ACTIONS 절 |
| **ISSUE** | `Set-Question`·`Propositional Question`, 또는 문제 진술로서의 `Inform` | `Info-request` / `Statement:Assert` | `Elicit-Inform`, `Inform` | `Open issue` 계열 | AMI PROBLEMS/ISSUES 절 · IBIS Issue |
| **STATUS_REPORT** | `Inform` + certainty 한정어 | `Statement:Assert` | `Inform` | `Statement` | 전용 범주 **없음** |
| **INSIGHT** | **대응 없음** | **대응 없음** | `Assess`가 가장 가까움 | `Statement`·`Weak statement` + 관계 | **항목이 아니라 관계·기준**: Toulmin warrant, QOC Criterion, RST 위성 |
| QUESTION | `Question` 4종 | `Info-request` | `Elicit-*` 5종 | issue 3종 | — |
| AGENDA | Discourse Structuring 차원 | — | — | — | AMI 주제 분절(사람 일치도 0.818) |
| (자리 없음) **방침** | **대응 없음**. conditionality 한정어가 가장 가까움 | — | — | — | QOC Criterion · GENERALIZING/GENERIC SENTENCE |

읽을 것 셋이다.

1. **DECISION은 원자 유형이 아니다.** 어떤 표준에도 Decision 함수가 없고 전부 제안+수락의 관계로
   표현한다. 한 종류로 두는 한 배치 하나에서 「제안을 결정이라 부를지」를 매번 도박하게 된다
2. **INSIGHT만 어디에도 대응이 없다.** 잘못 만들었다는 뜻이 아니라, 그 체계들이 그것을 다른 층
   (관계 또는 기준)에 뒀다는 뜻이다
3. **ACTION_ITEM 안에 commissive/directive 축이 숨어 있다.** 「내가 하겠다」와 「네가 해라」는 표준에서
   다른 함수다. 담당자 미지정 할 일의 판정이 흔들리는 자리가 여기다

## 호출 2회 제약 안에서 실행 가능한 설계 방향 셋

전부 회의 중 호출 수를 늘리지 않는다. 바꾸는 것은 출력 스키마와 두 번째 호출의 역할, 그리고 종료 후 패스다.

### A. 두 번째 호출을 「관계 판정 + 앞 판정 철회·승격」으로 넓힌다

명제는 뽑힐 때 잠정이고, 뒤 배치의 관계 판정에서 확증되면 확정, 부정되면 철회, 다른 명제의 근거로
붙으면 종속이 된다. 근거는 Fernández 2008(번복으로 정밀도 0.34→0.43)과 증분 대화 처리의
IU 프레임워크(`ADD`/`REVOKE`/`COMMIT` — commit된 단위는 다시 철회되지 않는다는 계약), 그리고
언제 다시 계산할지를 정책으로 두는 TAPIR이다.

- [Schlangen & Skantze (2009), *A General, Abstract Model of Incremental Dialogue Processing*, EACL](https://aclanthology.org/E09-1081/)
- [Kahardipraja, Madureira, Schlangen (2023), *TAPIR*, ACL](https://arxiv.org/pdf/2305.10845)

위험: 두 번째 호출의 출력이 커지면 그 호출의 품질이 떨어질 수 있다. 원장 전체가 아니라 관련 명제만
넣는 예산이 필요하다(§5).

### B. 유형을 직접 묻지 말고 자질을 물어 파생시킨다

| 자질 | 값 | 출처 |
|---|---|---|
| 미래 행위의 주체 | 화자 자신 / 청자·타인 / 없음 | ISO 24617-2, DAMSL |
| 적용 범위 | 일회성 / 상시 / 부류 일반 | Friedrich & Palmer |
| 확정도 | 확정 / 조건부 / 제안 단계 | ISO conditionality |
| 확실성 | 확인됨 / 추정 | ISO certainty |
| 담화 역할 | 독립 주장 / 받침(근거·예시) / 평가 기준 | RST, QOC, TAS |

파생 규칙은 domain에 둔다. 지시·약속 + 일회성 + 확정이면 DECISION이나 ACTION_ITEM(주체로 가름),
지시 + **상시** + 확정이면 **방침**, 주체 없음 + 확인됨이면 STATUS_REPORT, 담화 역할이 **받침**이면
항목이 아니라 관계로 내려간다.

위험: Friedrich & Palmer 자신이 specific/generic 축에서 일치가 낮았다고 보고한다. 적용 범위 자질도
같은 위험이 있으니 한국어 회의 표본으로 사람 둘의 일치도를 먼저 재야 한다.

### C. 종료 후 패스를 「재판정」이 아니라 「계층 병합 + 접기」로 설계한다

주제 구간으로 자르고(사람의 주제 경계 일치도 0.818), 구간별로 핵심을 뽑아 매칭하고, 표면에는
핵심만 올린다. 300개 명제는 원장에 남아 각 핵심의 근거로 달린다. **커버리지를 100%로 강요하지
않는다** — 매칭 안 되는 명제는 기타로 남긴다(§9의 0.731→0.568).

접기 순위·개수·커버리지 임계는 전부 정책이다. 회의 성격마다 다르다.

## 미확인

1. **회의 도메인에서 「뒤 맥락으로 앞 판정을 고치는 구조」를 직접 측정한 연구를 찾지 못했다.**
   Fernández 2008의 super-classifier는 오프라인 배치이지 스트리밍이 아니고, TAPIR은 회의가 아니며,
   BooookScore는 책이다. 스트리밍 회의 분석에서 번복 정책의 이득은 측정된 값이 없다
2. [*Dynamic agenda-aware real-time meeting summarization with large language models* (Springer 2025)](https://link.springer.com/article/10.1007/s44443-025-00304-y)가 우리 시스템과 가장 가까워 보이지만
   **페이월로 본문을 읽지 못했다.** 구조·수치·갱신당 호출 수 전부 미확인
3. **INSIGHT에 해당하는 범주를 1급 항목으로 둔 회의 코퍼스를 찾지 못했다.** AMI 추상 요약은
   ABSTRACT / DECISIONS / PROBLEMS-ISSUES / ACTIONS 넷뿐이다. INSIGHT 유형의 타당성을 지지하거나
   반박하는 실증 근거가 없다
4. **방침을 결정과 분리해 주석한 회의 코퍼스도 찾지 못했다.** QOC의 Criterion과 상황 개체의
   GENERALIZING SENTENCE는 다른 도메인에서 온 유비이지 회의 전사에서 검증된 것이 아니다
5. **LLM 시대의 결정 탐지 수치를 찾지 못했다.** 확인된 최신치는 2008년 F1 0.58과 2023년 할 일
   AMI F1 41.5다. [AutoMin 2025](https://arxiv.org/pdf/2509.13814)는 회의록 생성을 네 축으로 재지만
   명제 유형별 판정 성능은 재지 않는다
6. **호출 2회 예산 같은 제약 하의 회의 분석 설계를 다룬 문헌은 없다.** 위 방향 셋은 문헌의 구조를
   우리 제약에 옮긴 것이지 그 제약 하에서 측정된 것이 아니다
7. ICSI 할 일 kappa 0.36은 Liu et al. 2023이 Purver et al. (2006)을 인용한 것을 옮겼다. 원 논문에서
   직접 확인하지 못했다
8. QOC의 1991년 저널판 서지(권·호·쪽)는 확인하지 못했다. 1996년 책 챕터로만 확인했다
9. [Bui et al. (2009), SIGDIAL, pp.235–243](https://aclanthology.org/W09-3934.pdf)은 쟁점 구절과 해결 발화의 의미 유사도를 자질로 썼는데
   개선 폭이 작았다(Issue F1 0.66→0.68). 「쟁점-해결 정합성」으로 판정을 교정하려면 기대치를 여기 맞춰야 한다
