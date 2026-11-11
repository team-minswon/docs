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

---

## Linear 원문 보존 (2026-11-11)

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1298/요청-언어에-맞춘-프롬프트-선택-채팅-회의-분석-실시간-프로젝트-분석)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

계정 언어와 관계없이 AI가 한국어 구성으로 실행되어 영어 사용자도 한국어 답변과 회의 결과물을 받습니다. server가 고정해 전달하는 대화·회의 언어에 따라 AI의 지시문과 화면 문구를 선택합니다.

## 하는 것

- [X] 채팅 시작·승인 재개 본문 최상위와 회의 분석 본문 최상위, 실시간 snapshot의 `language`를 수신하고 생략 시 `ko`를 사용합니다.
- [X] 기동 때 한국어·영어 구성을 미리 만들고 각 요청의 언어로 선택합니다. 대화 언어의 영속화는 <issue id="2dab0236-ba60-4471-8684-7fa9730ea195" label="APP-1299" href="https://linear.app/minswon/issue/APP-1299/ai-요청-언어-전달과-채팅회의-언어-고정" />가 담당합니다.
- [X] 영어 지시문 누락 7개와 진행 줄·실패 안내·도구 카드·승인 카드·종류 라벨·분석 입력/출력 라벨을 보완합니다. 필수 번역 누락 시 기동을 막습니다.
- [X] 영어 DB 프롬프트를 `en:` 이름으로 등록·조회하고, 선택 언어 안에서 지정 버전·활성 버전·YAML 대체를 처리합니다.
- [X] 기존 한국어 원문과 분석 정본 enum, `input_version`을 유지합니다.
- [X] 사용자 추가 요청으로 평가 코드의 Ragas 사용 중단 API를 교체하고, 유료 호출 없이 배선과 warning 제거를 확인합니다.

## 안 하는 것

* 계정 언어 조회·대화/회의 언어 저장·요청 생성은 [APP-1299](<https://linear.app/minswon/issue/APP-1299/ai-%EC%9A%94%EC%B2%AD-%EC%96%B8%EC%96%B4-%EC%A0%84%EB%8B%AC%EA%B3%BC-%EC%B1%84%ED%8C%85%ED%9A%8C%EC%9D%98-%EC%96%B8%EC%96%B4-%EA%B3%A0%EC%A0%95>)의 범위입니다. 채팅은 첫 메시지에서 고정하며 기존 대화는 한국어입니다. 계정 설정 변경은 새 대화부터 적용합니다.
* 채팅 제목의 기존 질문 언어 처리, 노트 삭제 재연결·프로젝트 분석의 한국어 동작은 유지합니다.
* 유료 품질 재측정은 포함하지 않습니다. 실제 배포는 구현 마감 후 사용자의 추가 지시로 진행하며, 결과는 완료 댓글에 기록합니다.

## 완료 기준

- [X] 영어 채팅 시작·승인 재개가 영어 지시문과 안내·카드를 사용하고, 언어 없는 요청이 한국어 경로를 유지합니다.
- [X] 영어 회의 분석·실시간 명제·안건이 실제 server-AI 짝 검사에서 왕복합니다.
- [X] 한국어·영어 대화 요청을 번갈아 보내도 언어가 섞이지 않으며, 실패·취소를 빈 성공으로 감추지 않습니다.
- [X] 영어 DB 이름과 활성 이력이 한국어와 분리되고 영어 DB 실패 시 영어 YAML만 사용합니다.
- [X] Ragas의 구형 import·wrapper 경고가 사라지고 새 metric 결과와 임베딩 provider 허용 목록 전달을 로컬 HTTP 대역으로 확인합니다.

---

* 선행: <issue id="952eb5ab-9e1f-4d87-bd25-26b77cbd45b7" label="APP-1297" href="https://linear.app/minswon/issue/APP-1297/영어-벤치마크-언어별축별-프롬프트-파일-세-축-벤치마크-전체-실행-검증" />, <issue id="2dab0236-ba60-4471-8684-7fa9730ea195" label="APP-1299" href="https://linear.app/minswon/issue/APP-1299/ai-요청-언어-전달과-채팅회의-언어-고정" />
* 후속: 없음
* PRD: docs `projects/PRO-66-웹-국제화/prd.md`
* 설계: docs `projects/PRO-66-웹-국제화/spec/APP-1298/spec.md`
* 검증 근거: heymoa-ai `docs/issues/APP-1298-request-language/review.md`
```

### Linear 댓글 원문

#### 댓글 6065361d-29bc-4f2e-920f-8e1dd31d37ba

```json
{
  "id": "6065361d-29bc-4f2e-920f-8e1dd31d37ba",
  "attachments": [],
  "createdAt": "2026-10-27T10:03:57.493Z",
  "updatedAt": "2026-10-27T11:36:38.874Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
    "name": "minswon"
  },
  "onBehalfOf": null
}
```

```markdown
반영: https://github.com/team-minswon/heymoa-ai/pull/291 → dev `386a84bda511baa5ff75d312fa97e49498328d78`
문서: https://github.com/team-minswon/docs/pull/307 (`23025cfa`) · https://github.com/team-minswon/docs/pull/304 (`a67aa217`)

**된 것**
- 서버가 고정해 전달한 대화·회의 언어로 한국어·영어 구성을 선택합니다. 기존 한국어 요청과 정본 enum·input_version을 유지합니다.
- 최신 dev 전체 5565 passed/1 xfailed, 통합 497 passed, 벤치마크 코드 1906 passed, main 계약 8 passed, 실제 최신 AI/server pair 108 passed를 확인했습니다. warning은 없습니다.
- 하네스 병합 직전 필수 검사도 5565 passed/1 xfailed입니다. squash·dev rebase 전후와 실제 dev의 전체 파일 tree가 동일합니다.
- 정식 PR 최종 교차 리뷰에서 P1·P2는 없습니다. 아티팩트 원본은 Git과 이슈 첨부에 함께 남겼습니다.

- dev ECR 이미지 게시까지 성공했습니다: `heymoa-ai:386a84bda511baa5ff75d312fa97e49498328d78`, digest `sha256:b311874689b973428608ae3b099e73153038e2923befdfc8e77bcfd2e8cbcc5e`. [Image run 40484966553](https://github.com/team-minswon/heymoa-ai/actions/runs/40484966553) 성공과 ECR describe-images로 실제 태그를 대조했습니다.

- 사용자의 추가 지시로 AI → server 순서의 실제 배포를 완료했습니다. [AI Deploy 40493979213](https://github.com/team-minswon/heymoa-ai/actions/runs/40493979213)와 [server Deploy 40496276505](https://github.com/team-minswon/heymoa-server/actions/runs/40496276505) 모두 SUCCESS입니다. ECS `heymoa-ai:75`·`heymoa-server:149` 모두 COMPLETED, 각각 desired 2/running 2/pending 0·신규 두 태스크 HEALTHY를 직접 확인했습니다. 실제 실행 이미지 SHA·digest는 검증한 ECR과 일치합니다. AI 설정 검사·마이그레이션·프롬프트 활성화는 모두 exit 0, 운영 프롬프트 영어 33개 활성화·기존 한국어 33개 유지도 확인했습니다. 서버 두 번째 태스크의 초기 health 실패는 기동 후 정상 회복됐으며 교체 없이 최종 안정화됐습니다. 서버 개별 DDL 실행 성공은 별도로 단정하지 않습니다.

**안 된 것**
- 유료 품질 재측정은 실행하지 않았으며 Ragas API 전환 전후 점수를 직접 비교하지 않습니다. 비차단 P3 개선 후보 8건은 PR 리뷰 기록에 남겼습니다.

**설계와 달라진 것**
- 대화별 언어 고정·한국어 원문 보존·Ragas 추가 범위를 마감 spec에 반영했습니다. 노트 삭제 재연결과 프로젝트 분석은 한국어를 유지합니다.
```

#### 댓글 c0bbd748-66f4-43c1-8944-d98c262b497b

```json
{
  "id": "c0bbd748-66f4-43c1-8944-d98c262b497b",
  "attachments": [],
  "createdAt": "2026-10-27T08:47:51.557Z",
  "updatedAt": "2026-10-27T08:47:51.525Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
    "name": "minswon"
  },
  "onBehalfOf": null
}
```

```markdown
사용자 결정으로 채팅 언어 적용 단위를 대화 세션으로 변경했습니다.

- 서버가 첫 메시지에서 대화 언어를 고정하고 기존 대화는 한국어를 유지합니다. 설정 변경은 새 대화부터 적용하며 승인 재개도 저장한 언어를 보냅니다.
- AI는 전달된 최상위 `language`로 구성을 선택하며 대화 언어를 별도로 저장하지 않습니다. 회의·snapshot 언어 계약은 그대로입니다.
- spec과 AI 계약 설명: docs `docs/app-1298/request-language` @ `f1190a42`입니다. 구현 plan도 같은 결정으로 맞췄습니다.
- 운영 배포는 하지 않습니다. AI → server 선배포 순서를 유지합니다.
```

#### 댓글 cf27f47f-88c7-437c-b420-ef0109de4bfb

```json
{
  "id": "cf27f47f-88c7-437c-b420-ef0109de4bfb",
  "attachments": [],
  "createdAt": "2026-10-26T13:19:35.097Z",
  "updatedAt": "2026-10-26T13:19:35.060Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
착수했습니다. 브랜치 `feat/app-1298/request-language`(← `pro-66/웹-국제화`), plan은 `docs/issues/APP-1298-request-language/plan.md`(`a214ed1ad`)이고 spec은 `38f6e98e`입니다.

- 기존 한국어 호출자와 테스트는 바꾸지 않습니다. 한국어 문구는 지금 자리에 그대로 두고 영어만 `en.yml`에 더합니다. 새 인자와 필드는 모두 한국어 기본값을 갖습니다. 한국어 테스트를 고쳐야 하는 일이 생기면 거기서 멈춥니다
- 분석 출력 라벨은 한국어 값을 정본으로 둡니다. 영어 응답은 해석하는 자리에서 한국어 값으로 되돌립니다
- 영어 턴의 실패 안내는 실패 코드별 영어 문구로 냅니다. 세션 고정 안내 셋은 각자 따로 문구를 둡니다
- 순서는 9단계입니다. 요청 언어 수신을 먼저 해서 heymoa-ai를 server보다 먼저 배포할 수 있게 합니다. 회의와 실시간의 짝 검사 영어 경우는 APP-1299 server 이미지가 나온 뒤에 합니다
```

#### 댓글 aa510782-60ca-4b25-bdea-06c4dd2e6d0a

```json
{
  "id": "aa510782-60ca-4b25-bdea-06c4dd2e6d0a",
  "attachments": [],
  "createdAt": "2026-10-26T12:28:22.937Z",
  "updatedAt": "2026-10-26T12:28:22.898Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
설계를 확정했습니다. spec: docs `docs/app-1298/request-language` @ `d47848ca` (`projects/PRO-66-웹-국제화/spec/APP-1298/spec.md`)

- 채팅 시작·승인 재개, 회의 분석 본문, 실시간 snapshot에 선택 필드 `language`를 받습니다. 값이 없으면 `ko`로 처리합니다. 채팅은 `Accept-Language` 헤더가 아니라 본문 필드로 받습니다
- 기동 때 ko·en 구성을 모두 조립하고, 요청마다 언어로 고릅니다
- 운영 프롬프트 DB는 한국어 이름을 그대로 두고, 영어는 `en:` 접두 이름으로 등록합니다. 마이그레이션은 없습니다
- 영어에 빠진 키 7개(`analysis.yml` 5개, `live/relate_inline`, `live/agenda_close`)는 번역해서 넣습니다. 키 집합이 다르면 기동이 실패합니다
- 사용자에게 보이는 한국어 문구(진행 줄·실패 문구·도구 카드·종류 라벨)와 모델 입력 라벨도 언어별로 옮깁니다
- 배포는 계약 → heymoa-ai → heymoa-server 순서이고, 되돌릴 때는 server부터 되돌립니다

일부러 하지 않은 것: 채팅 제목(이미 질문 언어를 따릅니다), 노트 삭제 재연결·프로젝트 분석(한국어 유지)입니다.
```

#### 댓글 f490d988-9770-4043-9e91-3d7bd1a67634

```json
{
  "id": "f490d988-9770-4043-9e91-3d7bd1a67634",
  "attachments": [],
  "createdAt": "2026-10-26T02:14:47.966Z",
  "updatedAt": "2026-10-26T02:14:47.904Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
영어 벤치마크(APP-1301·APP-1302)에서 코드에 박힌 한국어 라벨이 영어 모델 입력에 섞이는 자리를 둘 찾았습니다. 이 이슈에서 언어를 고를 때 함께 다뤄 주세요.

| 자리 | 섞이는 것 | 드러난 증상 |
|---|---|---|
| `chat_references.py`의 `_KINDS` | 「프로젝트」 등 종류 라벨 | 영어 답에 「프로젝트 Deployment Automation」이 나옴 |
| `meeting_links.py` 렌더(`meeting/agenda-chain` 입력) | `[후보 안건]`·`[이번 안건]`·`회의 N차 · N번째 안건`·`후보:`, 등급 enum(`바로 앞 단계` 등) | 이번 지표에는 안 들었지만 영어를 켜기 전에 정해야 합니다 |
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1298",
  "uuid": "c1829a0d-5d77-4a3b-8788-da917537cf4f",
  "title": "요청 언어에 맞춘 프롬프트 선택 — 채팅 · 회의 분석 · 실시간 · 프로젝트 분석",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1298/요청-언어에-맞춘-프롬프트-선택-채팅-회의-분석-실시간-프로젝트-분석",
  "gitBranchName": "feature/app-1298-요청-언어에-맞춘-프롬프트-선택-채팅",
  "createdAt": "2026-10-21T15:12:04.055Z",
  "updatedAt": "2026-11-04T09:31:25.349Z",
  "archivedAt": null,
  "completedAt": "2026-10-27T09:49:31.001Z",
  "startedAt": "2026-10-26T12:48:36.258Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-ai",
    "Feature"
  ],
  "attachments": [
    {
      "id": "373c140f-6fae-4743-a319-197fc5cb5378",
      "title": "구현 PR · dev 반영",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/291"
    },
    {
      "id": "c919c694-bda1-4d3d-83dd-943a6218025d",
      "title": "구현 아티팩트 원본",
      "subtitle": "",
      "url": "https://github.com/team-minswon/heymoa-ai/blob/386a84bda511baa5ff75d312fa97e49498328d78/docs/issues/APP-1298-request-language/artifact.html"
    },
    {
      "id": "b10cecf8-51d9-485b-90b2-38b4764c2b99",
      "title": "한국어·영어 AI 실행 구성 아티팩트",
      "subtitle": "요청 언어 소유권·호환성·배포 순서 (자기완결 HTML)",
      "url": "https://uploads.linear.app/55cc7f65-2255-4795-9c50-a83811630c40/831af2cc-450c-408e-ae65-aa08325e079f/f3fa4551-7528-4f7b-a368-ecb250c8c4ba?signature=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJwYXRoIjoiLzU1Y2M3ZjY1LTIyNTUtNDc5NS05YzUwLWE4MzgxMTYzMGM0MC84MzFhZjJjYy00NTBjLTQwOGUtYWU2NS1hYTA4MzI1ZTA3OWYvZjNmYTQ1NTEtNzUyOC00ZjdiLWEzNjgtZWNiMjUwYzhjNGJhIiwiaWF0IjoxNzk0MzgzNTExLCJleHAiOjE3OTQzODM4MTF9.Fe3QHwNUwsk2jpPnz_koEpTjW3tWUD-rlrycfn-zMmg"
    },
    {
      "id": "565cf542-8640-40c4-b087-c3268e436e33",
      "title": "[PRO-66] AI·server 언어 선택 명세·계약 반영 (APP-1297·1298·1299)",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/307"
    },
    {
      "id": "357202c9-3806-43bc-8145-93ff82b8372f",
      "title": "[APP-1298] 언어별 AI 계약 안내 추가",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/304"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-21T15:12:04.055Z",
      "endedAt": "2026-10-26T12:28:24.696Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-26T12:28:24.696Z",
      "endedAt": "2026-10-26T12:48:36.317Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-26T12:48:36.317Z",
      "endedAt": "2026-10-27T09:49:31.021Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-27T09:49:31.021Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "project": "[PRO-66] 웹 국제화(한국어·영어)",
  "projectId": "94d17c06-84c4-46a3-bd66-4574ae54d52a",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "06b3aa48-7203-4d2b-8bcc-a165d490a987",
  "relations": {
    "blocks": [],
    "blockedBy": [
      {
        "id": "APP-1299",
        "title": "AI 요청 언어 전달과 채팅·회의 언어 고정"
      },
      {
        "id": "APP-1297",
        "title": "영어 벤치마크 — 언어별·축별 프롬프트 파일 · 세 축 벤치마크 · 전체 실행 검증"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-1283",
        "title": "사용자 언어 설정과 데스크톱 인증 완료 화면 현지화"
      },
      {
        "id": "APP-1285",
        "title": "제품 면 언어 결정과 계정 언어 연동"
      },
      {
        "id": "APP-1471",
        "title": "관계 사건 라벨·사유의 회의 언어 반영"
      },
      {
        "id": "APP-1301",
        "title": "최종 요약 영어 벤치마크 — 일치 단위 입력 · 번역 셋 · 요약 지시문"
      },
      {
        "id": "APP-1302",
        "title": "채팅 영어 벤치마크 — 영어 케이스 셋 · 번역 셋 · 에이전트 지시문"
      },
      {
        "id": "APP-1300",
        "title": "실시간 영어 벤치마크 — 내용 단위 정답 · 번역 셋 · 추출·정밀 판정 지시문"
      }
    ],
    "duplicateOf": null
  }
}
```
