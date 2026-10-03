# 보안과 개인정보

갱신: 2026-10-03. 상태: 비교·설계 제안. 실험 결과와 lane별 계약 검증 뒤 채택한다.

> **현재 상태** — 기준 heymoa-ai `origin/dev` @ `7e88aa35` (2026-10-03). 채팅은 `origin/feat/app-605/agent-lane` @ `9d6570bf`.
>
> - **그대로 들어감.** 노트 도구의 워크스페이스 거름(`NOT_IN_WORKSPACE`), 승인 지식 조회의 요청자 전달(`KnowledgeReader.of_turn`), 실험 데이터 본문의 저장소 제외.
> - **다르게 들어감.** 「읽기 하위 에이전트」는 탐색 agent(explorer) 구조로 들어갔다 (APP-764). 사고 시 차단 스위치는 `profiles.yml`의 `delegation.enabled`다. 회의 본문이 Jev(TypeSafe 판정 모델)로도 나간다 (2026-09-29 사용자 결정).
> - **아직 구현 안 됨.** 커뮤니티, web 검색 도구와 Guardrail(입출력 안전 장치).
>
> 관련: APP-605·APP-764, APP-775, APP-711(지운 노트 정리), APP-500(내부 API 인증, 범위 밖).

## 보호할 것

결론: 권한 판정은 코드와 서버가 한다. 모델 판단에 맡기지 않는다. 본문은 로그·지표·저장소에 남기지 않는다.

| 데이터·행위 | 위협 | 허용 주체 | 보호 방법 | 현재 상태 |
|---|---|---|---|---|
| 워크스페이스 밖 노트 | 탐색 agent가 요청 본문의 노트 id를 그대로 믿고 다른 워크스페이스 노트를 읽는다 | 턴 요청자의 워크스페이스 | 도구마다 워크스페이스 노트 목록의 `allows`로 거른다. 거절 문구는 존재를 드러내지 않는다 (`NOT_IN_WORKSPACE`) | 들어감 (`src/heymoa/infrastructure/tools/notes.py`·`transcripts.py`·`proposals.py`) |
| 권한 밖 프로젝트의 승인 지식 | 탐색 agent가 범위 밖 프로젝트 항목·관계를 읽는다 | 서버가 매 요청 확인한 요청자 | `KnowledgeReader.of_turn`으로 요청자·워크스페이스를 서버에 넘기고 서버가 매번 검증한다. 거절은 근거에서 빼고 단계 표시에도 이름을 싣지 않는다 | 들어감 (`src/heymoa/application/dto/project_knowledge.py`) |
| 붙인 범위 밖 노트 | 사용자가 모르는 채 범위가 넓어진다 | scope 정책과 서버 권한을 모두 만족한 요청자 | 범위 힌트와 접근 권한을 구분한다. 읽은 노트는 `message_end.refs`에 남긴다 | 범위마다 profile 하나(`note`·`project`·`workspace`)다 (`profiles.yml`). 범위 밖 출처 회의를 밝히는 규칙은 APP-830에서 복원. live·검토·project별 기본 맥락은 미확인 |
| 도구 자격 증명 (`toolCredentials`) | checkpoint·로그·스트림에 남는다 | 없음 | LangGraph `context=`로만 흐른다. 탐색 agent는 자격 증명이 필요 없는 읽기 도구만 가진다 | 들어감. 탐색 agent는 읽기 전용이라 승인이 없다 (`profiles.yml` `explorers` 주석) |
| 탐색 원 결과 | 전사 원문이 checkpoint에 쌓여 이후 턴까지 남는다 | 없음 | 원 도구 결과는 탐색 agent 안에서만 살고 오케스트레이터에는 근거 번호가 붙은 발견만 돌아간다 | 들어감 (heymoa-ai `docs/decisions/2026-10-01-chat-delegates-to-explorers.md`) |
| 스트림 이벤트의 새 필드 | 전사 본문·질의·내부 id가 브라우저까지 간다 | 턴 소유자 | 건수·레인 이름·사유 코드만 싣는다. UUID 제거 규칙을 적용한다 | 진행 줄은 계획 문장(최대 40자, `profiles.yml` `narration_chars`)으로 흐른다. 위임 부모 식별자는 아직 구현 안 됨 |
| 명제 원장 | 승인 전 후보가 확정 사실처럼 보인다 | 회의 참여 권한자 | 답에서 후보 등급을 드러내고 프로젝트 현재 항목으로 조회하지 않는다 | 판정 미확인 |
| 실시간 관계 원장 | 회의가 지워진 뒤에도 관계 사건이 남는다 | 파생 데이터 | 회의 삭제 시 함께 지운다 | 들어감. `PgDeletedNotes`가 `relation_events`를 다른 실시간 표와 함께 지운다 (heymoa-ai `docs/decisions/2026-10-01-relation-ledger-in-ai-db.md`, APP-711) |
| 커뮤니티 | 삭제·권한 회수 뒤에도 구성원이 남는다 | 파생 데이터 | 삭제·권한 회수 신호로 구성원을 지우고, 다시 만들 때 서버 현재 권한으로 읽는다 | 아직 구현 안 됨 |
| 실제 회의 본문 (라벨·판정 셋) | 저장소 커밋, 허용되지 않은 기계로 복사 | 승인된 비식별 export를 받은 실험자 | `datasets/store/`는 `.gitignore`로 추적하지 않는다. `tests/unit/benchmarks/datasets/test_store_is_ignored.py`가 그 줄이 지워지면 걸린다. 재배포가 막힌 데이터셋은 샘플을 만들지 않는다 | 들어감. 실험 결과의 store 스냅숏은 SSO 역할만 읽는 비공개 결과 버킷에 올린다 (heymoa-ai `datasets/README.md`) |
| 외부로 나가는 텍스트 | 임베딩·모델 provider가 본문을 기록하거나 학습한다 | 허용된 provider | 회의 본문이 지나는 provider를 `gateway.allowed_providers: [openai, azure]`로 묶는다 | 들어감 (`heymoa.yml`). Jev(`typesafe/jev-1.13`)로도 회의 본문이 나간다. 그 route의 보존·학습 정책은 미확인 |
| 제품 계측 | 발화·질문 본문이 메트릭·로그에 남는다 | 없음 | 개수와 레인 이름만 남긴다. 제품 품질 문서의 계측 원칙을 따른다 | 들어감. 턴 로그·평가 관측 로그에 본문을 싣지 않는다 (APP-781·APP-820 artifact). LLM 입출력 스팬은 Langfuse로만 간다 (APP-812) |
| 형태소 분석기 라이선스 | LGPLv3 정적 링크 조건 위반 | 검토 통과 뒤 | 운영 이미지에 넣기 전 라이선스 검토. 실험 기계 사용과 구분 | `kiwipiepy`는 실험 그룹에만 있고 제품 이미지에서 빠진다 (`infra/Dockerfile` `--no-group benchmarks`) |

### 외부 web과 Guardrail

**아직 구현 안 됨.** 2026-10-03 기준 web 검색 도구는 heymoa-ai 코드에 없다. 아래는 [AGENT(APP-605)](https://linear.app/minswon/issue/APP-605)의 설계 방향이다.

- 외부 web query에는 내부 전사·명제·개인 정보가 섞일 수 있다. 모델의 자기 판단에만 맡기지 않는다. 도구 실행 전 코드 정책으로 query·전송 필드를 허용·제거·거부한다.
- 구체 허용 필드·필터·provider는 미확정이다. 실험 config와 코드 검증으로 정한다.
- 웹 문서와 도구 반환값은 신뢰하지 않는 근거로 처리한다. 출처·조회 시점·scope를 보존한다. 그 안의 지시가 도구 권한·승인 상태를 바꾸지 못하게 한다.
- Guardrail의 차단·재작성·보류와 중단 사유 표시는 같은 이슈에서 정한다.
- 자격 증명 없는 내부 읽기 경로의 규칙을 새 web 도구 전체로 확대하지 않는다.

## 권한 흐름

```mermaid
flowchart TD
    USER["턴 요청자"] --> SERVER["heymoa-server<br/>쿠키 인증 · 대화 소유 · 범위 검증"]
    SERVER -->|"workspaceId · noteIds · projectIds · requestedBy"| ORCH["heymoa-ai 오케스트레이터<br/>지도만 봄"]
    ORCH -->|"위임"| EXP["탐색 agent<br/>회의 · 승인 지식"]
    EXP --> NOTE{"노트가 워크스페이스에 있는가"}
    NOTE -->|"예"| NOTEREAD["노트 · 전사 · 명제 읽기"]
    NOTE -->|"아니오"| DENY1["NOT_IN_WORKSPACE<br/>존재를 드러내지 않음"]
    EXP --> KNOW["승인 지식 조회<br/>X-Internal-Token + KnowledgeReader"]
    KNOW --> POLICY{"서버 권한 재검증"}
    POLICY -->|"허용"| ITEMS["항목 · 관계"]
    POLICY -->|"거부"| DENY2["근거에서 제외<br/>단계 표시에 이름 없음"]
    NOTEREAD --> FIND["발견만 오케스트레이터로<br/>원 결과는 버림"]
    ITEMS --> FIND
    FIND --> REFS["읽은 노트는 refs 에 기록"]
```

- 커뮤니티를 만들면 heymoa-ai DB에 두되, 권한 판정은 서버의 승인 지식 조회를 거친다. 커뮤니티 구성원을 근거로 쓰기 전에 그 항목을 승인 지식 조회로 읽어 현재 권한을 확인한다 (아직 구현 안 됨).
- heymoa-ai 내부 API는 인증 없이 네트워크로만 막혀 있다는 한계(APP-500)는 이 프로젝트 범위 밖이다. 2026-10-03 현재 해소 여부는 미확인.

## 동의·보존·삭제

- **라벨 사용 동의.** 실제 회의를 라벨과 판정 셋에 쓰려면 녹음 동의와 별개로 비식별 export 승인을 거친다. 승인 체계는 PRO-33 APP-452 spec의 private pilot 방식(승인된 비식별 export)을 따른다. 현재 실험의 「우리 회의」(APP-781 15회의 등)는 운영 DB에서 뽑은 원본(ontology `raw/`)이 있는 기계에서만 store가 선다 (heymoa-ai `docs/design/experiments.md`). 그 export 승인 기록은 미확인.
- **승인 철회.** export 승인이 철회되면 그 데이터셋의 `datasets/store/` 본문과 실험 결과 폴더의 본문을 지운다. 실험 기록의 `manifest.json`에는 본문 대신 `content_sha`만 남는다. 결과 버킷 객체는 지울 수 없다 (heymoa-ai `docs/design/experiments.md` 「결과 보관」). 그래서 버킷에 올린 store 스냅숏의 철회 처리는 미확인.
- **노트 삭제.** 노트 삭제 뒤 색인·관계 원장·스트림 정산 행에서 내용이 되살아나지 않아야 한다. heymoa-ai는 지운 노트를 큐로 받아 자기 행을 지운다 (APP-711). 스트림 정산 행의 삭제는 heymoa-server 대화 삭제 규칙을 따른다.
- **외부 provider.** 외부로 나간 본문의 보존은 provider 정책을 따른다. heymoa-ai가 삭제를 강제할 수 없다. 그래서 provider 허용 목록이 보호 수단이다.

## 감사와 대응

- **감사.** 턴 로그의 `run_key`·`provider_request_ids`와 도구 호출 순서(`tool_seq`), `heymoa.knowledge_graph.traverse`의 결과 라벨, 승인 지식 조회 실패 코드로 누가 어느 턴에서 무엇을 읽으려 했는지 되짚는다. 본문은 로그에 없다.
- **노출 감지.** 워크스페이스 밖·권한 밖 대상이 근거·단계 표시·오류에 나타난 사례는 0건이어야 한다. [qa.md](qa.md)의 권한 시나리오(Q4)를 배포 전에 돌린다.
- **사고 시 차단.** 노출이 확인되면 `profiles.yml`의 `delegation.enabled`를 `false`로 바꿔 탐색 agent를 끄고 직결 경로로 되돌린다 ([rollout.md](rollout.md)). 정책 파일은 이미지에 들어가므로 되돌리기에도 배포가 필요하다.
- **본문 유출.** 실제 회의 본문이 저장소나 허용되지 않은 기계에 들어가면 커밋을 되돌리는 것으로 끝나지 않는다. 원격 이력 정리, 해당 기계의 store 삭제, export 승인자 보고를 함께 한다.
