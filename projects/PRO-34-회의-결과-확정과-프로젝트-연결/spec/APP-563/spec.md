# 회의 뒤 분석 흐름의 서버 계기와 이력

> 화자 분리가 끝나면 서버가 회의 분석 → 검토본 → 저장 뒤 재점검 → 그래프 편입을 차례로 부르고, 사람은 검토에서 고치고 저장만 한다. 원본·사람 수정·관계 변화는 저장 시간 순으로 남는다.

- 이슈: [APP-563](https://linear.app/minswon/issue/APP-563)
- 프로젝트: [PRO-34 회의 결과 확정과 프로젝트 연결](../../prd.md)
- 영향받는 서비스: heymoa-server · heymoa-ai · heymoa-web
- 계약 변경: `contracts/specs/openapi3-server.yml` 의 `POST /v1/notes/{noteId}/approval` 본문 축소, 흐름 상태 조회·단계 재요청 경로 추가, 검토 항목 이력·담당·기한 모양, 승인 항목 revision 내부 조회 추가, 관계 조회의 종료 시각, `POST /v1/notes/{noteId}/analyses`·`/internal/v1/callbacks/analyses/{analysisId}` 제거. `contracts/specs/openapi3-ai.yml` 의 분석 기준 날짜·`approvalVersion`·재점검 입력은 heymoa-ai 소유라 [APP-569](https://linear.app/minswon/issue/APP-569)가 반영한다
- 근거 계약·ADR: `contracts/README.md` · `contracts/specs/openapi3-ai.yml` · `contracts/specs/openapi3-server.yml` · `contracts/server-ai.md` · [상태와 전이](../../docs/state.md) · [계약 변경 제안](../../docs/contract.md) · [마이그레이션](../../docs/migration.md) · [출시와 되돌리기](../../docs/rollout.md) · [APP-462 spec](../APP-462/spec.md)
- 읽은 문서: docs `origin/main @ a85a469` · `origin/docs/pro-34/specs @ d900ce8` · heymoa-server `pro-34/회의-결과-확정과-프로젝트-연결 @ ac6ae794` · heymoa-ai `pro-34/meeting-results-project-links @ 2ad48e56` · Linear APP-563 본문·댓글

## 문제

heymoa-server `pro-34` 에는 회의 뒤 흐름의 단계별 처리 코드가 있지만 단계를 잇는 호출이 없다.

| 단계 | 처리 코드 | 지금 부르는 곳 |
|---|---|---|
| 회의 종료 | `EndMeetingService` | 구형 `AnalysisJob` 을 만들고 컨트롤러가 `dispatchAsync` 로 `/internal/v1/analyses` 를 부른다 |
| 화자 분리 결과 `SUCCEEDED` | `ReceiveDiarizationResultService` | 저장만 하고 이벤트를 내지 않는다 |
| 회의 분석 요청 보관·전송 | `CaptureMeetingAnalysisRequestService` · `DispatchMeetingAnalysisRequestHandler` | 테스트뿐. 전송을 거는 스케줄러·리스너가 없다 |
| 회의 분석 콜백 | `MeetingAnalysisCallbackController` | 원문을 `meeting_analysis_requests.callback_body` 에 저장한다. 영역은 `MeetingAnalysisRegion` 의 RELATIONS·EVALUATION 뿐이고 `heymoaAiReader` 가 모르는 필드를 400 으로 거절한다 |
| 검토본 생성 | `CreateMeetingReviewService` | 사용자가 `POST /v1/notes/{noteId}/meeting-review` 를 부를 때 |
| 확정 | `ApproveMeetingReviewHandler` | 사람이 고른 relations·updates·additions 를 받는다. 커밋 뒤 AI 를 부르지 않는다 |

그 밖의 사실.

- **사람이 고치면 확정이 거절된다.** `SOURCE_CHANGED` 는 현재 원본·검토본 스냅샷·승인 지식으로 비교 요청 본문을 다시 만들어 보관 본문과 대조하고, `ReadMeetingRelationsReadinessHandler` 는 분석 요청의 검토본 판이 지금 판과 다르면 `REVIEW_STALE` 이다. 항목을 고치면 검토본 판이 오른다.
- 검토 항목 수정은 행을 덮어쓴다(`MeetingReviewItemRecord`). 이전 내용이 남지 않는다.
- 승인 관계는 이력 표가 없다. 옛 판을 가리키던 관계를 `ApprovedKnowledgeRelation.retire()` 로 `current=false` 로만 바꿔 언제 끝났는지 모른다. 항목 이력 표 `approved_knowledge_item_revisions` 는 쓰기만 하고 읽는 곳이 없다.
- 회의 분석 요청 본문에 날짜가 없고, 요청 표에 상태·전송 시각 칼럼이 없으며, 새 요청의 재시도·시간 초과 설정이 없다.
- 비교 요청 입력은 프로젝트 승인 원본 전체다(`ProjectComparisonRequestWriter`).
- 챗봇 노트 맥락(`GetInternalNoteContextService`)과 워크스페이스 노트 목록(`InternalAgentContextQueryDaoImpl`)은 구형 `analysis_jobs` 결과를 읽는다.

## 설계

### 흐름

```mermaid
sequenceDiagram
    participant D as 화자 분리 수신
    participant S as heymoa-server
    participant AI as heymoa-ai
    participant W as heymoa-web
    D->>S: 결과 SUCCEEDED 저장 · 완료 이벤트
    Note over S: 커밋 뒤 요청 행 보관(분석 기준 날짜 · approvalVersion)
    S->>AI: POST meeting-analyses
    AI-->>S: 202 영수증 → runId 묶기
    AI->>S: 분석 콜백
    Note over S: 같은 트랜잭션에서 검토본 생성
    W->>S: 항목 수정(이력 행 추가)
    W->>S: 저장 POST approval
    Note over S: 검토본 동결 · 확정 기록. 승인 지식은 아직 안 씀
    S->>AI: POST project-analyses (COMPARISON = 재점검)
    AI->>S: 재점검 콜백
    Note over S: 같은 트랜잭션에서 편입 · 승인 판 +1
    rect rgb(255, 240, 240)
    Note over S,AI: 요청 행이 없거나 runId 가 빈 채 남으면 스위퍼가 다시 보낸다
    end
```

### 계기와 전송

- `ReceiveDiarizationResultService` 가 `SUCCEEDED` 를 저장하는 트랜잭션에서 화자 분리 완료 이벤트를 낸다. `CreateDiarizationJobOnMeetingEnd` 가 잡을 만들지 않는 노트(pyannote 꺼짐·소리 없음)는 회의 종료 이벤트가 그 역할을 한다.
- 이벤트의 AFTER_COMMIT 에서 `CaptureMeetingAnalysisRequestService` 로 요청 행을 보관하고 `DispatchMeetingAnalysisRequestHandler` 로 보낸다. 요청 영역은 RELATIONS·EVALUATION·SUMMARY 다.
- 킥이 유실돼도 흐름이 멈추지 않게 스케줄러가 두 가지를 다시 처리한다 — 요청해야 하는데 요청 행이 없는 노트, runId 가 빈 요청 행. 방식은 원장 `TranscriptAnalysisPublishScheduler` 의 킥+스위퍼를 따르고 주기·배치는 정책 설정이다. 재점검 요청도 같은 스케줄러가 본다.
- 일단 순차다. 노트의 최신 요청이 종결 전이면 새 요청을 만들지 않는다.
- **분석 기준 날짜**는 요청 행을 보관할 때 `Asia/Seoul` 로 잘라 본문에 넣는다. 재전달은 보관 본문을 그대로 쓰므로 날짜가 바뀌지 않는다.
- 회의 분석·재점검 요청 본문에 프로젝트 `approvalVersion` 을 싣는다. **별도 반영 신호는 두지 않는다.** heymoa-ai 는 자기 색인이 이 판보다 낮으면 내부 지식 조회로 따라잡은 뒤 검색한다.
- 두 필드의 이름·위치는 `openapi3-ai.yml` 이 정하고 APP-569 가 반영한다. `additionalProperties: false` 라 서버가 먼저 보내면 AI 가 거절하므로 같은 `pro-34` 병합에 들어간다.
- 화자 분리 `FAILED` 는 분석을 요청하지 않는다. 다시 요청하면 기존 화자 분리 복구 흐름을 거친 뒤 분석을 요청한다.

### 분석 결과와 검토본

- 콜백 리더가 SUMMARY 영역과 할 일의 담당·기한(미정과 후보 포함), 충돌 판정을 받는다. AI 가 이 필드를 싣기 전에 서버가 받을 준비를 해야 한다 — 지금 리더는 모르는 필드·영역을 400 으로 거절한다.
- 콜백 원문을 정본으로 두는 지금 방식을 유지한다. 충돌 판정·후보를 따로 표로 풀지 않고 검토 조회가 최신 성공 결과를 읽어 항목 옆에 싣는다. 수신 때는 화자 참조가 요청의 `speakers` 에 있는지, 충돌 대상이 존재하는 승인 항목 revision 인지만 대조한다.
- 성공 콜백을 저장하는 트랜잭션에서 검토본을 만든다(`CreateMeetingReviewService` 재사용, 이미 있으면 유지). 항목 1판은 원장 명제와 AI 가 확정 값으로 낸 담당·기한이다. 공개 `POST …/meeting-review` 생성 경로는 없앤다.
- **담당**은 화자 참조 · 이름 원문 · 없음 중 하나, **기한**은 날짜 · 없음이다. 지금의 `assignee_text`·`due_text` 문자열을 이 모양으로 바꾼다. 미정 후보는 분석 결과에만 남고 검토·승인 항목으로 옮기지 않는다. 화자 참조의 형식은 `MeetingAnalysisPayloadFactory` 가 요청에 쓰는 화자 id 를 그대로 쓴다.
- 조회는 화자 참조를 `speaker_assignments`·발화별 지정의 현재 참여자 이름으로 풀어 내려준다. 화자를 편집해도 AI 를 다시 부르지 않는다.

### 사람 수정 revision

- `PATCH …/meeting-review/items/{itemId}` 는 지금처럼 현재 행을 CAS 로 고치고, 고친 판을 항목 이력 행으로 더한다. 1판(분석 원본)도 검토본을 만들 때 이력 행으로 남긴다. 승인 항목의 `approved_knowledge_item_revisions` 와 같은 방식이다.
- 이력 행은 작성 출처(분석·사람)와 저장 시각을 갖는다. 검토 조회는 원본 판과 최신 판을 구분해 싣는다.

### 저장(확정)

- 경로는 `POST /v1/notes/{noteId}/approval` 그대로다. 본문에서 `comparison`·`relations`·`updates`·`additions` 를 빼고 요청 ID·검토본 ID·검토본 판만 받는다. web 이 부르는 `meeting-approval` 은 서버 경로에 맞춘다.
- 검사: 회의 시작자·회의 종료(기존) → 검토 가능(최신 분석 요청의 성공 콜백) → **최신 분석 요청의 `source_snapshot` 과 현재 원본이 같다**(다르면 `SOURCE_CHANGED`) → 검토본 판 CAS. 분석 요청 뒤 검토본 판이 올랐다는 이유로 거절하지 않는다.
- 한 트랜잭션에서 검토본을 동결하고 확정 기록(`meeting_approvals`: 확정자·요청 ID·검토본 판)을 남긴다. 승인 항목·관계·승인 판은 여기서 쓰지 않는다. 같은 요청 재전송·다른 본문 재확정의 규칙은 APP-462 그대로다.
- 커밋 뒤 재점검 요청을 보관·전송한다.

### 재점검과 편입

- 재점검은 `project_analysis_requests` 의 COMPARISON 목적을 그대로 쓴다. 이미 회의+검토본 입력, 추가·갱신·관계 결과, 참조·근거 수신 검증을 갖고 있어서다. 재점검 범위는 회의 전체이고, 입력은 회의 원본 + 동결 검토본의 최종 revision(사람이 고친 항목 표시) + `approvalVersion` 이다. **프로젝트 승인 원본 전체는 싣지 않는다** — AI 가 내부 지식 조회로 읽는다.
- 재점검 콜백을 `ReceiveProjectComparisonCallbackService` 로 검증한 뒤 같은 트랜잭션에서 편입한다. 결과의 additions·updates·relations 를 `ApproveMeetingReviewHandler` 의 적용 단계(포함 항목이 정확히 한 번 나오는 판정 완료 규칙, 끝점 해소, 승인 판 CAS)로 반영하고, 확정 기록에 편입 완료 시각·승인 판·검토→승인 매핑을 채운다.
- 재점검은 사람 revision 을 덮지 않는다. 새 승인 항목의 내용·담당·기한은 동결 검토본 최종 revision 에서 가져오고, 결과의 내용 변경은 이전 회의의 기존 승인 항목에만 적용한다.
- 요청 뒤 다른 회의의 편입으로 승인 판이 바뀌었으면 편입하지 않고 새 판으로 재점검을 다시 요청한다. 자동 재요청 횟수 상한은 정책이고, 넘으면 연결 실패다.
- 결과가 판정 완료 규칙이나 참조 검증을 어기면 일부만 편입하지 않고 연결 실패로 둔다. 콜백 원문은 그 요청 행에 남는다.

### 흐름 상태

상태 칼럼을 두지 않고 조회 때 아래를 위에서부터 읽어 처음 맞는 것을 상태로 돌려준다. 새로 저장하는 사실은 확정 기록의 편입 완료 시각 하나다.

| 순서 | 읽는 사실 | 상태 |
|---|---|---|
| 1 | 확정 기록에 편입 완료 시각이 있다 | 완료 |
| 2 | 최신 재점검 요청의 실패 콜백·편입 거절, 또는 콜백 없이 보관 시각 + 재점검 상한 초과 | 연결 실패 |
| 3 | 검토본이 동결됐다 | 재점검 중 |
| 4 | 최신 분석 요청의 성공 콜백 | 검토 가능 |
| 5 | 최신 분석 요청의 실패 콜백, 콜백 없이 보관 시각 + 분석 상한 초과, 또는 화자 분리 `FAILED` | 분석 실패 |
| 6 | 최신 분석 요청이 있고 콜백이 없다 | 분석 중 |
| 7 | 그 밖 | 화자 분리 중 |

- 두 상한은 정책 설정이고 값은 [상태와 전이](../../docs/state.md) 관측의 실측 뒤 정한다.
- 상태는 최신 요청만 보므로 늦게 온 옛 콜백은 그 요청 행에만 저장되고 상태를 되돌리지 않는다.
- 공개 경로는 흐름 상태 조회 하나, 분석 실패·연결 실패의 재요청 둘이다. 재요청은 회의 시작자만, 해당 실패 상태에서만 새 요청 ID 로 요청 행을 만든다. 경로 이름은 서버 문서화 테스트의 생성 계약이 정한다.
- 상태별 노트 수 지표는 같은 판정으로 센다.

### 승인 지식 이력

- 관계 행에 종료 시각과 종료시킨 확정 기록 두 칼럼을 더하고 `retire()` 가 채운다. 관계는 내용이 바뀌지 않고 현재성만 끝나므로, 시각 T 의 관계는 생성 시각 ≤ T < 종료 시각인 행이다. 유효 구간 칼럼은 두지 않는다.
- 내부 조회에 승인 항목 revision 목록 GET 하나를 더한다(`approved_knowledge_item_revisions` 를 읽는다). 권한·`approvalVersion` 고정 규칙은 기존 지식 조회를 따른다. 이슈 댓글의 AI 채팅 도구가 소비자다.
- `GET …/knowledge/relations` 의 `currentOnly=false` 응답에 종료 시각을 싣는다.

### 챗봇 노트 맥락

| 노트 | `analysis` 에 싣는 것 |
|---|---|
| 검토본이 없고 구형 결과만 있다 | 구형 결과(지금과 같다) |
| 분석 전 | 없음. 전사와 후보 원장만(회의 중과 같다) |
| 검토 가능 ~ 확정 전 | 검토본 최신 revision 의 포함 항목과 SUMMARY, 승인 전 표시 |
| 확정 뒤 | 동결 검토본 최종 revision 의 포함 항목과 SUMMARY |

- 확정 전 내용은 그 노트의 맥락 조회에서만 읽힌다. 프로젝트 지식 조회와 충돌 후보는 승인 지식만 읽으므로 섞이지 않는다.
- 응답의 `analysis{overview, actionItems, decisions}` 모양은 유지하고 채우는 원천만 바꾼다. 승인 전 여부 필드 하나를 더한다.
- 워크스페이스 노트 목록의 분석 여부 판정도 새 흐름의 검토본을 포함한다.

### 구형 분석 생성 제거

| 없앤다 | 남긴다 |
|---|---|
| `EndMeetingService` 의 `AnalysisJob` 생성과 `dispatchAsync`, `RequestAnalysisService`, `POST /v1/notes/{noteId}/analyses`, `AnalysisDispatchHandler`, `HeymoaAiApi` 의 `/internal/v1/analyses`, `AnalysisCallbackController`, `PersistAnalysisResultService`, `RetryStaleAnalysisJobsService`·`AnalysisWatchdogScheduler`·`AnalysisProperties.watchdog` | `GET /v1/notes/{noteId}/analyses/latest`, `findLatestSucceededResultByNoteId`, `analysis_jobs` 행, `ai.callbackBaseUrl` |

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 저장 트랜잭션에서 포함 항목을 전부 승인 항목으로 만들고 재점검은 관계만 더한다 | 재언급·보강도 새 노드가 생겨 같은 할 일이 중복 노드로 남고, 승인 적용 Handler 를 둘로 쪼개야 한다 |
| 편입 커밋 뒤 서버가 AI 에 반영 신호를 보낸다 | 신호 행·재시도·순서 역전 방어가 양쪽에 생기고, 신호가 늦으면 여전히 충돌 후보를 놓친다 |
| AI 가 승인 판을 주기적으로 폴링한다 | 주기만큼 지연되고 빈 호출이 쌓인다. 요청에 판이 실리면 필요한 순간에 알 수 있다 |
| 노트 흐름 상태 칼럼 | 원본 사실과 상태가 두 벌이 되고, 늦은 콜백이 상태를 되돌리지 않게 막는 코드가 전이마다 필요하다 |
| 확정 전 챗봇 맥락에 후보 원장만 싣는다 | 분석이 끝난 뒤 사람이 고친 내용이 확정 전까지 챗봇에 안 보인다 |
| 관계 revision 표를 따로 둔다 | 관계 행은 내용이 바뀌지 않아 종료 두 칼럼으로 같은 복원이 된다 |
| 충돌 판정을 표(`CONFLICT_FINDING`)로 푼다 | 콜백 원문에 이미 있고 원문을 정본으로 두는 규칙과 두 벌이 된다. 조회가 원문을 읽으면 충분하다 |
| 재점검 입력에 프로젝트 승인 원본 전체를 싣는다 | 프로젝트가 커지면 입력 한도에 걸린다([아키텍처 변경 제안](../../docs/architecture.md)). AI 가 판을 보고 읽는 결정과 겹친다 |
| 확정 대조를 검토본 판으로 유지한다 | 사람이 고치기만 해도 거절된다 |
| 새 재점검 목적과 경로를 만든다 | COMPARISON 이 회의+검토본 입력, 추가·갱신·관계 결과, 수신 검증을 이미 갖는다 |
| 전송을 확정·콜백 트랜잭션 안에서 동기로 부른다 | 모델 호출을 트랜잭션에 넣지 않는다는 APP-462 결정과 어긋나고, 전송 실패가 저장을 되돌린다 |
| 서버 확정 경로를 web 의 `meeting-approval` 로 바꾼다 | 서버 계약은 코드 생성물이 원본이고 web 은 소비자다 |

## 범위 밖

- 담당·기한 매핑, 충돌 판정, 재점검·회의 간 관계의 의미 판단과 `openapi3-ai.yml` 반영 — APP-569
- 검토·저장 화면, 흐름 상태 표시 — APP-464
- 세 서비스를 함께 띄우는 통합 테스트 공간과 화자 분리 흉내 장치 — PRO-34 밖
- 확정 뒤 재수정·재확정 — APP-462 결정 유지
- 공개 개념 요약 경로 — APP-464 가 계약에 넣을지 정한다
- 유효 구간, 커뮤니티, 원본 회의 삭제 정책
- 제품 모델·결정 원장의 "사람이 관계를 검토한다" 문장 정리 — docs `product/` 는 사람이 별도 PR

## 실패와 되돌리기

| 실패 | 감지 | 결과와 복구 |
|---|---|---|
| 화자 분리 완료 뒤 요청 보관 트랜잭션 실패 | 스위퍼가 요청 행 없는 노트를 찾는다 | 다음 주기에 보관·전송 |
| AI 전송 실패·서버 재시작 | runId 가 빈 요청 행 | 스위퍼가 같은 요청 ID 로 다시 보낸다 |
| 분석 콜백이 안 온다 | 보관 시각 + 분석 상한 초과 | 분석 실패. 회의 시작자가 재요청 |
| 분석 뒤 원본이 바뀌었다 | 확정 때 `source_snapshot` 대조 | `SOURCE_CHANGED` 거절, 검토본 유지 |
| 확정 트랜잭션 중간 실패 | 예외 | 전체 롤백, 검토본·사람 revision 유지 |
| 재점검 실패·상한 초과·결과 검증 실패 | 흐름 상태 판정 | 연결 실패, 확정 유지, 원문 보관. 재요청 |
| 편입 사이 승인 판 경합 | 편입 CAS | 새 판으로 자동 재요청, 상한을 넘으면 연결 실패 |
| AI 색인이 편입보다 늦다 | 요청의 `approvalVersion` | AI 가 읽을 때 따라잡는다. 첫 분석이 그만큼 느려진다 |

- 감지하지 못할 수 있는 것: 상한이 실측 전이라 너무 길면 멈춤을 늦게 본다.
- 사용자가 수용한 위험: 재점검이 실패한 동안 그 회의 항목은 프로젝트 지식과 다음 충돌 판정에 없다. 판 경합 재요청만큼 모델 비용이 는다.
- 되돌리기: 코드는 세 레포의 `pro-34` 를 함께 되돌린다([출시와 되돌리기](../../docs/rollout.md)). 스키마는 운영 전인 `V46` 에 고쳐 넣으므로 옮길 행이 없다. **운영에서 편입이 쌓인 뒤에는 스키마를 되돌릴 수 없어** 코드만 되돌린다. 구형 결과 행은 지우지 않는다.

## 열린 질문

- [ ] 분석 뒤 원본이 바뀌어 다시 분석할 때 사람 revision 을 새 검토본에 어떻게 잇나. 명제 원장 ID 로 항목을 대응할 수 있는지 회의 종료 뒤 늦게 확정되는 전사가 실제로 얼마나 나오는지 보고 정한다
- [ ] 분석·재점검 상한, 판 경합 자동 재요청 횟수, 스위퍼 주기의 값. dev 실제 회의의 경과 시간 분포로 정한다
- [ ] 재점검 결과가 판정 완료 규칙을 어길 때 사람이 할 수 있는 것이 재요청뿐이다. AI 결과의 규칙 위반 빈도를 APP-569 eval 로 본 뒤 부분 편입이 필요한지 정한다

## 성공 기준

- [ ] 회의를 끝내고 화자 분리 `SUCCEEDED` 를 흉내 내면 사람 조작 없이 회의 분석 요청 행이 생기고 AI 로 전송되며, 성공 콜백 뒤 검토본이 생긴다
- [ ] pyannote 가 꺼진 노트는 회의 종료 뒤 바로 분석이 요청된다
- [ ] 전송 전에 서버를 내렸다 올리면 스위퍼가 같은 요청 ID 로 전송한다
- [ ] 요청 본문의 분석 기준 날짜는 재전달 때 바뀌지 않는다
- [ ] 검토 항목을 고친 뒤 저장해도 거절되지 않고, 항목 이력에 분석 원본 판과 사람 수정 판이 둘 다 나온다
- [ ] 분석 뒤 원본이 바뀌면 저장이 `SOURCE_CHANGED` 로 거절되고 검토본이 남는다
- [ ] 저장 본문에 관계가 없고, 재점검 성공 콜백 뒤 추가·갱신·관계가 승인 지식에 편입되며 흐름 상태가 완료가 된다
- [ ] 재점검 실패 콜백·상한 초과면 확정은 유지된 채 연결 실패가 되고, 재요청하면 완료가 된다
- [ ] 재점검 요청 뒤 다른 회의가 편입되면 새 승인 판으로 재점검이 다시 요청된다
- [ ] 결정이 대체된 뒤 `currentOnly=false` 관계 조회가 끝난 관계와 종료 시각을 돌려주고, 승인 항목 revision 목록이 이전 판을 돌려준다
- [ ] 담당자가 화자 참조인 항목은 그 화자에 이름을 붙인 뒤 재조회하면 이름이 나오고 AI 요청이 생기지 않는다
- [ ] 같은 콜백 재전달은 하나로 수렴하고, 늦게 온 옛 요청 콜백은 흐름 상태를 되돌리지 않는다
- [ ] 구형 결과만 있는 노트는 `GET analyses/latest`·챗봇 노트 맥락이 구형 결과를 돌려주고, 새 노트는 새 결과를 돌려주며, 구형 생성 호출이 0 이다
- [ ] 확정 전 노트의 챗봇 노트 맥락은 승인 전 표시와 함께 검토본 최신 revision 을 싣고, 그 항목은 프로젝트 지식 조회에 나오지 않는다
- [ ] 분석 실패·연결 실패 상태에서도 전사 저장·후보 조회·회의 종료가 정상이다
