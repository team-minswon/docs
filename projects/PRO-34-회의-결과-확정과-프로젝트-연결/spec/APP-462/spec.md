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

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-462/analysis-회의-단위-확정과-지식-그래프agent-조회-반영)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

````markdown
## 배경

검토한 analysis를 저장하는 데서 끝내지 않고, 승인한 명제와 관계를 agent가 읽는 프로젝트 지식 그래프에 반영합니다. 그래프는 화면 그림이 아니라 ‘명제·명제 간 관계·원본 근거·현재/이력 상태’의 조회 가능한 저장 구조입니다. 변경 대상과 정본은 heymoa-server이며 기존 저장소에서 시작합니다.

## 확정과 조회 흐름

```mermaid
flowchart TB
    R["검토 완료한 analysis 버전"] --> V["권한·명제·관계·비교 기준 검증"]
    V --> C["회의 단위 원자적 확정"]
    C --> N["승인 명제와 출처"]
    C --> E["승인 관계와 현재·이력 상태"]
    C --> S["승인 당시 analysis·평가 버전 참조"]
    N --> Q["현재 지식·관계·근거 조회"]
    E --> Q
    Q --> A["agent 읽기"]
    Q --> M["다음 회의의 비교 입력"]
    S --> H["회의 결과 다시 보기"]
    classDef review fill:#e7f5ff,stroke:#1971c2;
    classDef stored fill:#fff4e6,stroke:#e67700;
    classDef consumer fill:#c5f6fa,stroke:#0c8599;
    class R,V review;
    class C,N,E,S stored;
    class Q,A,M,H consumer;
```

## 하는 것

- [ ] 회의 시작자가 검토한 버전 전체를 한 번에 승인합니다. 포함 명제와 관계의 검토가 끝나야 하며, 불확실한 연결·충돌은 명시적으로 해소하거나 제외해야 합니다. 자동 최신값 우선이나 부분 확정은 허용하지 않습니다.
- [ ] 검토 항목과 확정 명제의 식별자를 연결하고, 원본 proposal ID·revision·근거 전사·안건·회의·프로젝트의 출처를 보존합니다. 관계가 없는 명제와 기존의 모든 유형도 승인본에 남길 수 있습니다.
- [ ] 승인한 의미 관계만 저장합니다. 관계의 양쪽 명제·방향·유형·판단 근거·승인 출처를 남기고, 검토 중 임시 참조를 확정 명제로 해소합니다. 제외·없는 항목으로 향하는 관계는 저장하지 않습니다.
- [ ] 이전 결정을 대체하기로 승인하면 새 결정에서 이전 결정으로 대체 이력을 잇고 이전 결정은 현재 목록에서만 뺍니다. 공존은 조건과 함께 둘 다 유지합니다. 자동 제안만으로 현재 결정을 변경하지 않습니다.
- [ ] 같은 할 일의 보강·완료·취소는 기존 업무의 정체성을 유지한 변경으로 반영합니다. 재언급은 새 근거만 추가합니다. 분류 명제 ID와 프로젝트에서 이어지는 업무 ID의 대응을 추적해 같은 할 일을 회의마다 새로 만들지 않습니다.
- [ ] 승인 명제·관계·현재 상태 변경·회의 확정 기록을 하나의 원자적 단위로 저장합니다. 승인자·시각·검토 버전과 승인 당시 analysis 표시 결과/평가 버전 참조를 남깁니다. 평가가 없거나 실패했다면 그 상태를 남기며 그래프 확정을 막지 않습니다.
- [ ] 평가를 프로젝트 사실로 승격하지 않습니다. 승인 당시 평가와 이후 재생성된 평가는 구분하며, 확정 명제나 과거 회의 결과를 덮지 않습니다.
- [ ] 같은 확정 요청의 재전송은 기존 결과로 수렴시킵니다. 검토 버전 또는 비교한 이전 지식이 바뀌었으면 재검토를 요구합니다. 원본 변경·늦은 AI 응답·다른 회의의 동시 확정으로 오래된 판단이 현재 기억을 덮지 않게 합니다.
- [ ] 현재 유효한 명제 조회, 명제 ID 기준 승인 관계·인접 명제·근거 조회, 과거 변경 이력 조회를 제공합니다. <issue id="995b79c1-f069-47e6-8bd2-d297ca8a5b16" href="https://linear.app/minswon/issue/APP-461/프로젝트-명제-연결-제안과-agent용-관계-맥락-조회">APP-461</issue>의 agent 읽기와 다음 회의 비교가 같은 정본을 사용하게 합니다. 승인본이 없는 것과 제공자 오류를 구분합니다.
- [ ] 기존 agent 컨텍스트의 미검토 analysis 요약이 새 현재 지식처럼 섞이지 않게 조회 의미를 맞춥니다. 회의 분석/평가는 별도 유형·상태로 명시합니다. 조회 단계마다 현재 요청의 권한을 확인하고 접근 불가한 관계 끝점과 근거를 차단합니다.
- [ ] 조회 범위·페이지/탐색 한도와 이어 읽기를 명시합니다. 저장된 관계를 무제한으로 확장하거나 잘린 결과를 전체 결과로 반환하지 않습니다. <issue id="995b79c1-f069-47e6-8bd2-d297ca8a5b16" href="https://linear.app/minswon/issue/APP-461/프로젝트-명제-연결-제안과-agent용-관계-맥락-조회">APP-461</issue>의 AI 소비자와 실제 승인→조회 연결을 통합 검증합니다.

## 프로젝트 개념 요약 저장·조회

- [ ] <issue id="995b79c1-f069-47e6-8bd2-d297ca8a5b16" href="https://linear.app/minswon/issue/APP-461/프로젝트-명제-연결개념-요약과-agent-맥락-조회">APP-461</issue>의 프로젝트 개념 요약을 근거 참조·원본 revision·프로젝트 승인 버전·생성 기준·결과 버전과 함께 파생 설명으로 보관하고 권한 범위 안에서 반환합니다. 승인 명제·관계의 정본을 요약으로 대체하지 않습니다.
- [ ] 최초 조회 또는 사용자의 갱신 요청에서 AI 생성 요청과 상태를 관리합니다. 원본 설명이나 프로젝트 승인 버전이 바뀌면 기존 요약을 오래된 결과로 구분하고, 생성 중·성공·근거 부족·실패 상태를 제공해 재요청할 수 있게 합니다.
- [ ] 늦은 응답은 입력 기준 버전을 현재 저장 버전과 비교해 현재 요약을 덮지 않게 합니다. 중복 전달은 같은 결과 버전으로 수렴하며 기존 성공 요약과 그 출처를 보존합니다. 모델 입력 구성·해시·의미 판단은 AI가 맡습니다.
- [ ] 요약 갱신은 회의 확정 트랜잭션 이후의 별도 처리입니다. 요약 실패로 확정을 되돌리거나 승인을 차단하지 않습니다. 별도 승인 단계·범용 workflow·별도 outbox·새 지식 저장소를 추가하지 않습니다.

## 안 하는 것

* 검토본 준비·수정은 <issue id="2376395e-a132-4f3f-b71b-61d9d75282fe" href="https://linear.app/minswon/issue/APP-460/명제-기반-analysis회의-평가-저장과-연결-검토">APP-460</issue>, AI 관계/평가 생성과 읽기 도구는 <issue id="995b79c1-f069-47e6-8bd2-d297ca8a5b16" href="https://linear.app/minswon/issue/APP-461/프로젝트-명제-연결-제안과-agent용-관계-맥락-조회">APP-461</issue>·<issue id="9c1a5404-13fa-4b0e-a28e-c60ae69d5ab1" href="https://linear.app/minswon/issue/APP-463/명제-기반-회의-맥락-보강-회의-안-연결-제안회의-평가">APP-463</issue>, 화면은 <issue id="76c576d3-e0c7-4a6b-ad62-81865c1c4334" href="https://linear.app/minswon/issue/APP-464/analysis-분류-결과-검토수정확정-화면">APP-464</issue>가 맡습니다.
* 그래프 시각화, 다른 프로젝트와의 자동 연결, 새 검색 플랫폼·외부 그래프 DB, 외부 업무 실행은 추가하지 않습니다.
* 기존 전사 검색에서 원문 자체를 없애지 않습니다. 원문과 승인된 프로젝트 사실을 구분합니다.

## 완료 기준

- [ ] 최초 요약 조회·갱신·근거 추적이 AI 소비자와 연결되고, 원본/승인 버전 변경 뒤 이전 요약은 오래됨으로 표시됩니다. 늦은 응답·중복 전달·생성 실패에도 현재 승인 명제와 기존 요약 이력이 보존됩니다.
- [ ] 첫 회의를 승인하면 명제·회의 안 관계·근거가 조회되고 다음 회의의 비교 입력으로 사용됩니다.
- [ ] 다음 회의에서 대체를 승인하면 현재 조회에는 새 결정이, 이력에는 이전 결정과 대체 출처가 남습니다.
- [ ] agent가 ‘이 할 일은 왜 생겼나요?’를 조회하면 승인한 할 일 → 결정 → 배경 이슈와 실제 근거를 <issue id="995b79c1-f069-47e6-8bd2-d297ca8a5b16" href="https://linear.app/minswon/issue/APP-461/%ED%94%84%EB%A1%9C%EC%A0%9D%ED%8A%B8-%EB%AA%85%EC%A0%9C-%EC%97%B0%EA%B2%B0-%EC%A0%9C%EC%95%88%EA%B3%BC-agent%EC%9A%A9-%EA%B4%80%EA%B3%84-%EB%A7%A5%EB%9D%BD-%EC%A1%B0%ED%9A%8C">APP-461</issue> 소비자까지 전달받습니다.
- [ ] 단순 재언급을 승인해도 업무가 중복 생성되거나 상태가 바뀌지 않습니다.
- [ ] 승인 전/기각 관계·평가 의견이 현재 사실 조회에 섞이지 않습니다. 권한 밖 끝점과 근거는 직접 ID 조회로도 읽히지 않습니다.
- [ ] 확정 중 실패·요청 중복·동시 확정을 주입해도 일부 반영·중복 승인·오래된 결정 덮어쓰기가 없습니다.
- [ ] 원본 재분석·평가 재생성 뒤에도 승인 명제와 승인 당시 analysis를 다시 조회할 수 있습니다.
- [ ] 그래프 반영 실패가 원본 전사·명제 원장·검토 내용을 지우거나 회의 종료를 되돌리지 않습니다.

---

* 선행: [APP-460](<https://linear.app/minswon/issue/APP-460>)
* 후속: [APP-464](<https://linear.app/minswon/issue/APP-464>)
* PRD: [PRO-34](<https://github.com/team-minswon/docs/blob/main/projects/PRO-34-%ED%9A%8C%EC%9D%98-%EA%B2%B0%EA%B3%BC-%ED%99%95%EC%A0%95%EA%B3%BC-%ED%94%84%EB%A1%9C%EC%A0%9D%ED%8A%B8-%EC%97%B0%EA%B2%B0/prd.md>) — 명제의 analysis 직접 사용과 회의 평가는 이번 요청으로 추가된 범위이며, 기존 PRD·공유 계약에 이미 반영됐다는 뜻은 아닙니다.
* 관련: <issue id="995b79c1-f069-47e6-8bd2-d297ca8a5b16" href="https://linear.app/minswon/issue/APP-461/프로젝트-명제-연결-제안과-agent용-관계-맥락-조회">APP-461</issue>의 agent 읽기 소비자 계약, [APP-500](<https://linear.app/minswon/issue/APP-500>)의 기존 내부 API 권한 위험. 신규 그래프 조회의 권한 검증은 본 이슈의 완료 조건입니다.

Source: PRO-34-I04 · docs `projects/PRO-34-회의-결과-확정과-프로젝트-연결/docs/issues/PRO-34-I04-meeting-commit.md`
````

### Linear 댓글 원문

#### 댓글 a3531379-e2fd-488f-994f-db3ce993b750

```json
{
  "id": "a3531379-e2fd-488f-994f-db3ce993b750",
  "attachments": [],
  "createdAt": "2026-09-09T14:38:32.600Z",
  "updatedAt": "2026-09-09T14:38:32.557Z",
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
반영: server `pro-34/회의-결과-확정과-프로젝트-연결 @ccabe215` (squash) · docs `docs/pro-34/specs @d62753f` (squash). 새 하네스 절차라 PR 없이 `merge-worktree.sh`·`docs-commit.sh --land` 로 넣었고, 먼저 열었던 PR(heymoa-server#200, docs#74)은 병합하지 않고 닫았습니다. codex 리뷰 3회차 기록은 #200 코멘트에 있습니다.

**된 것**
- 승인 지식 저장 구조(V51·V56·V57): 항목·관계·근거 표, 항목 판 이력, 회의 승인 기록, 프로젝트 설명 판·승인 판. 실제 PG 위 IT 로 저장·판 CAS·롤백을 확인했습니다
- 프로젝트 요약·비교 분석 요청 보관·전송과 AI 접수 응답·종결 callback 수신(V52~V55). 실제 AI 왕복 원문 fixture 를 HTTP 두 번 수신해 204·원문 보존을 교환 테스트로 고정했습니다
- 회의 확정 public API `POST /v1/notes/{noteId}/approval`: 재전송 수렴 → 프로젝트·회의·검토본·비교 요청 잠금과 판 CAS → 회의 안 관계 분석 성공 결과 확인 → 근거·항목·효과·관계 → 승인 판 증가·승인 기록·검토본 동결을 RR 트랜잭션 하나로. 경합은 한 번 재시도 뒤 409
- AI 소비자 내부 조회: 승인 지식 목록·상세·개념 요약, 액션 아이템 제한 전사 문맥
- 검증: rebase 뒤 `./gradlew spotlessCheck build` 전문 통과(1595 테스트, 실패 0). 계약 `clean openapi3` 63경로, 미러 SHA256 `007388d3433a9cb9…`

**안 된 것**
- 원본 회의 삭제 정책: `approved_knowledge_evidence.note_id`·`meeting_approvals.note_id` 는 CASCADE 없이 참조해 승인 뒤 노트 삭제가 막힙니다. 별도 결정이 필요합니다
- web 사본(`heymoa-web/openapi3.yml`) 갱신과 `pnpm orval` — web 담당. public 경로가 460 의 4 + 이번 1 늘었습니다
- AI·web 실제 소비자 통합 검증은 하지 않았습니다. `ACTION_ITEM_UPDATE` 분석 목적은 보류(위 댓글)
- APP-460 후속(watchdog 연결, 구식 종료 신호 전환, 접수 public 진입, Dispatch 실패 처리)은 이 이슈 밖입니다

**설계와 달라진 것**
- 승인 요청의 담당·기한은 `{ value }` 래퍼 대신 `assigneeText`·`dueText` 값으로 생략(미변경)·null(해제)을 가릅니다. spec 반영
- 실패 callback 의 `result` 는 명시 null 뿐 아니라 생략도 받습니다(접수 응답과 같은 payload)
- update 의 support 로 흡수된 검토 항목과 그 대상 사이의 관계(재언급)는 관계로 저장하지 않고 `relationIds` 에서 뺍니다. 실제 비교 fixture 가 같은 항목을 관계와 효과에 함께 내놓아 그대로 두면 정상 승인이 409 였습니다. spec 반영
- 승인 직전에 그 회의의 최신 회의 분석 요청 하나를 보고 RELATIONS 성공 결과가 지금 검토본 판으로 있는지 확인합니다(spec 이 최종 승인 유스케이스로 미뤄 둔 검사). spec 반영
- AI 접수 응답이 영수증 규칙을 어기면 dispatch 가 503 으로 답합니다(460 의 회의 분석은 400)
```

#### 댓글 6d64231d-a08d-4464-9015-bf2a13ae856a

```json
{
  "id": "6d64231d-a08d-4464-9015-bf2a13ae856a",
  "attachments": [],
  "createdAt": "2026-09-09T13:53:20.248Z",
  "updatedAt": "2026-09-09T13:53:20.226Z",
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
PR 을 열었습니다. 병합 전이라 상태는 In Progress 그대로입니다.

- server: https://github.com/team-minswon/heymoa-server/pull/200 — `feature/app-462-action-context-read @9a7a1731` → `pro-34/회의-결과-확정과-프로젝트-연결`. `feature/app-462-approved-knowledge` 는 이 브랜치의 앞부분이라 PR 하나로 둘 다 들어갑니다.
- docs: https://github.com/team-minswon/docs/pull/74 — spec 과 계약 미러(63 경로).
- `codex exec review` 는 돌리는 중이고 P1·P2 처리 결과는 PR 코멘트에 남깁니다.
```

#### 댓글 a4aab654-8279-484b-88ae-13e1ae71658c

```json
{
  "id": "a4aab654-8279-484b-88ae-13e1ae71658c",
  "attachments": [],
  "createdAt": "2026-09-09T13:38:41.497Z",
  "updatedAt": "2026-09-09T13:38:41.451Z",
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
APP-460 병합본(pro-34 `d2d764e8`) 위로 두 브랜치를 rebase 하고, 새 460 관례로 재작성해 push 했습니다. 병합하지 않았습니다.

- server `feature/app-462-approved-knowledge @39ea42f0` (원래 20커밋 + 관례 재작성 4커밋), `feature/app-462-action-context-read @7b877555` (그 위 4커밋 + 승인 요청 DTO 재작성 1커밋). 옛 SHA 는 `b4614a7a`·`7d43249b` 입니다.
- docs `docs/app-462/approved-knowledge @811830e`, `docs/app-462/action-context-read @cb5d634`. 계약 미러는 합친 트리에서 다시 만들었습니다 (61·63 경로, action-context SHA256 `328f8ae3f7912a0b…`).
- 검증: action-context 트리에서 `spotlessCheck clean build openapi3` 통과, 테스트 1588개 실패 0. approved-knowledge 는 project·docs 대상 실행 통과.

**재작성한 것 (새 460 관례)**
- 승인 요청 DTO: 경로 `TSID` 타입, 본문 식별자 `@Tsid`, 목록 원소는 `@AssertTrue`, 담당·기한은 `@JsonSetter` 로 생략(미변경)·null(해제)을 가릅니다.
- project callback 수신: AI 접수 응답·종결 callback·보관 원문이 같은 `ProjectAnalysisReceiptPayload`(infra/ai/dto) 를 쓰고 validator 규칙 + `ProjectAnalysisRejectReason` 사유 코드로 400 을 냅니다. DTO `init` 검사와 `ProjectCallbackJson` 은 지웠습니다.
- 승인 지식 엔티티의 형식 검사는 `require` 가드로, 조회 커서 조합은 `@AssertTrue` 로, 승인 근거 대조는 `reject` 규칙 목록(`MeetingApprovalConflictReason`) 으로 옮겼습니다.

**설계와 달라진 것 (③)**
- 승인 요청의 담당·기한: spec 에 적었던 `assignee: { value }` 래퍼를 없애고 `assigneeText`·`dueText` 값으로 가릅니다. APP-460 검토 항목 편집과 같은 규칙입니다. spec 의 "생략과 해제" 절을 고쳤습니다 (`4c225b0`).
- 실패 callback 의 `result` 는 명시 null 뿐 아니라 생략도 받습니다. 접수 응답(receipt)과 모양을 맞추기 위해서입니다.

**새 460 과 다르게 462 판단을 유지한 것**
- AI 접수 응답이 영수증 규칙을 어기면 dispatch 가 503(외부 실패)으로 답합니다. 새 460 의 회의 분석은 400 입니다.
- 승인 요청 `citations` 중복은 조용히 `distinct()` 합니다. 460 검토 항목 DTO 는 400 입니다.

**남은 것**
- 원본 회의 삭제 정책: `approved_knowledge_evidence.note_id`·`meeting_approvals.note_id` 는 CASCADE 없이 참조해 승인 뒤 노트 삭제가 막힙니다. 새 460 은 노트 자식 표에 CASCADE 를 걸었습니다. 별도 결정이 필요합니다.
- web 사본은 45경로로 460 이전부터 낡아 있어 `/internal/**` 제거본 갱신과 `pnpm orval` 이 web 쪽에 남아 있습니다.
- PR 은 아직 열지 않았습니다.
```

#### 댓글 9185d23e-3387-432a-8ece-52b78c87ed27

```json
{
  "id": "9185d23e-3387-432a-8ece-52b78c87ed27",
  "attachments": [],
  "createdAt": "2026-09-09T09:55:53.258Z",
  "updatedAt": "2026-09-09T09:55:53.215Z",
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
회의 단위 확정 public API checkpoint 를 push 했습니다. 이슈의 첫 번째 "하는 것"이 이제 실제로 동작합니다.

- server `feature/app-462-action-context-read @d6543b87`, docs `docs/app-462/action-context-read @a73aaca` (spec 절 "회의 승인 public API" + 계약 미러).
- `POST /v1/notes/{noteId}/approval`: 회의 시작자가 비교 제안 중 고른 `relations·updates·additions` 를 비교 결과와 같은 모양으로 보내면, `ApproveMeetingReviewService` 가 재전송 확인 → 프로젝트·회의·검토본·비교 요청 잠금과 판 CAS → 근거·항목·효과·관계 저장 → 승인 판 증가·승인 기록·검토본 동결을 RR 트랜잭션 하나로 처리합니다. 기존 조각 다섯 개를 그대로 잇고 새 표·마이그레이션은 없습니다.
- 판정 완료 규칙: 포함된 검토 항목은 additions 나 updates.support 에 정확히 한 번. 빠지거나 겹치면 409. 인용은 회의 원본 발화에 있어야 하고, 같은 승인에서 판이 오른 항목을 가리키는 관계 끝점은 새 판으로 해소합니다.
- 검증: 실제 PG 로 최초 승인·재전송 수렴·판정 누락/중복 롤백·외부 인용/미해소 끝점 롤백(`ApproveMeetingReviewServiceIT`), HTTP 200/재전송/409/403/400(`ApproveMeetingReviewControllerApiTest`), 문서화(`ApproveMeetingReviewControllerDocsTest`). 관련·전체 Docs 271개, spotlessCheck, clean openapi3 통과.
- 계약: 59 → 60 경로. **public 경로 하나와 schema 둘(`MeetingApprovalRequest`·`MeetingApprovalResponse`)이 추가됐습니다.** 기존 public 경로·schema 변경은 없습니다. SHA256 `caed774238e14d389a2007992f76b6978ed6cf80a4a341cb8d6382ff85f73a0c`.

**web 담당에게**: 이번엔 public 계약이 바뀌었으니 `heymoa-web/openapi3.yml` 사본(`/internal/**` 제거본)을 갱신하고 `pnpm orval` 을 돌려야 합니다. 요청 본문은 비교 callback 의 `result` 와 같은 모양이라 검토 화면에서 고른 제안을 그대로 돌려보내면 됩니다.

남은 것: AI·web 실제 소비자 통합 검증, APP-460 public/watchdog(다른 워크트리), 삭제 정책, pro-34 브랜치와 PR. 병합하지 않았습니다.
```

#### 댓글 43b39e83-eadc-492b-a116-845e3a00c840

```json
{
  "id": "43b39e83-eadc-492b-a116-845e3a00c840",
  "attachments": [],
  "createdAt": "2026-09-09T09:22:21.886Z",
  "updatedAt": "2026-09-09T09:22:21.833Z",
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
액션 문맥 조회 단위의 독립 리뷰를 받고 정리했습니다. server `feature/app-462-action-context-read @6b790fc6` (이전 `3ff3d063` 위 fix 커밋 하나, 계약 SHA256 변화 없음).

**리뷰 결과 (code-review 기준, 리뷰 subagent)**
- P2 1건 반영: 예산 초과로 응답에 실리지 않을 주변 발화의 손상된 화자 출처 때문에 정상 요청이 503으로 떨어질 수 있었습니다. 출처 검증을 예산 판정 뒤로 옮기고 HTTP 회귀 1개를 추가했습니다.
- P3 1건 반영: 컨트롤러의 프로퍼티·메서드 이름 겹침을 풀었습니다.
- P3 1건 반려: 409 `ACTION_CONTEXT_CONFLICT`의 세 원인(revision 불일치·종류/제외·인용 없음) 분리. AI 소비자가 셋을 모두 "최신 검토본 다시 읽기"로 다루므로 나누지 않습니다.
- 리뷰가 확인하고 문제없다고 본 것: RR 읽기 일관성, code point 예산 경계, truncated 판정, join 중복 없음(V27·V41 unique), 다른 회의 participant 차단, TSID 바인딩 실패 400, 레이어 의존, 예외 매핑, 로그, 테스트 명명.

관련 API·PG·Docs 258개, spotlessCheck, clean openapi3(59경로) 통과했습니다. 전체 build는 반복하지 않았습니다.

이 단위는 여기서 닫습니다. 이슈에 남은 것은 승인 public API, APP-460 public/watchdog, 삭제 정책, 병합입니다.
```

#### 댓글 c47ec833-4138-4919-bab4-9c6868b20f31

```json
{
  "id": "c47ec833-4138-4919-bab4-9c6868b20f31",
  "attachments": [],
  "createdAt": "2026-09-09T09:00:37.618Z",
  "updatedAt": "2026-09-09T09:00:37.595Z",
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
AI 담당이 제안한 `ACTION_ITEM_UPDATE`(액션 아이템 담당·기한 AI 채우기) 분석 목적을 **최소 구현 원칙으로 보류**했습니다.

- 최초 회의 분석은 담당·기한을 뽑지 않고, 검토 항목의 assigneeText·dueText는 검토 화면에서 사람이 입력합니다. 화자 이름이 화면에 보이므로 사람이 옮겨 적는 것으로 충분하다고 판단했습니다.
- 만들지 않는 것: 새 purpose, 요청 Writer·callback Reader·수신 서비스, 요청 행의 itemId·itemRevision 컬럼, 화면 트리거. 서버가 요청을 보내지 않습니다.
- 다시 필요해지면 새 purpose 대신 COMPARISON 결과의 `additions`에 assigneeText·dueText 두 필드를 더하는 쪽이 먼저입니다.
- 이미 push한 action-context GET(`3ff3d063`)은 유지합니다. 지금 소비자는 없습니다.
- 사유는 docs `docs/app-462/action-context-read @ea81d06` spec의 "액션 아이템 판단 요청" 절에 남겼고 AI 담당에게 알렸습니다.
```

#### 댓글 4044dc5f-ee4c-4d81-bf60-25774708e7c1

```json
{
  "id": "4044dc5f-ee4c-4d81-bf60-25774708e7c1",
  "attachments": [],
  "createdAt": "2026-09-09T07:17:00.914Z",
  "updatedAt": "2026-09-09T07:17:00.876Z",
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
액션 아이템 제한 문맥 조회 checkpoint를 push했습니다. 승인 흐름과 분리한 독립 단위입니다.

- server `feature/app-462-action-context-read @3ff3d063` (base `b4614a7a`), docs `docs/app-462/action-context-read @f81648e` (base `3eb72dd`)입니다.
- `GET /internal/v1/notes/{noteId}/review-items/{itemId}/action-context`: 포함된 ACTION_ITEM의 현재 판, 직접 인용 발화와 앞뒤 발화, 발화별 화자 연결 사실을 반환합니다. 직접 인용은 필수이고 주변만 sequence 순 prefix로 code point 예산 안에서 줄입니다. 담당·기한 원문과 발화별 이름도 예산에 넣습니다. history·meetingTime은 제공 불가 null입니다.
- 화자는 발화별 지정 → 라벨 지정 우선순위로 실제 participant/user/guest를 join하며 이름으로 계정을 추정하지 않습니다. AI는 speakerLabel을 신원으로 해석하지 않고 segmentBindings를 보존합니다.
- 오류는 409 ACTION_CONTEXT_CONFLICT / 422 ACTION_CONTEXT_LIMIT_EXCEEDED / 503 ACTION_CONTEXT_SOURCE_UNAVAILABLE이고, 검토본·항목 부재는 새 404 MEETING_REVIEW_NOT_FOUND입니다. 이 404는 같은 예외를 쓰던 기존 검토 조회·수정 경로에도 적용되어 이전 400 기본값에서 바뀝니다.
- 관련 API·PG·Docs 257개, spotlessCheck, clean openapi3 통과했습니다. 생성 계약은 58 → 59경로이고 public 경로·schema 변경은 없어 web 사본 변경은 없습니다. 계약 SHA256 `949d9ce49ad981651596d30ddbd926097d9166b09d1319de6d1ea4f3263c82de`입니다.
- 실제 HTTP export: `/tmp/pro-34-app462-action-context-exchange/action-context.{request,response}.json`. 리뷰(code-review 기준)에서 P1·P2는 없었고 P3 import 정리 하나만 반영했습니다.

AI adapter의 실제 소비와 제품 통합은 검증하지 않았습니다. 승인 public API·APP-460 public/watchdog·원본 회의 삭제 정책은 그대로 남아 있고 병합하지 않았습니다.
```

#### 댓글 fdd8dec1-f2ec-4db1-b1c3-3b9ada9d7f5b

```json
{
  "id": "fdd8dec1-f2ec-4db1-b1c3-3b9ada9d7f5b",
  "attachments": [],
  "createdAt": "2026-09-09T03:57:47.423Z",
  "updatedAt": "2026-09-09T03:57:47.401Z",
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
소비자 검토에서 발견한 REVIEW 전사 인용 범위를 정정했습니다.

- server `feature/app-462-approved-knowledge@42010c07`, docs `docs/app-462/approved-knowledge@1414b2a` push 완료입니다.
- REVIEW는 보관 요청의 포함된 itemId/revision과 전체 회의 입력의 전사 ID 존재를 대조합니다. 항목의 기존 인용으로 제한하던 과도한 제약을 제거했습니다. APPROVED 근거의 해당 항목 소속 검사는 유지합니다. 의미 판단은 AI 책임입니다.
- 기존 교환 원문은 그대로 두고 별도 요청/실행 ID로 두 번째 전사를 인용하는 HTTP/PG 회귀를 추가했습니다. 수정 전 400을 재현했고 수정 후 저장 성공, 기존 외부 ID·revision·제외 항목 거절, 원문 재전달 및 필수 nullable 필드 회귀를 확인했습니다.
- 관련 HTTP/PG·Reader·Docs 249개, spotlessCheck, clean openapi3 통과했습니다. 전체 build는 반복하지 않았습니다. 생성 계약 58경로 중 비교 citations 설명 세 곳만 변경했으며 구조는 같습니다. 계약 SHA256 `5de6d9ba72727b7a3a613a9b2f3ed6eeb8235e5252b5266bae50bd2d59ec5a6b`입니다.
- 새 회귀는 서버 저장 경계 검증이며 새 AI 실행·승인 적용 통합 검증이 아닙니다. 승인 효과/public/watchdog는 후속 범위이고 삭제 정책은 미확정으로 유지합니다.
```

#### 댓글 9e401404-0f4a-44f9-a26b-ce3f4e869dcf

```json
{
  "id": "9e401404-0f4a-44f9-a26b-ce3f4e869dcf",
  "attachments": [],
  "createdAt": "2026-09-09T03:46:41.371Z",
  "updatedAt": "2026-09-09T03:46:41.344Z",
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
비교 callback 수신 checkpoint를 push했습니다.

- server `feature/app-462-approved-knowledge @24b85e96`, docs `docs/app-462/approved-knowledge @22551fd`입니다. 실패 수신/준비 export 선행 checkpoint는 `a705b340`/`ebedea2`입니다.
- 실제 PG에서 읽은 화자 처리 대상·APPLIED 순서·검토 인용·승인 항목 근거로 요청을 export했고, AI가 원문으로 만든 성공 callback을 HTTP→PG에 두 번 전달해 204를 확인했습니다. callback SHA-256 `de0b981994273f267230f2328012106957ecc1ddd70aaf9ac664b551e70dd0a7`과 보관 원문이 같습니다.
- 성공/실패의 필수 nullable 필드 누락, 효과 생략/null·문자열 boolean, 참조/revision/근거/제외 항목 변조와 롤백을 검증했습니다. 열린 관계 이름·정의 버전은 그대로 보관합니다. 저장 서비스는 요청 출처만 대조하고 승인 표는 수정하지 않습니다.
- 관련·문서화·normalizer·enum 269개 통과, 마지막 Reader/enum 보완 검증도 통과했습니다. clean 이후 컴파일러 메모리 부족은 실행 옵션만 조정해 재개했습니다. 이번 checkpoint에서 전체 build는 반복하지 않았습니다.
- 생성 계약 58경로 중 internal 프로젝트 callback만 변경되고 public 도달 schema 62개는 동일합니다. 계약 SHA-256 `389ec969dccefbe219a69676b8960e5f23b2a0d12f2b38eddf9dd61d6b495247`입니다.

이번 성공 수신 fixture의 approvedCounts는 모두 0입니다. 보관 요청을 복원한 callback 저장 검증이며 승인 효과 적용·전체 승인·제품 통합 또는 실모델 품질 검증이 아닙니다. 다음은 승인 효과/CAS/이력과 APP-460 public 검토·watchdog 연결입니다. 원본 회의 삭제 정책은 미정 그대로 유지합니다. 병합하지 않았습니다.
```

#### 댓글 a9386d89-d61d-45f1-ac58-34a208de9fef

```json
{
  "id": "a9386d89-d61d-45f1-ac58-34a208de9fef",
  "attachments": [],
  "createdAt": "2026-09-09T03:03:01.096Z",
  "updatedAt": "2026-09-09T03:03:01.072Z",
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
사용자 요청에 따라 요약 HTTP 소유 변경을 server 40179e85 / docs 675b2f1로 checkpoint·push하고, 다음 3c 비교 요청 저장·전송 단위를 server 9700f64e / docs 0d39670로 push했습니다. 양쪽 트리는 clean이며 병합하지 않았습니다.

비교 요청은 프로젝트 → 회의 → 검토본 잠금 순서의 같은 RR에서 현재 승인 원본·전체 회의 원본·지정 검토본을 보관합니다. 기존 프로젝트 입력 매핑과 회의 입력 생성, 원장 head/provenance 대조를 공유합니다. V55는 실제 noteId/reviewId/reviewRevision을 추가하며 기존 요약은 null 그대로입니다. 접수 응답의 회의 ID를 대조하고 요약 상태에는 쓰지 않습니다.

관련 28개 + 추가 권한/목적 차단·회의 요청/실제 교환 회귀 19개가 통과했습니다(중복 제외 41개). 전체 테스트는 이번 커밋에 반복하지 않았습니다. 이전 요약 checkpoint의 전체 1495개 및 최종 문서화 765개 검증과 구분합니다.

원본 export: /tmp/pro-34-app462-comparison-exchange/comparison-meeting.json (1031 bytes), manifest.json. 실제 AI CreateProjectAnalysisRequest DTO에 원문 그대로 통과했습니다. source binding null은 유지했고 AI 준비 성공·실모델·비교 callback 왕복은 주장하지 않습니다.

다음 범위는 비교 callback의 명시 효과·출처 보관과 승인 연결입니다. public 생성·자동 재요청·APP-460 public/watchdog·제품 전체 통합 및 원본 회의 삭제 정책은 남아 있습니다.
```

#### 댓글 84a94fc9-ec0a-4f04-89b5-5f860de1cda5

```json
{
  "id": "84a94fc9-ec0a-4f04-89b5-5f860de1cda5",
  "attachments": [],
  "createdAt": "2026-09-09T02:48:28.439Z",
  "updatedAt": "2026-09-09T02:48:28.388Z",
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
APP-462 요약 callback HTTP 및 실제 교환 검증을 현재 로컬 변경에 연결했습니다. feature/app-462-approved-knowledge, base 87bc044f이며 사용자 검토용 미커밋·미push 상태입니다.

POST /internal/v1/callbacks/project-analyses/{requestId}는 기존 internal token 인증 아래 원문 Reader → 수신 서비스 → PG 커밋 후 204를 반환합니다. 현재 CONCEPT_SUMMARY만 지원합니다. 실제 AI FastAPI·PG·합성 모델이 생성한 원문 callback을 서버 HTTP+PG로 두 번 전달해 204/빈 본문, 원문 및 원 run/resultVersion 보존을 확인했습니다. 출처 revision 불일치 400 롤백과 다른 inputVersion 재전달 409도 확인했습니다.

검증: clean openapi3 build 전체 1,495개 통과. 이후 DocsTest descriptor의 조건부 필수 필드·근거 배열 원소 타입만 보완하고 clean 문서화·생성 765개 검증 통과. 기존 57경로와 public 도달 schema 62개를 모두 보존하고 callback 1경로만 추가하여 총 58경로입니다. docs/app-462/approved-knowledge의 APP-462 spec 및 contracts/specs/openapi3-server.yml만 갱신했습니다. 생성물 SHA-256 cf5e3a1e9c4fdf81e6f81228d7edd9c6607db2079b176389d12721adaba8d5ff.

교환 산출물: /tmp/pro-34-app462-summary-callback-http/{callback.json,server-receipt.json,checkpoint.json}. 마지막 파일은 현재 변경 파일 해시와 검증 범위를 기록합니다. 토큰은 내보내지 않았습니다.

원본 회의 삭제 정책은 미정 그대로 유지합니다. 조회 비용, public 생성·갱신, 비교 수신·전체 승인, APP-460 public/watchdog 및 제품 전체 통합은 남아 있습니다.
```

#### 댓글 7647d01c-3023-416a-be1b-0aa8b205370d

```json
{
  "id": "7647d01c-3023-416a-be1b-0aa8b205370d",
  "attachments": [],
  "createdAt": "2026-09-09T02:30:43.903Z",
  "updatedAt": "2026-09-09T02:30:43.836Z",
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
사용자 요청에 따라 현재 APP-462 변경과 호출 경계의 규칙 재점검을 진행했습니다. 변경은 feature/app-462-approved-knowledge의 미커밋·미push 상태이며, 사용자 diff 검토 전 checkpoint로 소비하지 말아 주세요.

수정: 전능한 Validator 제거와 Reader/Writer 경계 유지, 커밋 이후 접수·실행 연결·종결 로그, 원문을 포함할 수 있는 HTTP/JSON 예외의 안전한 503/400 변환, 최초 저장 재시도를 두 PK 충돌로 제한, Q DTO 직접 투영, 닫힌 요약 값의 도메인 enum 직접 노출입니다. 외부 HTTP 경계 로그는 기존 공용 interceptor를 재사용합니다.

실제 PG에서 빈 프로젝트의 요약 기록 때문에 삭제가 실패하는 FK 회귀를 재현한 뒤 V54에서 프로젝트 소유 요약·요청에만 CASCADE를 적용했습니다. 삭제·접수·수신·조회 HTTP·문서화 대상 실행과 이후 읽기 무결성·로그·오류·enum 대상 실행이 모두 통과했습니다. 전체 gate는 반복하지 않았습니다.

남은 사항: 승인 근거인 회의 삭제 정책은 사용자 결정 대기입니다. 해당 FK는 변경하지 않았습니다. 목록/상세가 전체 승인 snapshot을 읽고 페이지를 나누며 근거별 추가 조회하는 비용도 남았습니다. callback HTTP/public 생성·전체 승인·APP-460 public/watchdog·제품 전체 통합은 미완료입니다. PRO-34 모든 선행 변경의 재검토 완료를 주장하지 않습니다.

상세 근거는 기존 서버 plan의 ‘2026-09-09 규칙 재점검’ 절에 기록했습니다. 다른 담당 docs 브랜치는 수정하지 않았습니다.
```

#### 댓글 a7f73664-fe91-4a2f-ac13-51015c7e9966

```json
{
  "id": "a7f73664-fe91-4a2f-ac13-51015c7e9966",
  "attachments": [],
  "createdAt": "2026-09-09T01:13:06.537Z",
  "updatedAt": "2026-09-09T01:13:06.483Z",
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
APP-462 지식 조회 HTTP/DTO checkpoint를 push했습니다.

- server: feature/app-462-approved-knowledge @ e292fc4f
- docs: docs/app-462/approved-knowledge @ a62eaa4 (APP-462 spec 및 contracts/specs/openapi3-server.yml)
- 실제 내부 GET 목록/상세/개념 요약, requestedBy/workspaceId 권한·소속 확인, 승인 판 CAS, 관계/근거 독립 페이지를 구현했습니다. 요약은 최신 접수와 마지막 성공의 출처/판을 분리하고 실패·근거 부족에서도 이전 성공과 stale를 보존합니다.
- 실제 PG HTTP 3개 흐름, 관련 Docs/enum 검증 통과. 전체 테스트 1,470개 실패 0 후 문서 설명 정합성을 수정했고 최종 clean 문서화·계약 생성 756개 실패 0으로 통과했습니다.
- 생성 계약은 57경로입니다. 기존 53경로와 기존 schema는 모두 동일하며 APP-460 callback 1개와 APP-462 GET 3개만 추가됩니다. public 사본 변경은 없습니다.
- 요약 생성 요청/AI callback 쓰기, 프로젝트 분석 왕복, 전체 승인, APP-460 public/watchdog 및 AI/web 실통합은 남아 있습니다. 승인 전체 완료나 dev 병합을 주장하지 않습니다.
```

#### 댓글 d09cf16e-281d-4706-a170-b72a4ac4497f

```json
{
  "id": "d09cf16e-281d-4706-a170-b72a4ac4497f",
  "attachments": [],
  "createdAt": "2026-09-08T13:28:49.451Z",
  "updatedAt": "2026-09-08T13:28:49.391Z",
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
APP-461 생성 계약 `fd30f0c`를 기준으로 소비자 연결에 착수합니다. spec은 `docs/app-462/approved-knowledge @4d8cac8`, plan은 `feature/app-462-approved-knowledge @cb923cb`에 올렸습니다.
APP-460의 검토본·부분 재생성 `eca02a99` 위에 격리 worktree를 만들었습니다. 실제 설명/승인 버전과 승인 원본 저장·권한 있는 읽기부터 연결하고, 프로젝트 비교·요약 요청 및 callback 보관을 이어갑니다.
읽기 DTO/생성 계약은 목록 항목, 상세 관계·근거의 독립 페이지, 요약 상태·기준 버전·오래됨을 포함해 AI에 전달합니다. 승인 전체와 public 검토·watchdog 통합은 별도 남은 단위이며 아직 완료가 아닙니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-462",
  "uuid": "798eb565-974c-4939-9870-0371372281ad",
  "title": "analysis 회의 단위 확정과 지식 그래프·agent 조회 반영",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-462/analysis-회의-단위-확정과-지식-그래프agent-조회-반영",
  "gitBranchName": "feature/app-462-analysis-회의-단위-확정과-지식-그래프agent-조회-반영",
  "createdAt": "2026-08-20T02:59:53.720Z",
  "updatedAt": "2026-09-14T04:47:44.670Z",
  "archivedAt": null,
  "completedAt": "2026-09-09T14:38:11.865Z",
  "startedAt": "2026-09-08T13:27:46.893Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-server",
    "Feature"
  ],
  "attachments": [
    {
      "id": "e9ee3162-d9a7-4467-baf1-adfa1289a24d",
      "title": "[APP-462] analysis 회의 단위 확정과 지식 그래프·agent 조회 반영 spec 구현 반영",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/74"
    },
    {
      "id": "90326f64-dcf7-442e-b7bc-c1b6aba70f23",
      "title": "[APP-462] analysis 회의 단위 확정과 지식 그래프·agent 조회 반영",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/200"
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
      "startedAt": "2026-08-20T02:59:53.720Z",
      "endedAt": "2026-09-07T05:52:05.281Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-09-07T05:52:05.281Z",
      "endedAt": "2026-09-08T13:27:46.913Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-09-08T13:27:46.913Z",
      "endedAt": "2026-09-09T14:38:11.899Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-09-09T14:38:11.899Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "project": "[PRO-34] 회의 결과 확정과 프로젝트 연결",
  "projectId": "0b1f2bfb-dc90-44c3-bdd9-158251cae8c2",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "08dcd848-26c0-4f17-8c0d-863746397bfc",
  "relations": {
    "blocks": [
      {
        "id": "APP-563",
        "title": "회의 뒤 분석 흐름의 서버 계기와 이력 — 화자 분리 완료 요청 · 담당·기한 구조화 · 검토에서 고르는 확정 · 구형 분석 생성 제거"
      },
      {
        "id": "APP-464",
        "title": "회의 뒤 검토 화면 — 요약 · 그래프 · 섹션별 항목 관리 · 수정 기록 · 전체 할 일"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-460",
        "title": "명제 기반 analysis·회의 평가 저장과 연결 검토"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-463",
        "title": "명제 기반 회의 맥락 보강 — 회의 안 연결 제안·회의 평가"
      },
      {
        "id": "APP-568",
        "title": "승인 지식 관계 확장 조회 API — frontier 묶음의 홉 제한 관계·끝점 · 승인 판 CAS"
      },
      {
        "id": "APP-565",
        "title": "승인 지식 후속 — 다단계 읽기 Graph Retriever와 프로젝트 간 연결·정제 제안"
      },
      {
        "id": "APP-461",
        "title": "프로젝트 명제 연결·개념 요약과 agent 맥락 조회"
      }
    ],
    "duplicateOf": null
  }
}
```
