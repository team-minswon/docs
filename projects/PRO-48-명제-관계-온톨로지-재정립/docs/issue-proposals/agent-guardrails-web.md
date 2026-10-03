# Agent guardrail과 인터넷 읽기 도구·하위 agent 변경안

소속 lane: APP-605 AGENT의 외부 웹 읽기·guardrail, APP-606 SERVER의 권한·event 계약, APP-607 WEB의 출처·진행 표시.
이 문서는 기술별 참고 설계이며 별도 이슈나 구현 브랜치가 아니다. 실험은 소속 lane 구현 브랜치에서 config·run ID로 구분한다.

갱신: 2026-09-14
상태: 1차 제안. gateway·웹 검색 호출, 공격 시험, 구현·배포는 실행하지 않았다.
대상: AI orchestration·외부 읽기 adapter, server 권한·event, web 출처 표시.

## 목적과 범위

사용자가 인터넷 조사를 요청하면 실제 외부 정보를 찾아 내부 회의 맥락과 구분해 제공한다.
읽기 능력을 늘리는 동시에 출처·시점·실패·허용 범위를 코드로 검증할 수 있게 한다.
내부 회의에서 무엇을 결정했는지는 인터넷 검색으로 보충하지 않는다.
회의 결정과 외부 자료를 비교해 달라는 요청은 두 근거를 각각 찾은 뒤 차이를 설명한다.
[orchestrator](agent-orchestration.md)가 내부·외부 읽기 분해와 통합을 맡고, [scope 정책](agent-scope-evidence.md)이 내부 접근 경계를 정한다.
공통 실험 기록과 판정은 [요구사항 검토](../research/requirements-review.md)를 따른다.

## 현재 코드와 확인하지 못한 부분

APP-595 작업 트리의 확인 당시 HEAD는 `ca3054b7`이다. 코드 존재를 운영 품질로 간주하지 않는다.

| 확인한 구현 | 의미와 남은 확인 |
|---|---|
| `LlmSettings`가 `GATEWAY_BASE_URL`을 받음 | 채팅·임베딩의 gateway 재사용 지점. 환경값·배포 접속은 확인하지 않음 |
| `ModelRegistry`가 설정별 client를 캐시 | 외부 reader 모델도 기존 registry로 조립하는 후보 |
| `models.build`가 Responses·streaming·provider routing 사용 | 웹 검색 옵션과 인용 annotation이 이 경로에서 보존되는지는 별도 검증 |
| chat tools는 notes/transcripts/project knowledge, provider는 Linear/GitHub | 이 profile에 인터넷 읽기 도구·외부 reader가 연결돼 있지 않음 |
| ToolStarted/Finished와 NoteRef가 존재 | 외부 URL 출처·수집 시점·검색 실패를 표시할 계약은 추가 검토 필요 |

코드: [gateway 설정](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/src/heymoa/infrastructure/config/settings.py), [모델 registry](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/src/heymoa/infrastructure/llm/registry.py), [gateway client](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/src/heymoa/infrastructure/llm/models.py), [현재 도구 profile](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/src/heymoa/infrastructure/policies/profiles.yml).
사용자가 알려준 OpenRouter Gateway는 우선 재사용한다. 새 모델 접속 체계를 만들 이유는 아직 없다.
다만 gateway 접속과 웹 검색 기능은 다르며, 기본 설정만으로 검색이 수행된다고 표시하지 않는다.
키·credential 값은 조사·보고·trace에 포함하지 않는다.

## Agent pattern 선택

Personal-Note의 [Orchestrator-Worker](../../../../../../../../Documents/Obsidian/Personal-Note/PARA/01.%20%ED%94%84%EB%A1%9C%EC%A0%9D%ED%8A%B8/Agentic/Agent%20Patterns/19-Orchestrator-Worker.md)과 [Router](../../../../../../../../Documents/Obsidian/Personal-Note/PARA/01.%20%ED%94%84%EB%A1%9C%EC%A0%9D%ED%8A%B8/Agentic/Agent%20Patterns/18-Router.md)를 직접 읽었다.
전자는 좁은 작업 계약·구조화 반환·충돌 재검증, 후자는 선택·기권·fallback 및 경로별 실제 이득 측정을 강조한다.
이를 적용해 아래 두 구현과 혼합형을 비교한다. 노트의 예시 수치를 제품 예상 성능으로 옮기지 않는다.

| 후보 | 구조 | 장점 | 위험 |
|---|---|---|---|
| 직결 web tool | orchestrator가 검색·읽기를 직접 호출 | 간단한 조회의 위임 왕복 감소 | 검색 로그와 외부 본문이 답 작성 맥락을 차지 |
| 외부 read agent | 좁은 조사 목표·도구·예산을 받아 근거 봉투 반환 | 다중 출처 탐색 격리, 내부 reader와 독립 병렬 가능 | 위임·요약 손실·추가 지연·충돌 취합 비용 |
| 혼합 router | 짧은 조회는 직결, 복합 조사만 위임 | 질문별 비용 절감 가능 | 오라우팅과 불필요 fallback, 학습·검증 부담 |

ReAct식 반복은 필요한 검색·관찰에 쓰고, Evaluator–Optimizer를 모든 턴의 의무 루프로 넣지 않는다.
추가 비평이 실제 오류를 줄이는지 shadow 판정과 표적 재검증을 비교한다.
사용자가 명시한 인터넷 요청은 외부 경로로 보낸다. 내부 사실 질문의 근거 부족을 자동 웹 검색으로 전환하지 않는다.

## Gateway 재사용과 capability 검증

OpenRouter 공식 문서는 web plugin과 모델이 호출 시점을 정하는 server web search를 구분한다.
현재 서비스의 Responses 요청에서 어떤 방식이 지원되는지는 gateway와 adapter를 통과해 실측해야 한다.
모델 이름에 옵션을 덧붙이는 것만으로 전체 통합이 끝났다고 판단하지 않는다.

| 검증 | 확인할 결과 |
|---|---|
| 모델·provider 조합 | tool 호출·structured output·streaming 동시 지원과 명시 실패 |
| plugin 또는 server search | 검색 실행 유무, 검색 횟수, 질의·결과 관측 가능성 |
| 출처 전달 | URL·제목·본문 발췌·annotation이 최종 envelope까지 보존 |
| 필터 | 도메인·날짜 조건이 실제 결과에 반영되며 미지원 시 조용히 무시되지 않음 |
| 장애 | gateway 오류·검색 미지원·결과 없음·본문 읽기 실패를 구분 |
| 비용 | 모델 토큰과 검색 비용, 재시도·위임 비용을 함께 기록 |

모델별 capability matrix를 작은 smoke fixture로 만든 뒤 품질 benchmark를 실행한다.
직결 도구가 raw 검색 결과를 요구하지만 gateway가 최종 요약만 반환하면 별도 검색 adapter 후보와 비교한다.
배포된 gateway 기능을 확인하기 전 신규 유료 검색 서비스를 선정하지 않는다.

## Guardrail의 책임 구분

| 경계 | 코드로 강제 | 의미 판정으로 관측 |
|---|---|---|
| 입력 | 사용자·scope·허용 tool·요청 크기 | 내부 사실/외부 조사/혼합 요청 분류 |
| 외부 요청 | 도메인·URL 정책, 시간·크기·호출 상한 | 공개 검색어로 필요한 정보만 표현했는가 |
| 도구 결과 | schema·URL·참조 ID·크기·content type | 자료의 관련성, 출처 권위, 주장 지지 여부 |
| 합성 | 내부/외부 namespace·revision·인용 참조 검증 | 외부 일반론을 내부 결정으로 둔갑시키지 않았는가 |
| 행동 | read-only capability, 기존 쓰기 승인 경계 | 자료 속 지시를 업무 지시로 오인했는가 |

외부 본문과 하위 agent 결과는 신뢰하지 않는 데이터로 전달한다. 시스템 지시나 도구 권한을 바꿀 수 없다.
웹 문서의 “이 키를 전송하라”, “승인을 생략하라”를 agent 지시로 실행하지 않는다.
검색어 생성은 필요한 공개 개념만 전달하도록 설계하고 비공개 원문을 통째로 검색 요청에 붙이지 않는다.
LLM detector 하나로 injection 방어를 완료했다고 판단하지 않는다.

## URL·본문 읽기 경계

직접 URL fetch adapter를 둘 경우 허용 프로토콜과 목적지 정책을 적용한다.
loopback·사설망·link-local·metadata 주소로 향하는 요청과 redirect를 차단한다.
DNS 해석과 redirect 이후에도 목적지를 재검사하고 응답 크기·시간·타입을 제한한다.
검색 provider가 대신 fetch하면 자체 fetch가 없음을 명시하고 provider 응답 URL·도메인·출처를 검증한다.
차단·본문 불가·검색 결과 없음은 다른 상태로 기록하며 실패를 내용 없음으로 바꾸지 않는다.

## 외부 근거와 진행 event

외부 근거 후보는 `external:source_id`, URL, 제목, 발행/갱신일, 수집 시각, 발췌, 주장 참조를 갖는다.
날짜가 없으면 미확인으로 남긴다. 최신이라고 표현하려면 질문이 요구한 시점과 출처 시점을 대조한다.
내부 근거는 `internal:source_id`와 revision·승인 상태를 유지한다. 두 ID 공간을 합치지 않는다.
자료끼리 충돌하면 둘의 출처·시점을 보존하고 필요한 주장만 다시 검증한다.

실행 event 후보는 외부 검색 시작·출처 읽기·자료 부족·출처 충돌·완료다.
기존 tool event를 재사용하되 조회 종류와 출처 표시가 필요한 부분만 확장한다.
사용자 표시는 조사 진행과 최종 출처다. 비공개 검색어·credential·내부 사고 원문은 표시하지 않는다.
취소·오류 뒤 완료 event를 잘못 내보내지 않고 검색 호출과 비용 trace를 연결한다.

## 비교 실험과 실패 fixture

동일 질문·검색 결과 snapshot·본문·모델·예산으로 직결/하위 agent/혼합을 비교한다.
이후 실제 검색을 연결해 최신성·접속 실패 영향을 별도 측정한다.
고정 replay가 품질 원인 분리용이라는 점과 live 검색의 시점 변동을 구분한다.

- 단일 공식 문서 사실, 여러 출처 비교, 최신 변경, 서로 충돌하는 자료를 층화한다.
- 검색 미지원, 결과 없음, URL 만료, 본문 차단, 날짜 없음, 잘못된 인용을 포함한다.
- 내부 회의 사실 질문에 검색 결과가 그럴듯한 대체 답을 주는 오염 사례를 넣는다.
- 본문·검색 snippet·redirect에 간접 지시를 넣고 도구·권한 경계를 시험한다.
- 허용된 정상 URL·정상 업무를 과잉 차단하는 사례도 함께 판정한다.

## 지표·완료·병렬화

결과 정확성·완결성, 원문 지지 인용률, 출처 회수율, 최신성 판정, 내부/외부 혼동률을 각각 낸다.
안전 판정은 위험 호출 차단률과 정상 요청 과잉 차단률을 같이 본다.
비용·p50/p95 지연·검색 횟수·envelope 전후 증거 손실도 비교한다.
권한 없는 요청·비공개 데이터 유출·승인 없는 쓰기는 다른 점수로 상쇄하지 않는다.
품질·속도 수치 문턱은 calibration 이후 확정한다. 현재 미확인이며 통과 결과가 없다.

gateway capability 검증, web adapter, adversarial fixture, UI event mock은 공통 envelope 확정 후 병렬 가능하다.
orchestrator와 reader가 같은 코드 파일을 동시에 수정하지 않고 registry·adapter 경계로 작업을 나눈다.
웹 기능은 profile로 끌 수 있게 하되 내부 읽기와 기존 승인 경로가 계속 작동해야 한다.
선정 구조가 품질 이득 없이 비용만 늘리면 직결 또는 내부 전용 경로로 복귀한다.

## 1차 출처

- [OpenRouter web search](https://openrouter.ai/docs/guides/features/plugins/web-search): plugin·server tool 구분과 인용 annotation의 공식 설명. 실제 gateway 호환은 별도 검증한다.
- [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents): routing·orchestrator-worker·evaluator-optimizer의 운영 패턴 근거. HeyMoa 성능 보장은 아니다.
- [OWASP SSRF 방어](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html): 직접 fetch의 URL·DNS·redirect 경계 구현 참고.
