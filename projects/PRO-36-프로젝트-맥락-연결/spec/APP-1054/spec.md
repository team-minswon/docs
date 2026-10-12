# 노트 안건 확정과 안건 정본 단일화

> 회의 중에는 확정 일꾼이 주기적으로, 회의 뒤에는 분석의 첫 단계가 노트의 안건 묶음을 확정해 server 의 agendas 행 하나에 쓰고, 웹 띠·검토 화면·최종 출력·회의 간 연결이 모두 그 행을 안건 단위로 읽는다.

- 이슈: [APP-1054](https://linear.app/minswon/issue/APP-1054) — 관련 [APP-925](https://linear.app/minswon/issue/APP-925)(server) · 후속 [APP-827](https://linear.app/minswon/issue/APP-827)(회의 간 연결) · [APP-926](https://linear.app/minswon/issue/APP-926)(web)
- 프로젝트: [PRO-36 회의 간 연결](../../prd.md)
- 영향받는 서비스: heymoa-ai · heymoa-server · heymoa-web
- 계약 변경: `contracts/specs/openapi3-ai.yml` — 회의 분석 callback `SUMMARY.sections` 원소를 안건 확정 결과로 바꾸고(「명제는 정확히 한 섹션」→「최대 한 안건」), 분석 요청 `inputs.agendas` 와 실시간 명제 종류 `AGENDA`·drop 사유 `AGENDA_OUT_OF_WINDOW` 를 뺀다. server 쪽(노트 agendas 하위 리소스, 노트 토픽 메시지 `NOTE_AGENDAS_CHANGED`, 사전 안건 CRUD 삭제)은 `openapi3-server.yml`·asyncapi 생성물로 따라온다. ai 마이그레이션 없음
- 근거 계약·ADR: `contracts/specs/openapi3-server.yml`(server 원본, 빌드 생성물) · `contracts/server-ai.md` §7(큐로 받는 분석 요청) · [APP-827 spec](../APP-827/spec.md)(`docs/app-827/cross-meeting-links @ cf91fd5`, 안건 이어짐이 이 agendaId 를 끝점으로 쓴다)
- 읽은 문서: docs `origin/docs/pro-36/cross-meeting-links @ cb38680` · `origin/main @ 27a0c29` · heymoa-ai `origin/dev @ 4cbed6c0` · heymoa-server `origin/dev @ fd2158d2`

## 문제

- 실시간 안건은 지금 명제 종류 `AGENDA` 로 만들어지고, 명제마다 소속(BELONGS_TO)을 하나씩 붙인다. 같은 회의를 같은 모델로 돌려도 회차마다 결과가 크게 흔들렸다(아래 표).
- 안건이 명제·관계 원장에 얹혀 있어서 안건 이름을 고치려면 분석 run 이 있어야 하고(server `proposal_changes.run_id` NOT NULL), 소속은 승인 때 지식으로 옮겨진다. 회의당 이름이 수십 번 바뀌는 스코프를 원장이 감당하는 모양이다.
- 회의 뒤 요약의 안건(sections)은 회의 중 안건과 따로 만들어져 server 에 별도 본문으로 저장된다. 회의 중 띠·검토 화면·회의 간 연결이 같은 안건을 가리키지 않는다.
- 사람이 회의 전에 적는 사전 안건(`note_agendas`)과 채팅 에이전트의 안건 쓰기 도구가 또 하나의 안건 작성자다.
- ai 계약은 「철회를 뺀 명제는 정확히 한 섹션에」를 요구해, 어느 안건에도 속하지 않는 명제를 둘 자리가 없다.

10-10 실험(`exp/live-agenda @ 13fc9bcb`, 판정 Claude Sonnet 셋·gpt-6-sol 하나의 합의와 B-cubed F1, 판정자끼리 값이 상한). 운영 모델 gpt-6-luna:

| 방식 | 판정자 상한 대비 |
|---|---|
| 명제를 하나씩 붙이기(지금 방식에 가까운 연결 노드) | 같은 회의에서 회차마다 16~93% |
| 회의 뒤 확정(전사·요약 전부, 출발점 없이) | 87~93% |
| 주기 확정, 짧은 12회의 · 두 회차 | 93% · 92% |
| 주기 확정, 긴 운영 7회의 · 두 회차 | 약 80%, 같은 회의 두 회차 차 평균 0.02 |

## 설계

```mermaid
sequenceDiagram
    participant W as web
    participant S as server(agendas 행)
    participant L as ai 확정 일꾼(회의 중)
    participant A as ai 회의 뒤 분석
    W->>S: 회의 전 PUT /v1/notes/{id}/agendas(사람이 적은 안건, planned)
    Note over S: 회의 시작 뒤 web PUT 은 409
    loop 정해진 묶음 수마다
        L->>S: GET /internal/v1/notes/{id}/agendas(출발점)
        L->>L: 확정 한 호출
        L->>S: PUT /internal/v1/notes/{id}/agendas(전체 교체)
        S-->>W: NOTE_AGENDAS_CHANGED → GET /v1/notes/{id}/agendas
    end
    Note over S: 회의 끝 — 이후 ai PUT 은 409
    A->>S: GET agendas(직전 agendaId)
    A->>A: 회의 뒤 확정(전부로 다시) → 기존 안건과 맞대어 agendaId 잇기
    A->>S: callback SUMMARY.sections(안건·소속·문장)
    Note over S: callback 저장 트랜잭션에서 agendas 행 교체(문장까지)
    S-->>W: NOTE_AGENDAS_CHANGED
```

### 정본

- 노트의 안건 정본은 server 의 **agendas 행 하나**다(노트당 한 행 덮어쓰기, 이력 없음). 원소는 안건 id·제목·완료·`planned`·소속 명제 목록과, 회의 뒤에 채워지는 문장(설명·결론·열린 항목, 문장마다 근거 명제)이다. 목록에 없는 명제는 소속이 없다. 검토 요약·웹 조회·`priorNotes`·프로젝트 조회가 모두 이 행만 읽고, callback 원문은 감사·재시도 판단용으로만 남는다. 노트 단위 headline·decisions 는 안건이 아니라 지금처럼 callback 에서 읽는다. 필드와 경로의 원본은 server 생성 계약이다.
- 명제 하나는 최대 한 안건에 속한다. server 검증은 「이 노트의 명제인가」와 「명제 하나는 최대 한 안건」 둘이고, 어기면 요청 전체를 거절한다. PUT 은 400, callback 은 지금 범위 검사와 같이 callback 전체를 거절하고 기존 재시도 경로를 탄다.
- `agendaId` 는 server 가 매긴다. ai 는 이어 쓰는 안건에 기존 `agendaId` 를, 새 안건에 요청 안 임시 참조 `ref` 를 싣는다. ref 만 보내면 새 안건이다. 같은 분석 요청의 누적 callback 에서는 같은 ref 를 같은 agendaId 로 푼다.
- `planned` 는 server 가 매기는 읽기 전용 칸이다. 웹이 회의 전에 적은 안건은 true, ai 가 새로 만든 안건은 false, agendaId 를 이으면 직전 값을 이어받는다. ai 가 실어 보내도 무시한다. PUT 이든 callback sections 든 행을 통째로 교체하므로 `planned` 를 뺀 모든 칸(제목·완료·소속·문장)은 보낸 값이 덮는다.
- 확정 하나에 `asOfSequence` 하나를 싣는다 — PUT 본문 최상위, callback 은 SUMMARY 결과 최상위(sections 와 같은 층). 값은 `asOfSequence`(이 확정이 반영한 마지막 발화 sequence, 회의 뒤 확정은 종료 경계)를 싣는다. 웹은 그보다 뒤에 생긴 명제를 「확정이 아직 못 본 명제」로 보고, 확정이 보고도 소속 없음으로 판정한 명제와 가른다. 계산 흔적이 아니라 결과의 기준점이다.
- 안건을 쪼개거나 합칠 때는 원래 안건과 소속 명제가 가장 많이 겹치는 쪽이 원래 `agendaId` 를 잇고, 나머지는 새 안건(ref)거나 사라진다. 웹은 `agendaId` 를 화면 key 로 쓴다. 배열 순서는 server 가 정하고 ai 가 보낸 순서는 쓰지 않는다. 철회된 명제는 server 가 읽을 때 소속에서 뺀다.
- 완료는 안건의 `completed` 다. 명제를 닫는 것(CLOSED)이 아니고, 다음 확정에서 다시 열릴 수 있다.
- 안건은 스코프다. 웹의 회의 중 띠와 검토 화면, 회의 뒤 최종 출력이 모두 안건 단위로 명제를 묶고, 소속 없는 명제는 따로 묶어 빠지지 않게 보인다.

### 쓰는 쪽

- **작성자는 ai 하나다**(회의 시작 뒤). 실시간 분류기는 안건을 만들지 않는다 — 명제 종류에서 `AGENDA` 를 지우고, 그에 딸린 안건 창 정책(`policies/live.yml` 의 `agenda_window_utterances`)·drop 사유·실시간 관계 판정의 BELONGS_TO 후보와 정의(`policies/relations.yml`)를 지운다. ai 는 relation-events 로 BELONGS_TO 를 보내지 않는다.
- **회의 중 확정 일꾼**: 실시간 관계 일꾼(`infrastructure/container/live_lanes.py`)과 같은 회의 담당 잡기로 노트마다 하나가 돈다. 정해진 묶음 수가 쌓일 때마다 GET 으로 직전 묶음을 받아 출발점으로 넣고 한 호출로 확정한 뒤 PUT 으로 통째로 교체한다. 마지막에 쓴 것이 이긴다. 분류 cycle 밖에서 돌아 분류를 막지 않는다.
- **확정 규칙**(실험 채택값, 정본은 실험 코드 `benchmarks/live_agenda/v2/lean.py`·`settle.py` @ `13fc9bcb` 이고 구현 때 정책으로 옮긴다): 확정 주기, 「명제가 일정 수 미만이면 출발점 없이 전부로 새로 확정」의 문턱(`_FRESH_UNTIL` 에 해당), 출발점이 있을 때 안건마다 싣는 최근 소속 명제 수와 근거 발화 한 줄, 소속 없는 명제 상한, 빈 답 재시도 수(`settle.py` 의 `_TRIES`), 모델과 추론 강도(medium 이하). 합쳐진 안건의 나머지 명제는 대표 명제가 옮겨 간 안건을 따른다(`lean.py` 의 `_follow`). 소속이 0개 또는 1개뿐인 안건을 치우는 개수 규칙은 `planned` 안건에 적용하지 않는다(합치기는 허용).
- **빈 답**: 안건·소속이 빈 답은 실패로 보고 재시도하고, 그래도 실패하면 직전 묶음을 그대로 둔다(PUT 하지 않음). 「안건 없음」은 정상 답이다.
- **회의 뒤 확정**: 회의 뒤 분석의 첫 단계다. GET 으로 직전 agendaId 를 받고, 전사·요약 전부로 출발점 없이 다시 확정한 뒤, 기존 안건과 소속 명제 겹침으로 맞대어(실험 `benchmarks/live_agenda/v2/score.py` 의 `align`) 이어지는 안건에 기존 agendaId 를 싣는다. 그 결과가 callback `SUMMARY.sections` 이고, 요약은 안건마다 문장(설명·결론·열린 항목, 근거 명제 포함)만 채우고 제목은 건드리지 않는다 — 새 안건을 만들지 않는다. **제목은 확정이 정한다**: 회의 중에는 주기 확정이(지금 입력 그대로, 추가 호출 없음), 회의 뒤에는 전사 전체로 다시 확정하는 회의 뒤 확정이 정하고, 요약 단계는 그 제목을 sections 에 그대로 싣는다(사용자 결정). sections 는 지금 칸을 그대로 두고 바꿀 것만 바꾼다: 안건 참조 → `agendaId`|`ref`, members → 소속 명제 목록, `completed`·`asOfSequence` 추가, 순서 번호(ordinal) 제거(순서는 server 가 정한다). 검토 화면이 문장별 근거와 열린 항목을 쓰기 때문이다. 문장의 근거 명제는 그 안건의 소속 명제 안에서만 나온다(지금 ai DTO 규칙과 같고 server 도 검사한다). 회의 중 PUT 에서는 문장 칸이 빈 배열이다. 소속 없는 명제와 소속 0개인 `planned` 안건을 받기 위해 ai 의 요약 DTO(`application/dto/meeting_analysis/summary.py`)에서 「안건 명제가 비면 안 됨」과 「결정 문장은 안건 명제만」을 「이 노트의 명제」 기준으로 푼다. 별도 PUT 은 없다. 지금의 회의 뒤 안건 경계 노드(`infrastructure/agent/analysis/agenda_graph.py` 의 `_segment_node`)를 이 확정으로 바꾼다.
- **지시문**: 회의 중과 회의 뒤가 같은 확정 지시문 하나를 쓴다(실험 `benchmarks/live_agenda/prompts/v2/settle.md`, 윤문판). 회의 중에는 출발점 칸에 직전 묶음을 넣는다.

### 읽는 쪽

- web: `GET /v1/notes/{noteId}/agendas` 하나를 회의 중·뒤 같은 모양으로 읽고, 노트 토픽 메시지 `NOTE_AGENDAS_CHANGED` 를 받으면 다시 읽는다(APP-926).
- APP-827: 앞선 노트의 안건은 server 가 agendas 행으로 `inputs.priorNotes` 에 싣는다. 이번 노트의 안건은 보통 같은 요청 sections 의 agendaId 나 ref 로 가리키고 server 가 저장 트랜잭션에서 ref 를 푼다(새 안건은 저장 전까지 agendaId 가 없다). `GET /internal/v1/notes/{noteId}/agendas` 는 회의 중·회의 뒤 확정의 출발점과, `RELATIONS_RETRY` 처럼 확정을 다시 하지 않는 요청이 이번 노트 agendaId 를 읽을 때 쓴다. 분석 요청 `inputs` 에 이번 노트의 agendas 는 싣지 않는다.

### 안건 검색 색인

- 안건 제목을 ai 의 검색 색인에 넣는다(사용자 결정, APP-827 과 함께). `AGENDA` 가 명제에서 빠져 생긴 채팅·검색 공백을 메우고, APP-827 안건 이어짐이 앞선 안건 전부 대신 임베딩 상위 몇 개만 넣게 한다.
- ai 가 안건을 쓸 때(회의 중 PUT, 회의 뒤 callback sections) 같은 자리에서 `agendaId` 를 키로 제목 임베딩을 색인에 넣고, 제목이 바뀌면(회의 뒤 재요약) 다시 넣는다. 새 안건(ref)은 server 응답이나 저장 뒤 `GET agendas` 로 id 를 받은 뒤 넣는다. 이번 확정에서 사라진 안건은 색인에서 닫는다.
- 자리는 지금 명제 색인(`infrastructure/persistence/search/records/proposal.py` 의 `candidate_index`)이다. 옛 `AGENDA` 명제가 들어가던 자리라 종류 `AGENDA` 로 `agendaId` 를 키로 넣으면 테이블을 바꾸지 않는다(ai 마이그레이션 0 유지). 판을 가르는 칸에는 `asOfSequence` 를 쓴다.
- 임베딩 실패는 안건 쓰기를 막지 않고 다음 쓰기나 색인 tick 으로 미룬다. 서버 계약은 바뀌지 않는다.

### 사전 안건 통합

- 사전 안건을 agendas 로 합친다. 웹은 회의 전에 `PUT /v1/notes/{noteId}/agendas`(소속 명제 없이)로 적고, 회의가 시작되면 웹 PUT 은 409 이고 확정 일꾼이 주인이 된다. 일꾼의 첫 출발점이 곧 사람이 적은 안건이다.
- ai 에서 지우는 것: 채팅 에이전트의 안건 쓰기 도구 셋(`infrastructure/tools/heymoa/writes.py`·`names.py`·`befores.py` 의 가드), 분석 요청의 `inputs.agendas`(`application/dto/meeting_analysis/input.py`·`presentation/schemas/meeting_input.py`)와 그것을 읽던 회의 뒤 경로.
- server 몫(APP-925): `note_agendas` 와 사전 안건 CRUD 삭제, 옛 노트의 사전 안건·`AGENDA` 명제·열린 BELONGS_TO 를 agendas 행으로 옮기는 마이그레이션, 검토 요약의 안건 참조를 agendaId 로 바꾸기, 옛 명제 행 처리. 계약에는 남기지 않는다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 지금처럼 명제를 하나씩 안건에 붙이기 | 같은 회의에서 회차마다 16~93%로 흔들렸다. 기다리는 명제를 다시 보지 않고 측면별로 잘게 쪼갰다 |
| 안건을 `AGENDA` 명제와 BELONGS_TO 로 원장에 두기(run 으로 CREATE·AMEND + relation-events) | 명제 변경은 run 없이 쓸 수 없어 가짜 run 이 생기고, 승인·지각 반영 두 곳에 BELONGS_TO 필터가 필요하며, run 하나에 변경 상한이 있고, 반쯤 쓰인 상태가 생긴다 |
| 확정마다 행 하나를 쌓고 `baseId` 불일치 409·멱등 id 로 경쟁을 막기 | 노트마다 일꾼 하나가 돌아 경쟁이 없다. 이력은 읽는 곳이 없고 계측에 남는다. 사용자가 검증·수정 절차를 줄이기로 했다(10-12) |
| 회의 뒤에도 PUT 으로 최종 확정을 쓰고 callback 이 그것을 가리키기 | 요청이 하나 늘고, 분석 중 늦게 온 실시간 PUT 과의 경쟁 규칙이 따로 필요하다. callback 저장 트랜잭션에서 교체하면 둘 다 사라진다 |
| 회의 중 확정마다 전사로 제목을 다시 쓰기 | 확정마다 호출이 하나 는다 |
| 제목만 다시 쓰는 별도 호출, 또는 바뀐 안건만 전사로 제목 다시 요약 | 호출이 는다. 회의 뒤 확정이 이미 전사 전체를 본다 |
| 회의 뒤 요약이 전사 구간으로 제목까지 다시 쓰기 | 제목의 주인이 확정과 요약 둘이 된다. 요약은 내용만 맡는다(사용자 결정) |
| 회의 끝에 마지막 묶음만 덧붙이기(꼬리 확정) | 회의 뒤 확정(87~93%)과 증분 확정(긴 회의 약 80%)의 차이를 잃는다 |
| 사전 안건(`note_agendas`)을 따로 두고 일꾼이 씨앗으로 읽기 | 작성자·저장소·입력 경로가 둘씩 생긴다. 한 행에서 회의 전에는 사람, 시작 뒤에는 일꾼이 주인이면 충분하다 |
| 소속 없는 명제를 안건 없는 섹션(agenda=null)에 모으기 | 정본이 agendas 행이면 소속 없음은 목록에 없는 것일 뿐이라 가짜 섹션이 필요 없다 |
| 실시간 분류기의 `AGENDA` 출력을 스위치로 끄기 | 쓰는 곳이 없는 코드가 두 벌 남는다. 단일 작성자를 코드 구조로 지킨다 |
| 확정 일꾼 켜고 끄는 스위치 | 되돌리는 조건이 운영 계측으로 판정되므로 배포로 되돌려도 늦지 않다 |
| 옛 노트 일괄 재확정 | 노트 수만큼 호출이 들고 옛 검토본의 묶음이 바뀐다. server 마이그레이션이 옛 데이터를 그대로 옮긴다 |

## 범위 밖

- 회의 간 연결 판정과 `priorNotes`·`agendaLinks`: APP-827
- server 엔드포인트·테이블·마이그레이션·노트 토픽 메시지: APP-925
- 웹 띠·검토 화면의 안건 표시와 화면 말(「안건」/「안건」), 회의 중 띠를 「잠정」으로 보일지: APP-926
- 확정 품질 개선(긴 운영 회의 약 80% 올리기, 사람이 적은 안건을 출발점으로 쓴 효과 재기): 인터페이스를 고정하고 병렬 개발한 뒤 성능 개선으로 따로 한다
- 이탈 알림·흐름 단서·지난 안건 출발점: 10-10 실험 범위 밖
- 실험 원본 기록 보관: 실험 브랜치 `exp/live-agenda` 에 코드만 있다

## 실패와 되돌리기

- **확정 호출 실패·빈 답**: 재시도 뒤에도 실패하면 직전 묶음을 유지하고 띠는 그대로다. 회의 뒤 확정이 실패하면 분석 실패로 기존 재시도 경로를 탄다. 호출마다 입력·출력 토큰, 빈 답 횟수, 지연을 계측한다.
- **되돌리는 조건**: 빈 답 실패가 잦거나 확정 호출 지연이 분류 목표를 해칠 만큼 길면 확정 일꾼을 지우는 배포로 되돌린다. 판정 문턱은 계측이 쌓인 뒤 정한다(열린 질문).
- **늦은 PUT**: 회의가 끝난 노트의 ai PUT 은 server 가 노트 잠금 아래에서 판정해 409 로 거절한다(회의 종료와 동시에 와도 한쪽으로 정해진다). 회의 직전에 시작한 확정 하나를 잃을 뿐이고, 회의 뒤 확정이 덮는다.
- **agendaId 끊김**: 회의 뒤 확정이 이어지는 안건에 기존 agendaId 를 싣지 못하면 새 id 가 매겨져 뒤 노트의 안건 이어짐(APP-827)이 끊긴다. 맞대기를 테스트로 묶는다.
- **배포 순서**: server ① → ai → web → server ②. server ① 은 agendas 리소스를 열고, callback sections 의 옛 모양과 새 모양을 둘 다 받으며(옛 모양으로도 안건 행을 만든다), 옛 데이터(사전 안건·`AGENDA` 명제·열린 BELONGS_TO)를 안건 행이 없는 노트에만 채우고, 검토 요약에 새 필드를 옛 필드와 함께 싣고, 개념 요약 생성을 멈춘다. `AGENDA` 는 ② 까지 지금처럼 받는다. 옛 server 는 모르는 필드를 거절하므로(결과 리더가 unknown 필드 실패) **ai 가 server ① 보다 먼저 나가면 안 된다**. server ② 는 지우기만 한다(옛 필드, ProposalKind 의 `AGENDA` 와 옛 명제 행, 사전 안건 CRUD, 개념 요약 코드) — 옛 웹 검토 화면이 옛 필드를 그대로 부르고, `AGENDA` 를 enum 에서 먼저 빼면 옛 ai 의 실시간 run 본문을 못 읽어 묶음째 잃기 때문이다. ① 과 ai 사이에 진행 중이던 회의는 이관된 행을 새 ai 의 첫 확정이 덮는다.
- **못 되돌리는 지점**: ai 쪽에는 없다(마이그레이션 0). server 의 옛 `AGENDA`·BELONGS_TO·사전 안건 이관은 server 마이그레이션이 데이터를 바꾸는 지점이고, 되돌리는 계획은 server 가 마이그레이션 주석에 둔다. 옛 노트 원장의 BELONGS_TO 가 승인 때 지식으로 옮겨지는 지금 동작은 그대로 둔다(회귀 아님, 10-12 수용).

## 열린 질문

- [ ] 되돌리는 조건의 문턱(빈 답 실패율·확정 지연) — 운영 계측이 쌓인 뒤 정한다
- [ ] 사람이 적은 안건을 첫 출발점으로 넣었을 때 확정 품질 — 실험에서 재지 않았다. 성능 개선 단계에서 잰다

## 성공 기준

- [ ] 짝 검사에서 회의 중 ai PUT 이 agendas 행을 교체하고 `NOTE_AGENDAS_CHANGED` 뒤 `GET /v1/notes/{noteId}/agendas` 가 안건별 명제와 소속 없는 명제를 같은 모양으로 낸다
- [ ] 짝 검사에서 회의 뒤 callback `SUMMARY.sections` 가 agendas 행을 교체하고, 재분석해도 이어지는 안건의 agendaId 가 유지된다
- [ ] 안건을 합치거나 쪼갠 확정에서 겹침이 가장 큰 쪽이 원래 agendaId 를 잇는다(단위 테스트)
- [ ] 회의가 끝난 노트에 ai PUT 을 보내면 409 이고 agendas 행이 바뀌지 않는다(짝 검사)
- [ ] `planned` 안건이 소속 명제 0개인 채로 여러 번의 확정 뒤에도 남아 있다(단위 테스트)
- [ ] 실시간 분류기 출력·스키마에 `AGENDA` 가 없고, relation-events 로 BELONGS_TO 가 나가지 않는다(단위 테스트)
- [ ] 실험 회의 셋 재생에서 회의 중 확정과 회의 뒤 확정의 B-cubed F1 이 실험 채택 구성과 같은 수준으로 나온다(실험 자 `benchmarks/live_agenda/v2/score.py`)
