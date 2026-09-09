# 승인 지식의 저장과 조회 경계

> 검토한 회의 항목을 원자적으로 승인하고, 승인한 항목·관계·근거를 권한과 버전이 유지되는 경로로 읽는다.

- 이슈: [APP-462](https://linear.app/minswon/issue/APP-462)
- 프로젝트: [PRO-34 회의 결과 확정과 프로젝트 연결](../../prd.md)
- 영향받는 서비스: heymoa-server · heymoa-ai · heymoa-web
- 계약 변경: server 소유 프로젝트 지식 내부 조회 및 회의 승인·요약 조회. 이 문서는 구현 전 경계이며 최종 기계 판독 계약은 server 문서화 테스트의 생성물이다.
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

요약 상태는 프로젝트별 저장 행에서 읽고 요청 ID로 늦은 종결을 대조한다. 최신 요청과 다른 종결은 현재 상태·이전 성공을 덮지 않는다. 이 저장 메서드는 후속 프로젝트 분석 요청/검증된 callback 연결이 사용할 경계이며 지금 조회 GET이 생성이나 AI 호출을 만들지 않는다. 상태가 없는 것은 실제 미접수이며 미구현 provider를 성공으로 가정하지 않는다. 원본 판이 바뀐 후 도착한 동일 최신 요청 결과는 생성 당시 판으로만 보관하여 stale로 표시한다.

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

## 조회 HTTP checkpoint 검증 범위

목록·상세·요약 세 GET과 presentation DTO가 구현됐다. 실제 PG+HTTP에서 승인 버전 유지와 변경 거절, 관계·근거 독립 페이지, 권한·프로젝트 소속, 생성·실패·근거 부족 중 이전 성공과 생성 출처 보존을 검증했다. 요약 상태 쓰기는 후속 프로젝트 분석 요청/검증된 callback 연결이 사용할 저장 단위이며 테스트는 이 단위로 상태를 만든 뒤 실제 HTTP를 읽었다. AI provider와의 실통합, 요약 요청 전송 및 전체 회의 승인을 완료한 검증은 아니다.

남은 범위는 APP-460 public 검토·watchdog, APP-462 프로젝트 분석 요청·callback, 전체 승인 트랜잭션, 요약 최초 생성/명시 갱신, AI 도구 및 web 실제 통합이다. 해당 단계 전에는 fixture로 만든 승인본이나 요약을 실제 제품 데이터로 표시하지 않는다.

서버 구현 checkpoint: `feature/app-462-approved-knowledge @ e292fc4`. 전체 테스트 1,470개 통과 후 문서 설명 정합성을 보완했고, 최종 clean 문서화·계약 생성 756개 검증이 통과했다. `contracts/specs/openapi3-server.yml`은 해당 코드의 생성물이다. 기존 53경로 삭제 없이 내부 4경로가 추가되어 총 57경로다. public 경로와 도달 schema는 모두 동일하여 web 사본 변경은 없다.
