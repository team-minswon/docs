# 에이전트 검색 내부 경로와 내부 요청 인증

> server가 넘긴 노트·프로젝트 범위 안에서 전사·명제·안건·승인된 지식을 대상별로 찾는 ai 내부 경로 넷이 생기고, ai의 내부 경로가 `X-Internal-Token`으로 호출자를 확인한다.

- 이슈: [APP-1367](https://linear.app/minswon/issue/APP-1367) — 후속 [APP-1368](https://linear.app/minswon/issue/APP-1368)
- 프로젝트: [PRO-68 에이전트 검색과 할 일 관리, 데스크톱 CLI](../../prd.md)
- 영향받는 서비스: heymoa-ai · heymoa-server
- 계약 변경: `contracts/specs/openapi3-ai.yml` 에 대상별 검색 경로 넷과 보안 스키마 추가. 검토용 제안은 [docs/openapi.yaml](docs/openapi.yaml). `contracts/server-ai.md` §4 인증 비대칭 갱신
- 근거 계약·ADR: [server-ai.md](../../../../contracts/server-ai.md) §4 · [common-conventions.md](../../../../contracts/common-conventions.md) §4 인증 · `contracts/specs/openapi3-ai.yml`
- 읽은 문서: docs `origin/main @ 3050b14`

## 문제

외부 에이전트가 쓰는 HeyMoa MCP(heymoa-server 소유)에는 검색이 없다. 앱 안 챗봇은 heymoa-ai의 검색으로 같은 질문에 답하지만, 그 검색에는 HTTP 경로가 없다. ai가 여는 내부 경로는 `agent-chats` 메시지, 승인 재개, 프롬프트 조회뿐이다.

코드에서 확인한 지금 검색의 모양:

| 대상 | 포트 | 순위 근거 | 범위 필터 |
|---|---|---|---|
| 전사 | `TranscriptReader.find_similar` | 의미·키워드 두 레인을 RRF로 합친 순서. 점수는 밖으로 안 나온다 | `note_id in (...)` |
| 명제(회의에서 정리된 결정·할 일·이슈) | `ProposalReader.find_similar` | 가까운 순서 | `note_id in (...)` |
| 안건 | `AgendaReader.find_similar` | 가까운 순서 | `note_id in (...)` |
| 승인된 지식 | `ProjectKnowledgeRepository.find_scores` | `surface`·`semantic` 두 값을 항목마다 돌려준다. 지금 이 메서드를 부르는 곳은 없다 | `project_id` 하나 |

- **이슈 본문의 전제 하나가 사실과 다르다.** 챗봇은 승인된 지식을 질의문으로 검색하지 않는다. server에서 목록으로 읽는다(`project.knowledge` 도구). 따라서 승인된 지식에는 "챗봇과 같은 결과"라는 비교 대상이 없다.
- `NoteScopeVo.workspace_id` 는 SQL에 쓰이지 않는다. 전사 테이블에 워크스페이스 열이 없어서, 범위를 거르는 것은 노트 ID 목록 하나다(`search_scope_first` 주석).
- 챗봇 전사 검색은 지정 범위를 먼저 채우고 모자라면 워크스페이스 전체로 넓힌다(`search_scope_first`).
- server→ai 호출에는 인증이 없다. server의 클라이언트 어디에도 헤더를 붙이는 코드가 없고, 계약 §4가 이 상태를 구멍으로 판정해 [APP-500](https://linear.app/minswon/issue/APP-500)(Backlog)에 넘겨 두었다. `prompts` 경로는 server가 아니라 lab이 부른다(`openapi3-ai.yml` `info.description`). 반대 방향 ai→server는 이미 `X-Internal-Token` 공유 시크릿을 쓴다(`infrastructure/server/__init__.py` 의 `INTERNAL_TOKEN_HEADER`).

## 설계

```mermaid
sequenceDiagram
    participant S as heymoa-server (MCP)
    participant P as ai 표현 계층<br/>토큰 검사
    participant U as ai 검색 유스케이스
    participant R as 그 대상의 검색 포트
    Note over S,P: 대상마다 경로 하나. 여러 대상이면 server가 병렬로 부른다
    S->>P: POST /internal/v1/{대상}/search · X-Internal-Token<br/>질의·범위(노트 ID 또는 프로젝트 ID)·limit
    alt 토큰 없음·틀림
        P-->>S: 401
    else 범위가 비었거나 limit 이 상한을 넘음
        P-->>S: 400
    end
    P->>U: 질의·범위·limit
    U->>R: 받은 범위 그대로 검색 (넓히지 않음)
    alt 검색을 쓸 수 없음
        P-->>S: 424 SEARCH_UNAVAILABLE (이 대상만)
    end
    U-->>P: 순위가 매겨진 결과
    P-->>S: 200
    Note over S: 출처·신뢰 등급·본문은<br/>server가 정본에서 붙인다
```

### 검색 경로

- **대상마다 경로를 둔다.** 전사·명제·안건·승인된 지식에 경로가 하나씩이고, 리소스 이름 뒤에 검색 동작을 붙인 `POST /internal/v1/{transcripts|proposals|agendas|knowledge}/search` 모양이다. 질의문과 범위는 본문에 싣는다. 대상마다 범위의 종류와 응답 모양이 달라서, 한 경로에 합치면 "이 대상을 고르면 이 범위가 필수"라는 조건부 필수와 키 넷의 합집합 응답이 생긴다. 나누면 경로마다 범위 필드 하나가 필수이고 응답 필드가 전부 필수라 스키마가 그대로 검증한다. 챗봇 도구(`transcripts.search` · `proposals.search` · `agendas.search`)와도 일대일로 맞는다. 모양은 [docs/openapi.yaml](docs/openapi.yaml) 제안이 정하고, 구현 뒤 `openapi3-ai.yml` 에 옮긴다.
- **범위는 받은 그대로 쓰고 넓히지 않는다.** 전사·명제·안건은 노트 ID 목록으로, 승인된 지식은 프로젝트 ID 목록으로 거른다. 결과가 모자라도 범위 밖에서 채우지 않는다. 넓힐지는 외부 에이전트가 판단해 더 넓은 범위로 다시 부른다. 챗봇의 `search_scope_first` 는 이 경로에서 쓰지 않는다.
- **워크스페이스 ID를 받지 않는다.** 받아도 거르는 데 쓰이지 않는다. 노트 ID가 그 멤버에게 허용된 것인지는 server가 정한다(APP-1368). 쓰이지 않던 `NoteScopeVo.workspace_id` 는 걷어냈다.
- **범위가 비면 400이다.** 전사·명제·안건 경로는 노트 ID, 승인된 지식 경로는 프로젝트 ID가 하나 이상 있어야 한다.
- **대상을 넘나드는 순위는 매기지 않는다.** 대상마다 순위의 근거가 달라 합치려면 새 규칙이 필요하다. 여러 대상을 어떻게 보여 줄지는 server가 정한다.
- **점수 대신 그 대상 안의 순위를 준다.** 전사·명제·안건에는 밖으로 내보낼 점수가 없고, 승인된 지식의 두 값은 다른 대상과 척도가 다르다.
- **본문은 전사만 싣는다.** 전사 조각은 ai가 색인한 단위라 server가 같은 조각을 되찾을 수 없다. 명제·안건·승인된 지식은 ID와 판 번호만 주고, server가 정본에서 현재 내용을 읽는다. 챗봇도 명제는 server 정본에서 읽어 싣는다.
- **승인된 지식은 `find_scores` 로 잰다.** 받은 프로젝트마다 재고 항목을 한데 모은 뒤, `surface` 순위와 `semantic` 순위를 프로젝트 분석 후보 선별(`project_candidate_service`)과 같은 순위 합치기(`ranks_of` · `rank_fusion`)로 하나로 만든다. 임베딩이 아직 없는 항목은 `semantic` 축에서 빠진다.
- **`limit` 은 경로마다 하나다.** 기본값과 상한은 `application/policies/` 의 정책 값이다. 상한을 넘는 요청은 상한으로 줄이지 않고 400으로 돌려준다. 조용히 줄이면 server가 받은 개수를 오해한다.
- **검색 포트를 쓸 수 없으면 그 경로만 424(`SEARCH_UNAVAILABLE`)다.** `SearchUnavailableError` 를 빈 결과로 바꾸지 않는다. 바꾸면 server가 "없음"과 "못 읽음"을 구분할 수 없다. 다른 대상의 경로는 영향을 받지 않는다. 5xx를 쓰지 않는 까닭은 `CAPACITY` 가 429인 까닭과 같다. Service Connect 프록시는 한 태스크에서 5xx를 30초에 다섯 번 받으면 그 태스크를 빼는데(`presentation/exception_handlers.py`), 임베딩이 잠깐 멈춘 동안의 검색 실패로 같은 태스크의 채팅·실시간·분석까지 빠지면 안 된다.
- **배치.** 경로와 요청 검증은 `presentation/`, 범위·`limit` 정책과 포트 호출은 `application/` 의 유스케이스, 검색은 기존 포트 그대로다. 새 포트를 만들지 않는다. 경로 넷이 같은 라우터에 있어 토큰 검사는 라우터 단위로 한 번 붙인다.

### 내부 요청 인증

- **헤더와 시크릿은 ai→server와 같다.** `X-Internal-Token`, 값은 ai가 이미 갖고 있는 공유 시크릿이다. 운영 설정이 늘지 않는다.
- **새 검색 경로는 처음부터 토큰이 필수다.** 아직 부르는 쪽이 없어 바로 막아도 깨지는 것이 없다.
- **기존 경로(`agent-chats` · `approvals` · `prompts`, lab 경로 포함)는 설정값으로 검사를 켠다. 기본값은 꺼짐이다.** server와 lab이 헤더를 보내도록 바뀐 뒤에 켠다.
- **꺼져 있는 동안에도 헤더 상태를 기록한다.** 기존 경로에 토큰이 없거나 틀린 요청을 지표로 센다. 이 수가 0이 된 것을 확인하고 켠다.
- **`/health` 는 검사하지 않는다.** 배포 프로브가 부른다.
- **기존 경로의 응답 문서에는 401 을 아직 적지 않는다.** 기본 설정에서 401 이 나가지 않고, 적으면 계약 대조(`test_contract.py`)가 main 계약과 어긋난다. 검사를 켜는 작업이 계약과 함께 적는다.
- **시크릿이 설정되지 않은 ai는 검색 경로를 전부 401로 막는다.** 설정 누락이 인증 우회가 되지 않게 한다.
- 비교는 상수 시간 비교로 한다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 경로 하나에 대상을 요청에서 고른다 | 대상에 따른 조건부 필수 범위와 합집합 응답은 스키마로 검증되지 않는다. 한 대상의 실패가 다른 대상의 결과까지 막거나, 일부 성공 응답에서 "없음"과 "못 읽음"이 섞인다. 아끼는 것은 server→ai 왕복인데, 내부망이고 병렬로 부를 수 있어 지연 차이가 작다 |
| 컬렉션 GET 조회(`GET /internal/v1/transcripts?query=&noteIds=…`) | ai는 uvicorn 접근 로그를 켜 두었고 `/health` 만 뺀다(`observability/logging.py`). 질의문이 URL에 실려 회의 내용이 로그로 나간다. 노트 ID를 쿼리스트링에 담아 범위가 수백 노트면 URL 길이 한도에 닿는다 |
| 노트 하나를 경로에 둔다(`GET /internal/v1/notes/{noteId}/transcripts`) | 노트마다 따로 불러야 해 노트를 넘나드는 순위가 사라진다. 챗봇과 같은 결과라는 기준이 깨진다 |
| 검색을 쓸 수 없으면 503 | Service Connect가 5xx를 연달아 받은 태스크를 빼서, 검색 실패 하나로 같은 태스크의 채팅·실시간·분석까지 빠진다. 200에 `available: false` 를 싣는 안은 성공 응답에 실패가 섞여 "없음"과 다시 헷갈린다 |
| 대상을 섞어 한 목록으로 순위를 매긴다 | 대상마다 순위 근거가 달라 합치려면 새 규칙이 필요하다. 이슈가 검색 품질 조정을 범위 밖에 두었다 |
| 점수를 그대로 내보낸다 | 전사·명제·안건은 DAO를 고쳐야 점수가 나온다. 척도가 다른 숫자를 server가 서로 비교할 위험이 있다 |
| 챗봇처럼 모자라면 워크스페이스로 넓힌다 | 범위 강제가 이 이슈의 핵심이다. 넓힐 대상까지 server가 넘겨야 하고, 넓히는 판단은 외부 에이전트가 할 수 있다 |
| 워크스페이스 ID도 받아 거른다 | SQL이 쓰지 않아 아무것도 거르지 못한다. 거르는 척하는 필드가 된다 |
| 승인된 지식을 이번에서 뺀다 | PRD의 "승인된 지식 검색"이 빠진다. `find_scores` 가 이미 있어 추가 비용이 작다 |
| 승인된 지식에 하이브리드 색인을 새로 만든다 | 새 색인과 품질 검증이 필요하다. 이슈가 검색 품질 조정을 범위 밖에 두었다 |
| 모든 경로를 처음부터 검사한다 | server가 헤더를 보내기 전에 배포되면 채팅과 승인 재개가 전부 401이 된다(계약 §4) |
| 토큰이 있으면 검사하고 없으면 통과시킨다 | 그 기간 동안 사실상 인증이 없다. 새 검색 경로까지 열린 채로 남는다 |
| 방향마다 시크릿을 따로 둔다 | 두 서비스가 같은 네트워크 경계와 같은 시크릿 저장소를 써서 나눠도 얻는 격리가 작다. 운영 설정만 늘어난다 |

## 범위 밖

- 검색 품질 조정(가중치, 임계, RRF 계수). 지금 검색을 그대로 쓴다
- 멤버 권한 판정. 허용 범위는 server가 정해 넘긴다([APP-1368](https://linear.app/minswon/issue/APP-1368))
- server가 ai를 부를 때 헤더를 싣는 변경. server 쪽 작업이다. APP-1368에 넣을지 따로 팔지는 server가 정한다
- 운영에서 기존 경로의 검사를 켜는 일. server 배포 뒤 설정 변경으로 한다
- 챗봇 검색을 멤버 단위로 좁히는 일. 챗봇이 워크스페이스로 거르는 문제는 따로 다룬다
- 결과를 사람이 읽을 모양으로 꾸미는 일, 출처와 신뢰 등급을 붙이는 일. server가 맡는다

## 실패와 되돌리기

| 실패 | 감지 | 영향 | 되돌리기 |
|---|---|---|---|
| server가 헤더를 보내기 전에 기존 경로의 검사를 켬 | 꺼진 동안 세던 "토큰 없음" 지표가 0이 아님. 켠 뒤에는 채팅 시작 실패와 ai 401 | 앱 안 챗봇과 승인 재개가 전부 멈춘다 | 설정을 끄고 재시작한다. 데이터 변경이 없어 완전히 되돌릴 수 있다 |
| 안건·지식 색인이 DB 시간 초과 등으로 답하지 않음 | 424 `SEARCH_UNAVAILABLE` | 그 대상 검색만 실패한다. 전사·명제와 같이 어댑터가 `error_mapped(UNAVAILABLE)` 로 저장소 오류를 옮긴다(교차 리뷰에서 찾음) | 다음 호출이 그대로 다시 하면 된다 |
| ai에 시크릿이 설정되지 않음 | 검색 경로가 전부 401 | 외부 에이전트 검색만 안 된다. 기존 경로는 설정이 꺼져 있으면 영향 없다 | 시크릿을 넣고 재시작한다 |
| server가 허용되지 않은 노트 ID를 넘김 | ai는 감지할 수 없다 | 멤버가 볼 수 없는 내용이 검색된다 | **수용한 위험이다.** ai는 받은 범위를 믿고 범위를 정하는 쪽은 server 하나다. APP-1368이 지킨다 |
| 승인된 지식 검색 품질이 낮음 | 비교 대상이 없어 자동으로 감지되지 않는다 | 외부 에이전트가 관련 지식을 놓친다 | **수용한 위험이다.** 운영해 본 뒤 하이브리드 색인을 따로 판단한다 |

이 경로는 읽기 전용이라 데이터가 바뀌는 지점이 없다. 못 되돌리는 지점은 없다.

## 열린 질문

- [ ] 기존 경로의 검사를 운영에서 켜는 시점과 담당. server와 lab의 헤더 추가가 APP-1368, [APP-500](https://linear.app/minswon/issue/APP-500), 새 이슈 중 어디에 들어가는지로 정해진다

## 성공 기준

- [x] 토큰 없이, 또는 틀린 토큰으로 검색 경로 넷 중 어느 것을 불러도 401이다
- [x] 검사 설정을 켜고 토큰 없이 `agent-chats` 를 부르면 401이고, 올바른 토큰을 보내면 기존 챗봇 대화가 그대로 동작한다
- [x] 검사 설정이 꺼져 있으면 토큰 없는 기존 경로 호출이 지금처럼 동작하고, 지표에 한 건이 더해진다
- [x] 노트 A만 범위로 넘기고 노트 B에만 있는 고유한 단어로 전사·명제·안건을 검색해도 노트 B의 항목이 나오지 않는다. 「0건」이 아닌 까닭은 벡터 레인에 거리 문턱이 없어 범위 안 노트 A의 조각은 언제든 걸리기 때문이다
- [x] 같은 질의문 하나, 같은 노트 범위, **같은 `limit`** 에서, 챗봇의 `transcripts.search` · `proposals.search` 가 넓히지 않고 낸 상위 결과와 새 경로의 전사·명제 상위 결과가 같은 순서다. 전사 검색은 레인마다 `limit × 레인 수` 를 읽고 합치므로(`FusedTranscriptReader`) `limit` 이 다르면 상위 순서가 바뀔 수 있다. 개수는 server 가 정해 넘긴다
- [x] 범위(전사·명제·안건은 노트 ID, 승인된 지식은 프로젝트 ID)가 비었으면 400이다
- [x] 한 대상의 검색을 쓸 수 없으면 그 경로만 424(`SEARCH_UNAVAILABLE`)이다. 임베딩 실패와 저장소 장애가 둘 다 여기에 든다. 다른 대상 경로가 200인 것은 경로마다 자기 포트만 불러 구조로 성립하고 따로 판정하지 않는다
- [x] `limit` 이 정책 상한을 넘으면 400이다
- [x] `/health` 는 토큰 없이 200이다

---

## Linear 원문 보존 (2026-11-11)

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1367/에이전트-검색-내부-경로-허용-범위-검색-내부-요청-인증)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

앱 안 챗봇은 전사·확정 발언·승인된 지식을 의미 검색(pgvector)과 키워드 검색(pg_trgm)을 RRF로 합친 하이브리드 검색으로 찾고, 안건은 의미 검색으로 찾는다. 검색 코드는 heymoa-ai의 포트(`TranscriptReader`, `ProposalReader`, `AgendaReader`, `ProjectKnowledgeRepository`) 뒤에 잘 나뉘어 있지만 HTTP 경로가 없어서, heymoa-server의 MCP는 이 검색을 쓰지 못한다. ai가 여는 경로는 `agent-chats` 메시지, 승인 처리, 프롬프트 조회뿐이다.

ai는 들어오는 요청을 인증하지 않고 네트워크 격리에만 기댄다(`presentation/app.py`). 검색 범위도 워크스페이스 경계까지만 거른다. 외부 에이전트가 쓰는 검색을 열려면 server가 멤버가 볼 수 있는 범위를 넘기고, ai는 그 범위 안에서만 찾아야 한다.

이 이슈가 끝나면 server가 "이 노트·프로젝트 안에서 이 질문으로 찾아 달라"고 요청해 앱 안 챗봇과 같은 검색 결과를 받는다. 인증 없는 요청은 ai의 어느 내부 경로에도 닿지 않는다.

## 하는 것

- [ ] **허용 범위 검색 경로**: server가 부르는 내부 검색 경로를 연다. 요청은 질의문, 검색 대상(전사·확정 발언·승인된 지식·안건 중 선택), 허용 범위(노트 ID 목록, 프로젝트 ID 목록), 결과 수를 받는다
- [ ] **범위 강제**: 허용 범위가 비어 있으면 거부한다. 어느 대상에서도 범위 밖 결과를 돌려주지 않는다. 전사·확정 발언·안건은 노트 ID로, 승인된 지식은 프로젝트 ID로 거른다
- [ ] **결과 모양**: server가 출처와 신뢰 등급을 붙일 수 있도록 대상 종류, 노트 ID, 발화 시각, 항목 ID, 점수를 돌려준다. 응답을 사람이 읽을 모양으로 꾸미는 일은 server가 맡는다
- [ ] **내부 요청 인증**: ai의 모든 내부 경로에 내부 토큰 검사를 붙인다. 토큰이 없거나 틀리면 401을 돌려준다. 앱 안 챗봇의 기존 경로(`agent-chats`, `approvals`)도 같은 검사를 거친다
- [ ] **계약 미러**: 새 경로와 인증 헤더를 docs `contracts/`의 server↔ai 계약에 반영한다

## 안 하는 것

* 검색 품질 조정(가중치, 임계값, RRF 계수). 같은 질문에 앱 안 챗봇과 같은 결과를 내는 것이 목표라 지금 검색을 그대로 쓴다
* 멤버 권한 판정. 허용 범위는 server가 정해서 넘긴다(<issue id="13e9f928-4d51-491c-a377-d5b753c10feb" label="APP-1368" href="https://linear.app/minswon/issue/APP-1368/외부-에이전트-mcp-도구-확장-검색-회의-요약과-안건-할-일-변경-상태-변경-위임" />)
* 앱 안 챗봇 검색을 멤버 단위로 좁히는 일. 챗봇 검색이 워크스페이스 경계로 거르는 문제는 이번 경로와 따로 다룬다

## 완료 기준

- [ ] 내부 토큰 없이 ai 내부 경로를 부르면 401이 돌아온다. 올바른 토큰을 보내면 기존 챗봇 대화가 그대로 동작한다
- [ ] 노트 A만 허용 범위로 넘기고 노트 B에만 있는 고유한 단어로 검색하면 결과가 0건이다
- [ ] 같은 질의문과 범위에서 챗봇의 `transcripts.search`·`proposals.search` 상위 결과와 새 경로의 상위 결과가 같다
- [ ] 허용 범위가 빈 요청은 거부된다
- [ ] `uv run pytest`가 통과한다

## 위험과 열린 질문

* 운영 server가 ai를 부를 때 내부 토큰을 보내지 않으면, 검사를 켜는 순간 앱 안 챗봇이 멈춘다. 착수 전에 운영 설정에서 server가 토큰을 보내는지 확인한다. 필요하면 검사를 설정값으로 켤 수 있게 만들고 server 배포 뒤에 켠다.

---

* 선행: 없음
* 후속: <issue id="13e9f928-4d51-491c-a377-d5b753c10feb" label="APP-1368" href="https://linear.app/minswon/issue/APP-1368/외부-에이전트-mcp-도구-확장-검색-회의-요약과-안건-할-일-변경-상태-변경-위임" />
* PRD: docs `projects/PRO-68-에이전트-검색과-할-일-데스크톱-CLI/prd.md`
* 우선순위: 이슈 사이에 먼저 할 근거가 없어 Medium으로 두었다

Source: PRO-68-I01 · docs `projects/PRO-68-에이전트-검색과-할-일-데스크톱-CLI/docs/issues/PRO-68-I01-ai-internal-search.md` @ `515e2e6`
```

### Linear 댓글 원문

#### 댓글 aa22ef47-b821-469e-bcf5-ee1a2979a368

```json
{
  "id": "aa22ef47-b821-469e-bcf5-ee1a2979a368",
  "attachments": [],
  "createdAt": "2026-10-22T15:04:53.112Z",
  "updatedAt": "2026-10-22T15:04:53.016Z",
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
**⑤ 완료**

PR: https://github.com/team-minswon/heymoa-ai/pull/283 → `pro-68/에이전트-검색과-할-일-데스크톱-CLI` squash `314ba9f8`
spec: docs#275 병합(`40d52d4`) · 계약 미러: docs#276 (검토 대기)

**된 것**
- `POST /internal/v1/{transcripts,proposals,agendas,knowledge}/search` 가 받은 노트·프로젝트 범위 안에서만 찾고 순위를 돌려줍니다. 검색 불가는 424 `SEARCH_UNAVAILABLE` 입니다(임베딩·저장소 장애 모두). 단위·Postgres 통합 테스트로 spec 성공 기준을 전부 판정했습니다
- ai 내부 경로의 `X-Internal-Token` 검사. 검색은 항상, 기존 경로는 `INTERNAL_AUTH_ENFORCED` 를 켤 때만(기본 꺼짐), 꺼진 동안 `heymoa.internal_auth.rejected` 로 셉니다
- 짝 검사 현행화(모델 대역의 관계 응답, 회의 확정의 프로젝트 선택). 최신 server dev 이미지와 103건 통과
- 검사 넷 통과(pytest 5343), Codex 교차 리뷰 2회(1회차 P2 1건 수용, 2회차 0건)

**안 된 것**
- 계약 미러 docs#276 은 정본 영역이라 사람의 검토·병합이 필요합니다
- 기존 경로 검사를 운영에서 켜는 일. server·lab 이 헤더를 싣는 작업이 먼저이고, APP-1368·APP-500·새 이슈 중 어디서 할지는 열려 있습니다
- 짝 검사가 낡은 이미지로 조용히 도는 문제(ai `heymoa-ai:local` 빌드 시점을 대조하지 않음)는 이번에 고치지 않았습니다

**설계와 달라진 것**
- 검색 불가 응답을 503 → 424 로(③에 기록). spec 성공 기준 두 문구를 실측에 맞춰 고쳤습니다: 「0건」→「범위 밖 노트가 안 나온다」, 챗봇과 같은 순서는 「같은 `limit` 에서」
```

#### 댓글 e455a443-a655-479e-a67c-fe4d77e2a5a4

```json
{
  "id": "e455a443-a655-479e-a67c-fe4d77e2a5a4",
  "attachments": [],
  "createdAt": "2026-10-22T12:14:40.974Z",
  "updatedAt": "2026-10-22T12:14:40.945Z",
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
**① 착수**

브랜치 `feat/app-1367/internal-search` ← `pro-68/에이전트-검색과-할-일-데스크톱-CLI`(PRO-68 첫 APP 이라 `dev` 에서 새로 만들었습니다). plan: `docs/issues/APP-1367-internal-search/plan.md` @ `ee854a34`, spec `6539403` 기준입니다.

순서: ① `NoteScopeVo` 의 안 쓰는 워크스페이스 필드 제거 → ② 두 축 순위 합치기 공유 → ③ 검색 유스케이스와 `limit` 정책 → ④ 내부 토큰 검사(기존 경로는 기본 꺼짐·지표만) → ⑤ 검색 경로 넷 → ⑥ 실패 경로 테스트. 마지막에 검사 넷과 짝 검사(`pair`)를 돌립니다.

기존 경로 응답 목록의 401 문서화는 검사를 켜는 작업과 함께 하기로 했습니다. 계약 미러는 `/moa:finalize` 에서 반영합니다.
```

#### 댓글 b019db33-2844-4b3a-b16f-049c3c4c6815

```json
{
  "id": "b019db33-2844-4b3a-b16f-049c3c4c6815",
  "attachments": [],
  "createdAt": "2026-10-22T12:12:45.463Z",
  "updatedAt": "2026-10-22T12:12:45.445Z",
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
**③ 설계 변경**

spec: docs `docs/app-1367/internal-search` @ `6539403` (이전 `22e6d55`)

- 검색을 쓸 수 없을 때의 응답을 503에서 **424 `SEARCH_UNAVAILABLE`** 로 바꿨습니다. Service Connect 프록시가 5xx를 30초에 다섯 번 받은 태스크를 빼기 때문에, 임베딩이 잠깐 멈춘 동안의 검색 실패로 같은 태스크의 채팅·실시간·분석까지 빠질 수 있었습니다. `CAPACITY` 를 429로 둔 것과 같은 이유입니다
- plan 검토 중 코드(`presentation/exception_handlers.py`)와 대조해서 찾았습니다
```

#### 댓글 75df727b-b712-468f-8c68-243b044b0240

```json
{
  "id": "75df727b-b712-468f-8c68-243b044b0240",
  "attachments": [],
  "createdAt": "2026-10-22T12:01:18.470Z",
  "updatedAt": "2026-10-22T12:01:18.381Z",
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
**② 설계 확정**

spec: docs `docs/app-1367/internal-search` @ `22e6d55` — `projects/PRO-68-에이전트-검색과-할-일-데스크톱-CLI/spec/APP-1367/spec.md` (계약 제안은 같은 폴더 `docs/openapi.yaml`)

**정한 것**
- 대상별 경로 넷입니다: `POST /internal/v1/{transcripts|proposals|agendas|knowledge}/search`. 질의문과 범위는 본문에 싣습니다. GET 은 질의문이 접근 로그에 남고 노트 수에 URL 한도가 걸려 버렸습니다
- 범위는 받은 노트 ID(지식은 프로젝트 ID) 안으로 고정하고 ai 는 넓히지 않습니다. 넓힐지는 외부 에이전트가 정합니다. 워크스페이스 ID 는 받지 않습니다
- 응답은 점수 대신 그 대상 안의 순위만 줍니다. 본문은 전사 조각만 싣고, 명제·안건·지식은 ID·판만 줘서 server 가 정본에서 읽습니다
- 승인된 지식은 기존 `find_scores` 의 `surface`·`semantic` 순위를 합쳐 찾습니다
- `limit` 은 정책 값으로 기본값과 상한을 두고, 상한을 넘으면 400 입니다. 검색을 쓸 수 없으면 그 경로만 503 입니다
- 인증은 ai→server 와 같은 `X-Internal-Token` · 같은 시크릿입니다. 검색 경로는 처음부터 필수, 기존 경로(`agent-chats`·`approvals`·`prompts`)는 설정값으로 켜고 기본은 꺼짐입니다. 꺼진 동안에도 토큰 없는 요청을 지표로 셉니다. `/health` 는 검사하지 않습니다

**이슈 본문과 달라진 것**
- 챗봇은 승인된 지식을 질의로 검색하지 않고 목록으로 읽습니다. "챗봇과 같은 결과" 비교는 전사·명제만, 같은 범위·넓히지 않은 조건에서 합니다
- "점수"는 "순위"로 바꿨습니다

**일부러 안 한 것**
- 검색 품질 조정, 멤버 권한 판정(APP-1368), server·lab 이 헤더를 싣는 변경, 운영에서 기존 경로 검사를 켜는 일

**열린 질문**
- server·lab 의 헤더 추가를 APP-1368, APP-500, 새 이슈 중 어디서 할지 정해야 기존 경로 검사를 켤 시점이 정해집니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1367",
  "uuid": "21ce7af1-301f-4d43-898e-53fd8574e0ad",
  "title": "에이전트 검색 내부 경로 — 허용 범위 검색 · 내부 요청 인증",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1367/에이전트-검색-내부-경로-허용-범위-검색-내부-요청-인증",
  "gitBranchName": "feature/app-1367-에이전트-검색-내부-경로-허용-범위",
  "createdAt": "2026-10-22T08:39:13.530Z",
  "updatedAt": "2026-10-27T05:47:53.399Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T15:04:50.223Z",
  "startedAt": "2026-10-22T08:44:09.148Z",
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
      "id": "ae040634-316e-4ed8-9b25-ce6b600e024c",
      "title": "[APP-1367] 에이전트 검색 내부 경로와 내부 요청 인증",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/290"
    },
    {
      "id": "6a9a1ab7-9719-4ff7-af46-537b146df972",
      "title": "APP-1367 아티팩트 (URL)",
      "subtitle": "Try out Artifacts created by Claude users",
      "url": "https://claude.ai/artifact/KmLtZjMDpaBG1xF9X9cXcW"
    },
    {
      "id": "93e31be7-c487-4783-9d1a-364882f74a53",
      "title": "APP-1367 아티팩트 (파일)",
      "subtitle": null,
      "url": "https://uploads.linear.app/55cc7f65-2255-4795-9c50-a83811630c40/2c427e43-4ecc-428d-b4ba-8653a0702e10/bc48c6ec-90eb-4133-9759-413ac830c241?signature=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJwYXRoIjoiLzU1Y2M3ZjY1LTIyNTUtNDc5NS05YzUwLWE4MzgxMTYzMGM0MC8yYzQyN2U0My00ZWNjLTQyOGQtYjRiYS04NjUzYTA3MDJlMTAvYmM0OGM2ZWMtOTBlYi00MTMzLTk3NTktNDEzYWM4MzBjMjQxIiwiaWF0IjoxNzk0MzgzNTE0LCJleHAiOjE3OTQzODM4MTR9.Tnk0Jc1r6v6-UOcNC8VmyahUKJYEMKwx8TNAPDpxleg"
    },
    {
      "id": "9ad09cef-7f84-4016-91fd-5813fd5944c0",
      "title": "[APP-1367] 계약 미러: 외부 에이전트 검색 경로와 내부 토큰",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/276"
    },
    {
      "id": "622dcde9-2f14-41d6-91fd-f5fef702c082",
      "title": "[APP-1367] 에이전트 검색 내부 경로와 내부 요청 인증 설계",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/275"
    },
    {
      "id": "2ddbd91c-eb59-4aaf-9c51-eab944223bf2",
      "title": "[APP-1367] 에이전트 검색 내부 경로와 내부 요청 인증",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/283"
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
      "startedAt": "2026-10-22T08:39:13.530Z",
      "endedAt": "2026-10-22T08:44:09.158Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-22T08:44:09.158Z",
      "endedAt": "2026-10-22T15:04:50.254Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T15:04:50.254Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "project": "[PRO-68] 에이전트 검색과 할 일 관리",
  "projectId": "7dfed331-6859-4de2-8345-4b5082d67f42",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [
      {
        "id": "APP-1368",
        "title": "외부 에이전트 MCP 도구 확장 — 검색 · 회의 요약과 안건 · 할 일 변경 · 상태 변경 위임"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1463",
        "title": "MCP 검색 도구 — 전사 · 명제 · 안건 · 지식 · 회의록 항목"
      },
      {
        "id": "APP-1462",
        "title": "회의록 항목 색인 축 — 승인 사건 따라잡기 · 검색 경로"
      }
    ],
    "duplicateOf": null
  }
}
```
