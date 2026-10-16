# 선행 연구와 논문화 가능성 — 실시간 증분 명제 원장

조사: 2026-09-18. 「없다」는 판정에는 검색어를 함께 적었다. 읽지 못한 것은 「미확인」이다.
문헌 전반은 [extraction-literature.md](extraction-literature.md), 도구는
[grouping-tools-survey.md](grouping-tools-survey.md)에 있다.

## 한 줄 결론

**조합 전체는 찾지 못했다.** 구성요소 넷은 각각 선행 연구가 있고(온라인 요약 정책 · 공통 기반 추적 ·
안건 인지 요약 · 선택적 예측), 다섯째(판과 사건 이력)는 학술이 아니라 산업 오픈소스에 있다.
비어 있는 자리는 **「호출 예산 제약 아래에서 어느 앞 판정을 다시 볼지 고르는 정책」과 그 측정**이다.

## A. 구성요소별 선행 연구

### A-1. 앞 판정을 뒤 맥락으로 번복하는 구조 — **빈자리 있음**

| 연구 | 같은 것 | 다른 것 |
|---|---|---|
| [Policies and Evaluation for Online Meeting Summarization](https://arxiv.org/abs/2502.03111) (Zoom·KIT, 2025) | READ/WRITE/**ERASE**를 1급 시민으로 둔 온라인 요약 정식화. 지연·재작성·비용을 같이 잰다 | ERASE가 전체 재작성에서 **결정론적으로** 일어난다. 「이 항목이 뒤 발화와 모순되니 저것만 번복한다」는 판정이 없다. 산문 한 덩어리이고 항목 단위가 아니다 |
| [Re-translation Strategies](https://arxiv.org/pdf/1912.03393) (Google, 2019) | 출력을 갈아엎는 시스템의 flicker를 **erasure로 정량화**한 원출처 | 번역이라 판정이 없다 |
| [The Road to Quality is Paved with Good Revisions](https://arxiv.org/pdf/2307.15508) (2023) | 증분 처리의 **edit·revision 형식화**, 효과적 수정과 불필요한 불안정을 가른다 | sequence labelling |
| [Incremental temporal summarization in multi-party meetings](https://aclanthology.org/2021.sigdial-1.55/) (Intel, SIGDIAL 2021) | 회의 중 증분 요약 갱신 | 앞 증분을 **번복하지 않는다.** 누적만 한다 |

**가져올 지표**(전부 원문 확인)

| 지표 | 정의 | 분모 |
|---|---|---|
| Expected Latency | `EL = (1/T) Σ (N(t)−t)²/2`, N(t)=t 이후 첫 WRITE | 회의 전체 길이 |
| Redundancy Factor | 모델에 보낸 토큰 ÷ 회의 토큰 | 회의 원문 토큰. **우리 「cycle당 2회」 예산을 이 단위로 보고할 수 있다** |
| Normalized Erasure | `ΣE(i)/|o_I|`, `E(i)=|o_{i−1}|−|LCP(o_i,o_{i−1})|` | 최종 출력 길이 |
| R1-AUC | 갱신마다 ROUGE-1 F1, x축은 회의 진행률 | 진행률 100% |

보고된 실측: sliding window EL 11.7 / RF 4.1×, length-based EL 25.9 / RF 1.0×,
full rewriting NE 13.8 / RF 12.2×, full incremental GPT-4 RF 30.3×.

**피할 함정**
- EL은 「출력이 직전 WRITE 이후의 관련 내용을 전부 담는다」는 정렬 가정 위에 선다. 저자들도 정렬을
  만드는 것이 연구 주제라고 인정한다 — **명제 원장은 항목 단위 정렬이 되므로 여기서 우리가 개선할 수 있다**
- 재작성하지 않는 정책은 출력이 입력 길이에 선형으로 부푼다. 우리 원장이 300개로 부푸는 같은 병이다
- ROUGE가 높은데 사람 평가가 낮은 사례가 실제로 나왔다. **ROUGE 단독 판정 금지**
- **NE를 그대로 쓰면 안 된다.** 앞 항목을 의도적으로 정정하는 우리 시스템을 「잘못」으로 센다.
  항목 단위(정정된 항목 수 ÷ 최종 항목 수)로 바꿔야 한다

평가 데이터는 AutoMin 2023 test 12 회의. 코드 공개는 없다.

### A-2. 회의 중 증분 명제·관계 그래프 — **부분적으로 있음**

| 연구 | 같은 것 | 다른 것 |
|---|---|---|
| [Common Ground Tracking](https://arxiv.org/html/2403.17284) (LREC-COLING 2024) | 명제를 은행 사이로 옮기며 대화 중 유지 — FBank(전원 믿음)·EBank(증거 있음)·QBank(미지) | 명제가 **과제 도메인에서 미리 열거된 폐쇄 집합.** 관계가 명제-명제가 아니라 참가자의 인식론적 태도 |
| [TRACE](https://aclanthology.org/2025.naacl-demo.5/) (NAACL 2025 Demo) | 위를 실시간으로 돌린 데모. **낼 자리의 실물 예시** | 동일 한계 + 멀티모달 전제 |
| [MeetMap](https://arxiv.org/html/2502.01564v1) (CSCW 2025) | **회의 중 LLM이 노드·엣지를 증분 생성.** 사람이 고친다. 가장 가깝다 | 노드가 **IBIS 4종**이고 **번복·무효화가 없다.** 그래프가 시각화 산출물이지 원장이 아니다 |
| [Meeting Decision Tracker](https://aclanthology.org/2022.aacl-demo.10/) (AACL 2022 Demo) | 결정 탐지 + **탈맥락화 재작성**(생략 복원) | 관계·번복·증분 유지 없음 |

**가져올 지표와 기준선**
- **Sørensen-Dice**로 명제 집합 겹침을 잰다. 집합 크기가 달라도 정규화된다
- move 분류 **weighted F1 0.61** — 우리 관계 판정의 현실적 기준선이다. 크게 높으면 과제가 쉬운 것을 의심한다
- **사람끼리의 일치도 F1 0.54, κ 0.50** — 우리 관계 7종의 목표를 여기 맞춘다. κ 0.5 언저리면 정상이다

**가져올 규칙**
- move 7종(OBSERVATION·INFERENCE·STATEMENT·QUESTION·ANSWER·ACCEPT·DOUBT)을 「무엇을 근거로 상태를
  바꾸는가」의 어휘로 쓸 수 있다
- 전이 규칙 두 줄: *STATEMENT는 증거를 더해 명제를 EBank로 옮기고, ACCEPT는 모순 가능성을 제거해
  FBank로 승격한다.* → **「증거 있음」과 「믿음」을 가른 것**이 핵심이다. 우리 원장도
  제안됨 → 근거 있음 → 확정 3단으로 갈라야 정정이 표현된다
- MeetMap의 청킹: **50단어 체크포인트에서 문장 경계를 찾아 자른다.** 우리 15초 컷과 같은 문제다

**피할 함정**
- CGT는 명제를 과제마다 손으로 열거해야 하고, 분류기가 STATEMENT와 ACCEPT를 혼동해 증거 귀속이 틀어졌다
- MeetMap 참가자들은 **미리 정한 카테고리가 대화를 못 담는다**고 지적했다. 우리 5종도 같은 불만을
  받는다 — 기타를 두거나 사용자 정의를 열어야 한다. 주고받는 논의에서 **반복 노드가 쏟아졌다**
- MeetMap은 **NASA-TLX에서 조건 간 유의차가 없었다.** 「검토 부담을 줄였다」를 주관 척도로만 주장하면
  같은 결과가 난다. 행동 지표가 필요하다

코드: [CGT](https://github.com/csu-signal/Common-Ground-detection)(라이선스 미확인). MeetMap은
코드·데이터 비공개이나 **프롬프트는 부록에 공개**돼 있다.

### A-3. 안건에 명제를 온라인으로 매다는 것 — **거의 없음(위험)**

[Dynamic agenda-aware real-time meeting summarization with LLMs](https://link.springer.com/article/10.1007/s44443-025-00304-y)
(Springer 2025)가 **정확히 이 과제를 정의한다.** Agenda Tracking Module이 화제를 안건에 매핑하고
Incremental Summarization Module이 그 안건 절 맥락 위에서 갱신한다. 다른 점은 산출물이 **안건별 산문**
이지 명제가 아니라는 것뿐이다.

**⚠️ 페이월로 본문을 읽지 못했다. 이 논문이 우리 주장을 통째로 무효화할 수 있으므로 최우선으로 확보한다.**

곁가지로 [Segmenting meetings into agenda items](https://www.researchgate.net/publication/221607750)
(IUI 2005)의 발상이 쓸 만하다 — **사람이 노트를 쓰는 순간을 경계 신호로** 쓴다. 우리는 「사용자가
항목을 확인·수정한 시각」을 같은 신호로 쓸 수 있고, 이건 공짜로 얻어진다.

### A-4. 검토할 항목을 점수로 골라 분량을 제한하는 것 — **빈자리 있음**

| 연구 | 같은 것 | 다른 것 |
|---|---|---|
| [Uncertainty Calibration and Selective Generation](https://arxiv.org/abs/2304.08653) (Findings EMNLP 2023) | 불확실성으로 저품질 출력을 기권시켜 남은 것의 품질을 올린다 | 요약 **전체** 단위 기권. 항목 선별도 상한도 아니다 |
| [Incremental Summarization for Customer Support](https://arxiv.org/html/2510.06677v1) (Airbnb, 2025) | **실배포된 증분 항목 생성 + 품질 게이트** | 필터이지 중요도×불확실성 순위·상한이 아니다 |

**가져올 지표**(Airbnb 실배포 수치)

| 지표 | 값 | 분모 |
|---|---|---|
| 관련성 분류기 F1 | 0.895 | 이진 판정 |
| 간결성 | +26.5% | 필터 전 항목 길이 |
| 상담원 총 처리 시간 | **−3% (p<0.001)** | 전체 케이스의 92% |
| 복잡 케이스 | **−9%** | 해당 케이스 |
| 수기 노트 시간 | **10% → 3%** | 케이스 처리 시간 |

**「검토 부담을 줄였다」의 설득력 있는 형태가 이것이다 — 정확도가 아니라 사람의 시간 비율이다.**
우리도 「10개로 줄였다」가 아니라 「확인에 쓰는 시간이 X%→Y%」로 내야 한다.

그리고 **risk-coverage 곡선**을 그대로 쓴다. x축은 보인 항목 ÷ 전체 명제, y축은 보인 것 중 틀린 비율.
우리 「10개 안쪽」은 곡선 위의 점 하나이고, 곡선 전체를 보고해야 받아들여진다.

Airbnb가 자인한 한계: LLM 심판 평가의 편향, 분류기 오분류로 인한 누락, 언어별 편차, 표준 지표 불신.
선택적 예측 일반의 한계는 **보정이 무너지면 위험 통제가 무너진다**는 것이다. 우리 불확실성 축을
무엇으로 재는지 먼저 정해야 하고, **LLM 자기보고 확률은 근거가 약하다.**

### A-5. 판과 사건 이력 — **학술에는 있고 공학에는 이미 구현돼 있다**

[Zep/Graphiti](https://blog.getzep.com/content/files/2025/01/ZEP__USING_KNOWLEDGE_GRAPHS_TO_POWER_LLM_AGENT_MEMORY_2025011700.pdf)가
정확히 우리가 하려는 것을 한다 — 사실마다 valid time과 ingestion time 두 축, 새 엣지가 오면 의미상
관련된 기존 엣지와 비교해 모순을 찾고 **삭제가 아니라 invalid 시각을 찍어 무효화**한다.
[코드는 Apache-2.0](https://github.com/getzep/graphiti)이다.

**그러므로 「판과 이력을 둔다」는 것 자체는 새로움이 아니다.** 새로울 수 있는 것은 회의라는
도메인에서 그것이 실제로 효과가 있는지를 측정한 것이다.

가져올 것: 무효화 규칙(*시간적으로 겹치는 모순을 찾으면 무효화하는 엣지의 valid 시각을 피무효화
엣지의 invalid 시각으로 찍는다*)과, **비교 대상을 「의미상 관련된 기존 엣지」로 좁히는 것** — 우리
「끝점이 바뀌면 그 관계만 재확인」과 같은 발상이고 예산을 지키는 유일한 길이다.

## B. 낼 자리

| 자리 | 분량 | 요구 | 데이터 비공개 |
|---|---|---|---|
| [EMNLP 2026 Industry](https://2026.emnlp.org/calls/industry_track/) (제출 06-16) | 6쪽 | 실제 환경의 설계·배포·분석. **SOTA일 필요 없음** | **명시적 허용** |
| [ACL 2026 Industry](https://2026.aclweb.org/calls/industry_track/) | 6쪽, double-blind | Deployed/Emerging/Discovery | 허용 |
| [SIGDIAL 2026](https://aclanthology.org/events/sigdial-2026/) (초록 03-23) | 본 논문 + 데모 4쪽 | 담화·대화 커뮤니티 관련성. 증분 처리가 본진 | 가능하나 공개 데이터 평가가 사실상 필요 |
| NAACL/EACL Demo | 4쪽, single-blind | 돌아가는 시스템. TRACE가 선례 | 가능 |
| [IUI 2026](https://iui.hosting.acm.org/2026/call-for-papers/) | 데모 4쪽 + 영상 | 「무엇을 보일지 고른다」가 이 커뮤니티 질문 | 가능 |
| [CSCW 2026](https://cscw.acm.org/2026/demos.html) (데모 05-15) | — | MeetMap이 여기. **사용자 연구 필수** | 가능 |

**권고: EMNLP/ACL Industry Track이 유일하게 마찰 없는 자리다.** 실제 회의 본문을 공개하지 않아도 되고,
배포 시스템을 그대로 쓴다. 선례도 있다 —
[Building Real-World Meeting Summarization Systems using LLMs](https://aclanthology.org/2023.emnlp-industry.33.pdf)(EMNLP 2023 Industry).

## C. 데이터와 평가

| 데이터 | 라이선스 | 우리 구조 재현 | 한국어 |
|---|---|---|---|
| [AMI](https://groups.inf.ed.ac.uk/ami/corpus/) 100h | **CC BY 4.0**(상업 가능) | **최상.** 추상 요약이 ABSTRACT/DECISIONS/PROBLEMS·ISSUES/ACTIONS로 나뉘고 **추출 요약이 추상 요약 문장에 링크**된다 — 우리 명제 유형과 근사 1:1, 근거 링크도 이미 있다 | 없음 |
| [ICSI](https://groups.inf.ed.ac.uk/ami/icsi/) | CC BY 4.0 | AMI와 유사 | 없음 |
| [QMSum](https://github.com/Yale-LILY/QMSum) | MIT | **화제 분절 + 관련 구간 스팬**이 있어 안건 앵커링 평가에 직접 쓸 수 있다 | 없음 |
| [ELITR Minuting](https://lindat.mff.cuni.cz/repository/xmlui/handle/11234/1-4692) | CC BY-NC-SA 계열 | 전사–의사록 수동 정렬이 있으나 **상업 이용 불가** | 없음 |
| [MeetingBank](https://huggingface.co/datasets/huuuyeah/meetingbank) | NC 계열(표기 엇갈림, **상업 불가는 공통**) | **안건 문서 포함** — 안건 재현에 유일하게 적합하나 라이선스 위험 | 없음 |
| [AI Hub 회의 음성](https://aihub.or.kr/aihubdata/data/view.do?dataSetSn=130) | **비상업 연구 한정**, 상업은 별도 협의 | 전사만. **결정·할일·관계 주석이 없어 우리가 붙여야 한다** | **유일한 한국어** |

**공개 데이터로는 AMI가 유일하게 라이선스와 주석이 둘 다 맞는다.** 한국어 재현은 AI Hub 위에 주석을
붙이는 것 말고 방법이 없고, 그 주석은 협의 없이는 공개도 어렵다.

**증분 평가 지표는 이미 정의돼 있다**(A-1의 EL·RF·NE·R1-AUC, edit/revision 형식화, 수정 허용 창).
**다만 이들은 전부 「수정은 나쁜 것」을 전제한다.** 우리는 수정이 기능이므로 그대로 쓰면 불리하게
측정된다. **「정당한 번복」과 「불안정한 번복」을 가르는 지표를 우리가 정의해야 하고, 그것이 기여가 될
수 있다.**

검토 부담 지표는 부분적으로 있다 — post-editing time·HTER, [압축 기반 편집 거리](https://arxiv.org/pdf/2412.17321),
Airbnb의 시간 비율, MeetMap의 NASA-TLX + 행동 로그. **「검토해야 할 항목 수」를 직접 지표로 삼은 회의
연구는 못 찾았다.**

## 주장할 수 있는 새로움 셋과 반박

### 1. 예산 제약 아래의 선택적 재확인

cycle당 호출 2회에서 **어느 앞 판정을 다시 볼지 고르는 것**이 과제이고, 그 정책과 지표를 낸다.

| 반박 | 방어 |
|---|---|
| Zoom ERASE의 특수 사례 아닌가 | 그쪽은 전체 재작성에서 결정론적이고 내용 판정이 없다. 우리는 항목 단위 + 모순 근거. **직접 비교 실험을 반드시 붙여야** 방어가 선다 |
| Graphiti가 이미 무효화한다 | 예산 제약이 없고 실시간이 아니다. 우리 기여는 **예산 곡선**(RF 대 번복 정확도)이다 |
| 예산 2회는 임의 아닌가 | 왕복 지연 실측으로 정당화하고, 예산을 1·2·4·무제한으로 스윕한 곡선을 낸다 |

### 2. 관계 사건 이력을 가진 명제 그래프의 국소 재확인

끝점이 바뀔 때 전체가 아니라 그 관계만 재확인해도 품질이 유지된다.

| 반박 | 방어 |
|---|---|
| CGT·MeetMap과 무엇이 다른가 | CGT는 폐쇄 집합 + 인식론적 상태, MeetMap은 IBIS 4종 + 번복 없음. 우리는 열린 집합 + 명제-명제 관계 + 무효화 |
| 관계 7종의 근거가 뭔가 | **가장 위험한 지점.** 온톨로지가 제품 편의에서 나왔으면 바로 찝힌다. **사람 둘의 일치도를 재서**(κ 0.5 언저리면 정상) 구분 가능함을 보여야 하고, 못 보이면 이 주장은 접는다 |
| 국소 재확인의 손실은 | 전역 재확인을 상한 기준선으로 두고 **손실 대 절감 곡선**을 낸다 |

### 3. 검토 예산 하의 선별과 부담 측정

중요도×불확실성으로 K개를 고르면 검토 시간이 줄고 놓치는 것은 늘지 않는다.

| 반박 | 방어 |
|---|---|
| 선택적 예측의 재적용일 뿐 | **맞다.** 곡선 자체를 기여로 주장하지 말고 **회의 도메인의 실측 곡선과 배포 효과**를 기여로 낸다 |
| 불확실성을 무엇으로 쟀나 | LLM 자기보고 확률은 못 믿는다. 근거가 약하면 **일관성 기반**(같은 입력 반복 샘플링의 불일치)으로 간다 |
| MeetMap은 TLX 유의차가 없었다 | 주관 척도 대신 **행동 지표**(확인 클릭, 수정한 항목 비율, 확인 시간 비율) |

## 미확인

1. **Springer 2025 agenda-aware real-time** — 페이월. A-3 주장의 생사가 걸린다. 최우선 확보
2. CGT 코드와 Weights Task Dataset의 라이선스
3. MeetingBank 라이선스 표기 불일치(HF `cc-by-nc-sa-4.0` 대 논문 `cc-by-nc-nd-4.0`)
4. SIGDIAL 2021 증분 요약 논문의 지표·분모(PDF 추출 실패)

## 검색했지만 못 찾은 것

「없다」는 아래 검색어로 찾아본 뒤의 판정이다. 영문 웹 검색이며 디지털 라이브러리 전수 조사는 아니다.

| 못 찾은 것 | 검색어 |
|---|---|
| 항목을 중요도×불확실성으로 순위 매겨 상한 K개로 자르는 연구 | `"selective review" summarization limit number of items shown to reviewer uncertainty based selection` · `meeting summarization salience importance ranking budget "top-k"` · `selective prediction abstention human review budget coverage risk curve` |
| 회의 도메인의 판·사건 이력 **학술** 표현 | `belief revision dialogue state tracking retraction conversational grounding versioned claims` · `"revisable annotation" incremental NLP meeting transcript` · `temporal knowledge graph streaming valid time fact invalidation` |
| 회의 중 명제-명제 관계를 온라인 판정하고 무효화하는 시스템 | `argument mining meeting decision detection argumentative relation support attack AMI` · `incremental discourse parsing dialogue online relation prediction revision` · `"meeting knowledge graph" incremental real-time` |
| 특정 항목만 모순 근거로 번복하고 측정한 것 | `streaming summarization revise previous summary when later context contradicts` · `"streaming decision detection" meeting real-time latency` |
| 한국어 회의 명제·결정 주석 데이터셋 | `한국어 회의록 데이터셋 AI Hub 회의 음성 전사 공개` · `한국어 회의록 요약 데이터셋 AI Hub` — 전사·요약은 있으나 결정·할일·관계 주석은 못 찾음 |
| 검토 **항목 수**를 직접 지표로 삼은 회의 연구 | `reducing human verification effort metric "post-editing effort" meeting minutes` — 시간·편집거리 지표만 나옴 |
| AutoMin의 온라인·증분 트랙 | 3회 Findings 본문 확인 — minuting·QA 둘뿐, 없음 |
