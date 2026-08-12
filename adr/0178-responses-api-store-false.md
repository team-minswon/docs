- 날짜: 2026-08-03 (근거: `docs/decisions/2026-08-03-responses-api-without-server-state.md` front matter `date`. APP-353 완료일과 일치)
- 상태: 유효
- 영역: ai
- 관련 이슈: APP-319, APP-353

## 요약

OpenAI 모델은 Responses API로 부르되 `store=False`로 서버에 상태를 안 남긴다. `gpt-5.6`은 Chat
Completions에서 함수 도구와 같이 쓰면 추론 강도가 `none`일 때만 안전하다고 OpenAI 가이드가 못 박아서,
모델 이름만 바꾸면 깨진다. `store=False`가 이 카드에서 가장 비싼 판단이다. 우리 이력은 Postgres
checkpointer에 영구 남으므로 서버 item이 만료된 뒤 그 스레드를 이어가면 매 턴 400이고 사용자가 복구할 수 없다.

## 맥락

우리 채팅 경로는 오케스트레이터도 provider도 `bind_tools`를 부르고 `ChatLiteLLM`이 Chat Completions로
나간다. 5.6으로 올리려면 Responses API 전환이 **선행 조건**이다. 전환 비용 자체는 작았다.
`langchain-openai>=1.4.0`이 이미 의존성에 있었고 고칠 곳은 `models.py`의 한 함수, 그 파일 docstring이 이미
"provider별 차이가 여기 갇힌다"고 선언한 자리다. 성공 기준에 "Bedrock 경로가 그대로 돈다"가 들어 있었다.

## 결정

`models.build()`를 모델 이름으로 가른다. `bedrock/`으로 시작하면 `ChatLiteLLM` 그대로, 아니면
`ChatOpenAI(use_responses_api=True, output_version="responses/v1", store=False)`.

같이 가는 것 셋 — `registry` 반환 타입을 `BaseChatModel`로 넓히고, `history._size`를 `text_of` 기준으로
바꾸고(블록 리스트가 되면 JSON 껍데기가 이력 예산을 갉아먹는다), 캐시 **쓰기** 토큰을 센다(5.6부터 쓰기가
유료라 `cache_hit_ratio` 하나로는 요금 판정이 안 된다). 그리고 실물 호출 한 번을 eval로 못 박는다. 이
전환이 깨지는 방식이 전부 조용해서 대본으로는 안 잡힌다.

모델은 `gpt-5-mini` 두 자리만 `gpt-5.6-luna`로 옮긴다.

## 대안

- **`ChatLiteLLM`에 `model_kwargs`로 Responses 인자 얹기** — litellm이 Chat Completions로 나가는 것 자체가
  문제라 해결이 안 되고, `extra="ignore"`라 이름을 틀려도 조용하다.
- **전부 `ChatOpenAI`로 바꾸고 `ChatLiteLLM` 삭제** — Bedrock 경로가 사라진다. 성공 기준이 "Bedrock이
  그대로 돈다"였다.
- **`NodeSpec`에 `provider` 필드 추가** — 여덟 자리에 같은 말을 여덟 번 적게 된다.
- **`store` 기본값 유지** — 도구 왕복 사이 추론이 이어져 토큰이 주는 대신, 서버 item 만료 뒤 그 스레드가
  영구히 400을 낸다. 사후 보정 수단이 없다.
- **`store=False, include=["reasoning.encrypted_content"]`** — 블롭이 checkpoint에 쌓이고 이력 예산 계산이
  또 흔들린다.
- **`prompt_cache_key` 붙이기** — 프리픽스 경계와 어긋난다. 분석 셋은 프리픽스가 같은데 키가 갈리고 채팅은
  반대다. 트래픽이 Langfuse score 299건 규모라 라우팅 힌트의 값이 안 보인다.
- **Fast mode(`service_tier="fast"`)** — `"fast"`를 받는지 확인 못 했고, `priority`/`flex`는 usage 키에
  접두사가 붙어 캐시 지표가 통째로 0이 된다. 전환의 성패를 재는 바로 그 지표를 끄면서 전환할 수는 없다.
- **여덟 자리를 다 `gpt-5.6`으로** — Terra가 `gpt-5`보다 비싸고(입력 $2.00/출력 $12.00 대 $1.25/$10.00)
  자리별 실측이 없다.

## 감수한 것

- 키 없는 환경에서 부팅이 실패한다. `ChatOpenAI`는 키 없이 생성되지 않고 레지스트리가 기동 때 그래프를
  엮는다. 전에는 부팅한 뒤 매 턴 실패였다. "반쯤 살아 있는 서비스보다 안 뜨는 서비스가 낫다"로 판단하고
  메시지만 우리 것으로 바꿨다.
- `store=False`로 도구 왕복 사이의 추론 재사용을 포기했다. 토큰이 그만큼 더 든다. 영구 checkpoint와
  만료되는 서버 item을 맞바꾼 것이고, 반대쪽을 골랐으면 복구 수단이 없는 400을 안았을 것이다.
- 모델 경로가 둘이 됐다. `ChatOpenAI`와 `ChatLiteLLM`을 같이 들고 가므로, provider별 차이가 한 함수에
  갇혀 있다는 전제가 유지되는 동안만 이 구조가 싸다.
- 응답 `content`가 블록 리스트로 올 수 있게 됐다. 코드에 `_text`가 다섯 벌 있었고 전부 블록 목록에서
  조용히 빈 문자열을 냈다. 답이 빈 채로 턴이 성공한다. 같은 날 APP-356이 이 자리를 함께 고쳤다.
- 5.6이 자동으로 싸지 않고, 캐시 쓰기가 유료다(uncached 입력의 1.25배). 프리픽스를 못 안정시키면
  전환이 손해다. Luna 컨텍스트 한도도 문서끼리 어긋난 채(모델 페이지 1,050,000 대 가이드 400K) 남았다.

## 이후

되돌리는 신호 넷을 Langfuse score로 관측한다 — `cache_hit_ratio` 중앙값 0.5 미만 / `cache_write_ratio`
0.25 초과 / `input_token_details` 미기재 / 스레드가 400을 내기 시작. 다음 날 「gpt-5.6-luna 전면 이관과
품질 비교」가 남은 여섯 자리도 luna로 옮겨, 이 카드의 "여덟 자리를 다 올리지 않는다" 부분만 뒤집었다.
그 이관 과정에서 eval이 바꾼 자리의 절반을 안 덮고 있다는 것이 드러나 골든셋 커버가 따로 정비됐다.
