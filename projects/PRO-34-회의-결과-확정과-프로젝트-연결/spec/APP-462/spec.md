# 승인 지식의 저장과 조회 경계

갱신: 2026-09-09

> 검토한 회의 항목을 원자적으로 승인하고, 승인한 항목·관계·근거를 권한과 버전이 유지되는 경로로 읽는다.

- 이슈: [APP-462](https://linear.app/minswon/issue/APP-462)
- 프로젝트: [PRO-34 회의 결과 확정과 프로젝트 연결](../../prd.md)
- 영향받는 서비스: heymoa-server · heymoa-ai · heymoa-web
- 계약 변경: server 소유 프로젝트 지식 내부 조회 및 회의 승인·요약 조회. 구현 및 미구현 범위는 아래에서 구분하며 최종 기계 판독 계약은 server 문서화 테스트의 생성물이다.
- 근거 계약·ADR: `contracts/README.md`, `contracts/specs/openapi3-server.yml`, APP-461 프로젝트 분석 계약, PRO-45의 AI 의미 판단/server 저장·권한·CAS 구분
- 읽은 문서: docs `origin/main @ b43a3f5`, `origin/docs/app-461/project-analysis @ fd30f0c`, `origin/docs/app-460/analysis-review @ 16ae432`, server APP-460 `eca02a99`, Linear APP-462 및 사용자 추가 지시

## 문제

APP-462 착수 시점의 server에는 프로젝트 승인 항목·관계·업무 상태·승인 버전이 없었다. 원장의 Proposal revision과 OPEN/CLOSED는 분석 원본 이력이며 회의 승인이나 업무 완료 상태가 아니다. 당시 Project.description은 nullable 문자열이며 원본 설명 revision도 없었다.

APP-461이 이전 승인본과 이번 회의를 비교하려면 승인 항목과 검토 항목을 구별해야 한다. 원본 명제를 직접 수정해 검토본으로 삼으면 승인 전 변경이 원장에 섞이고, 사람이 추가한 검토 항목에는 대응 원본이 없다.

## 설계

### 항목과 참조

APP-460의 검토 항목과 APP-462의 승인 항목은 서버가 발급한 별도 ID를 갖는다. 관계·승인 효과의 tagged ref는 type APPROVED 또는 REVIEW와 itemId·revision을 사용한다. 원본 proposal ID·revision은 optional originalProposalRef로 별도 보존한다. 사람이 추가한 항목에는 원본 없음과 작성자·검토 출처를 남긴다.

승인 시 REVIEW 참조를 실제 승인 항목으로 해소한다. 검토본 버전, 참조한 항목 revision, 프로젝트 승인 버전을 확인한 뒤 전체 승인 결과와 매핑을 같은 트랜잭션으로 저장한다. 존재하지 않거나 제외된 검토 항목, 권한 밖 승인 항목을 관계 끝점으로 저장하지 않는다. 관계 kind는 열린 문자열이고 표시 이름·정의 버전은 생성 당시 값으로 보존한다.

### 명시적인 변경 효과

AI가 제안한 관계 설명과 저장할 효과를 분리한다. 서버는 관계 이름을 해석해서 상태를 고치지 않는다. 효과는 대상 APPROVED 참조의 expected revision과 명시적인 변경 값, 근거를 갖는다. 원장 Proposal 상태는 바꾸지 않는다.

기존 승인 항목의 내용 보강도 명시적 변경 값 content로 전달한다. 생략은 미변경이며 null이나 빈 내용으로 지우지 않는다. 승인자가 검토한 최종 내용과 실제 근거를 대상 revision·프로젝트 approvalVersion CAS 아래 함께 저장한다. 이전 내용은 승인 이력으로 보존한다. 서버가 관계 kind를 해석하거나 근거에 없는 내용을 자동 보충하지 않는다.

새 승인 항목을 만들 때에도 REVIEW 참조와 생성 의도를 명시한다. 재언급·보강은 기존 승인 항목의 정체성을 유지하며 출처를 추가한다. 같은 검토 항목을 새 업무로도 만들고 기존 업무의 재언급으로도 적용하지 않는다. 서버는 모순된 쓰기 대상을 거부하고 AI는 제안의 의미 적합성을 검증한다.

담당·기한의 첫 저장 타입은 nullable 문자열인 assigneeText와 dueText다. 승인한 표현을 근거와 보관한다. 계정·참석자 ID 추정 연결, 실명 추정, 상대 기한의 임의 날짜 변환을 하지 않는다. 미확인은 값 변경 없음, 필드 부재는 미변경, 명시적 null은 사용자 검토를 거친 해제를 뜻한다. 이 단계에서 날짜 계산·알림·계정별 업무 라우팅을 제공하지 않는다.

현재 유효성과 업무 상태는 별도의 저장 값이다. 대체는 이전 항목의 현재 유효성을 해제하고 새 승인 항목과 이력을 잇는다. 공존은 둘 다 유지하며 조건을 승인 관계의 근거로 보관한다. 완료·취소는 기존 업무의 명시적 상태 변경이고, 재언급은 근거 추가만 한다. 업무 상태는 OPEN/COMPLETED/CANCELLED로 제한한다. 업무가 아닌 항목은 업무 상태가 null이며 원장의 OPEN/CLOSED와 연결하지 않는다. 진행률이나 보드 동작은 제공하지 않는다. 관계 kind가 늘 때마다 상태 enum이나 서버 분기를 늘리지 않는다.

### 원본과 승인 버전

Project 원본 설명의 revision은 실제 원본 변경에 따라 증가하는 저장 값으로 추가한다. 프로젝트 승인 버전은 승인 트랜잭션에서 증가한다. 각 승인 항목에도 revision을 보관한다. createdAt/updatedAt을 버전으로 합성하지 않는다.

승인은 프로젝트 버전과 검토본 버전을 동시에 확인한다. 동일 승인 요청은 저장된 승인 결과로 수렴한다. 다른 회의의 승인으로 비교한 프로젝트 버전이 바뀌면 재검토를 요구한다. 현재성 변경·근거 추가·관계·승인 기록 중 일부만 반영된 상태를 남기지 않는다.

최초 저장된 프로젝트 설명을 기준 판으로 두고 이후 정규화된 실제 설명이 바뀔 때만 descriptionRevision을 증가시킨다. 이름만 변경하거나 같은 설명을 다시 저장하면 설명 판은 유지한다. 설명 수정과 승인은 같은 프로젝트 행 잠금 아래 수행하며, 비교·요약 입력은 설명 판과 승인 판을 함께 보관한다. 승인된 항목이 없는 프로젝트는 실제 승인 버전의 빈 저장 집합으로 읽으며 기존 원장 내용을 승인본으로 채우지 않는다.

### 승인 원본 저장과 프로젝트 분석 연결

승인 항목·관계·근거를 기존 PostgreSQL의 프로젝트별 저장 행으로 분리한다. 항목은 안정된 ID·revision·현재 유효성·명시 업무 상태·담당/기한 원문과 근거 ID를 갖는다. 관계는 승인한 끝점 판·열린 종류·표시 이름·정의 버전·이유·nullable 조건과 근거 ID를 보존한다. 근거는 실제 원본 회의·전사 ID·본문과 선택 원장 출처를 보관한다. 조건을 reason 문자열에 합치지 않는다. 승인 전 검토본과 AI callback은 이 표에 직접 쓰지 않는다.

현재 승인 원본의 전체 읽기는 프로젝트·항목·관계·근거를 같은 DB 스냅샷으로 제공한다. 항목이나 관계가 참조하는 근거, 관계 끝점의 ID·revision이 해당 저장 원본과 맞지 않으면 원본 오류로 거부한다. 누락된 행을 버린 뒤 완전한 집합으로 표시하지 않는다. 원장·AI 의미 판정으로 끝점 revision을 자동 갱신하지 않는다. 항목 판 변경에 따른 관계 처리와 이전 값 보존은 후속 승인 트랜잭션의 명시 변경 및 승인 이력과 함께 검증한다.

APP-461의 전송 형식은 `contracts/specs/openapi3-ai.yml`의 프로젝트 분석 스키마를 따른다. 서버는 비교와 요약의 요청 ID·목적·불변 전송 본문·원본 설명/승인 판 및 비교 검토본 판을 보관한 뒤 전송한다. 비교에는 같은 읽기의 전체 회의 원본과 검토본을 넣는다. callback의 변경 효과는 미승인 제안으로 저장하고 승인 항목을 자동 변경하지 않는다. 설명·승인·검토본 판이 바뀐 결과는 과거 요청에만 남긴다.

기존 항목 update의 support는 복수 검토 항목과 각 전사 근거의 목록이다. 추가·기존 항목 변경·원문 해제는 AI 생성 계약의 구분을 유지한다. 서버가 관계 이름으로 승인 효과를 채우지 않으며 요청의 실제 참조·근거 범위와 값 형식만 검증한다. 동일 요청 재전달은 보관 본문을 사용하고 종결 응답만으로 callback 본문 수신을 대신하지 않는다.

### 요약 요청과 종결 수신

CONCEPT_SUMMARY 요청은 권한·설명 판·승인 판을 확인하고 프로젝트 행 잠금 아래 원본 전체를 같은 DB 스냅샷으로 읽는다. 요청 원문과 생성 상태를 함께 커밋한 뒤 AI를 호출한다. 같은 요청 ID는 저장 원문으로 수렴하고 생성 상태를 다시 시작하지 않는다. AI receipt는 실행 식별자를 고정하며 종결 200도 callback 본문을 대신하지 않는다.

POST /internal/v1/callbacks/project-analyses/{requestId}는 기존 internal token 인증을 사용한다. CONCEPT_SUMMARY와 COMPARISON의 성공·실패 종결을 수신한다. requestId/runId/projectId/inputVersion/purpose/status/outcome/resultVersion/result/error 및 nullable noteId/previousRunId를 읽고, 경로의 요청 ID와 보관 요청의 프로젝트·목적·실행을 대조한다. 요약의 noteId/previousRunId는 null이다. 종결 상태만 받으며 성공 본문과 실패 오류는 상호 배타적이다.

JSON 형태는 presentation Reader, 실행 소속은 보관 요청, 요약 상태 전이는 도메인 객체가 지킨다. 수신 서비스는 저장 원본의 설명 revision 또는 승인 항목 revision·근거 소속만 대조한다. 관계 의미나 모델용 해시를 계산하지 않는다. callback 원문과 요약 상태는 프로젝트 → 요청 잠금 순서의 같은 트랜잭션으로 저장하며 성공 커밋 후에만 204를 반환한다.

같은 결과의 재전달은 204, 기존 실행·결과와 다른 값은 409다. 잘못된 전송 형태나 출처는 400, 보관 요청 부재는 404, 보관 원본 복구 불가는 503이다. 실패·근거 부족에서는 마지막 성공을 보존하고, 과거 요청 종결은 그 요청에만 저장한다. 현재 최신 요청의 결과라도 원본 판이 바뀌었으면 생성 당시 판으로 보관하여 stale로 제공한다.

접수·실행 연결·종결 로그는 커밋 이후 기록한다. 외부 HTTP 로그는 기존 공용 경계를 재사용하며 요청·응답 본문 및 원문을 포함한 예외는 로그에 남기지 않는다. AI 오류 코드는 열린 문자열 그대로 보존한다. 조회 GET은 요청 생성이나 재전달을 일으키지 않으며 public 생성·갱신 경로는 후속 구현이다.

### 비교 요청 저장·전송 구현 범위

서버 9700f64e는 비교 요청의 저장·전송·receipt 연결까지 구현한다. 프로젝트 → 회의 → 검토본 잠금 순서의 같은 RR에서 승인 원본·전체 회의 원본·검토본을 읽는다. 실제 회의 시작자의 검토 권한과 요청 프로젝트 소속, 설명/승인 판 및 검토본 ID/revision을 대조한다. 원장 head가 바뀐 검토본 provenance는 자동 갱신하지 않고 충돌로 유지한다.

보관 요청에 noteId/reviewId/reviewRevision을 추가하며 기존 요약은 null을 유지한다. 같은 요청 ID는 저장한 목적·요청자·출처·판을 대조한 뒤 최초 전송 원문으로 수렴한다. 비교는 요약 상태를 생성하지 않는다. 접수 응답의 noteId도 원본과 대조한다. 비교 callback은 공통 경로에서 수신하여 해당 요청에 미승인 원문으로 보관한다. public/자동 실행은 아직 연결하지 않았다.

회의 입력 생성과 프로젝트 승인 입력 형식을 기존 요약/회의 분석과 공유한다. 화자 출처 부재 및 반영 순서 출처는 그대로 전달하며 서버가 준비 성공을 판정하지 않는다. 관련 검증은 중복 제외 41개이며 실제 저장 요청 원문을 AI DTO가 수용했다. AI 합성 모델의 실제 route·PG 교환과 서버 HTTP·PG의 원문 보관을 검증했다. 승인 적용·실모델 품질·전체 제품 통합은 검증하지 않았다.

### 내부 조회 경로

server owner 조회 경로는 다음과 같다. 실제 검증 범위와 아직 연결하지 않은 생성·승인 흐름은 마지막 checkpoint 절에서 구분한다.

| 메서드·경로 | 제공하는 사실 |
|---|---|
| GET /internal/v1/projects/{projectId}/knowledge/items | 해당 프로젝트의 승인 항목을 안정된 ID 순서로 이어 읽는다. 기본 범위는 현재 유효한 승인본이다. |
| GET /internal/v1/projects/{projectId}/knowledge/items/{itemId} | 승인 항목, 직접 연결된 승인 관계와 끝점 참조, 실제 근거 및 원본 출처를 반환한다. 무제한 그래프 확장은 하지 않는다. |
| GET /internal/v1/projects/{projectId}/knowledge/concept-summary | 원본 설명·승인 기준 버전과 요약의 현재 상태·근거·결과 버전을 반환한다. |

각 요청은 기존 internal token 인증에 더해 workspaceId·requestedBy를 전달한다. 이 값은 권한 주장으로 신뢰하지 않으며 server가 실제 프로젝트의 workspace와 요청자의 현재 접근 권한을 확인한다. 직접 item ID 조회에서도 소속·근거·관계의 접근 권한을 다시 확인한다. 승인 상태만으로 접근을 허용하지 않는다.

목록은 서버가 원본을 순서 있게 읽는 경계다. 모델용 검색어 생성·문맥 선별·의미 인출은 AI가 소유한다. 최초 페이지는 최신 approvalVersion을 반환한다. 이후 페이지는 같은 approvalVersion과 afterItemId를 요구한다. afterItemId는 AI가 다음 읽기에 전달하는 마지막 항목 ID이며 새 서버 cursor 실행 상태를 만들지 않는다. 버전이 바뀌면 충돌로 응답하고 처음부터 새 원본을 읽도록 한다. 한 페이지 안에서는 같은 DB 스냅샷을 사용한다.

목록 응답은 approvalVersion과 items/hasMore/nextAfterId를 제공한다. 상세 응답은 approvalVersion, item, relations, evidence를 제공하며 relations와 evidence는 각각 items/hasMore/nextAfterId를 갖는 독립 봉투다. nextAfterId는 해당 목록에서 마지막으로 반환한 실제 저장 ID이고 더 읽을 것이 없으면 null이다. 잘린 결과를 완전한 빈 집합이나 전체 결과로 반환하지 않는다.

상세의 다음 읽기도 같은 상세 경로를 사용하며 approvalVersion, afterRelationId, afterEvidenceId를 전달한다. 각각 relationLimit/evidenceLimit으로 페이지 크기를 정하고 한쪽만 이어 읽을 때는 다른 쪽 limit=0으로 생략할 수 있다. 생략한 봉투는 null로 반환하므로 빈 결과와 구분된다. 읽는 봉투의 limit는 1~100, 기본 50이며 목록 limit도 같다. 생략한 쪽의 after ID는 받지 않는다. 이후 읽기에서는 최초 응답의 approvalVersion을 반드시 전달한다. 승인 버전이 바뀌면 409로 응답하고 최초 읽기부터 다시 시작한다.

관계와 근거는 각 저장 ID 오름차순으로 읽으며 after ID의 프로젝트·항목 소속을 검증한다. 무관한 ID를 빈 페이지로 처리하지 않는다. 한 응답의 항목·관계·근거·버전은 같은 DB 스냅샷에서 읽는다. AI는 필요한 두 봉투의 hasMore=false를 모두 확인해야 상세 읽기를 마친 것으로 판단할 수 있다. 이 봉투는 원본 사실의 이어 읽기이며 server에 AI cursor 실행 상태를 저장하지 않는다.

현재 조회와 이력 조회는 구분한다. 과거 승인 항목을 직접 읽으면 현재 유효 여부와 이력임을 표시하며 현재 항목으로 승격하지 않는다. 승인본 없는 프로젝트, 제공자 오류, 권한 거절은 서로 다른 결과다.

### 개념 요약

개념 요약은 승인 명제와 프로젝트 설명을 설명하는 파생 결과다. 원본 설명 revision과 승인 버전, 근거·생성 기준·결과 버전으로 보관한다. 기존 요약을 다음 요약의 원본 정본으로 삼지 않는다.

최초 조회·사용자 갱신의 생성 요청은 회의 승인 이후 별도 처리다. 생성 중·성공·근거 부족·실패와 오래됨을 구분한다. 실패가 회의 승인을 되돌리거나 막지 않는다. 늦은 결과는 요청의 원본·승인 버전을 확인해 현재 요약을 덮지 않도록 하며, 과거 성공과 그 출처를 보존한다.

### 내부 조회 DTO checkpoint 구현 범위

세 경로는 AppResponse의 data로 본문을 반환한다. 목록 item은 reference(type=APPROVED/itemId/revision), kind/content/current/taskStatus/assigneeText/dueText/evidence(ID 목록)를 제공한다. 목록 currentOnly는 기본 true이며 false일 때 과거 항목도 포함한다. 상세 관계는 id/source/target/kind/label/definitionVersion/reason/conditions/current/evidence, 근거는 id/noteId/segmentId/text/originalProposalRef를 제공한다. 상세는 항목에 직접 연결된 모든 저장 관계와 항목·직접 관계의 근거를 읽으며 current 필드로 과거 관계를 구분한다. 상세 근거 페이지는 관계 페이지의 잘림과 독립된 전체 직접 근거 집합이다.

요약 조회 data는 projectId/descriptionRevision/approvalVersion/status/generation/result/stale다. status는 NOT_REQUESTED/GENERATING/SUCCEEDED/UNAVAILABLE/FAILED이고, generation은 최신 접수 requestId와 그때의 descriptionRevision/approvalVersion 및 errorCode/unavailableReason을 보관한다. 결과 없는 프로젝트는 generation/result/stale가 null이다. result는 마지막 성공의 requestId/runId/inputVersion/resultVersion/descriptionRevision/approvalVersion와 summary(statements/criteria/unavailableReason)를 제공한다. stale는 마지막 성공의 두 기준 판과 현재 판의 불일치이며 성공이 없으면 null이다. 현재 생성이 실패하거나 근거 부족으로 끝나도 이전 성공 본문과 출처는 유지한다.

요약 상태는 프로젝트별 저장 행에서 읽고 요청 ID로 늦은 종결을 대조한다. 최신 요청과 다른 종결은 현재 상태·이전 성공을 덮지 않는다. 이 저장 메서드는 요약 요청과 검증된 callback이 사용하며 조회 GET은 생성이나 AI 호출을 만들지 않는다. 상태가 없는 것은 실제 미접수이며 미구현 provider를 성공으로 가정하지 않는다. 원본 판이 바뀐 후 도착한 동일 최신 요청 결과는 생성 당시 판으로만 보관하여 stale로 표시한다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 원장 HUMAN revision을 승인 전 검토 저장소로 사용 | 검토 중 변경이 원본 이력과 섞이고 원본 없는 사람 추가 항목을 표현하기 어렵다. |
| 관계 kind로 서버 상태 전이 | AI의 관계 확장이 서버 배포와 의미 분기에 의존한다. |
| 담당 계정·정규 날짜를 무조건 요구 | 실제 근거에 없는 식별자·날짜를 만들거나 유효한 원문 표현을 버린다. |
| server가 의미 검색·모델용 문맥을 선별 | PRO-45의 AI 인출·입력 구성 책임과 충돌한다. |
| 승인 버전이 바뀌어도 다음 페이지를 합침 | 서로 다른 승인 시점의 결과를 하나의 완전한 원본처럼 보이게 한다. |

## 범위 밖

원본 명제 생성과 관계 의미 검증, 범용 workflow·outbox·외부 그래프 DB, 계정별 업무 실행·알림, 날짜 정규화는 추가하지 않는다. 화면은 APP-464, AI 비교·요약·읽기 도구는 APP-461이 소유한다. 이 spec checkpoint만으로 실제 endpoint 제공 완료를 뜻하지 않는다.

## 실패와 되돌리기

승인 중 실패는 전체를 롤백하고 검토본을 유지한다. 이미 승인된 데이터는 원본·이력과 명시적 후속 승인으로 수정하며 AI callback 재전달로 되돌리지 않는다. 권한 거절·잘림·버전 충돌을 빈 승인본으로 감추지 않는다.

새 저장은 기존 원장·analysis와 분리해 추가하고 기존 데이터를 승인본으로 일괄 승격하지 않는다. 구버전으로 되돌려도 기존 전사와 분석 조회가 유지돼야 한다. 새 조회 경로와 AI 도구는 실제 통합 검증 이후 함께 노출한다.

## 열린 질문

- [ ] 승인 근거인 원본 회의의 삭제 정책. 현재 근거 FK는 유지하며 명시적 삭제 차단 또는 근거 보존 후 원본 삭제 중 결정이 필요하다. 프로젝트 소유 요약·요청 기록의 종속 삭제와 구분한다.

- [ ] 명시적 승인 효과 봉투, 새 항목 생성과 기존 업무의 근거 추가를 구분하는 필드. OPEN/COMPLETED/CANCELLED 상태와 함께 APP-461의 실제 fixture로 검증한다.
- [ ] 승인 public API·멱등 키·저장 엔티티와 CAS 잠금 순서. APP-460 검토 저장 계약과 함께 구체화한다.
- [ ] 확정한 상세 이어 읽기 봉투의 실제 조회·문서화 테스트와 이력 조회 전송 필드 검증.
- [ ] 최초 요약 조회·명시 갱신의 접수 및 재전달 연결. APP-461 요약 요청 wire와 맞춘다.

## 성공 기준

- [ ] 승인 전 검토 항목과 평가가 현재 승인 지식 조회에 섞이지 않는다.
- [ ] 사람 추가 항목은 원본 없음을 유지하며 승인·관계 참조가 실제 저장 ID로 해소된다.
- [ ] 대체·업무 보강·재언급을 승인해도 업무 정체성과 과거 근거를 잃지 않는다.
- [ ] 동시 승인·재전송·중간 저장 실패가 일부 반영이나 오래된 승인본 덮어쓰기를 만들지 않는다.
- [ ] 다른 workspace·권한 없는 requestedBy·다른 프로젝트 item 참조를 조회와 승인에서 차단한다.
- [ ] 이어 읽기 중 승인 버전 변경과 관계·근거 잘림을 AI가 완전한 원본으로 오인하지 않는다.
- [ ] 요약 실패·늦은 응답에도 승인 사실과 기존 요약 출처가 보존된다.
- [ ] 실제 AI→server 승인 지식 읽기와 다음 회의 비교를 통합 검증한다.

## 요청 형식과 조회 사실의 경계

지식 목록·상세 요청 DTO는 페이지 크기 범위, cursor와 approvalVersion 동반 여부, 생략한 영역의 cursor 금지를 확인한다. 경로·query 식별자는 TSID 라이브러리 타입으로 변환하며 서버 자체 정규식을 사용하지 않는다. DTO가 application Query로 변환한 뒤 서비스는 권한, 승인 판 일치, 실제 항목·관계·근거 소속과 cursor 존재를 대조한다. 요청 형식이 잘못되면 저장 조회를 호출하지 않는다.

관계 kind는 빈 값을 거부하는 열린 문자열이다. 서버 도메인에서 별도 명명 정규식을 강제하거나 관계명으로 업무 효과를 추론하지 않는다.

## 현재 구현과 검증 범위

목록·상세·요약 GET, 요약·비교 요청 저장과 AI 전송, 요약·비교 종결 callback HTTP가 구현돼 있다. 실제 PG+HTTP에서 승인 버전 유지와 변경 거절, 관계·근거 독립 페이지, 권한·프로젝트 소속, 생성·실패·근거 부족 중 이전 성공과 생성 출처 보존을 검증했다. 목록·상세는 현재 전체 승인 원본을 먼저 읽고 페이지를 나누며 근거별 추가 조회 비용이 남아 있다.

요약 교환은 AI FastAPI·PG·합성 모델이 실제 원본 요청으로 생성한 callback을 서버 HTTP에 원문 그대로 전달해 PG에 저장했다. 동일 원문 재전달 204와 출처 불일치 400 롤백을 확인했다. 실모델 품질이나 전체 제품 흐름을 검증한 것은 아니다. 서버 구현 checkpoint는 feature/app-462-approved-knowledge @ 40179e85이며 생성 계약은 같은 코드의 문서화 테스트에서 생성했다.

공통 callback 경로는 purpose=COMPARISON에서 TERMINAL/SUCCEEDED 또는 FAILED를 수신한다. result/error는 nullable이더라도 필수이며, 성공은 결과와 resultVersion·null error, 실패는 null 결과/resultVersion과 오류를 요구한다. 프로젝트 → 요청 잠금 아래 저장한 목적·프로젝트·회의·실행·입력 판을 대조하고 원문을 보존한다. 같은 종결은 204이며 다른 종결은 409다. callback 이후 늦게 도착한 같은 접수 응답도 실행 소속을 바꾸지 않는다. 요약 생성 상태·승인 버전·검토본을 수정하지 않으며 로그에는 원문과 외부 오류 메시지를 남기지 않는다. 성공 비교는 관계·효과·미해결 항목의 참조를 보관 요청의 포함된 REVIEW와 현재 APPROVED item/revision, 실제 근거 범위에 대조한다. REVIEW의 관계 citations와 효과 support.citations는 보관된 회의 입력 전체의 전사 ID에 대조하며, 검토 항목에 미리 붙은 인용으로 제한하지 않는다. APPROVED의 approvedEvidence는 해당 승인 항목에 속한 근거인지 대조한다. 전사가 검토 항목을 의미상 뒷받침하는지는 AI가 판단한다. 관계 kind는 열린 문자열로 보존하며 업무 의미를 재계산하지 않는다. 효과의 생략/명시 null은 원문에서 구분하고 content/current/taskStatus의 명시 null은 거절한다. 생성 계약은 목적·성공/실패의 네 분기를 oneOf로 표현한다.

AI 실제 route·PG에서 만든 NOT_READY callback을 서버 HTTP·PG에 원문 그대로 두 번 전달해 204, 늦은 접수 응답, 소속·입력 변조의 409 롤백을 검증했다. 별도 준비 입력 fixture는 실제 화자 결과 수신 서비스의 전체 전사 읽기·매핑과 성공 저장, 실제 반영 서비스의 APPLIED 종결 순서, 검토 인용과 승인 항목 근거를 사용한다. 빈 turn 결과의 null 화자 매핑도 처리 출처를 유지하며 전사 revision을 인공으로 채우지 않는다. 이 요청 원문으로 AI 실제 route·PG가 만든 MENTIONS 관계와 근거 추가 제안을 서버 HTTP·PG 수신 경계에 보관했다. 최초 요청 202/재접수 200과 같은 callback, 서버 두 번 204를 확인했다. 서버 fixture는 보관 요청을 복원하여 수신을 검증하며 승인 표가 빈 상태로 유지되는 것을 확인한 범위다. 기존 승인 항목에 대한 효과 적용이나 승인 통합을 뜻하지 않는다.

남은 범위는 APP-460 public 검토·watchdog, APP-462 전체 승인 트랜잭션, 요약 public 최초 생성/명시 갱신, AI 도구 및 web 전체 통합이다. 해당 단계 전에는 fixture로 만든 승인본이나 요약을 실제 제품 데이터로 표시하지 않는다.


현재 요약 HTTP 구현 묶음은 전체 1,495개 검증과 빌드를 통과했고, descriptor 보완 후 최종 clean 문서화·계약 생성 765개 검증을 통과했다. 생성 계약은 기존 57경로를 보존한 58경로다. public 경로와 도달 schema 62개는 같아 web 사본 변경은 없다. 이 검증은 승인 전체 구현이나 제품 통합 완료를 뜻하지 않는다.


### 승인 항목 변경과 관계 이력의 처리

승인으로 항목 revision이 바뀌면 변경 전 값과 근거를 항목 revision 이력으로 보존합니다. 해당 이전 판을 가리키던 현재 관계는 같은 트랜잭션에서 current=false로 전환하며 끝점의 ID/revision과 생성 당시 표시 이름·정의 버전·조건·근거는 유지합니다. 관계 종류에서 변경 효과를 추론하지 않습니다. 새 항목 판에 연결할 관계는 별도 명시 승인이 필요하며 과거 관계의 끝점을 자동 교체하지 않습니다.

다음 비교·요약 입력에는 현재 항목과 그 정확한 ID/revision을 참조하는 현재 관계만 포함합니다. 저장된 current=true 관계가 현재 끝점과 맞지 않으면 기존 원본 무결성 오류를 유지하고, 그 행을 버린 뒤 complete=true로 보내지 않습니다. current=false 이력 관계는 상세 조회에 보존하되 현재 분석 입력에서는 제외합니다. AI 분석 입력의 관계에 current 필드를 추가하지 않으며 기존 지식 상세 응답의 current와 구분합니다.


항목 변경 전 값·관계 이력 전환의 저장 Handler와 V56 이력 표를 구현했습니다. 관련 PG·HTTP 24개, 최종 책임 조정 후 신규 8개, 실제 준비 입력과 다음 비교 Capture를 연결한 export 1개가 통과했습니다. 저장 fixture가 프로젝트 잠금 아래 승인 판을 올렸으며 전체 승인 접수·멱등 승인 기록·검토본/결과 CAS·public API 완료를 뜻하지 않습니다. 다음 비교 입력에는 변경된 항목 revision과 실제 승인 판을 담고 과거 관계는 제외합니다. 기존 AI wire·동결 교환 원문·원본 삭제 정책은 변경하지 않았습니다.


### 승인 직전 비교 원본과 결과의 CAS

승인 트랜잭션은 프로젝트 → 회의 → 검토본 → 비교 요청 순서로 잠급니다. 기존 workspace 소속 및 회의 시작자·종료 상태를 확인하고, 명시한 프로젝트 설명 revision/승인 판, 검토본 ID/revision, 비교 요청 ID/AI runId/resultVersion을 보관 사실과 대조합니다. inputVersion은 AI 실행의 보관 식별이며 서버의 현재성 버전으로 사용하지 않습니다.

비교 요청의 원본은 승인 직전 같은 읽기의 프로젝트 현재 승인 항목·관계·근거, 회의 전사·원장 head·반영/화자 사실, 검토 항목과 대조합니다. HTTP callback 주소 같은 전송 설정은 입력 현재성 비교 대상이 아닙니다. 이 검사는 저장 사실의 동일성 대조이며 모델용 해시·문맥 선별·의미 판정은 추가하지 않습니다. 원장 head와 검토 provenance가 달라진 경우 기존 충돌을 유지합니다.

callback 본문이 없거나 실패한 비교는 승인 근거가 되지 않습니다. 성공 결과라도 요청/run/result 판이 다르거나 현재 원본이 달라졌으면 충돌입니다. 파싱할 수 없는 보관 본문은 저장 조회 오류로 구분합니다. CAS 선행 Handler는 상위 트랜잭션 안에서만 호출하며 자체적으로 승인 기록·항목·관계를 쓰지 않습니다. 회의 안 관계의 필수 결과와 사람의 관계/효과 판정 완료는 최종 승인 유스케이스가 확인합니다. 회의 안 관계 결과는 그 회의의 **최신 회의 분석 요청 하나**를 봅니다 — 종결 callback 이 있어야 하고, 요청 본문의 검토본 판이 지금 판과 같아야 하며, 영수증에서 RELATIONS 가 SUCCEEDED(직접 또는 부분 재생성이 유지한 결과)여야 합니다. 셋 중 하나라도 아니면 409 이고 사유(`ANALYSIS_MISSING`·`ANALYSIS_PENDING`·`REVIEW_STALE`·`RELATIONS_NOT_SUCCEEDED`)는 로그에 남깁니다. 어떤 관계를 골랐는지와 AI 제안의 대조는 여전히 하지 않습니다.

사용자 결정으로 이번 범위는 최초 확정과 동일 요청 재전송만 지원합니다. 확정 뒤 검토본의 추가·수정·제외 변경과 다른 요청 ID의 재확정은 거절합니다. 동일 요청은 현재 프로젝트 판이 이후 바뀌었더라도 현재 권한을 다시 확인하고 저장한 승인 결과로 수렴합니다. 같은 요청 ID로 요청자·범위·검토 및 결과 판·선택 내용이 바뀌면 충돌입니다.

회의당 하나의 승인 기록을 저장하고 승인 요청 ID도 유일하게 유지합니다. 기록에는 승인자, 실제 검토/분석 결과 참조와 사람이 선택한 요청, 결과의 검토→승인 항목 매핑·관계/근거 ID·승인 판을 보존합니다. 기존 승인 항목이 후속 회의에서 변경돼도 최초 승인 응답의 참조를 최신 값으로 치환하지 않습니다.

승인 항목·근거·명시 관계 적용, 검토본의 확정 표시, 프로젝트 승인 판 증가와 승인 기록은 같은 트랜잭션에서 커밋합니다. 프로젝트→회의→검토본→분석 요청 순서를 유지하며 중간 오류는 전체를 롤백합니다. 최초 확정 경합에서 새 RR 읽기가 필요한 경우 기존 접수 경합 처리처럼 전체 트랜잭션만 재시도합니다. 모델 호출과 요약 생성은 승인 트랜잭션 안에서 수행하지 않습니다. 재확정과 원본 삭제 정책은 서로 다른 결정이며 삭제 정책은 계속 미정입니다.


### 액션 아이템 제한 문맥 조회

AI가 액션 아이템 하나를 재분석할 때 필요한 전사 문맥을 server가 **제한된 범위로** 읽어 주는 내부 경로입니다. 전체 전사를 읽고 자르지 않으며, 신규 저장소·풀·worker·범용 의존성 엔진을 만들지 않습니다. 문맥 선별·의미 인출은 계속 AI 몫이고 server는 저장 사실을 순서대로 읽는 경계만 맡습니다.

| 메서드·경로 | 제공하는 사실 |
|---|---|
| GET /internal/v1/notes/{noteId}/review-items/{itemId}/action-context | 포함된 ACTION_ITEM 검토 항목의 현재 판, 직접 인용 발화와 그 앞뒤 발화, 발화별 화자 연결 사실 |

인증은 기존 internal token이고 query의 requestedBy·workspaceId·projectId는 기존 지식 조회처럼 권한 주장으로 신뢰하지 않습니다. server가 workspace 접근, 프로젝트 소속, 회의의 프로젝트 소속을 다시 확인합니다. 경로·query 식별자는 TSID 라이브러리 타입으로 변환하며 자체 정규식을 두지 않습니다.

| query | 계약 |
|---|---|
| revision | 필수, 1 이상. 검토 항목의 현재 revision과 정확히 같아야 합니다 |
| surroundingSegments | 기본 2, 0~20. 각 직접 인용 sequence 앞뒤로 읽는 거리 |
| maxSegments | 기본 40, 1~100. 직접 인용을 포함한 최대 발화 수 |
| maxCharacters | 기본 20000, 1~100000. 항목 내용·담당·기한 원문·발화 본문·발화별 이름의 code point 합 |

예산 숫자는 요청 상한이며 운영 성능을 보장하는 실측치가 아닙니다. 문자는 Kotlin `codePointCount` 기준이고 UTF-16 단위로 세지 않습니다. 이름은 발화마다 각각 셉니다 — 같은 참여자가 여러 번 나와도 발화별 비용이며 AI 쪽 dedup 방식과 다릅니다.

응답은 AppResponse의 data이며 projectId/noteId/reviewId/reviewRevision, item(itemId/revision/kind/content/included/citations/originalProposalRef/assigneeText/dueText), utterances(id/sequence/text), segmentBindings(segmentId/speakerLabel/confirmed/participantId/userId/name), history, meetingTime, truncated입니다. nullable이더라도 필수 필드는 항상 직렬화합니다.

**화자 매핑 책임.** speakerLabel은 `SpeakerA/B` 같은 분리 라벨이고 신원이 아닙니다. server가 기존 저장 우선순위인 발화별 지정 → 라벨 지정을 적용해 segmentBindings에 실제 사실을 싣습니다. 지정 row가 없으면 confirmed=false, 라벨 지정의 participantId=null은 확정된 비참여자입니다. 실제 participant/user/guest를 join하며 이름으로 계정을 추정하지 않습니다. AI는 라벨을 신원으로 해석하지 않고 발화별 사실을 그대로 보존하며, identity resolve·매핑 수정·우선순위 재계산을 하지 않습니다.

**null의 뜻.** history와 meetingTime은 **제공 불가**를 뜻하는 null입니다. 과거 검토 항목 이력 제공 계약이 없어 빈 목록이나 timestamp 기반 revision을 만들지 않고, 실제 회의 시각·timezone 계약이 없어 note.createdAt 등으로 채우지 않습니다. 그래서 maxHistory query도 없습니다.

**잘림 규칙.** 직접 인용은 전부 필수이며 줄이지 않습니다. 주변 발화만 sequence 오름차순 prefix로 줄이고, 의미나 크기로 다음 후보를 고르지 않습니다. 문장 중간을 잘라 성공으로 보내지 않습니다. 저장 조회는 직접 ID 조건과 note/sequence 범위 조건을 DB에서 적용하고 SQL limit을 두며, 본문은 maxCharacters+1까지만 읽어 초과를 검출합니다. 같은 읽기는 REPEATABLE_READ 하나의 읽기 트랜잭션입니다.

| 상황 | 응답 |
|---|---|
| 프로젝트·회의 부재 | 기존 404 PROJECT_NOT_FOUND / NOTE_NOT_FOUND |
| 검토본 또는 항목 부재 | **404 MEETING_REVIEW_NOT_FOUND** (신설) |
| 종류가 ACTION_ITEM이 아님, 제외됨, revision 불일치, 직접 인용 없음 | 409 ACTION_CONTEXT_CONFLICT |
| 항목 본문 또는 직접 인용만으로 예산 초과 | 422 ACTION_CONTEXT_LIMIT_EXCEEDED |
| 직접 인용이 실제 전사에 없음, 화자 연결 출처가 다른 회의이거나 손상됨 | 503 ACTION_CONTEXT_SOURCE_UNAVAILABLE |

MEETING_REVIEW_NOT_FOUND는 같은 예외를 던지던 기존 검토 조회·수정 경로에도 적용됩니다. 이전에는 공통 기본값인 400으로 떨어졌으므로 web은 검토본 부재를 404로 받게 됩니다. public 경로·스키마의 생성 계약 자체는 바뀌지 않았습니다.

관측은 읽기 소요·성공/실패·반환 발화 수·잘림을 Micrometer에 저카디널리티 태그로 기록하며 본문·이름·토큰은 로그에 남기지 않습니다.

검증은 실제 PG+HTTP에서 직접/주변 제한, nullable 보존, 개수·문자 초과, 계정/게스트/비참여자/미확인 구분, 권한·소속·제외·revision 대조, 다른 회의 참여자 거절, 검토본·항목 부재 404, 보충 Unicode 예산, 담당·기한 원문 예산, 동시 검토 편집·화자 지정에도 같은 읽기의 이전 사실 유지를 확인했습니다. 생성 계약은 기존 58경로에 이 내부 GET 하나를 더한 59경로이고 public 경로와 도달 schema는 같아 web 사본 변경은 없습니다. AI adapter의 실제 소비와 제품 통합은 검증하지 않았습니다.


### 액션 아이템 판단 요청 (ACTION_ITEM_UPDATE)

**보류합니다 (2026-09-09, 최소 구현 결정).** AI가 액션 아이템의 담당·기한을 제안하는 별도 분석 목적을 두려 했으나 만들지 않습니다. 최초 회의 분석은 담당·기한을 뽑지 않으며, 검토 항목의 assigneeText·dueText는 검토 화면에서 사람이 입력합니다. 화자 이름이 화면에 보이므로 사람이 옮겨 적는 것으로 충분합니다.

만들지 않는 것: purpose `ACTION_ITEM_UPDATE`, 그 요청 Writer·callback Reader·수신 서비스, 요청 행의 itemId·itemRevision 컬럼, 검토 화면의 채우기 트리거. AI 쪽 adapter는 그대로 두되 서버가 요청을 보내지 않습니다.

다시 필요해지면 새 purpose보다 비교(COMPARISON) 결과의 `additions`에 assigneeText·dueText 두 필드를 더하는 쪽이 먼저입니다. 비교는 이미 검토 끝에 전사·화자 사실·검토본을 받으므로 서버 배관 추가 없이 같은 효과가 납니다. 위 action-context GET은 유지하며 지금 소비자는 없습니다.


### 회의 승인 public API

`POST /v1/notes/{noteId}/approval` 로 회의 시작자가 검토본을 확정합니다. 요청은 비교 결과와 같은 모양으로 사람이 고른 것을 담습니다. 식별자는 기존 공개 API 관례대로 13자리 문자열이고 형식 검증은 Bean Validation 입니다.

```text
requestId, workspaceId, projectId, descriptionRevision, approvalVersion, reviewId, reviewRevision,
comparison { requestId, runId, resultVersion },
relations[]  고른 관계. source/target 은 { type: REVIEW|APPROVED, itemId, revision }, kind·label·definitionVersion·reason·conditions?·citations[]·approvedEvidence[]
updates[]    기존 승인 항목에 적용할 효과. target(APPROVED), support[{ item(REVIEW), citations[] }], content?·current?·taskStatus?, assigneeText?·dueText?
additions[]  새 승인 항목으로 만들 검토 항목. source{ item(REVIEW), citations[] }, assigneeText?·dueText?
```

**생략과 해제는 값으로 가릅니다.** updates 의 `assigneeText`·`dueText` 는 생략하면 미변경, `null` 은 명시적 해제입니다. 검토본 항목 편집(APP-460 `PATCH …/items/{itemId}`)과 같은 규칙이고 서버는 같은 방식(`@JsonSetter`)으로 받습니다. additions 는 새 항목이라 해제가 없고 null 이면 검토 항목 값을 씁니다.

관계 끝점은 source·target 모두 REVIEW 또는 APPROVED 를 허용합니다(회의 안 관계, 기존 지식 사이 관계 모두 사람이 고를 수 있습니다). 서버는 AI 가 제안한 것인지 대조하지 않고 실제 참조·근거·판만 검증합니다.

**판정 완료 규칙.** 포함된 검토 항목은 `additions` 또는 `updates[].support` 에 정확히 한 번 나와야 합니다. 빠지거나 겹치면 409 입니다. 제외한 항목은 나오면 안 됩니다.

**한 트랜잭션의 순서.** 같은 요청 재전송 확인 → 프로젝트·회의·검토본·비교 요청 잠금과 판 CAS → 근거 저장(인용 segmentId 는 회의 원본 발화에 있어야 하며 같은 발화는 한 번만) → additions 로 새 승인 항목(kind·content 는 검토 항목, ACTION_ITEM 은 taskStatus OPEN, 담당·기한은 요청 값 우선 아니면 검토 값) → updates 로 기존 항목 판 상승(근거 추가와 명시 변경, 이전 값은 이력 보존) → relations 저장 → 승인 판 증가·승인 기록·검토본 동결. 중간 실패는 전체 롤백입니다. 재전송 확인과 최초 확정은 같은 Handler 가 같은 잠금 순서(권한 → 프로젝트 → 회의)를 밟습니다.

관계의 REVIEW 끝점은 같은 승인에서 만든 승인 항목으로 해소합니다. APPROVED 끝점이 같은 승인의 update 대상이면 오른 판으로 해소합니다. 그 외 APPROVED 끝점은 요청한 판 그대로이며 현재 판이 아니면 409 입니다. update 의 support 로 흡수된 검토 항목과 그 대상 승인 항목 사이의 관계(재언급)는 update 의 근거로 이미 기록되므로 관계로 저장하지 않고 응답의 `relationIds` 에서도 빠집니다. 그 밖에 해소한 뒤 시작점과 끝점이 같은 항목이면 409 입니다.

응답은 `approvalVersion`, 검토 항목 → 승인 항목 매핑 `items[]`, `relationIds`, `evidenceIds` 입니다. 같은 requestId 와 같은 본문의 재전송은 저장 결과를 그대로 돌려주고, 다른 본문이나 다른 requestId 의 재확정은 409 입니다. 재전송 대조는 검증을 통과한 요청을 다시 직렬화한 본문으로 하므로 공백·키 순서 차이는 같은 요청입니다. 회의 시작자가 아니면 403, 형식 오류는 400 입니다.

접수 경합 재시도 wrapper 는 두지 않습니다. 최초 확정이 경합하면 진 쪽은 409 로 끝나고 클라이언트가 다시 읽습니다. 요약 자동 생성·재확정·삭제 정책은 이 API 범위가 아닙니다.
