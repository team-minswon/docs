# 요청 언어에 따른 지시문과 문구 선택

> 채팅·회의 뒤 분석·실시간 처리에서 요청 언어로 미리 조립한 지시문과 문구를 고르고, 언어가 없는 요청은 한국어로 처리한다.

- 이슈: [APP-1298](https://linear.app/minswon/issue/APP-1298)
- 프로젝트: [PRO-66 웹 국제화](../../prd.md)
- 영향받는 서비스: heymoa-ai · heymoa-server
- 계약 변경: `contracts/specs/openapi3-ai.yml`의 `AgentChatMessageRequest`·`ResolveToolApprovalRequest`·`CreateMeetingAnalysisRequest`에 선택 필드 `language` 추가. 실시간 snapshot 수신 모델도 함께 변경한다.
- 근거 계약·ADR: [계약 소유권과 동기화 방향](../../../../contracts/README.md) · [AI REST 계약](../../../../contracts/specs/openapi3-ai.yml) · [server–ai 경계](../../../../contracts/server-ai.md) · [공통 규약](../../../../contracts/common-conventions.md) · [프로젝트 계약](../../docs/contract.md)
- 읽은 문서: docs `origin/main @ 5a4e7e5a`, heymoa-ai `pro-66/웹-국제화 @ f6d40a4f2`, heymoa-server `origin/dev @ f8f039da`

## 문제

코드에서 확인한 현재 구조다. heymoa-ai의 `src/heymoa/infrastructure/policies/loading.py`에 있는 `load_policies`는 언어별 지시문과 문구를 읽지만, 운영 `src/heymoa/infrastructure/container/__init__.py`의 `container()`는 언어를 넘기지 않는다. 채팅·회의 뒤 분석·실시간 구성요소는 한국어 정책으로 한 번 조립된다. 영어 묶음이 있어도 요청이 이를 고를 수 없다.

`src/heymoa/infrastructure/llm/db_prompts.py`의 `DbPrompts`는 고정 버전, DB 활성 버전, yml 순으로 지시문을 찾는다. `src/heymoa/infrastructure/persistence/prompts/records.py`의 `PromptVersionRecord`는 이름과 버전으로 구분하며 언어를 구분하지 않는다. `scripts/activate_prompts.py`와 `.github/workflows/deploy.yml`도 한국어 묶음만 등록한다.

영어의 `src/heymoa/infrastructure/policies/prompts/en/`에는 한국어의 `analysis.yml`에 대응하는 파일과 `live.yml`의 일부 키가 없다. `load_policies`는 언어 폴더가 없으면 빈 묶음을 반환하고, 문구 누락은 조립 또는 호출 중 키 조회 오류로 드러난다. 사용자에게 보이는 문구와 모델 입력 라벨에도 한국어 문자열이 남아 있다.

채팅과 회의 분석 요청은 `presentation/schemas/base.py`의 `Wire`, 실시간 snapshot은 `infrastructure/server/schemas/envelope.py`의 `StrictServerBody`를 상속한다. 둘 다 `extra="forbid"`이므로 server가 필드를 먼저 추가하면 요청 또는 snapshot 수신이 실패한다. 이 문서에서 이 두 경로와 아래 표의 코드 경로는 `src/heymoa/` 기준이다.

## 설계

언어의 출처와 회의 언어의 저장 책임은 [APP-1299의 설계](../APP-1299/spec.md#설계)에 둔다. heymoa-ai는 전달된 언어로 실행 구성을 고르며 사용자 설정을 직접 조회하지 않는다.

```mermaid
flowchart TD
    U["첫 메시지를 보낸 사람의 계정 언어<br/>`users.language`"] --> H["server가 대화 언어 고정<br/>기존 대화는 한국어"]
    H --> C["채팅 메시지·승인 재개 본문<br/>고정한 `language`"]
    M["회의 시작자의 계정 언어<br/>`users.language`"] --> N["회의 시작 때 고정<br/>`notes.language`"]
    N --> A["캡처한 회의 분석 본문<br/>`language`"]
    N --> L["실시간 조회 본문<br/>`language`"]
    C --> S["처리 경로별 구성 선택<br/>`language`"]
    A --> S
    L --> S
    D["언어 없음<br/>`ko` 선택"] --> S
    S --> K["기동 때 조립한 한국어 구성<br/>`ko`"]
    S --> E["기동 때 조립한 영어 구성<br/>`en`"]
    K --> O["응답·분석 결과 전달"]
    E --> O
    X["문제: 필수 키 누락"] --> F["기동 실패<br/>한국어로 대체하지 않음"]
```

수신 변경은 아래 모델에서 시작해 실행에 쓰는 DTO까지 전달한다. 필드 형식과 검증 규칙은 [AI REST 계약](../../../../contracts/specs/openapi3-ai.yml)을 갱신할 때 정의하며 이 문서에 스키마를 복사하지 않는다. snapshot의 응답 계약 위치는 [server REST 계약](../../../../contracts/specs/openapi3-server.yml)이다.

| 처리 경로 | 수신 모델과 코드 위치 | 실행에 적용하는 범위 |
|---|---|---|
| 채팅 시작·승인 재개 | `presentation/schemas/chat.py`의 `AgentChatMessageRequest`·`ResolveToolApprovalRequest` | server가 대화에 고정해 보낸 언어로 채팅 지시문·도구 문구·진행 줄·실패 문구를 고른다 |
| 회의 뒤 분석 | `presentation/schemas/meeting_analysis.py`의 `CreateMeetingAnalysisRequest` | 캡처한 본문의 언어로 요약·안건·관계·담당 분석 구성요소를 고른다 |
| 실시간 | `infrastructure/server/schemas/live.py`의 `SnapshotBody` | snapshot의 언어로 명제 분류와 안건 처리 구성요소를 고른다 |

언어 필드가 없으면 `domain/value_objects/language.py`의 `Language.KO`로 처리한다. 옛 server 요청과 미설정 사용자·옛 회의가 지금처럼 한국어로 처리되는 호환성 기준이다. 채팅 언어는 첫 메시지에서 server가 대화에 고정하며 기존 대화는 한국어를 유지한다. 사용자 설정 변경은 새 대화부터 적용한다. AI가 대화 언어를 별도로 저장하거나 사용자 설정을 조회하지 않는다.

기동 때 `load_policies`로 한국어와 영어 묶음을 모두 읽고 두 언어의 구성요소를 조립한다. `infrastructure/container/lanes.py`의 `build_chat`, `infrastructure/container/analysis_lanes.py`의 `build_meeting_analysis`, `infrastructure/container/live_lanes.py`와 `container/__init__.py`의 실시간 분류기 조립이 대상이다. `SummaryPhrases`·`SettlePhrases`·`LivePhrases`, 도구의 `bindable` 문구와 진행 줄도 해당 언어 구성에 포함한다. 처리 경로마다 언어로 조립된 구성을 고르는 자리를 하나 두고, 요청마다 다시 조립하거나 공유 객체의 현재 언어를 바꾸지 않는다. 자료구조와 주입 방식은 plan에서 정한다.

DB의 한국어 지시문 이름은 그대로 두어 기존 버전을 유지한다. 영어는 `en:` 접두 이름으로 등록하고 조회한다. DB 마이그레이션은 하지 않는다. `DbPrompts`의 언어별 인스턴스 또는 이름 변환 중 구체적인 구현은 plan에서 정한다. 고정 버전·활성 버전·yml 조회는 모두 선택한 언어 안에서 이뤄져야 하며, 영어 DB 조회가 실패해도 한국어 지시문을 읽지 않는다. `scripts/activate_prompts.py`와 `.github/workflows/deploy.yml`은 영어 묶음도 등록·활성화하도록 바꾼다.

영어에 빠진 지시문은 `infrastructure/policies/prompts/ko/analysis.yml` 전체와 `ko/live.yml`의 `live/relate_inline`·`live/agenda_close`를 원본으로 영어판을 채운다. APP-1297과 같은 번역 원칙을 적용하고, 이 누락 키는 측정 경로가 없어 별도 벤치마크 없이 번역한다. 기동 검사는 한국어·영어의 지시문 키 집합과 문구 키 집합을 각각 대조하고, 조립에 필요한 키가 빠져도 실패하게 한다. 언어 폴더가 없거나 키가 빠졌을 때 조용히 한국어로 대체하지 않는다.

영어 문구를 `infrastructure/policies/phrases/en.yml`에 더하고 요청 언어가 영어일 때 고른다. 한국어 문구는 지금 자리(코드 상수·`profiles.yml`·`ko.yml`)에 그대로 둔다 — 기존 한국어 호출자와 테스트가 바뀌지 않게 변경을 가두기 위해서다(사용자 결정). 코드·계약의 식별자는 유지한다. 조사·검증 경로는 다음과 같다.

| 대상 | 현재 문구를 확인하고 바꿀 경로·심볼 |
|---|---|
| 진행 줄 | `infrastructure/policies/profiles.yml`의 `progress` |
| 실패·오류 안내 | `application/services/chat/turn_run_service.py`, `infrastructure/agent/chatbot/session.py`, `presentation/schemas/events.py`의 `FAILED` |
| 도구·승인 카드와 도구 설명 | `infrastructure/agent/chatbot/stream/tool_cards.py`, `infrastructure/tools/**`의 `summarize`·`describe`·`bindable` 관련 문구 |
| 종류 라벨 | `application/services/chat/chat_references.py`의 `_KINDS` |
| 모델 입력 라벨·결과 문구 | `infrastructure/agent/analysis/meeting_links.py`, `application/services/chat/plan.py`, `infrastructure/tools/catalog.py`·`transcripts.py` |

계약 소유권은 `contracts/README.md`를 따른다. `openapi3-ai.yml` 변경은 이 이슈가 맡고, server는 [APP-1299](../APP-1299/spec.md)에서 이를 소비한다. 내부 경계는 구현을 따라 계약을 정리한다는 기존 원칙을 유지하되, 이번 배포에는 사용자가 확정한 다음 순서를 적용한다. 아래 그림의 AI 단계는 server 선배포를 허용하지 않기 위한 수신 호환성 단계이며, 영어 처리 기능은 이 spec의 성공 기준을 모두 충족해야 한다.

```mermaid
flowchart TD
    C["문서 계약 반영<br/>`openapi3-ai.yml` 선택 필드"] --> A["heymoa-ai 배포<br/>새 필드 수용·누락은 `ko`"]
    A --> S["heymoa-server 배포<br/>`notes.language` 추가·값 전달"]
    S --> V["영어 처리와 한국어 호환성 확인"]
    A --> K["문제: 키 검사 실패<br/>새 서비스 기동 중단"]
    V -->|"실패"| R["heymoa-server부터 되돌림"]
    R --> O["새 요청은 언어 없음<br/>한국어 처리"]
    R --> Q["저장 본문·큐 잔여분 확인"]
    Q --> B["heymoa-ai 되돌림"]
    S -.-> X["금지: heymoa-ai부터 되돌림<br/>`extra` 검증으로 거부"]
```

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 이슈 본문의 채팅 `Accept-Language` 헤더 | 사용자가 본문 필드로 변경했다. 다른 처리 경로와 전달 방식을 맞추고 계약 스키마와 턴 기록에서 언어를 확인할 수 있다. 헤더는 server 오류 문구 협상과 의미가 겹친다 |
| 요청마다 언어별 구성요소를 다시 조립 | 기동 때 두 언어를 조립하고 요청마다 고르는 방식으로 확정했다. 요청 중 조립과 누락 발견을 피한다 |
| 채팅 메시지·승인 재개마다 현재 계정 언어 적용 | 대화 도중 답변과 카드 언어가 바뀌므로 첫 메시지에서 고정한다. 설정 변경은 새 대화에 적용한다 |
| DB에 언어 열을 추가해 버전을 구분 | 영어 이름에 `en:`을 붙이면 한국어 이름·기존 버전을 보존하면서 마이그레이션을 하지 않아도 된다 |
| 영어 키 누락을 한국어로 대체 | 사용자가 영어 키를 채우고 누락 시 기동 실패하도록 확정했다. 한국어가 섞인 실행을 정상으로 취급하지 않는다 |

## 구현에서 확정한 경계

실시간 안건·관계 연결은 명제와 언어를 같은 snapshot에서 읽고 실행 요청에 함께 전달한다. 언어별 구성은 미리 만들어 두고, DB·HTTP·모델·실행 용량은 공유한다. 화면 문구의 문맥은 카드 렌더 범위에서만 적용하고 끝나면 원복한다.

사용자 요청으로 평가 코드의 Ragas 사용 중단 API도 collections API로 교체했다. 판정 모델·문턱과 임베딩 provider 허용 목록은 유지한다. 유료 품질 재측정은 하지 않았으므로 API 전환 전후 점수를 직접 비교하지 않는다. 검증 근거는 heymoa-ai의 `docs/issues/APP-1298-request-language/review.md`에 둔다.

## 범위 밖

채팅 제목은 `application/services/chat/title.py`의 질문 언어 판별과 `infrastructure/policies/prompts/ko/chat.yml`의 `chat/title` 지시문이 이미 질문 언어를 따르므로 바꾸지 않는다. 노트 삭제 재연결과 프로젝트 분석은 한국어를 유지한다. 영어 `analysis.yml`에 삭제 재연결 지시문을 포함하는 것은 키 집합을 맞추는 작업이며, 해당 처리 경로를 영어로 전환하는 작업이 아니다.

사용자 언어 저장·회의 언어 고정·요청 작성은 APP-1299의 범위다. APP-1297에서 다룬 영어 품질 조정과 이번 누락 키의 번역을 구분하며, 이 spec에서 새 품질 수치나 벤치마크 통과 기준을 만들지 않는다.

## 실패와 되돌리기

| 실패 | 감지 방법과 영향 | 복구 |
|---|---|---|
| 영어 폴더·지시문·문구 키 누락 | 기동 검사 실패로 감지한다. 호출 시점까지 숨어 있던 키 조회 오류를 기동에서 드러낸다 | 누락된 묶음을 보완하고 다시 배포한다. 한국어 대체로 검사를 통과시키지 않는다 |
| 영어 DB 등록·조회 오류 | 등록은 `activate_prompts`의 비정상 종료로 감지하고 서비스 교체를 멈춘다. 조회는 `DbPrompts`의 출처 관측으로 확인한다 | 선택 언어의 yml 대체 경로를 유지한다. 고정 버전 누락은 기존처럼 실행 실패로 처리한다 |
| 요청 간 언어 혼입·한국어 고정 문구 잔존 | 언어를 번갈아 보내는 검사와 오류·승인·도구 카드 검사로 확인한다. 일반 성공 응답만 보면 발견하지 못할 수 있다 | server를 먼저 되돌려 새 요청을 한국어로 처리하고 언어 구성 선택·문구 전달을 고친다 |
| 배포·되돌리기 순서 위반 | 옛 AI가 새 본문을 거부하거나 실시간 snapshot이 `BLOCKED_CONTRACT`로 멈춘다 | 새 필드를 받는 AI를 복구하거나 server부터 되돌린다 |

server만 되돌리면 이후 새로 만드는 요청은 언어가 없어 한국어로 처리한다. `notes.language`와 영어 프롬프트 등록은 남겨도 된다. 이미 생성된 영어 결과를 되돌림이 번역하거나 지우지는 않는다.

캡처해 저장한 회의 분석 본문은 server를 되돌려도 바뀌지 않는다. AI까지 되돌리기 전에는 새 필드가 담긴 저장 본문과 큐 재전달이 옛 AI에 도달하지 않는지 확인해야 한다. 이 잔여분의 구체적인 처리 방법은 열린 질문으로 남긴다. 사용자가 확정한 복구 순서는 server가 먼저이며, AI부터 되돌리는 것은 허용하지 않는다.

## 열린 질문

없습니다. spec 작성 뒤 사용자가 아래를 정했다.

- `infrastructure/agent/chatbot/stream/wording.py`: 근거 번호를 화면 이름으로 바꾸는 일은 언어별 종류 라벨로 영어에서도 한다. 내부 용어 세기는 한국어 답에서만 하고, 영어 답은 세지 않는다(0이 아니라 측정하지 않음). 영어 내부 용어 목록은 운영 데이터를 본 뒤 정한다
- 승인 재개도 server가 대화에 고정한 언어를 따른다([APP-1299](../APP-1299/spec.md#열린-질문)). heymoa-ai는 본문의 언어로 구성을 고르며, 대화 언어의 영속화와 설정 변경 적용 시점은 server가 책임진다
- heymoa-ai를 되돌릴 때는 heymoa-server를 먼저 되돌린 뒤, `language`가 든 미처리 분석 요청이 큐에 남았는지 확인한다. 남은 요청은 옛 heymoa-ai가 거부(실패 callback)하고 server의 재요청으로 언어 없는 새 본문을 받는다. 별도 호환 코드를 두지 않는다

## 성공 기준

- [ ] `language: en`인 채팅 시작과 승인 재개가 영어 지시문·영어 문구를 사용한다. 진행 줄·실패 안내·도구 카드·승인 카드·종류 라벨·모델 입력 라벨까지 확인한다.
- [ ] 필드 없는 요청은 기존 한국어 구성을 사용하고 `tests/e2e/pair/test_chat_lane.py`·`test_live_lane.py`·`test_meeting_analysis_lane.py`의 기존 짝 검사에서 한국어 흐름이 유지된다.
- [ ] `en` 회의의 요약·실시간 명제·안건이 영어로 생성되어 callback·결과 전달 경로를 통과하고 server에 반영된다. `tests/e2e/pair/`의 해당 검사에 영어 경우를 추가해 왕복을 확인한다.
- [ ] 한국어·영어 대화의 요청을 번갈아 보내도 지시문·문구가 다른 대화의 언어로 바뀌지 않는다. 승인 재개도 고정한 언어를 유지하며 요청 처리 중 구성요소를 다시 조립하지 않는다.
- [ ] 한국어·영어 지시문 또는 문구의 키 집합이 다르거나 필수 키·언어 폴더가 빠지면 기동에 실패한다.
- [ ] 영어 DB 이름은 `en:`으로 구분되고 한국어 이름과 기존 버전이 유지된다. 영어 DB 조회 실패 시 영어 yml을 사용한다.
- [ ] 채팅 제목의 질문 언어 동작과 노트 삭제 재연결·프로젝트 분석의 한국어 동작이 유지된다.
