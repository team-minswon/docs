# PRO-26 heymoa ai 레이어 재작성

> **무엇을 바꾸는가**: 관심사가 뒤엉킨 모듈 → 레이어로 자르고 타입을 좁힌다

- 닿는 곳: ai
- 계약 변경: 없음 — SSE 이벤트 이름과 callback payload는 그대로 지킨다. 환경변수 이름도 하나도 안 바뀐다(`.env.example` diff 없음)
- 관련 ADR: in-process-asyncio-queue · langgraph-fan-out · analysis-sections-stored-as-jsonb · indexing-runs-beside-analysis · no-analysis-concurrency-cap · strict-inbound-tolerant-outbound-schemas · destructive-migrations-split-from-deploy

## 왜 지금

레이어 4개와 의존 방향은 맞다. 틀린 것은 레이어를 최상위에 둬서 기능 하나가 폴더 여섯에 흩어진다는 것이다. 채팅을 고치려면 여섯을 오간다.
새 것을 더할 때 기존 파일을 연다. 외부 연동 하나에 `external.py` 269줄과 `registry.py`의 import·`TOOLS`를 고치고 SSE 이벤트 하나에 파일 셋을 고친다. 그 셋을 잇는 유일한 끈은 손으로 쓴 `match` 여덟 절이다. 하나를 빠뜨리면 그 이벤트를 처음 흘리는 런타임까지 안 드러난다.
폴더를 옮겨도 따라오는 것이 그 아래에 있다. `Any` 28개와 타입 억제 44개, 실패를 나르는 마커 문자열, `build_*` 클로저 팩토리 16개, `Depends` 0개에 `app.state` 32곳이다.
`Settings` 하나가 DB, LLM, 관측, server 연동, 실행 설정을 전부 들고 14곳에 통째로 주입된다. `resolve_prompt`는 키 하나를 보려고 DB URL과 큐 워커 수를 아는 객체를 받는다.
`application`이 24줄이고 흐름이 LangGraph 안에 있어서 시스템이 무엇을 하는지 파일로 읽히지 않는다.

## 시나리오

외부 연동을 더할 때 `providers/`에 파일 하나를 만들면 레지스트리가 `SPECS`를 스스로 줍는다. 분석 섹션과 chat profile도 파일 하나 또는 yml 블록 하나다.
SSE 이벤트를 더할 때 매퍼를 안 고친다. 도메인 이벤트만 만들고 wire 짝을 안 만들면 대조 테스트가 먼저 깨진다.
노드별 모델·추론 강도를 바꾸려고 코드를 열지 않는다. `profiles.yml`의 그 줄을 고친다.

## 하는 것

- `Depends` 기반 배선으로 옮기고 테스트 override 7개와 `app.state` 32곳을 없앤다 (APP-266)
- 도구 실패를 `ToolResult`로 타입화해 마커 문자열과 `isinstance(str)` 11곳을 없앤다 (APP-267)
- provider를 파일로 가르고 `SPECS` 수집으로 바꾼 뒤 `ToolSpec`에 권한·결과 크기를 싣는다 (APP-268·269)
- 그래프 라우팅과 서브그래프를 세우고 분석 섹션의 의존을 데이터로 표현한다 (APP-270)
- `Any`·타입 억제를 걷고 `Settings`를 영역별 다섯으로 쪼개 좁게 주입한다 (APP-271·272)
- 판정 규칙을 domain으로 올리고 SSE 이벤트 정의를 단일화하고 주석·방어·테스트를 감량한다 (APP-259·261·273·274)
- 마지막에 관심 영역별로 폴더를 재배치하고 문서를 맞춘 뒤(APP-263·264), APP-298이 레이어 기준으로 다시 쓰고 `heymoa_ai` 패키지를 지운다

## 안 하는 것

- **폴더만 옮기지 않는다.** 구현 방식이 먼저고 재배치가 마지막이다. 폴더를 옮겨도 `Any`와 마커 문자열과 클로저 팩토리는 그대로 따라온다
- 구조를 옮기는 이슈(263·266·267·268·271·272)는 동작을 안 바꾼다. 거기서 테스트를 고쳐야 하면 구조 변경이 아니므로 멈추고 되돌린다. 반대로 269·270·273은 도구 권한, `insights` 의존, 방어 감량에서 **의도적으로 동작을 바꾼다**
- 레이어 개수를 줄이지 않는다 — `application`이 얇지만 없애면 use case가 어댑터로 섞인다
- 프롬프트 본문을 옮기지 않는다. Langfuse로 갈 예정이라 두 번 옮기게 된다
- APP-262(긴 함수 쪼개기)는 폐기했다. 긴 함수는 증상이라 원인 이슈로 흡수했고, 그러고도 남은 둘만 APP-296이 따로 내렸다
- `WRITE_TOOLS`의 domain 이관은 취소했다. `ToolSpec.kind == "write"`에서 파생돼 이미 데이터로 표현돼 있고 올리면 목록이 SPECS와 갈라진다
- tool loop, 노드 구성, 상태 스키마, 모델 생성, 도구 목록, 작업 큐에는 인터페이스를 안 씌운다. 갈아끼울 후보가 없어서 감싸면 사본만 생긴다
- 승인 대기의 프로세스 메모리 전제는 남긴다 — SSE 연결이 한 프로세스에 묶여 본질적이다. 나머지 둘만 advisory lock으로 옮긴다
- 재작성 중간에 테스트가 깨지는 것을 게이트로 걸지 않는다. 기존 테스트는 옛 설계의 모양을 굳혀 놓은 것이라 초록을 유지하려 하면 설계가 끌려간다

## 다 됐다고 판단하는 기준

- 외부 연동, 분석 섹션, chat profile, SSE 이벤트를 더할 때 파일을 만들고 기존 파일을 안 연다. `providers/`의 모든 모듈이 `SPECS`를 내놓는지 검사하는 테스트가 함께 있다
- import-linter 계약 셋이 CI에서 지켜진다 — 슬라이스 독립, 슬라이스 안의 방향, `domain`·`application`의 프레임워크 금지
- 그래프 파일에 `-> Any`가 없고 이유가 안 적힌 `type: ignore`가 없다. 승인 payload를 문자열 키로 꺼내는 곳이 없다
- `Settings` 주입이 `create_app`·`compose`에만 남고 `resolve_prompt`가 `Settings`를 모른다
- `heymoa_ai` 패키지가 사라지고 진입점이 `heymoa.presentation.app`이다. 30줄 넘는 함수가 남지 않는다
- 지키는 것은 테스트가 아니라 동작이다 — `behaviors.md`의 목록이 새 테스트로 덮인다

## 이슈

- APP-258
- APP-259
- APP-261
- APP-263
- APP-264
- APP-266
- APP-267
- APP-268
- APP-269
- APP-270
- APP-271
- APP-272
- APP-273
- APP-274
- APP-296
- APP-298
