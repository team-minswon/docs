# Fellow

조사일: 2026-08-11

Fellow는 반복 회의의 의제와 노트를 연속 기록으로 유지하고, 회의 전 브리핑부터 실시간 기록, 사후 업무·CRM 갱신까지 잇는다. 사람이 Salesforce 변경을 수락·수정·거절하는 패턴이 HeyMoa의 승인된 외부 실행과 직접 비교돼 새 감시 대상으로 선정했다.[^features] [^salesforce]

## 확인된 경쟁 동작

Fellow AI는 회의를 기록해 요약, 결정, 할 일을 만들고 사용자가 편집하게 한다. Recap에는 녹화·전사·핵심 사건·타임라인·회의 통계가 함께 남는다. 반복 회의는 캘린더를 통해 연속된 노트 시리즈가 되며, 사전 브리핑은 이전 회의의 맥락을 다음 회의 전에 제공한다.[^recaps] [^calendar] [^features]

Ask Fellow는 과거와 진행 중 회의에서 결정·할 일을 찾고, 의제를 만들거나 고치고, 후속 회의를 예약할 후보를 제시하며 이메일을 초안한다. Salesforce 연동은 회의 전 CRM 정보를 보여 주고 회의 뒤 필드 변경안을 제안한다. 사용자는 이를 수락·수정·거절한 뒤 동기화할 수 있다. Zapier는 Fellow의 사건을 다른 도구의 행동으로 연결한다.[^ask] [^salesforce] [^zapier]

## 참고할 강점과 패턴

잘하는 점은 반복 회의를 한 문맥으로 묶고 외부 변경안에 사람 검토를 둔 것이다. 자동 실행 여부를 기능 전체에 일괄 적용하지 않고, 영향을 받는 시스템과 변경 내용이 보이는 지점에서 승인하게 한다.

## 한계와 차별화 기회

편집 가능한 결정과 할 일은 확인되지만 여러 회의의 상충 결정을 하나의 현재 상태로 합치거나 대체 관계를 유지하는지는 미확인이다. Salesforce에는 검토된 쓰기가 있으나 갱신 결과가 원 결정과 다음 회의 기억에 돌아오는지는 확인하지 못했다. HeyMoa는 승인 이후의 추적 가능한 환류를 차별화할 수 있다.

## 판단을 뒤집을 신호

Fellow가 반복 회의의 결정 대체 이력과 Salesforce·업무 도구의 최신 결과를 하나의 프로젝트 상태로 유지하고 회의 전에 먼저 보여 주면 HeyMoa의 연속성·승인·환류 가설을 재판정한다.

## 미확인

- 93개 지원 언어 가운데 한국어 화자 식별과 고급 산출물의 실제 품질
- 결정 항목의 확정·기각·대체 상태
- Salesforce 외 연동의 승인 방식과 양방향 결과 회수
- 선제 브리핑이 상충 정보나 지연된 외부 상태를 구분하는지

## 참고문헌

[^features]: Fellow, 「Fellow AI features」, 공식 도움말, 2026-03-17 갱신, 2026-08-11 확인, https://help.fellow.ai/en/articles/8461666-fellow-ai-features.
[^recaps]: Fellow, 「AI Meeting Recaps」, 공식 도움말, 2026-08-11 확인, https://help.fellow.ai/en/articles/8981574-ai-meeting-recaps.
[^ask]: Fellow, 「Ask Fellow」, 공식 도움말, 2026-08-11 확인, https://help.fellow.ai/en/articles/9077100-ask-fellow-your-ai-powered-meeting-assistant.
[^calendar]: Fellow, 「Why Fellow integrates with your calendar」, 공식 도움말, 2026-08-11 확인, https://help.fellow.ai/en/articles/2434388-why-fellow-integrates-with-your-calendar.
[^salesforce]: Fellow, 「Salesforce integration」, 공식 도움말, 2026-08-11 확인, https://help.fellow.ai/en/articles/5659554-salesforce-integration.
[^zapier]: Fellow, 「Zapier integration」, 공식 도움말, 2026-08-11 확인, https://help.fellow.ai/en/articles/4232023-zapier-integration.
