# HeyMoa 독립 Red-team 검토 3

검토일: 2026-08-01  
성격: 독립 검토 · 제품 결정 아님

## 1. 가장 아픈 지적 3가지

1. **HeyMoa는 아직 차별화된 제품을 찾은 것이 아니라, tiro가 아직 출시하지 않은 마지막 기능 한 칸을 자기 정체성으로 착각하고 있다.** tiro는 결정 엔티티·회의 간 연결·근거 링크까지 이미 갖췄고(`F-020`), 2026-06-29에도 의사결정 추출을 개선했다. 남은 변경 이력·충돌 감지는 인프라 신설이 아니라 기존 Wiki 위의 제품 확장이다.
2. **`push`는 moat가 아니라 UX 부채가 될 가능성이 더 크다.** “국내 0곳”(`F-021`)은 공급 공백만 증명하지 수요를 증명하지 않는다. 충돌 경고는 한 번의 false positive로 회의 흐름을 끊고, 반복 오탐은 사용자가 Agent 전체를 끄게 만든다.
3. **현재 타깃은 사용자는 될 수 있어도 구매자는 아니다.** 학생·무보수 프로젝트 팀을 잡으면서 월 2~5만원을 받겠다는 `P-011`·`P-017` 조합은 `H-008` 미검증 상태에서 성립하지 않는다. 공백 가격대는 기회가 아니라 아무도 돈을 못 번 구간일 수 있다.

## 2. 차별화 축 생사 판정

### P-001 — 조건부

**프로젝트 중심·읽기 우선이라는 방향은 살아 있지만, 제품 정체성으로는 아직 검증되지 않았다.** A1~A3가 포화됐다는 `F-002`는 회의록 단품을 피할 이유일 뿐, 사용자가 프로젝트 기억을 원한다는 증거가 아니다. 그 수요는 `H-000`, `H-001`, `H-003`에 걸려 있고 전부 미검증이다. 더구나 tiro가 이미 “기록 → Wiki → Agent”로 재정의했고(`F-020`), Granola도 회의 간 Chat과 팀 context를 제공한다. 따라서 “회의가 아니라 프로젝트”는 category direction이지 HeyMoa만의 identity가 아니다.

살아남는 조건은 하나다. 타깃 팀이 과거 결정의 근거·현재 유효값을 반복해서 찾고, 기존 검색이나 문서로 해결하지 못하며, 그 결과를 실제 다음 행동에 쓰는다는 관찰이 나와야 한다. `H-000` 또는 `H-001`이 기각되면 `P-001`은 죽는다.

### P-003 — 조건부

**결정을 1급 객체로 두는 설계는 살아 있지만, 차별화 서사는 반쯤 죽었다.** “시장이 결정 추출에서 멈춘다”는 원래 근거는 `F-020`으로 깨졌다. tiro는 이미 결정을 독립 엔티티로 추출하고 회의 간 연결한다. 남은 차이는 상태 전이·버전·대체 관계·현재 유효값·충돌뿐이다. 즉 `P-003` 전체가 아니라 **temporal decision ledger**만 남았다.

이 축은 `H-001`과 `H-006`을 통과해야 산다. 사용자가 AI 추출 후보를 확정·수정하지 않으면 A5의 원본이 오염되고, 그 위의 A6 회상과 A7 충돌 감지는 정교한 환각 생성기가 된다. “구조화할 수 있다”와 “사람이 구조화를 유지한다”는 다른 문제다.

### P-012 — 죽었다

**“한국어 최우선 횡단 축”을 차별화 결정으로 유지할 근거는 없다.** 전사+요약 한국어 지원 제품이 6개이고, tl;dv는 무료 티어에 한국어와 cross-meeting 요약까지 제공한다(`F-027`). 한국어 정확도 우위는 독립 benchmark가 전무해 주장할 수 없다(`F-029`). `F-014`의 한영 혼용 구조적 공백은 Microsoft Facilitator 한 제품에 대한 약점이지 시장 전체의 공통 약점이 아니다.

한국어는 버릴 것이 아니라 **entry requirement**로 내려야 한다. 한영 code-switching, 한국 개발 용어, 이름·숫자, 화자분리에서 동일 오디오 blind benchmark로 우위를 증명하면 새 결정으로 부활할 수 있다. 증명 전에는 moat가 아니라 로컬라이제이션 비용이다.

### P-016 — 조건부

**pull보다 push가 더 분명한 제품 경험인 것은 맞지만, 방어선은 아니다.** `F-021`은 국내 경쟁사가 아직 proactive conflict alert를 출시하지 않았다는 사실만 말한다. “아무도 안 함”은 “어렵다”, “원한다”, “돈 낸다” 중 어느 것도 증명하지 않는다. tiro가 이미 결정 노드·관계·근거·workspace 검색을 보유한 상황에서(`F-020`) HeyMoa보다 데이터와 distribution이 앞선 경쟁자가 같은 UX를 붙일 수 있다.

살아남는 조건은 push 자체가 아니라 **높은 precision, 설명 가능한 근거, 적절한 timing, 한 번에 끌 수 있는 통제권**이다. 이 네 가지가 없으면 pull보다 나쁘다.

## 3. P-016(push)에 대한 정밀 검토

### 기술적으로 어려운가

데모는 어렵지 않다. 새 결정 문장을 embedding 또는 LLM으로 과거 결정과 비교해 “충돌 가능성”을 띄우면 된다. **신뢰할 수 있는 제품은 어렵다.** 최소한 다음을 동시에 풀어야 한다.

- 같은 주제인지 찾는 retrieval
- 찬성·반대·조건부·보류·질문을 구분하는 stance 판정
- “A를 B로 바꾼다”와 단순 모순을 구분하는 supersession 판정
- 프로젝트·팀·시점·회의 유형별 scope 분리
- 어느 결정이 현재 유효한지 정하는 temporal state
- 잘린 전사, 화자 오류, 한영 혼용에서도 근거를 인용하는 evidence chain
- 회의 중 끊을지, 회의 후 inbox에 넣을지 정하는 interruption policy

가장 어려운 것은 모델이 아니라 **ground truth 유지**다. A5에서 사람이 후보를 확정하지 않으면 A7은 비교할 신뢰 원본이 없다. 따라서 A7을 먼저 시연하는 것은 가능하지만 A7을 먼저 제품화하는 것은 순서가 거꾸로다.

### 아무도 원하지 않아서 안 하는 것인가

그 가능성이 크며 현재 문서는 이를 배제하지 못한다. `H-005`는 “회의 중에는 화면을 안 본다”가 다수면 실시간 기능을 강등하도록 되어 있고 아직 미검증이다. `H-006`도 확인 부담을 감수할지 모른다. 사용자가 원하는 것은 “충돌을 놓치지 않기”일 수 있지만, 해결 방식은 회의 중 발언을 가로막는 push가 아니라 회의 후 review queue, 다음 회의 전 brief, 주간 digest일 수 있다. 팀은 문제와 delivery mechanism을 같은 것으로 취급하고 있다.

### 실패 선례가 주는 경고

Clippy의 실패는 proactive assistance가 맥락과 한계를 모르면 disruptive mediator가 된다는 사례다. Microsoft Research도 Clippy를 사용자의 환경에 적응하지 못하고 자기 한계를 모른 assistant로 분석한다([Microsoft Research](https://www.microsoft.com/en-us/research/publication/intelligent-failures-clippy-memes-and-the-limits-of-digital-assistants/)). 알림 연구는 부적절한 시점의 interruption이 frustration과 productivity loss를 만들며, task breakpoint에 맞춘 전달이 비용을 낮춘다고 보고했다([University of Illinois](https://www.ideals.illinois.edu/items/11495)). Grammarly 관련 연구에서도 optional usage까지 오류로 표시하는 over-flagging과 false positive가 확인됐다([Heliyon 연구](https://www.sciencedirect.com/science/article/pii/S2405844024109243)); Grammarly가 제안 유형을 끌 수 있게 한 것 자체도 사용자 통제권이 필수임을 보여준다([Grammarly Support](https://support.grammarly.com/hc/en-us/articles/360045784631-How-to-deactivate-certain-suggestions-in-the-Grammarly-Editor)).

HeyMoa의 위험은 더 크다. 문법 제안 오탐은 무시하면 끝이지만 “이 결정은 과거 결정과 충돌한다”는 오탐은 사람의 합의를 의심하게 하고 회의를 중단시킨다. 따라서 일반 ML 품질 지표가 아니라 **alert precision과 interruption regret**가 핵심 지표다. recall을 높이겠다고 경고를 늘리면 제품이 죽는다.

### tiro가 따라오는 데 얼마나 걸리는가

**사용자에게 보이는 beta는 3개월 안에 충분히 가능하다.** tiro는 결정 엔티티, 회의 간 관계, 원문 근거 링크, workspace 검색을 이미 갖췄고 2026년 6~7월에도 Wiki와 의사결정 추출을 연속 개선했다(`F-020`, 국내 경쟁 문서 §1-2). 후보 결정끼리 LLM 비교 후 “관련/충돌 가능성” badge를 붙이는 데 새 capture나 knowledge layer가 필요하지 않다.

다만 높은 precision의 현재 유효값 관리와 실시간 interruption까지 3개월에 신뢰 수준으로 만드는지는 별개다. tiro도 A5 확정 workflow와 temporal state가 없기 때문이다. 냉정하게 보면 **tiro는 3개월에 marketing parity, 더 긴 시간에 trusted parity**가 가능하다. HeyMoa도 같은 난제를 풀어야 하므로 이 차이는 moat가 아니라 출발 시점 차이다.

### tiro가 3개월 안에 붙이면 무엇이 남는가

현재 문서대로라면 **거의 아무것도 남지 않는다.** 한국어는 이미 다수 제품이 지원하고 우위 증거가 없고(`F-027`, `F-029`), botless capture와 HITL은 탈락했으며(`F-009`, `F-012`), 결정 엔티티·회의 간 연결은 tiro가 선점했다(`F-020`). 가격만 남지만 가격은 moat가 아니고 자본이 더 많은 경쟁자가 즉시 내릴 수 있다.

남을 수 있는 것은 기능이 아니라 다음 세 자산뿐이다: 특정 팀 유형에서 축적한 **decision change ground truth**, 오탐을 줄이는 **feedback loop**, 그 팀이 실제 사용하는 GitHub·Linear workflow에 박힌 **distribution**. 현재 세 자산 모두 문서상 확보되지 않았다.

## 4. 시장·가격 가정의 취약점

### “월 2~5만원 공백”은 수요 공백일 수 있다

`F-022`는 가격표의 빈칸을 확인했을 뿐 demand curve를 확인하지 않았다. 아래 설명이 모두 가능하다.

1. 개인·학생은 클로바노트·에이닷·Fireflies·tl;dv 무료 범위로 충분하다.
2. 돈을 낼 조직은 보안·관리·SSO·지원이 필요해 바로 enterprise 또는 tiro Team으로 올라간다.
3. 5인 소규모 팀은 회의 빈도가 낮아 월 정액보다 무료+수동 정리가 싸다.
4. 팀 단위 구매에서 2~5만원은 승인 비용은 남아 있으면서 vendor support는 약한 애매한 구간이다.

따라서 “공백”은 pricing opportunity가 아니라 **segmentation failure signal**일 수 있다. `P-017`은 가격 결정이 아니라 아직 `H-008`의 실험값이어야 한다.

### 무료 기준선에서 유료 전환이 가능한가

가능성은 있으나 전사·요약에는 과금할 수 없다. 클로바노트 개인 300~600분 무료와 에이닷 노트 전면 무료가 기준선이고(`F-022`), Fireflies는 전사·AI 요약 무제한 무료, tl;dv는 한국어와 cross-meeting 요약까지 무료다(`F-027`). Granola는 사용량이 아니라 history에 제한을 걸어 축적 가치가 생긴 뒤 과금한다(`F-030`).

HeyMoa가 받을 수 있는 돈은 “한국어 회의록”이 아니라 **이미 발생한 결정 손실을 줄인 경제 가치**에서 나와야 한다. 현재 문서에는 번복 누락 한 건의 비용, 검색 시간 절감, Action Item 누락 감소, 재작업 감소 중 어느 것도 측정값이 없다. 가치 단위가 없으니 2만원도 비싸고 5만원도 싸다는 말을 할 수 없다.

### 타깃은 구매 주체인가

SW마에스트로·캡스톤·개발스터디·사이드프로젝트는 초기 사용성 검증에는 편하지만 revenue 검증에는 나쁜 표본이다. 학생·무보수 팀은 카드 소유자, 예산 owner, 비용 처리 주체가 불명확하다. `F-023`의 “학생 할인 제품 0곳”도 기회가 아니라 학생 매출이 매력적이지 않다는 신호일 수 있다. tiro 고객 사례가 컨설팅·대기업·유니콘 중심이고 학생 사례가 없다는 사실도 이 반대 가설과 일치한다.

최소한 **사용자와 구매자를 분리**해야 한다. 학생 팀을 유지하려면 학교·교육기관·프로그램 운영사를 buyer로 잡거나, 학생은 무료 acquisition channel로 명시해야 한다. 학생 팀에게 직접 월 정액을 받겠다는 현재 조합은 근거가 없다.

## 5. 실행 리스크와 가장 먼저 실패할 지점

3인 팀이 A5+A6+A7을 동시에 제품 수준으로 만드는 것은 무리다. 세 축은 화면 세 개가 아니라 서로 다른 운영 시스템이다.

- A5는 추출 schema, evidence, human confirmation, 수정·기각·병합 UX가 필요하다.
- A6는 project scope, access control, temporal retrieval, 삭제·정정 전파가 필요하다.
- A7은 conflict taxonomy, precision tuning, explanation, delivery timing, dismissal feedback가 필요하다.

가장 먼저 실패할 지점은 **A5의 사용자 확정률**이다. 사용자가 회의마다 결정을 검토하지 않으면 데이터가 쌓이지 않고, 검토시키면 `P-015`의 확인 부담이 터진다. 이 딜레마를 해결하지 않은 채 A6를 만들면 잘못된 기억이 축적되고, A7을 만들면 그 기억을 근거로 사람을 방해한다. 기술적으로 가장 화려한 A7이 아니라 가장 지루한 confirmation loop가 전체 제품의 병목이다.

두 번째 실패는 conflict definition이다. “다른 문장”은 충돌이 아니다. 조건 변경, 범위 축소, 계획 갱신, 의도적 번복, 단순 논의안을 모두 경고하면 false positive가 폭발한다. 현재 `P-007`의 C3 한 줄은 판정 가능한 taxonomy가 아니다.

## 6. 우리가 지금 당장 해야 할 것 3가지

### 1순위 — 코드를 멈추고 paid concierge falsification을 한다

타깃 8~10팀의 실제 회의 2주치를 받아 사람이 decision ledger와 conflict candidate를 만들고, 회의 후 review queue와 다음 회의 전 brief 두 방식으로 전달한다. 무료 설문이 아니라 **2만원 이상 실제 결제 또는 환불 가능한 deposit**을 요구한다. 측정값은 과거 결정 조회 발생률, 후보 확정률·수정률, alert precision, 경고 후 행동 변화, 지불 여부다.

왜: 한 실험으로 `H-000`, `H-001`, `H-006`, `H-008`, `P-016`을 동시에 공격할 수 있다. 여기서 실패하면 A5~A7 구현은 전부 낭비다.

### 2순위 — 한국어 우위 주장을 blind benchmark로 죽이거나 살린다

동일한 실제 한국 개발 회의 오디오를 HeyMoa와 `F-027`의 6개 제품에 넣고, CER만 보지 말고 한영 code-switching, 이름·숫자, 화자, Decision·Action Item precision/recall, 근거 timestamp를 blind 평가한다. 결과가 우위가 아니면 `P-012`를 즉시 차별화에서 제거한다.

왜: 현재 `P-012`는 `F-029`가 명시한 무근거 주장이다. benchmark 없이 한국어를 전면에 내세우면 가장 쉽게 반박당한다.

### 3순위 — A5~A7을 하나의 좁은 wedge로 줄인다

실시간 범용 충돌 감지를 만들지 말고, **사람이 확정한 동일 decision key의 명시적 supersession**만 처리한다. 최초 버전은 회의 후 review queue에서 “기존 결정을 대체합니까?”를 묻고, 승인된 변경만 current state로 승격한다. push는 다음 회의 전 brief 한 채널로 제한한다.

왜: 이 범위만이 3인 팀이 ground truth를 만들면서 A5→A6→A7의 핵심 위험을 검증할 수 있다. 범용 semantic contradiction과 실시간 interruption은 precision이 입증된 뒤에 추가해야 한다.

## 7. 이 검토가 틀릴 수 있는 지점

1. `F-020`은 tiro 공개 문서만 본 결과다. tiro 내부 schema가 단순 노드라면 temporal state와 trustworthy conflict detection은 예상보다 큰 재설계일 수 있다. 이 경우 3개월 추정은 과도하게 공격적이다.
2. `F-021`의 공급 공백이 실제로는 강한 잠재 수요일 수 있다. 타깃 팀에서 결정 번복 비용이 반복 측정되고 proactive alert가 행동을 바꾸면 push의 가치는 이 검토보다 크다.
3. 학생 팀이 직접 결제하지 않아도 SW마에스트로·대학·부트캠프가 cohort 단위 buyer가 될 수 있다. 다만 현재 문서에는 그 buyer interview나 예산 근거가 없다.
4. 한국어 지원 목록은 품질을 말하지 않는다. blind benchmark에서 한영 혼용·도메인 용어·Decision 추출의 큰 격차가 확인되면 `P-012`는 다시 살아난다.
5. Clippy·Grammarly 선례는 회의 결정 경고와 동일 제품군이 아니다. 충돌 경고의 손실 회피 가치가 interruption cost보다 충분히 크고, timing을 회의 전/후로 제한하면 실패를 반복하지 않을 수 있다.

---

**최종 판정:** HeyMoa의 남은 가설은 “한국어 AI 회의록”도, “프로젝트 기억”도, “push”도 아니다. **사람이 유지할 수 있는 temporal decision ledger가 실제 재작업을 줄이고 돈을 받을 수 있는가**다. 이것을 실제 결제와 alert precision으로 입증하지 못하면 나머지는 tiro의 roadmap item이다.
