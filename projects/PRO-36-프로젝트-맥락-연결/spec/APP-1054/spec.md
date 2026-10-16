# 노트 안건 확정과 안건 정본 단일화

> 회의 중에는 확정 일꾼이 주기적으로, 회의 뒤에는 분석의 첫 단계가 노트의 안건 묶음을 확정해 server 의 agendas 행 하나에 쓰고, 웹 띠·검토 화면·최종 출력·회의 간 연결이 모두 그 행을 안건 단위로 읽는다.

- 이슈: [APP-1054](https://linear.app/minswon/issue/APP-1054) — 관련 [APP-925](https://linear.app/minswon/issue/APP-925)(server) · 후속 [APP-827](https://linear.app/minswon/issue/APP-827)(회의 간 연결) · [APP-926](https://linear.app/minswon/issue/APP-926)(web)
- 프로젝트: [PRO-36 회의 간 연결](../../prd.md)
- 영향받는 서비스: heymoa-ai · heymoa-server · heymoa-web
- 계약 변경: `contracts/specs/openapi3-ai.yml` — 회의 분석 callback `SUMMARY.sections` 원소를 안건 확정 결과로 바꾸고(「명제는 정확히 한 섹션」→「최대 한 안건」), 분석 요청 `inputs.agendas` 와 실시간 명제 종류 `AGENDA`·drop 사유 `AGENDA_OUT_OF_WINDOW` 를 뺀다. server 쪽(노트 agendas 하위 리소스, 노트 토픽 메시지 `agendas.changed`, 사전 안건 CRUD 삭제)은 `openapi3-server.yml`·asyncapi 생성물로 따라온다. ai 마이그레이션은 안건 전용 색인 테이블 하나
- 근거 계약·ADR: `contracts/specs/openapi3-server.yml`(server 원본, 빌드 생성물) · `contracts/server-ai.md` §7(큐로 받는 분석 요청) · [APP-827 spec](../APP-827/spec.md)(`docs/app-827/cross-meeting-links @ 9477060`, 안건 이어짐이 이 agendaId 를 끝점으로 쓴다)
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
    loop 정해진 묶음 수마다
        L->>S: GET /internal/v1/notes/{id}/agendas(출발점)
        L->>L: 확정 한 호출
        L->>S: PUT /internal/v1/notes/{id}/agendas(전체 교체)
        S-->>W: agendas.changed → GET /v1/notes/{id}/agendas
    end
    Note over S: 회의 끝 — 이후 ai PUT 은 409
    A->>S: GET agendas(직전 agendaId)
    A->>A: 회의 뒤 확정(회의 중과 같은 호출로 남은 명제만 붙임) → agendaId 잇기
    A->>S: callback SUMMARY.sections(안건·소속·문장)
    Note over S: callback 저장 트랜잭션에서 agendas 행 교체(문장까지)
    S-->>W: agendas.changed
```

### 정본

- 노트의 안건 정본은 server 의 **agendas 행 하나**다(노트당 한 행 덮어쓰기, 이력 없음). 원소는 안건 id·제목·완료·소속 명제 목록과, 회의 뒤에 채워지는 문장(설명·결론·열린 항목, 문장마다 근거 명제)이다. 목록에 없는 명제는 소속이 없다. 검토 요약·웹 조회·`priorNotes`·프로젝트 조회가 모두 이 행만 읽고, callback 원문은 감사·재시도 판단용으로만 남는다. 노트 단위 headline·decisions 는 안건이 아니라 지금처럼 callback 에서 읽는다. 필드와 경로의 원본은 server 생성 계약이다.
- 명제 하나는 최대 한 안건에 속한다. server 검증은 「이 노트의 명제인가」와 「명제 하나는 최대 한 안건」 둘이고, 어기면 요청 전체를 거절한다. PUT 은 400, callback 은 지금 범위 검사와 같이 callback 전체를 거절하고 기존 재시도 경로를 탄다.
- `agendaId` 는 server 가 매긴다. ai 는 이어 쓰는 안건에 기존 `agendaId` 를, 새 안건에 요청 안 임시 참조 `ref` 를 싣는다. ref 만 보내면 새 안건이다. 같은 분석 요청의 누적 callback 에서는 같은 ref 를 같은 agendaId 로 푼다.
- PUT 이든 callback sections 든 행을 통째로 교체하므로 모든 칸(제목·완료·소속·문장)은 보낸 값이 덮는다.
- 확정 하나에 `asOfSequence` 하나를 싣는다 — PUT 본문 최상위, callback 은 SUMMARY 결과 최상위(sections 와 같은 층). 값은 `asOfSequence`(이 확정이 반영한 마지막 발화 sequence, 회의 뒤 확정은 종료 경계, 회의 중 확정으로 물러섰으면 그 확정의 값)를 싣는다. 웹은 그보다 뒤에 생긴 명제를 「확정이 아직 못 본 명제」로 보고, 확정이 보고도 소속 없음으로 판정한 명제와 가른다. 계산 흔적이 아니라 결과의 기준점이다.
- 안건을 쪼개거나 합칠 때는 원래 안건과 소속 명제가 가장 많이 겹치는 쪽이 원래 `agendaId` 를 잇고, 나머지는 새 안건(ref)거나 사라진다. 웹은 `agendaId` 를 화면 key 로 쓴다. 배열 순서는 server 가 정하고 ai 가 보낸 순서는 쓰지 않는다. 철회된 명제는 server 가 읽을 때 소속에서 뺀다.
- 완료는 안건의 `completed` 다. 명제를 닫는 것(CLOSED)이 아니고, 다음 확정에서 다시 열릴 수 있다.
- 안건은 스코프다. 웹의 회의 중 띠와 검토 화면, 회의 뒤 최종 출력이 모두 안건 단위로 명제를 묶고, 소속 없는 명제는 따로 묶어 빠지지 않게 보인다.

### 쓰는 쪽

- **작성자는 ai 하나다**(회의 시작 뒤). 실시간 분류기는 안건을 만들지 않는다 — 명제 종류에서 `AGENDA` 를 지우고, 그에 딸린 안건 창 정책(`policies/live.yml` 의 `agenda_window_utterances`)·drop 사유·실시간 관계 판정의 BELONGS_TO 후보와 정의(`policies/relations.yml`)를 지운다. ai 는 relation-events 로 BELONGS_TO 를 보내지 않는다.
- **회의 중 확정 일꾼**: 실시간 관계 일꾼(`infrastructure/container/live_lanes.py`)과 같은 회의 담당 잡기로 노트마다 하나가 돈다. 정해진 묶음 수가 쌓일 때마다 GET 으로 직전 묶음을 받아 출발점으로 넣고 한 호출로 확정한 뒤 PUT 으로 통째로 교체한다. 마지막에 쓴 것이 이긴다. 분류 cycle 밖에서 돌아 분류를 막지 않는다.
- **확정 규칙**(실험 채택값, 정본은 실험 코드 `benchmarks/live_agenda/v2/lean.py`·`settle.py` @ `13fc9bcb` 이고 구현 때 정책으로 옮긴다): 확정 주기, 「명제가 일정 수 미만이면 출발점 없이 전부로 새로 확정」의 문턱(`_FRESH_UNTIL` 에 해당), 출발점이 있을 때 안건마다 싣는 최근 소속 명제 수와 근거 발화 한 줄, 소속 없는 명제 상한, 빈 답 재시도 수(`settle.py` 의 `_TRIES`), 모델과 추론 강도(medium 이하). 합쳐진 안건의 나머지 명제는 대표 명제가 옮겨 간 안건을 따른다(`lean.py` 의 `_follow`). 소속이 없어진 안건은 지운다.
- **빈 답**: 안건·소속이 빈 답은 실패로 보고 재시도하고, 그래도 실패하면 직전 묶음을 그대로 둔다(PUT 하지 않음). 「안건 없음」은 정상 답이다.
- **회의 뒤 확정**: 회의 뒤 분석의 첫 단계다. 회의 뒤 분석은 실시간 lane 이 final 뒤 남은 전사까지 명제로 처리한 뒤 시작하므로, GET 으로 직전 안건 행을 받아 **회의 중과 같은 규칙·같은 호출**(`build_settle_request`)로 회의 끝까지 남은 명제를 붙인다. 직전 행이 이미 회의 끝까지 반영했으면 부르지 않는다. 기존 안건과 소속 명제 겹침으로 맞대어 이어지는 안건에 기존 agendaId 를 싣는다. 확정한 적이 없으면(짧은 회의) 명제가 적어 출발점 없이 새로 확정한다. 실패하면 회의 중 마지막 행(「안건 없음」 포함)으로, 그것도 없으면 개수로 잘라 새 안건(`ref: split-{순번}`)으로 물러선다. 그 결과가 callback `SUMMARY.sections` 이고, 요약은 안건마다 문장(설명·결론·열린 항목, 근거 명제 포함)만 채우고 제목은 건드리지 않는다 — 새 안건을 만들지 않는다. **제목은 확정이 정한다**: 회의 중에는 주기 확정이(지금 입력 그대로, 추가 호출 없음), 회의 뒤에는 회의 뒤 확정이 정하고, 요약 단계는 그 제목을 sections 에 그대로 싣는다(사용자 결정). sections 는 지금 칸을 그대로 두고 바꿀 것만 바꾼다: 안건 참조 → `agendaId`|`ref`, members → 소속 명제 목록, `completed`·`asOfSequence` 추가, 순서 번호(ordinal) 제거(순서는 server 가 정한다). 검토 화면이 문장별 근거와 열린 항목을 쓰기 때문이다. 문장의 근거 명제는 그 안건의 소속 명제 안에서만 나온다(지금 ai DTO 규칙과 같고 server 도 검사한다). 회의 중 PUT 에서는 문장 칸이 빈 배열이다. 소속 없는 명제를 받기 위해 ai 의 요약 DTO(`application/dto/meeting_analysis/summary.py`)에서 「안건 명제가 비면 안 됨」과 「결정 문장은 안건 명제만」을 「이 노트의 명제」 기준으로 푼다. 별도 PUT 은 없다. 지금의 회의 뒤 안건 경계 노드(`infrastructure/agent/analysis/agenda_graph.py` 의 `_segment_node`)를 이 확정으로 바꾼다.
- **지시문**: 회의 중과 회의 뒤가 같은 확정 지시문 하나를 쓴다(실험 `benchmarks/live_agenda/prompts/v2/settle.md`, 윤문판). 회의 중에는 출발점 칸에 직전 묶음을 넣는다.

### 읽는 쪽

- web: `GET /v1/notes/{noteId}/agendas` 하나를 회의 중·뒤 같은 모양으로 읽고, 노트 토픽 메시지 `agendas.changed` 를 받으면 다시 읽는다(APP-926).
- APP-827: 앞선 노트의 안건은 server 가 agendas 행으로 `inputs.priorNotes` 에 싣는다. 이번 노트의 안건은 보통 같은 요청 sections 의 agendaId 나 ref 로 가리키고 server 가 저장 트랜잭션에서 ref 를 푼다(새 안건은 저장 전까지 agendaId 가 없다). `GET /internal/v1/notes/{noteId}/agendas` 는 회의 중·회의 뒤 확정의 출발점과, `RELATIONS_RETRY` 처럼 확정을 다시 하지 않는 요청이 이번 노트 agendaId 를 읽을 때 쓴다. 분석 요청 `inputs.agendas` 는 server 가 정본 목록을 싣지만 ai 는 읽지 않는다(id 중복만 검사).

### 안건 검색 색인

- 안건 제목을 ai 의 검색 색인에 넣는다(사용자 결정). `AGENDA` 가 명제에서 빠져 생긴 채팅 검색 공백을 메운다. APP-827 은 이 색인을 쓰지 않는다(안건 이어짐 임베딩은 분석 때 만든다).
- 자리는 **안건 전용 색인 테이블**이다(ai 마이그레이션 1, 테이블 더하기만). 명제 색인 `candidate_index` 에는 넣지 않는다 — 실시간 관계 큐·관계 후보·명제 검색·프로젝트 지식·전사 단위가 그 표를 명제만 있다고 보고 읽어서, 안건 행이 서버에 없는 명제로 섞인다.
- ai 가 안건을 쓸 때(회의 중 PUT, 회의 뒤 callback) 같은 자리에서 `agendaId` 를 키로 제목 임베딩을 넣고, 제목이 바뀌면 다시 넣고, 이번 확정에서 사라진 안건은 지운다. 새 안건(ref)은 server 응답이나 저장 뒤 `GET agendas` 로 id 를 받은 뒤 넣는다 — 회의 뒤에는 결과 callback 을 보낸 직후 행을 다시 읽어 맞춘다. 늦게 끝난 옛 쓰기가 새 색인을 덮지 않도록 회의마다 마지막으로 반영한 `asOfSequence` 를 진행 행에 남기고 그보다 앞선 쓰기는 버린다.
- 채팅 검색이 이 테이블을 명제 검색과 따로 읽는다. 임베딩 실패는 안건 쓰기를 막지 않고 다음 쓰기나 색인 tick 으로 미룬다. 서버 계약은 바뀌지 않는다.

### 옛 안건 경로 정리

- 안건을 만드는 길은 확정 하나다. 사전 안건을 웹에서 쓰는 화면이 없어 웹 PUT 은 열지 않는다(server 사용자 결정). 기존 사전 안건 행은 server 가 정본 테이블로 키워 그대로 안건이 된다. 웹이 사전 안건 화면을 만들 때 다시 연다.
- ai 에서 지우는 것: 채팅 에이전트의 안건 쓰기 도구 셋(`infrastructure/tools/heymoa/writes.py`·`names.py`·`befores.py` 의 가드). 분석 요청의 `inputs.agendas` 는 server 가 칸을 뺄 때까지 받고 읽지 않는다.
- 옛 노트는 옮기지 않는다. 안건 행이 없는 옛 노트는 검토 요약이 callback 의 옛 sections 로 안건을 만든다(agendaId 없음). server 몫(APP-925)이고 계약에는 남기지 않는다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 지금처럼 명제를 하나씩 안건에 붙이기 | 같은 회의에서 회차마다 16~93%로 흔들렸다. 기다리는 명제를 다시 보지 않고 측면별로 잘게 쪼갰다 |
| 안건을 `AGENDA` 명제와 BELONGS_TO 로 원장에 두기(run 으로 CREATE·AMEND + relation-events) | 명제 변경은 run 없이 쓸 수 없어 가짜 run 이 생기고, 승인·지각 반영 두 곳에 BELONGS_TO 필터가 필요하며, run 하나에 변경 상한이 있고, 반쯤 쓰인 상태가 생긴다 |
| 확정마다 행 하나를 쌓고 `baseId` 불일치 409·멱등 id 로 경쟁을 막기 | 노트마다 일꾼 하나가 돌아 경쟁이 없다. 이력은 읽는 곳이 없고 계측에 남는다. 사용자가 검증·수정 절차를 줄이기로 했다(10-12) |
| 회의 뒤에도 PUT 으로 최종 확정을 쓰고 callback 이 그것을 가리키기 | 요청이 하나 늘고, 분석 중 늦게 온 실시간 PUT 과의 경쟁 규칙이 따로 필요하다. callback 저장 트랜잭션에서 교체하면 둘 다 사라진다 |
| 회의 중 확정마다 전사로 제목을 다시 쓰기 | 확정마다 호출이 하나 는다 |
| 제목만 다시 쓰는 별도 호출, 또는 바뀐 안건만 전사로 제목 다시 요약 | 호출이 는다 |
| 회의 뒤 요약이 전사 구간으로 제목까지 다시 쓰기 | 제목의 주인이 확정과 요약 둘이 된다. 요약은 내용만 맡는다(사용자 결정) |
| 회의 뒤에 전사·요약 전부로 출발점 없이 다시 확정(실험 87~93%) | 처음 이 안을 골랐다가 구현 리뷰에서 바꿨다(사용자 결정). 회의 중 확정과 같은 일을 무거운 호출(120초)로 한 번 더 하고, 재시도까지 해석·대조와 함께 300초 실행 기한 안에 들지 않는다. 증분(긴 회의 약 80%)과의 차이는 긴 회의끼리 맞댄 적이 없어 운영 지시문 재측정에서 판정한다(열린 질문) |
| 사전 안건(`note_agendas`)을 따로 두고 일꾼이 씨앗으로 읽기 | 작성자·저장소·입력 경로가 둘씩 생긴다. 사전 안건을 쓰는 화면도 아직 없다 |
| 소속 없는 명제를 안건 없는 섹션(agenda=null)에 모으기 | 정본이 agendas 행이면 소속 없음은 목록에 없는 것일 뿐이라 가짜 섹션이 필요 없다 |
| 실시간 분류기의 `AGENDA` 출력을 스위치로 끄기 | 쓰는 곳이 없는 코드가 두 벌 남는다. 단일 작성자를 코드 구조로 지킨다 |
| 확정 일꾼 켜고 끄는 스위치 | 되돌리는 조건이 운영 계측으로 판정되므로 배포로 되돌려도 늦지 않다 |
| 옛 노트 일괄 재확정·이관 | 노트 수만큼 호출이 들고 옛 검토본의 묶음이 바뀐다. 옛 노트는 옛 sections 로 검토 요약을 그대로 만든다 |

## 범위 밖

- 회의 간 연결 판정과 `priorNotes`·`agendaLinks`: APP-827
- server 엔드포인트·테이블·마이그레이션·노트 토픽 메시지: APP-925
- 웹 띠·검토 화면의 안건 표시와 화면 말(「주제」로 정함), 회의 중 띠를 「잠정」으로 보일지: APP-926
- 확정 품질 개선(긴 운영 회의 약 80% 올리기): 인터페이스를 고정하고 병렬 개발한 뒤 성능 개선으로 따로 한다
- 이탈 알림·흐름 단서·지난 안건 출발점: 10-10 실험 범위 밖
- 실험 원본 기록 보관: 실험 브랜치 `exp/live-agenda` 에 코드만 있다

## 실패와 되돌리기

- **실패 처리 표**: 회의 중 일꾼의 실패마다 진행 기록·담당·다음 확정 시점은 ai `docs/design/agent-graphs.md` 「실패 처리 표」 한 장이 정한다. 규칙은 「다시 하면 달라질 실패(server·전사 일시 장애)만 담당을 쥐고 나머지는 소비」이고, 인증 실패는 재시도하지 않는다(같은 토큰의 실시간 lane 이 `BLOCKED_AUTH` 로 선다). 진행 기록은 앞으로만 간다.
- **회의 뒤 시간 예산**: 회의 뒤 확정은 `agendas.final_budget_seconds`(110초) 안에서만 하고 넘기면 물러선다. 이 예산과 해석·대조(종합을 해석 뒤에 돌리면 종합까지) 단위 시간의 합이 회의 분석 실행 기한보다 짧아야 하고, 정책 묶음이 만들 때 검사한다.
- **확정 호출 실패·빈 답**: 재시도 뒤에도 실패하면 직전 묶음을 유지하고 띠는 그대로다. 모델 장애가 재시도 끝까지 이어지면 빈 답이 아니라 실패로 보고한다. 회의 뒤 확정 호출이 실패하면 회의 중 마지막 확정으로 물러서고, 안건 행을 못 읽으면 요약을 실패시켜 기존 재시도 경로를 탄다. 호출마다 입력·출력 토큰, 빈 답 횟수, 지연을 계측한다.
- **되돌리는 조건**: 빈 답 실패가 잦거나 확정 호출 지연이 분류 목표를 해칠 만큼 길면 확정 일꾼을 지우는 배포로 되돌린다. 판정 문턱은 계측이 쌓인 뒤 정한다(열린 질문). 긴 회의에서 회의 뒤 처음부터 확정이 증분보다 뚜렷이 나으면 회의 뒤 확정을 그쪽으로 돌린다 — 그때는 시간 예산(실행 기한·호출 상한)을 함께 다시 정한다.
- **늦은 PUT**: 회의가 끝난 노트의 ai PUT 은 server 가 노트 잠금 아래에서 판정해 409 로 거절한다(회의 종료와 동시에 와도 한쪽으로 정해진다). 회의 직전에 시작한 확정 하나를 잃을 뿐이고, 회의 뒤 확정이 덮는다.
- **agendaId 끊김**: 회의 뒤 확정이 이어지는 안건에 기존 agendaId 를 싣지 못하면 새 id 가 매겨져 뒤 노트의 안건 이어짐(APP-827)이 끊긴다. 맞대기를 테스트로 묶는다.
- **배포 순서**: server ① → ai → web → server ②. server ① 은 agendas 리소스를 열고 callback sections 의 옛 모양과 새 모양을 둘 다 받으며 개념 요약 생성을 멈춘다. `AGENDA` 는 ② 까지 지금처럼 받는다. 옛 server 는 모르는 필드를 거절하므로(결과 리더가 unknown 필드 실패) **ai 가 server ① 보다 먼저 나가면 안 된다**. server ② 는 지우기만 한다(옛 필드, ProposalKind 의 `AGENDA`, 개념 요약 코드) — 옛 웹 검토 화면이 옛 필드를 그대로 부르고, `AGENDA` 를 enum 에서 먼저 빼면 옛 ai 의 실시간 run 본문을 못 읽어 묶음째 잃기 때문이다. 안건 확정 전 모양으로 ai 에 보관된 요약은 다시 보낼 wire 모양이 없어 퇴역 처리한다.
- **못 되돌리는 지점**: ai 쪽에는 없다(안건 색인 테이블은 더하기만이라 지우면 복구된다). 옛 노트 원장의 BELONGS_TO 가 승인 때 지식으로 옮겨지는 지금 동작은 그대로 둔다(회귀 아님, 10-12 수용).

## 열린 질문

- [ ] 되돌리는 조건의 문턱(빈 답 실패율·확정 지연) — 운영 계측이 쌓인 뒤 정한다
- [ ] 긴 회의에서 회의 뒤 처음부터 확정과 증분 확정의 B-cubed 차이 — 운영 지시문 재측정에서 긴 회의끼리 맞댄다

## 성공 기준

- [ ] 짝 검사에서 회의 중 ai PUT 이 agendas 행을 교체하고 `agendas.changed` 뒤 `GET /v1/notes/{noteId}/agendas` 가 안건별 명제와 소속 없는 명제를 같은 모양으로 낸다
- [ ] 짝 검사에서 회의 뒤 callback `SUMMARY.sections` 가 agendas 행을 교체하고, 재분석해도 이어지는 안건의 agendaId 가 유지된다
- [ ] 안건을 합치거나 쪼갠 확정에서 겹침이 가장 큰 쪽이 원래 agendaId 를 잇는다(단위 테스트)
- [ ] 회의가 끝난 노트에 ai PUT 을 보내면 409 이고 agendas 행이 바뀌지 않는다(짝 검사)
- [ ] 안건 행을 못 읽으면 회의 뒤 요약이 실패해 재시도로 가고 행을 덮지 않는다(단위 테스트)
- [ ] 실시간 분류기 출력·스키마에 `AGENDA` 가 없고, relation-events 로 BELONGS_TO 가 나가지 않는다(단위 테스트)
- [ ] 실험 회의 셋 재생에서 회의 중 확정과 회의 뒤 확정의 B-cubed F1 이 실험 채택 구성과 같은 수준으로 나온다(실험 자 `benchmarks/live_agenda/v2/score.py`)

---

## Linear 원문 보존 (2026-10-16)

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1054/실시간-안건-주기-확정과-회의-뒤-소속-기반-확정-ai)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `No priority`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

````markdown
## 배경

지금은 실시간 안건을 명제마다 하나씩 붙입니다. 같은 회의에서도 회차에 따라 정확도가 16\~93%로 흔들렸습니다. 회의 뒤 확정과 같은 지시문을 회의 중에 주기적으로 돌리면, 운영 모델(luna)로도 짧은 회의는 판정자 상한의 92\~93%, 긴 운영 회의는 약 80%에 이릅니다. 같은 회의를 두 번 돌렸을 때 점수 차는 0.02였습니다. 결과는 관계 원장에 직전 확정과의 차이만 쓰고, 실시간 관계 연결과 같은 경로로 보냅니다(10-10 결정).

## 흐름

```mermaid
flowchart LR
    A[① 추출·② 정밀<br/>지금 그대로] --> B[(명제 원장)]
    B --> C[주기 확정 일꾼<br/>8묶음마다·cycle 밖]
    C --> D[(관계 원장<br/>AGENDA·BELONGS_TO 차이)]
    E[회의 끝] --> F[회의 뒤 확정<br/>같은 지시문]
    F --> D
```

## 할 일

| \# | 무엇 | 자리 |
| -- | -- | -- |
| 1 | 주기 확정 일꾼. 8묶음마다 luna medium 한 호출. 명제가 60개 미만이면 출발점 없이 전부로 새로 확정합니다. 60개 이상이면 서버 원장의 직전 안건·소속을 출발점으로 두고, 안건마다 최근 소속 명제 3개(근거 발화 한 줄), 새 명제, 안 붙은 명제 최근 10개를 넣습니다. 합쳐진 안건의 나머지 명제는 대표가 옮겨 간 안건을 따라갑니다 | `infrastructure/container/live_lanes.py`(관계 일꾼 옆) |
| 2 | BELONGS_TO 차이 쓰기(추가 ASSERTED·철회 WITHDRAWN) | `infrastructure/server/relation_ledger.py` `save_all` |
| 3 | 실시간 판정의 BELONGS_TO 후보 끄기(이중으로 쓰지 않게) | `application/services/relations/live.py` |
| 4 | AGENDA 명제 생성·이름 수정 어댑터, 쓴 자리에서 임베딩 저장 | 서버 답에 따라 새 경로 |
| 5 | 회의 뒤 안건 경계 호출을 소속 기반 확정으로 교체 | `agent/analysis/agenda_graph.py`·`agenda.py`·`meeting_analysis/agenda/agendas.py` |
| 6 | 빈 답은 실패로 보고 최대 3번 재시도. 그래도 비면 직전 결과 유지. 「안건 없음」은 정상 답 | `agent/analysis/meeting.py` |
| 7 | 명제 1개짜리 안건은 안 붙은 명제로 | 5의 소속 묶기 |
| 8 | 정책 값: 주기 8·새로 확정 문턱 60·대표 3·안 붙은 상한 10·재시도 3 | `heymoa.yml`·`policies/runtime.py` |
| 9 | 지시문 `settle.md`를 실시간·회의 뒤가 함께 쓰는 키 하나로 | `prompts.yml` |

## 먼저 확인할 것 (server 짝 검사)

1. cycle 밖에서 AGENDA 명제를 생성·수정하는 경로가 있는가
2. relation-events 가 BELONGS_TO 의 WITHDRAWN 을 받는가, 철회 뒤 다시 ASSERTED 해도 되는가
3. 안건 완료 상태를 어디에 담는가
4. 회의 뒤 sections 와 실시간 원장이 어떻게 맞물리는가
5. 안건에 안 붙은 명제를 sections 밖에 둬도 되는가

server 몫은 <issue id="abdb1811-7284-46c0-86ab-f26822d5289c" href="https://linear.app/minswon/issue/APP-925/회의-간-연결-받기표시-api-server">APP-925</issue>가 받습니다.

## 맞물리는 곳

5번을 바꾸면 회의 간 안건 「이어짐」(<issue id="7c0a9c4c-ee8b-49c5-b74b-ae82f6b15e1c" href="https://linear.app/minswon/issue/APP-827/회의-간-연결-판정-안건-간-연결-최종-요약-teacher-student-반복-개선-ai">APP-827</issue>)의 입력 sections 도 소속 기반 확정 결과가 됩니다. 안건에 안 붙은 명제는 안건 단위 연결에서 빠지고, 항목 단위 연결에는 영향이 없습니다.

## 되돌리는 조건

운영 계측(입력·출력 토큰, 빈 답 횟수, 지연)에서 빈 답 실패가 잦거나 호출 지연 95번째 백분위가 60초를 넘으면 주기 확정을 끄고 회의 뒤 확정만 남깁니다.

근거: 실험 브랜치 `exp/live-agenda` 13fc9bcb · 보드 `70-실시간-안건/08-최종-리포트.md`
````

## 댓글 원문

### 댓글 0f4d0275-95d5-4e96-8265-acf0eaa152c6

```json
{
  "id": "0f4d0275-95d5-4e96-8265-acf0eaa152c6",
  "attachments": [],
  "createdAt": "2026-10-12T06:17:45.707Z",
  "updatedAt": "2026-10-12T06:17:45.666Z",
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
반영: heymoa-ai `dev` 1f0a092d (https://github.com/team-minswon/heymoa-ai/pull/266) · docs `main` 263203d

**된 것**
- 안건의 정본을 server 노트 안건 행 하나로 두었습니다. ai 일꾼이 회의 중 묶음 8개마다 주제를 정해 PUT 으로 교체하고, 안건 제목을 검색 색인에 넣습니다. 실시간 분류기는 AGENDA·BELONGS_TO 를 더 만들지 않습니다.
- 회의 뒤 요약은 회의 중과 같은 규칙·같은 호출로 남은 명제만 붙여 마지막으로 정하고, `SUMMARY` 의 sections(agendaId|ref·title·completed·proposalIds·문장)와 `asOfSequence` 로 보냅니다.
- 채팅의 안건 쓰기 도구 셋과 옛 읽기 도구를 지우고, 안건 제목 검색 도구를 더했습니다.
- 검증: 검사 넷 통과(pytest 통합 포함 4,766개), server dev(e944ab24)와 짝 검사 81개 통과, Codex 교차 리뷰 10회차(남은 P1·P2 0건).

**안 된 것**
- docs 계약 README 상태 줄과 승인 카드 예시(안건 쓰기 카드 셋 제거)는 하네스 쓰기 경계 밖이라 docs#210 으로 올렸습니다. 들어가기 전까지는 ai 의 승인 카드 예시 검사가 docs main 기준으로 실패합니다.
- 짝 검사의 개념 요약 테스트 둘은 server 가 생성을 멈춰서 실패합니다. APP-827 에서 지웁니다.
- 긴 회의에서 회의 뒤 처음부터 확정과 증분 확정의 품질 차이는 아직 맞대 보지 못했습니다. 운영 지시문 재측정에서 판정합니다(spec 열린 질문).
- 최종 요약 개선(회의 한 문장 + 안건 한 줄)과 명제가 많은 긴 회의의 요약 실행 기한은 다음 ai 작업으로 넘겼습니다.
- 운영 배포는 하지 않았습니다. server ① → ai → web → server ② 순서로 APP-827 과 함께 합니다.

**설계와 달라진 것**
- 회의 뒤 확정을 「전사 전체로 처음부터 다시」에서 「회의 중과 같은 증분 호출로 남은 명제만 붙이기」로 바꿨습니다(사용자 결정). 무거운 호출을 300초 실행 기한 안에 해석·대조와 함께 넣을 수 없었기 때문입니다. spec 의 설계·검토한 다른 안·열린 질문에 반영했습니다.
- 회의 중 일꾼의 실패 처리를 표 한 장의 규칙으로 정했습니다(ai `docs/design/agent-graphs.md`).
- 확정한 적이 없는 회의에서 확정이 실패하면, 개수로 자른 안건을 새 안건(`ref: split-N`)으로 저장합니다.
```

### 댓글 5095ce23-3531-42bd-ba4c-d39cf25a0f34

```json
{
  "id": "5095ce23-3531-42bd-ba4c-d39cf25a0f34",
  "attachments": [],
  "createdAt": "2026-10-12T01:18:54.448Z",
  "updatedAt": "2026-10-12T01:18:54.413Z",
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
착수했습니다. plan: `feat/app-1054/live-agenda-settle` @ 50e67176 의 `docs/issues/APP-1054-live-agenda-settle/plan.md`

- 구조: 안건 확정을 LangGraph 하위 그래프 하나로 표준화하고, 회의 중 확정 일꾼 그래프와 회의 뒤 요약 그래프가 같은 모듈을 부릅니다.
- 순서
  1. 순수 함수
  2. 확정 하위 그래프·정책·지시문
  3. 서버 안건 클라이언트
  4. 안건 색인 테이블(0029)·검색 도구
  5. 회의 중 일꾼
  6. 회의 뒤 확정·sections 새 모양
  7. 옛 안건 경로 삭제
  8. tester·짝 검사
- 기본값으로 둔 것
  - 출발점 없이 확정할 때도 사람이 적은 안건(`planned`)의 제목을 넣습니다.
  - 회의 뒤 확정은 실험대로 전사 전체를 입력으로 씁니다.
- 브랜치는 최신 dev(6a838cc2) 위에 있습니다. PRO 브랜치 `pro-36/회의-간-연결`은 아직 4cbed6c0이라 dev로 맞춰야 합니다.
```

### 댓글 23037652-bc0d-4837-a337-7454b6924b5c

```json
{
  "id": "23037652-bc0d-4837-a337-7454b6924b5c",
  "attachments": [],
  "createdAt": "2026-10-12T00:59:02.318Z",
  "updatedAt": "2026-10-12T00:59:02.295Z",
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
server 검토를 반영해 spec을 갱신했습니다. `docs/app-1054/live-agenda-settle` @ 3a2fb78

- **sections:** 지금 칸을 그대로 둡니다. 안건 참조는 `agendaId`|`ref`로, members는 `proposalIds`로 바꾸고, `completed`와 `asOfSequence`를 추가하며, ordinal은 뺍니다.
- **안건 행:** 설명·결론·열린 항목 문장과 그 근거 명제까지 안건 행이 정본입니다. 문장의 근거는 그 안건의 명제 안에서만 나옵니다.
- **요약 DTO 완화:** 소속 0개 안건과 「이 노트의 명제」 기준 결정 문장을 받도록 ai 요약 DTO를 풉니다.
- **배포 순서:** server ① → ai → web → server ②입니다.
  - ①에서 하는 일: 안건 리소스, 옛·새 sections 수용, 옛 데이터 이관, 개념 요약 생성 중단
  - ②에서 하는 일: 지우기만 합니다.
  - ai는 server ①보다 먼저 나가지 않습니다.
```

### 댓글 fba339df-2cda-4494-8b54-8f6e51bb860a

```json
{
  "id": "fba339df-2cda-4494-8b54-8f6e51bb860a",
  "attachments": [],
  "createdAt": "2026-10-12T00:54:33.247Z",
  "updatedAt": "2026-10-12T00:54:33.225Z",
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
server 사용자 결정에 따라 이름을 「안건」 하나로 통일했습니다. `docs/app-1054/live-agenda-settle` @ 4d90814

- 바뀐 이름
  - 경로: `topics` → `agendas`
  - 필드: `topicId` → `agendaId`
  - 메시지: `NOTE_TOPICS_CHANGED` → `NOTE_AGENDAS_CHANGED`
- 사전 안건 CRUD를 지우는 같은 릴리스에서 `/v1/notes/{noteId}/agendas`를 새 모양으로 바꿉니다.
- 모양과 규칙은 그대로입니다. REST 명사 열린 질문은 닫았습니다.
```

### 댓글 ea4348ea-86b4-4ed4-a7ed-89d69d80fb09

```json
{
  "id": "ea4348ea-86b4-4ed4-a7ed-89d69d80fb09",
  "attachments": [],
  "createdAt": "2026-10-12T00:52:04.176Z",
  "updatedAt": "2026-10-12T00:52:04.152Z",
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
spec 문장 하나를 정정했습니다. `docs/app-1054/live-agenda-settle` @ ff5dd64

APP-827은 이번 노트의 주제를 보통 같은 요청 sections의 topicId나 ref로 가리킵니다. `GET topics`는 확정의 출발점을 읽을 때와, `RELATIONS_RETRY`처럼 확정을 다시 하지 않는 요청에서만 씁니다. 설계는 바뀌지 않았습니다.
```

### 댓글 03830f63-e016-4673-968a-63cbc9e77888

```json
{
  "id": "03830f63-e016-4673-968a-63cbc9e77888",
  "attachments": [],
  "createdAt": "2026-10-12T00:51:37.075Z",
  "updatedAt": "2026-10-12T00:51:37.053Z",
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
설계를 확정했습니다. spec: `docs/app-1054/live-agenda-settle` @ 05bf797

**정한 것**
- 노트의 안건 정본은 server의 topics 행 하나입니다(노트당 한 행을 덮어씀).
  - 회의 중에는 확정 일꾼이 `PUT /internal/v1/notes/{noteId}/topics`로 통째로 교체합니다.
  - 회의 뒤에는 분석의 첫 단계인 회의 뒤 확정이 callback `SUMMARY.sections`로 교체합니다.
  - 요약은 설명과 결론만 붙이고, 새 주제를 만들지 않습니다.
- 회의 뒤 확정은 처음부터 다시 확정한 뒤, 기존 주제와 소속 명제가 겹치는 정도로 맞대어 topicId를 잇습니다.
  - 쪼개거나 합칠 때는 겹침이 가장 큰 쪽이 원래 id를 이어받습니다.
  - 확정 결과에는 `asOfSequence`를 싣습니다.
- 작성자는 ai 하나입니다.
  - 실시간 분류기의 `AGENDA` 출력과 BELONGS_TO 후보를 지웁니다.
  - 채팅의 안건 쓰기 도구 셋과 `inputs.agendas`를 지웁니다.
  - 사전 안건은 topics로 합칩니다. 사람이 적은 안건은 `planned`로 지켜서, 개수 규칙으로 지우지 않습니다.
- 안건은 스코프입니다. 웹 띠, 검토 화면, 최종 출력이 모두 주제 단위로 묶어 보이고, 소속 없는 명제는 따로 묶어 보입니다.
- 검증은 server의 두 가지(이 노트의 명제인지, 명제마다 주제가 최대 하나인지)와 회의가 끝난 노트에 오는 ai PUT 409뿐입니다. ai 마이그레이션은 없습니다.

**일부러 안 한 것**
- 확정 이력과 경쟁 제어(baseId·멱등 id)
- 회의 뒤 PUT
- 확정 일꾼 스위치
- 옛 노트 일괄 재확정
- 확정 품질 개선(긴 운영 회의 약 80%): 인터페이스를 고정하고 병렬 개발한 뒤 성능 개선 때 합니다.

**남은 결정**
- 주제 제목을 검색 색인에 넣을지(APP-827과 함께 정합니다)
- 되돌리는 조건의 문턱(운영 계측이 쌓인 뒤 정합니다)
- REST 명사를 `topics`로 할지 `agendas`로 할지(server 사용자 결정 대기)
- 사람이 적은 안건을 출발점으로 쓴 효과(성능 개선 단계에서 잽니다)

다음은 `/moa:plan APP-1054`입니다. 구현 브랜치 `feat/app-1054/live-agenda-settle`이 이미 있습니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1054",
  "uuid": "6f0f9819-4274-4a7f-9a78-d967f51f7969",
  "title": "실시간 안건 주기 확정과 회의 뒤 소속 기반 확정 (ai)",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1054/실시간-안건-주기-확정과-회의-뒤-소속-기반-확정-ai",
  "gitBranchName": "feature/app-1054-실시간-안건-주기-확정과-회의-뒤-소속-기반-확정-ai",
  "createdAt": "2026-10-10T13:34:54.561Z",
  "updatedAt": "2026-10-13T04:52:03.044Z",
  "archivedAt": null,
  "completedAt": "2026-10-12T06:17:46.799Z",
  "startedAt": "2026-10-12T01:18:53.449Z",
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
      "id": "f40bb728-d553-464a-9aef-dcb52fe07374",
      "title": "[APP-1054] 승인 카드 예시 사본 동기화",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/454"
    },
    {
      "id": "83d1ceff-d478-45a4-a0e9-426eb2a31542",
      "title": "[APP-1054] 계약 README 상태 줄과 승인 카드 예시 정리",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/210"
    },
    {
      "id": "a2df4ae0-3fb7-431d-b319-ee45912907ba",
      "title": "[APP-1054] 실시간 안건 주기 확정과 회의 뒤 소속 기반 확정",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/266"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-10T13:34:54.561Z",
      "endedAt": "2026-10-12T01:18:53.471Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-12T01:18:53.471Z",
      "endedAt": "2026-10-12T06:17:46.817Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-12T06:17:46.817Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "project": "[PRO-36] 회의 간 연결",
  "projectId": "0cd72f77-95d1-4e57-bbdf-e08d7eba6ef4",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [
      {
        "id": "APP-926",
        "title": "회의 간 연결 표시 — 마인드맵 두 층 · 충돌 검토 (web)"
      },
      {
        "id": "APP-827",
        "title": "회의 간 연결 — 후보·검증 2단계 · 닫음/바꿈/이어짐 · 안건 이어짐 (ai)"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-924",
        "title": "실시간 안건·관계 연결을 회의당 thread 둘로 — 4묶음마다 확정 · 도착마다 판정 삭제 (ai)"
      },
      {
        "id": "APP-925",
        "title": "안건 정본과 회의 간 연결을 서버가 받거나 보여 줄 자리가 없습니다 (server)"
      }
    ],
    "duplicateOf": null
  }
}
```
