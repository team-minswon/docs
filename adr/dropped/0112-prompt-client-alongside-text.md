- 날짜: 2026-07-25 (근거: APP-132 완료일 2026-07-25)
- 상태: 유효
- 영역: ai
- 관련 이슈: APP-129, APP-132

## 요약

`resolve_prompt`가 `(텍스트, PromptClient)`를 함께 돌려주고, client가 있을 때만 `ChatPromptTemplate`
경로로 붙여 trace ↔ 프롬프트 버전 링크를 만든다. client가 없으면(키 없음·fallback) 텍스트만 쓰는 기존
경로 그대로다. Langfuse SDK가 링크를 `on_chain_start`에서만 등록하기 때문에 링크를 원하면 체인 경로를
타야 하는데, 붙일 버전이 없는 fallback까지 그 경로로 몰 이유가 없다.

## 맥락

프롬프트를 Langfuse에서 당겨 쓰게(APP-129/130) 됐지만, 실행 trace가 어느 프롬프트 버전으로 돌았는지가
안 남는다. 회차 비교의 기준이 사라진다. 제약이 셋이었다.

- SDK 소스(v4.14.1) 확인 결과 링크 등록은 `on_chain_start`에서만 일어난다. LLM invoke config의
  metadata로는 링크가 안 붙는다. 즉 direct invoke로는 방법이 없다.
- 템플릿에 프롬프트를 문자열로 넣으면 전사 속 `{}`가 f-string 변수로 해석돼 터진다.
- fallback 경로(코드 상수)에는 붙일 버전 자체가 없고, Langfuse 문서도 "fallback은 링크 안 됨"이라고
  명시한다.

## 결정

`resolve_prompt`가 텍스트와 `PromptClient`를 함께 반환한다. 그래프는 client가 있을 때만
`ChatPromptTemplate` 경로를 탄다. `{}` 문제는 문자열이 아니라 메시지 인스턴스를 넣고 `.metadata`를
후행 세팅하는 방식으로 피한다(런타임 검증 완료). client가 없으면 기존 direct `ainvoke` 경로 그대로다.

## 대안

- 항상 `ChatPromptTemplate` 경로 — fallback 상황에서 붙일 버전이 없다. 게다가 테스트의
  `FakeModel`이 Runnable이 아니라 파이프(`template | model`)가 안 돈다. 링크가 없는데 템플릿을 끼울
  이유도 없다.
- 호출부마다 링크를 따로 붙이기 — 로더 하나가 게이트라는 APP-130 설계를 깬다.
- LLM invoke config의 metadata로 붙이기 — SDK 소스 확인 결과 그 경로로는 링크가 등록되지 않는다.

## 감수한 것

- 실행 경로가 둘로 갈렸다. client 유무에 따라 `template | model`과 direct `ainvoke`가 갈리므로,
  프롬프트 관련 버그는 두 경로에서 각각 재현해야 한다. 되돌리려면 "그래프의 조건 분기를 지우고 direct
  invoke로 복귀"라고 원장에 적혀 있다.
- 테스트가 링크 경로를 안 탄다. `FakeModel`이 Runnable이 아니어서 테스트는 항상 링크 없는 쪽으로
  간다. 링크 배선의 회귀는 테스트가 아니라 실제 trace를 봐야 잡힌다.
- `.metadata` 후행 세팅은 SDK 내부 동작에 기댄다. 문자열 보간 문제를 피하려고 고른 우회로라,
  SDK가 링크 등록 시점을 바꾸면 조용히 링크가 사라진다. 예외가 아니라 결측으로 나타난다.
- eval을 안 돌리고 넘겼다. 프롬프트 내용이 안 바뀌고 링크 배선만 추가돼 재검증 대상이 없다고 봤고,
  과금을 아꼈다. 프롬프트 내용을 바꾸는 순간 돌린다는 조건이 붙었다.

## 이후

Langfuse가 없거나 죽은 환경에서도 같은 코드가 돈다. 이후 APP-353에서 "블록 리스트 content에서도 프롬프트
링크가 붙는지"가 확인 못 한 항목으로 다시 올라왔다. 링크 결측이 조용하다는 위 트레이드오프가 실제로
드러난 자리다.
