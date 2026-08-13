- 날짜: 2026-07-26 (근거: APP-150 완료일 2026-07-26)
- 상태: 유효
- 영역: ai
- 관련 이슈: APP-150, APP-179, APP-333

## 요약

생성 품질 judge를 자체 구현하지 않고 ragas를 쓰며 `langchain-community==0.4.0`으로 핀을 박는다. 자체
구현이 대안으로 올라와 있던 유일한 이유가 임포트 충돌이었는데 핀 하나로 그것이 풀린다는 것을 실측해서,
직접 만들 근거가 소멸했다. 기존 substring 검사는 하나도 지우지 않는다.

## 맥락

챗봇 eval이 답 품질을 부분문자열 매칭(`must_mention`·`signals_unknown`)으로만 봤다. substring 규칙은
표기가 갈리거나 패러프레이즈된 환각을 놓친다. "결제 모듈을 리팩터링했다"를 "지불 로직을 손봤다"로
지어내면 어떤 substring도 안 걸린다. 이 층은 semantic 신호가 유일한 답이다.

ragas 도입을 막던 것은 딱 하나, 임포트 충돌이었다. 0.4.3이
`langchain_community.chat_models.vertexai` 임포트에서 깨졌다. 그 때문에 "수십 줄짜리 LLM-judge를 직접
만드는 게 더 쌀 수 있다"가 진지한 대안으로 올라와 있었다.

## 결정

ragas를 쓰고 `langchain-community==0.4.0`으로 핀을 박는다. 핀 하나로 임포트 충돌이 풀린다는 것을
실측했다. 0.4.2는 vertexai 모듈이 제거됐고 0.4.0엔 있다.

API는 legacy `ragas.metrics`(deprecated)를 고른다. collections API는 별도 `AsyncOpenAI`를 요구해
`build_chat_model` 재사용이 안 된다.

기존 substring 검사는 **하나도 안 지운다.**

## 대안

- 자체 LLM-judge 구현 — 핀으로 충돌이 풀리면서 근거가 사라졌다. 되돌리려면 핀을 빼고 직접 구현한다.
- ragas collections API — 모델 조립(`build_chat_model`)을 재사용 못 한다. ragas v1.0 이관 시 옮긴다.
- faithfulness가 대체하는 substring 검사 정리 — 6개 케이스를 대조한 결과 faithfulness가 대신하는
  검사가 하나도 없었다. 전부 다른 차원(recall·거절·날짜 정규식)이라 지울 것이 없었다.

## 감수한 것

- 핀 하나에 매달린다. `langchain-community`를 다른 이유로 올려야 할 때 이 핀이 먼저 걸린다. 0.4.2
  이상은 vertexai 모듈이 없어서 그대로는 못 올린다.
- deprecated API 위에 지었다. legacy `ragas.metrics`를 고른 것은 `build_chat_model` 재사용 때문이지
  그 API가 나아서가 아니다. ragas v1.0 이관 때 갚아야 하는 빚으로 남겼다.
- eval 과금이 는다. faithfulness는 답을 원자 명제로 쪼개 샘플당 LLM을 여러 번 부른다. APP-150이
  「조심할 것」에 미리 적어둔 값이다.
- 임계값이 근거 없는 잠정값으로 나갔다. 0.7 / 격차 0.4는 키가 없어 캘리브레이션을 못 한 값이다.
  APP-333에서 실측 분포로 다시 놨다.
- 골든셋 채점 2종이 skip 상태로 병합됐다. 채점 근거 캡처가 HTTP 대역에 있어 도구의
  변환(`assemble`·truncate)을 못 따라간다. `@pytest.mark.skip` + APP-179로 넘겼다. 이 구멍은 곧바로 다른
  결정의 발을 묶었다. 채팅 추론 강도를 `minimal`까지 못 내린 이유가 "그것을 잡아줄 semantic 게이트가
  skip 상태"였다.
- 두 층이 나란히 돈다. substring 검사를 하나도 안 지웠으니 답 하나를 두 방식으로 채점한다. 판정이
  갈릴 때 어느 쪽을 믿을지는 정하지 않았다.

## 이후

채점 근거를 케이스에서 재구성하던 방식이 1회차 P1의 근본 원인이었다. 재구성은 주입 배선을 거울처럼
따라 적는 것이라 배선이 바뀌면 코퍼스가 조용히 오탐이 된다. `run_chat`이 모델로 흘려보낸 근거를 실행 중
캡처하는 쪽으로 바꿨다.

임계값은 APP-333 「eval 판정 품질 — 케이스 부족·문턱 비결정성·반응성 축」에서 실측 분포로 다시 놓였고,
`must_mention` 커버리지 비율이라는 판정 축도 거기서 나왔다. 그 비율은 나중에 모델 이관을 판정하는
자로 쓰였다.
