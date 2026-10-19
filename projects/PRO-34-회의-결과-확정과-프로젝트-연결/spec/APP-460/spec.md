# 명제 기반 회의 분석 저장과 검토

> 명제 원본을 보존하면서 AI 관계·평가 결과와 사람의 검토본을 분리하고, 처리 출처를 확인할 수 있는 입력만 AI에 전달한다.

- 이슈: [APP-460](https://linear.app/minswon/issue/APP-460)
- 프로젝트: [PRO-34 회의 결과 확정과 프로젝트 연결](../../prd.md)
- 영향받는 서비스: heymoa-server · heymoa-ai · heymoa-web
- 계약 변경: server 분석 접수·callback·검토 조회와 편집 계약. public REST는 구현과 문서화 테스트에서 확정한다.
- 근거 계약·ADR: `contracts/specs/openapi3-ai.yml`, APP-463의 전송 경계, PRO-45의 AI/server 책임 구분
- 읽은 문서: docs `origin/main @ ebb25ac`, Linear APP-460·APP-462 및 사용자 추가 지시. server `dev @ 5a707584`의 전사·화자·analysis·proposal 구현. APP-463 로컬 전송 구현은 소비자 검토 자료이며 병합된 계약으로 간주하지 않는다.

## 문제

현재 analysis는 별도 요약 결과를 저장한다. 명제 원장과 화자 원본을 같은 시점에 고정한 분석 요청, 관계 제안 검토본, 회의 단위 승인본은 없다. 기존 분석 후보 스냅샷은 전사와 화자까지 고정하지 않는다. 기존 callback 저장은 새 관계·평가 계약의 저장 경계로 재사용할 수 없다.

화자 분리는 성공 여부와 turn을 남기지만, 매핑이 읽은 전사 대상을 저장하지 않는다. 매핑은 현재 전사를 조회하고 겹치는 화자만 붙인다. 성공·MAPPED는 모든 발화의 화자를 찾았다는 뜻이 아니다. 업체가 빈 turn을 반환하면 매핑 없이 성공한다. 전사 본문·좌표는 현재 코드에서 불변이며, 화자 지정은 별도로 바뀐다.

APP-460은 APP-461·APP-463의 AI 계약에 의존한다. APP-462는 검토본과 비교한 승인 버전을 소비한다. 화자 처리 출처 저장은 이 계약 전체의 완료를 기다리지 않고 좁게 구현할 수 있는 선행 단위다. 숫자 revision을 기존 저장 사실로 취급해서는 안 된다.

## 설계

### 책임과 정본

server는 순서 있는 원본, 명제 revision과 반영 이력, 종료·화자 처리 사실, 권한, 저장 및 CAS를 소유한다. AI는 준비 판단, 입력 구성, 관계 kind의 허용 방향과 의미 검증, 모델 호출과 입력 추적을 소유한다. server는 모델용 문맥 선별·해시·번호맵·의미 검증을 만들지 않는다.

원본 명제, AI 결과, 사람의 검토본은 서로 덮지 않는다. 원본의 CLOSED·closeReason은 그대로 보관한다. QUESTION 이외의 RESOLVED를 새로 허용하지 않으며, 관계 이름을 보고 업무 상태를 자동 변경하지 않는다. 관계는 열린 kind와 생성 당시 표시 이름·정의 버전을 보존한다. endpoint·revision·권한·검토 상태를 확인하는 것은 server 책임이다.

### 첫 구현 단위: 실제 화자 매핑 대상 보관

기존 DiarizationJob에 nullable한 `mappingResult`를 추가한다. DB의 `mapping_result` JSON은 실제 읽은 전사 ID와 각 전사의 처리 결과 speakerLabel(null 포함)을 함께 보관한다. 별도 큐·worker·outbox·처리 기록 테이블을 만들지 않는다. 매핑이 실제 읽고 처리한 목록을 반환하고, 수신 서비스가 해당 결과와 성공 상태를 같은 트랜잭션에서 저장한다. ID 목록은 현재 불변인 전사 본문·좌표를 식별한다. 후속 전사 수정 기능이 생기면 그 불변 전제가 바뀌므로 revision 계약도 함께 변경해야 한다.

목록은 라벨을 붙인 발화만이 아니라 실제 검사한 전사 전체다. 겹침이 없는 발화는 화자 미확인으로 남긴다. 빈 업체 결과에서도 대상 조회와 처리 사실을 명시적으로 기록하며, 현재 전사가 비어 있다는 이유로 과거의 처리 목록을 새로 채우지 않는다. 실패와 출처 없는 기존 성공은 null을 유지한다. 빈 목록과 null을 구분한다.

중복 업체 응답은 기존 결과 확인 후 반환한다. 이후 전사가 추가돼도 중복 응답으로 예전 처리 대상을 넓히지 않는다. 성공 저장이 실패하면 화자 변경과 대상 보관도 함께 롤백한다. 대상 ID는 원본 식별자 목록이며 모델용 번호맵이나 입력 해시가 아니다.

성공 상태만 있고 실제 결과 본문이 없는 업체 응답은 빈 처리 대상이 아니다. 수신을 종결하지 않고 기존 watchdog의 재조회에 맡긴다. watchdog·조립 실패의 마감도 수신과 같은 Job 잠금 아래 종결 여부를 다시 확인한다. 늦은 실패가 이미 저장된 성공과 처리 출처를 지우지 않는다.

AI에 제공할 출처 필드명은 `speakerSourceSegmentIds`다. null은 증거 부재, 빈 목록은 실제 빈 처리 대상을 뜻한다. AI가 입력 전체 전사 ID와 정확한 집합 일치 및 중복 부재를 확인한다. 누락·외부 ID를 server가 잘라내거나 성공으로 판단하지 않는다. 기존 nullable revision 필드는 호환상 유지하며, 현재 maxSequence·updatedAt 또는 임의 값을 채우지 않는다. AI의 입력 해시는 AI가 계속 소유한다. 최종 전송 계약은 APP-463 owner가 보완하고 checkpoint를 맞춘 뒤 구현한다.

결과 소속은 V26의 회의별 Job 유일성, 업체 결과 수신의 Job 잠금 및 종결 멱등성으로 유지한다. 현재 production의 raw speakerLabel 쓰기는 MapSpeakersToSegmentsHandler 한곳이며 그 호출자는 ReceiveDiarizationResultService다. 요청은 같은 DB 스냅샷에서 성공 Job의 mappingResult와 현재 전사를 읽는다. 기록의 각 전사 ID에 대해 현재 raw speakerLabel이 보관 결과와 일치할 때만 해당 출처를 제공한다. 없어진 대상·변경된 라벨·중복 기록은 출처 미확인이다. 이 대조는 저장된 값의 동일성 확인이며 화자 의미 판정이 아니다. 새로운 전사 ID의 누락 여부는 AI가 전체 집합으로 확인한다.

사람의 라벨별·발화별 참석자 지정은 raw 매핑과 별개의 저장 사실이다. 요청은 이를 같은 스냅샷에서 읽어 보존하며, 사람의 정정을 기계 매핑의 새 성공으로 간주하지 않는다. 기계 결과 소속 대조에 사람이 정정한 이름을 사용하지 않는다. 후속 검토본 stale 비교에는 실제 정정 사실도 포함한다.

### 요청과 결과 저장

원본 전체와 run별 반영 사실, 종료·화자 사실을 같은 DB 스냅샷에서 읽어 요청으로 보관한다. 이후 HTTP 호출은 트랜잭션 밖에서 한다. 동일 요청 재전송은 보관한 입력을 그대로 보낸다. 이후 recover 성공을 보고 옛 원본을 준비 완료로 승격하지 않는다. AI 실행 cursor나 단순 종결 상태를 전체 반영 성공으로 해석하지 않는다.

원본 읽기는 별도 REPEATABLE READ 트랜잭션에서 수행한다. 호출자의 낮은 격리 수준이나 영속성 컨텍스트를 이어받지 않는다. 권한 확인, 노트 종료 사실, 전사 전체, CLOSED를 포함한 명제 head와 실제 근거, 모든 run의 범위·상태, 기계 매핑 결과, 사람의 라벨·발화별 지정과 참여자 이름을 같은 읽기에 포함한다. 엔티티를 트랜잭션 밖으로 반환하지 않고 값으로 복사한다. 이 원본을 요청으로 보관하고 전송하는 경계는 다음 접수 구현에서 연결한다.

기존 findAppliedRanges는 실패를 제외하고 전사 범위·run ID로 정렬하므로 재사용하지 않는다. 실제 run 종결 순서는 기존 transcript_analysis_runs에 nullable completionOrder로 기록한다. 성공·부분 반영·거절 모두 같은 note 잠금 다음 run 잠금 순서에서 회의별 다음 순서를 발급하고 종결과 함께 저장한다. 이 값은 내부 저장 순서이며 공개 식별자나 AI cursor가 아니다. 기존 종결 행은 null을 유지하고 재전달로 backfill하지 않는다. 순서 없는 과거 기록과 새 기록을 임의로 섞어 후속 복구 순서를 주장하지 않는다. 요청 구성은 이 부재를 명시하고 준비 성공으로 보내지 않는다.

순서 출처 유무는 APP-463의 read.applyOrderKnown으로 전달한다. 새 server 요청은 이 사실을 명시한다. 모든 종결 행에 completionOrder가 있으면 true이며 알려진 종결 순서대로 전체 이력을 제공한다. 실패 종결도 검사 대상이고, null인 종결 행이 하나라도 있으면 false와 누락 없는 이력을 제공한다. 아직 종결하지 않은 실행의 null은 순서 출처 부재로 세지 않으며, 정상 빈 이력은 true다. AI의 기존 요청 생략 기본값 true와 digest 호환은 AI owner가 보존한다. AI는 false를 SOURCE_BINDING_UNAVAILABLE로 보관하고 모델을 호출하지 않으며 후속 recover나 정렬로 승격하지 않는다. complete/consistent는 원본 읽기의 전체성·일관성 사실일 뿐 이 순서 출처 필드를 대체하지 않는다.

요청 식별자로 접수와 callback을 연결하고 AI 실행 식별자·입력 버전은 AI 응답에서 보관한다. 실행 중 응답은 대기를 유지한다. 종결 상태 응답만으로 결과 본문 수신을 대신하지 않으며 동일 POST를 통한 callback 재전달을 기다린다. callback은 트랜잭션 저장 후 ACK한다. 같은 결과의 중복 전달은 기존 저장 결과로 수렴한다. 충돌한 식별자·입력·참조는 정상 ACK로 삼키지 않는다.

요청한 영역의 성공·실패와 이전 성공 참조를 분리해서 보관한다. 미요청 성공 영역은 원래 실행·결과 버전의 출처를 유지한다. 입력이 바뀌면 새 요청으로 전 영역을 생성하며 이전 성공을 새 입력의 성공으로 재사용하지 않는다. 평가 실패는 명제 검토를 막지 않는다. 필수 관계 판정 실패는 확정 가능으로 반환하지 않는다.

첫 접수 저장 단위는 새 원본의 RELATIONS/EVALUATION 동시 요청이다. meeting_analysis_requests에 요청 식별자·회의·요청자·원본 입력과 전송 본문, AI 실행 식별자·입력 버전 및 종결 본문을 보관한다. 원본을 읽는 동일 트랜잭션에서 요청을 저장하고, 재전달은 저장 본문만 사용한다. callback이 HTTP 접수 응답보다 먼저 와도 같은 행 잠금 아래 실행 식별자와 입력 버전을 일치시킨다. 종결 상태 응답은 결과 저장 완료가 아니며 callback 본문만 종결 보관한다. 이 단위의 결과는 과거 요청에 귀속되고 현재 검토본을 덮지 않는다. 이후 검토본 편집과 부분 재생성은 별도 접수 정책으로 연결한다.

기존 분석의 watchdog·재시도 정책을 확인해 같은 요청 재전송에 사용한다. 새 범용 실행 체계는 추가하지 않는다. 새 입력이 필요한 오류와 동일 요청의 전달 복구를 구분한다. 기존 분석은 버전으로 구분해 계속 읽으며, 새 흐름의 준비 조건에 구식 요약 성공을 넣지 않는다.

### 검토본과 확정 경계

검토본은 원본 ID·revision과 사람의 수정·추가·제외를 보관한다. 사람이 추가한 항목은 실제 작성 출처를 남긴다. 근거를 만들어 채우지 않는다. 영역 표시에는 같은 명제의 참조를 사용한다. 관계 수락·수정·기각과 검토본 버전은 함께 저장한다.

검토 중 원본 명제를 고치는 행위는 별도 검토 항목의 내용을 바꾼다. 원장에 HUMAN revision을 쓰지 않는다. 원장에는 회의 중 분석이 반영한 원본과 그 이력이 남고, 사용자 편집은 검토본의 작성자·내용·출처·revision으로 추적한다. 원본에서 가져온 항목에도 서버가 안정된 검토 항목 ID를 발급한다. 사람 추가 항목도 같은 ID 체계를 사용하되 originalProposalRef는 null이다. 원본이 있으면 그 proposal ID·revision을 별도 출처로 보존하며 검토 항목 ID로 대체하지 않는다.

AI 관계 재검토는 sourceSnapshot과 reviewSnapshot을 구분한다. sourceSnapshot은 같은 DB 읽기의 전사·원본 명제·반영·화자 처리 사실이고, reviewSnapshot은 검토본 ID·revision 및 항목 ID·revision·종류·내용·포함 여부·선택적 원본 출처·실제 근거다. 사람 추가 항목에 존재하지 않는 원본이나 전사 근거를 채우지 않는다. 수정 후 재검토는 새 검토본 revision을 가진 새 요청이며, 이전 요청 본문을 바꾸거나 원본 proposal 참조 자리에 검토 ID를 넣지 않는다.

sourceSnapshot은 원본 묶음의 개념 이름이다. 기존 APP-463 요청의 inputs 필드명을 바꾸지 않고 inputs.reviewSnapshot을 선택적으로 추가한다. 검토본을 사용한 결과 참조는 type=REVIEW·itemId·revision이고, 기존 원본 결과의 proposalId·revision 형식은 유지한다.

관계와 승인 효과의 참조는 type이 APPROVED 또는 REVIEW인 tagged ref로 구분한다. 각 참조의 itemId와 revision은 해당 종류의 저장 항목을 가리킨다. 검토본을 수정해도 관계가 가리키던 이전 항목 revision을 몰래 현재 revision으로 치환하지 않는다. 원본이 여러 영역에 표시돼도 검토 항목은 복제하지 않는다. 검토 항목은 포함 여부와 무관하게 출처를 보존하고, 제외된 항목을 향하는 관계는 승인 대상이 아니다.

결과 적용 시 요청이 보관한 sourceSnapshot과 reviewSnapshot의 기준을 확인한다. AI 실행의 inputVersion을 서버 검토본 CAS로 사용하지 않는다. 원본이 바뀌어도 사람이 편집한 내용은 유지하며 원본·관계가 오래됐음을 표시한다. 기존 검토 항목의 originalProposalRef와 현재 원장 head revision이 다르면 새 분석 접수는 충돌로 거부한다. 출처를 자동으로 현재 head로 바꾸지 않는다. 이전 요청의 재전달과 과거 결과 보관은 유지하며 출처 갱신 정책은 별도로 확정한다. APP-463의 기존 원본 ProposalReference 입력은 그대로 호환한다.

편집은 회의 시작자 권한과 검토 버전을 확인한다. 늦은 AI 결과는 입력 기준 및 검토 버전이 다른 현재 검토본을 덮지 않는다. 제외된 명제를 향하는 표시·관계 참조는 현재 검토 대상으로 남기지 않는다. 원본 명제·전사·화자 변경은 기존 결과를 오래된 것으로 표시하며, 새 관계 검토를 요구한다.

APP-462에 검토본 버전, 원본 참조, 수락한 관계, 비교한 프로젝트 승인 버전과 표시·평가 결과 참조를 전달한다. 승인본과 프로젝트 현재 기억은 APP-462가 원자적으로 저장한다. 개념 요약은 승인 명제의 파생 설명으로 APP-462가 보관하며 회의 확정 조건에 포함하지 않는다.

### 검토본 접수와 재생성의 저장 단위

검토본은 회의별 하나의 meeting_reviews 행에 검토본 ID·revision과 항목 목록을 보관한다. 각 항목은 서버 발급 ID·1부터 증가하는 revision·kind·내용·포함 여부·실제 근거·원본 참조와 작성 출처를 갖는다. 최초 원본 명제에서 복사한 검토 항목도 별도 ID를 발급한다. 사람 추가의 originalProposalRef는 null이고 근거가 없으면 빈 목록이다. 내용 수정은 원장 revision을 만들지 않는다. 담당·기한은 nullable 원문이며 사람 검토본의 저장 값으로 보존한다.

검토본 생성·수정은 회의 시작자만 할 수 있고 같은 회의의 note → review 잠금 순서를 사용한다. expectedReviewVersion과 expectedItemRevision을 확인하고 수정 항목·검토본 revision을 함께 증가시킨다. 다른 항목을 편집한 사이의 충돌도 409로 반환하며 사용자의 로컬 편집을 서버가 덮지 않는다. 제외는 항목 삭제가 아니며 원본 출처를 남긴다. 제외 항목을 가리키는 제안은 현재 승인 대상으로 쓰지 않는다.

검토본을 분석할 때는 같은 DB 읽기의 원본과 검토본을 요청에 고정한다. 요청의 검토본 revision이 현재와 달라진 뒤 온 callback은 과거 요청의 결과로 보관하며 현재 결과로 승격하지 않는다. 새 원본 또는 새 검토본이면 새 requestId로 전 영역을 요청한다. 같은 입력의 부분 재생성만 previousRequestId를 지정하고, 서버는 이전 종결 실행·같은 원본 사실·같은 검토본 revision을 확인한 뒤 previousRunId를 전달한다. 미요청 영역의 성공 결과는 원래 runId/resultVersion으로 참조하며 중간 실행으로 재발급하지 않는다. 미요청 영역에 성공 결과가 없으면 부분 재생성을 거부한다.

최초 원장 head가 RETRACTED인 검토 항목은 원본 출처와 내용을 보존하되 제외 상태로 시작한다. 포함으로 바꾼 RETRACTED 출처는 분석 접수 시 거부한다. 제외 상태도 원장 revision 불일치의 자동 출처 교체를 허용하지 않는다.

public 경로는 /v1/notes/{noteId}/meeting-review를 사용한다. 최초 생성은 POST, 조회는 GET이며 GET으로 저장을 만들지 않는다. 항목 추가는 하위 /items의 POST, 수정·제외는 /items/{itemId}의 PATCH다. 생성 계약은 실제 Controller 문서화 테스트에서 확정한다. APP-462 승인 저장 전의 projectApprovalVersion은 null이며 0을 저장 사실로 합성하지 않는다. AI resultVersion은 TSID 문자열, relation definitionVersion은 양의 정수다.

### public 검토본 저장 계약

검토본 생성·조회는 `/v1/notes/{noteId}/meeting-review`, 항목 추가는 그 하위 `/items`, 항목 수정은 `/items/{itemId}`에서 처리한다. 같은 회의의 반복 생성은 기존 검토본을 200으로 반환한다. 조회는 워크스페이스 구성원에게 허용하며 저장이 없으면 404다. 생성·추가·수정은 회의 시작자 권한을 확인한다. 항목 추가 성공은 201, 수정 성공은 200이다.

응답은 noteId, reviewId, reviewVersion, items를 포함한다. 항목은 itemId, revision, kind, content, included, citations, originalProposalRef, authoredByUserId, edited, assigneeText, dueText를 제공한다. 이 응답에는 아직 저장하지 않은 프로젝트 승인 버전이나 분석 준비 성공을 합성하지 않는다. 전체 확정·분석 상태 봉투는 후속 public 단위에서 연결한다.

추가 요청은 expectedReviewVersion을, 수정 요청은 expectedReviewVersion과 expectedItemRevision을 요구한다. 수정에서 content·included 생략은 유지이며 명시 null은 400이다. 담당·기한 원문은 생략하면 유지하고 명시 null이면 지운다. 공백 내용·담당·기한은 저장하지 않는다. 같은 값의 수정은 revision을 증가시키지 않는다. 오래된 검토본·항목 revision은 409다.

TSID 파싱은 기존 TSID 라이브러리를 사용한다. 별도 정규식으로 64비트 범위를 흉내 내지 않는다. DTO/Reader는 전송 형태와 누락·null을 구분하고, 검토 항목은 내용·근거 중복 등 자체 불변식을 지킨다. application은 권한, 실제 근거의 회의 소속, 잠금과 CAS를 조율한다. 저장 로그는 트랜잭션 커밋 뒤 식별자와 revision만 남긴다.

### 분석 수신의 책임 분리

callback Reader는 보관할 원문을 유지하며 영역별 DTO를 읽는다. 영역·상태·평가 축·판정은 닫힌 enum으로 읽고 관계 kind는 열린 문자열로 보존한다. 결과 값은 자체 형식과 필수 조합을 검증한다. 빈 평가 관찰에는 공백이 아닌 평가 불가 이유가 필요하며 관찰이 있으면 그 이유는 null이다. 이 검사는 결과의 의미나 품질을 판정하지 않는다.

application은 같은 요청에 보관한 참조·전사 ID와 결과의 참조를 대조하고 이전 성공의 원래 실행 참조를 확인한다. 수신 서비스가 JSON 트리를 직접 탐색하지 않는다. 동일 callback 재전달은 저장소에서 JSON 동등성을 확인하고 최초 보관 원문을 유지한다. 숫자·문자열의 암묵적 변환과 TSID 범위 초과는 수신 전에 거부한다.

### 기존 live와 요약 입력 경계

live apply·조회와 기존 분석/명제/프로젝트 경로는 TSID 라이브러리 타입으로 입력을 변환한다. 본문의 live 대상·인용과 구식 후보 참조도 라이브러리로 확인한다. 유효하지 않은 TSID 요청으로 새 run을 만들지 않는다. 단순 길이 검사나 서버 자체 정규식을 TSID 판정으로 사용하지 않는다.

명제 본문의 NFC 정규화와 빈 문자열·500 코드포인트 제한은 도메인의 생성·수정 경계가 소유한다. 공백과 줄바꿈은 기존 계약대로 보존한다. 입력 범위 조합은 명령/조회 DTO가 확인하고 실제 전사 연속성·참조 소속·revision은 application이 대조한다. 구식 분석 저장 서비스는 presentation DTO를 직접 소비하지 않는다. 빈 항목과 부적합 근거의 기존 부분 수용 정책은 유지한다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 현재 maxSequence·updatedAt을 과거 화자 처리 revision으로 사용 | 처리 당시 읽은 대상의 증거가 아니며 새 전사를 예전 성공으로 승격한다. |
| 모든 전사·화자 쓰기에 새 전역 revision 체계 도입 | 숫자 wire를 유지할 수 있지만 기존 쓰기 경로와 잠금 순서까지 변경한다. 불변 전사 ID로 실제 대상을 표현할 수 있는지 먼저 확인한다. |
| 과거 성공 행을 현재 전사로 일괄 backfill | 처리하지 않은 대상을 처리했다고 기록한다. 출처 부재는 보존한다. |
| 새 범용 workflow·outbox·서버 의미 검증기 | 사용자가 정한 최소 구현 및 PRO-45 책임 경계를 벗어난다. |
| 기존 요약 callback에 새 결과를 끼워 넣기 | 구식 결과 저장과 새 영역별 실패·보관 참조의 의미가 다르다. |

## 범위 밖

AI 관계·평가 생성은 APP-463, 프로젝트 비교·개념 요약 생성은 APP-461이다. 회의 승인·프로젝트 지식 조회·개념 요약 저장은 APP-462, 화면은 APP-464다. 해당 담당의 브랜치를 직접 수정하지 않는다.

원장 상태 enum 확대, 관계 kind별 서버 의미 분기, 외부 그래프 DB, 과거 분석 일괄 변환, 모델용 입력 해시와 문맥 계산을 추가하지 않는다.

## 실패와 되돌리기

화자 처리 출처 필드는 기존 행에 null로 추가한다. 과거 성공의 근거를 합성하지 않아 기존 회의의 새 분석이 준비 실패할 수 있다. 실제 재처리 또는 출처 부재를 허용하는 명시적 제품 정책 없이는 성공으로 전환하지 않는다. 기존 분석 조회는 유지한다.

새 저장이 롤백되면 원본과 기존 성공 결과가 남는다. additive 마이그레이션 이후 구버전 앱으로 돌아가도 기존 필드는 유지되며, 새 출처 없는 처리는 계속 미확인이다. 새 public 경로와 구식 종료 분석 전환은 통합 검증 뒤 함께 배포한다. source binding 저장만으로 비어 있지 않은 회의의 end-to-end 준비 성공을 주장하지 않는다.

## 열린 질문

- [x] APP-463의 `speakerSourceSegmentIds` 전송·gate는 AI `73615ac`, docs `0c1da04`와 맞췄다. 실제 목록 대조 및 nullable revision 유지 방향은 사용자 확인을 받았다.
- [ ] 음성 없는 회의·화자 분리 비활성·실패의 검토 진입 정책. 실패를 성공으로 바꾸지 않는 응답과 명제 검토 허용 범위를 정한다.
- [ ] APP-461 프로젝트 비교 요청·결과와 APP-462 승인본 조회 계약. 제공자 spec checkpoint 이후 접속한다.
- [ ] 화자 이름·참여 기록 변경의 stale 비교와 동시 편집 잠금 범위. 실제 모든 쓰기 경로를 확인한 뒤 정한다.
- [ ] 새 분석 접수의 영속 구조와 기존 watchdog 연결, public 편집·조회 계약 및 구식 종료 완료 신호 전환. 첫 source binding 단위 다음에 구체화한다.

## 성공 기준

- [ ] 처리 성공 후 전사를 추가하고 같은 업체 결과를 다시 전달해도 저장된 처리 대상이 늘지 않는다.
- [ ] 겹침 없는 발화, 빈 업체 결과, 실제 빈 전사를 구분하며 라벨 미확인을 실제 사람으로 바꾸지 않는다.
- [ ] 처리 저장 실패 시 화자 매핑과 대상 기록이 함께 롤백되고 과거 성공의 null이 유지된다.
- [ ] T1 원본 읽기·T2 명제 반영·T3 recover 성공에도 T1 입력으로 모델을 호출하지 않는다.
- [ ] 동일 요청 재접수와 callback 중복 전달로 성공 영역이 유실·복제되지 않는다.
- [ ] 오래된 편집·AI 응답은 현재 사람 검토본을 덮지 못한다.
- [ ] 평가 실패와 필수 관계 실패의 확정 가능 여부를 구분한다.
- [ ] 관련 검증 후 최종 gate와 AI·web 소비자 통합 검증을 통과한다.

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-460/명제-기반-analysis회의-평가-저장과-연결-검토)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

명제 결과물을 analysis 본문으로 직접 사용하고, 회의 평가와 연결 제안을 같은 화면에서 확인·저장합니다. 현재 analysis는 별도의 개요·액션 아이템·결정을 생성하며 명제 원장은 보조 입력입니다. 목표는 명제를 재요약한 두 번째 정본이 아니라, 같은 명제를 화면·검토·지식 그래프가 참조하는 구조입니다. 변경 대상과 저장 정본은 heymoa-server입니다.

## 저장 경계

| 저장 대상 | 남기는 내용 | 사용 범위 |
| -- | -- | -- |
| analysis 표시 결과 | 영역 종류·제목·순서·명제 참조, 회의 평가·근거·생성 기준과 입력 버전 | 다시 열어도 같은 결과를 보여줍니다. 화면 HTML은 저장하지 않습니다. |
| 검토본 | 원본 명제 ID·revision, 사람의 수정·추가·제외, 관계 제안·수락/수정/기각, 검토 버전 | 승인 전 편집 결과입니다. 원장을 덮지 않습니다. |
| 확정 결과 | 승인한 명제·관계·출처, 승인자·시각과 승인 당시 표시 결과 참조 | <issue id="798eb565-974c-4939-9870-0371372281ad" href="https://linear.app/minswon/issue/APP-462/analysis-검토-결과의-회의-단위-확정-저장">APP-462</issue>가 저장하며 agent의 현재 지식이 됩니다. 평가는 사실 명제로 승격하지 않습니다. |

## 하는 것

- [ ] 회의 종료 후 마지막 전사까지 명제 생성·분류 반영과 필요한 화자 처리가 끝났는지 server가 판정합니다. 완료 순서를 가정하지 않으며, 명제 기반 analysis를 준비하려고 구식 별도 요약의 성공을 다시 요구하지 않습니다. 기존 종료 분석과의 완료 신호 전환은 계약에서 명확히 합니다.
- [ ] 회의 전체 명제·revision·근거·화자 매핑의 입력 버전을 고정합니다. 안건·결정·할 일·이슈·질문·보고·인사이트를 빠뜨리지 않으며, 철회·대체된 내용은 이력으로 구분합니다. 원장의 닫힘 상태를 승인 여부나 할 일 완료와 혼동하지 않습니다.
- [ ] 명제 → 근거 전사 → 화자/참여 기록, 명제 → 안건·회의·프로젝트의 기존 참조를 유지합니다. 실제 참석자를 모르면 화자 라벨을 보존하며 발화자를 담당자로 단정하지 않습니다.
- [ ] analysis 영역은 기존 명제 ID를 참조해 구성하고 순서·그룹·표시 내용을 저장합니다. 같은 명제가 여러 영역에 나와도 별도 명제로 복제하지 않습니다. 과거 analysis 조회와 새 명제 기반 결과를 버전으로 구분합니다.
- [ ] 같은 입력 스냅샷으로 <issue id="9c1a5404-13fa-4b0e-a28e-c60ae69d5ab1" href="https://linear.app/minswon/issue/APP-463/명제-기반-회의-맥락-보강-회의-안-연결-제안회의-평가">APP-463</issue>의 회의 안 관계·평가와 <issue id="995b79c1-f069-47e6-8bd2-d297ca8a5b16" href="https://linear.app/minswon/issue/APP-461/프로젝트-명제-연결-제안과-agent용-관계-맥락-조회">APP-461</issue>의 이전 확정 명제 비교를 요청하고 결과·근거·처리 상태를 저장합니다. 이전 프로젝트 기억의 조회 제공자는 <issue id="798eb565-974c-4939-9870-0371372281ad" href="https://linear.app/minswon/issue/APP-462/analysis-검토-결과의-회의-단위-확정-저장">APP-462</issue>가 맡습니다.
- [ ] 준비·생성 중·성공 빈 결과·실패·오래된 결과를 영역별로 구분합니다. 기본 명제 결과를 읽는 것과 연결 검토가 완료된 것을 분리합니다. 평가 실패는 명제 검토·확정을 막지 않지만 필수 관계 판정 실패는 최종 확정 가능으로 처리하지 않습니다.
- [ ] 회의 시작자가 명제 내용 수정·추가·제외와 관계 수락·수정·기각을 저장하고 이어서 검토할 수 있게 합니다. 사람이 추가한 항목은 작성자·출처를 남기고 존재하지 않는 전사 근거를 채우지 않습니다.
- [ ] 명제·화자·근거가 바뀌면 영향을 받은 관계와 평가를 오래된 결과로 표시합니다. 관계는 다시 검토해야 하며, 평가 재생성은 별도 결과 버전으로 저장합니다. 늦은 AI 응답이 사람이 고친 내용이나 새 결과를 덮지 않습니다.
- [ ] 제외된 명제를 가리키는 관계·표시 참조를 함께 정리하고, 검토 버전과 비교한 프로젝트 승인 버전을 <issue id="798eb565-974c-4939-9870-0371372281ad" href="https://linear.app/minswon/issue/APP-462/analysis-검토-결과의-회의-단위-확정-저장">APP-462</issue>에 전달합니다. 원본·초안·평가·근거 모두 회의와 프로젝트 권한 안에서만 반환합니다.

## 안 하는 것

* AI 생성은 <issue id="995b79c1-f069-47e6-8bd2-d297ca8a5b16" href="https://linear.app/minswon/issue/APP-461/프로젝트-명제-연결-제안과-agent용-관계-맥락-조회">APP-461</issue>·<issue id="9c1a5404-13fa-4b0e-a28e-c60ae69d5ab1" href="https://linear.app/minswon/issue/APP-463/명제-기반-회의-맥락-보강-회의-안-연결-제안회의-평가">APP-463</issue>, 그래프 확정·조회는 <issue id="798eb565-974c-4939-9870-0371372281ad" href="https://linear.app/minswon/issue/APP-462/analysis-검토-결과의-회의-단위-확정-저장">APP-462</issue>, 화면은 <issue id="76c576d3-e0c7-4a6b-ad62-81865c1c4334" href="https://linear.app/minswon/issue/APP-464/analysis-분류-결과-검토수정확정-화면">APP-464</issue>가 맡습니다.
* 평가 내용을 새 사실 명제나 자동 할 일로 만들지 않습니다. 그래프 전용 DB·벡터 색인·화면 편집기를 새로 만들지 않습니다.
* 실시간 명제 원장을 덮거나 기존 회의 분석 기록 전체를 일괄 변환하지 않습니다.

## 완료 기준

- [ ] 화자 처리와 명제 반영의 완료 순서를 바꿔도 동일한 입력 버전이 준비되며, 실패를 완료로 오인하지 않습니다.
- [ ] 화면을 다시 열면 명제 그룹·순서·수정·제외·평가와 근거가 저장된 버전 그대로 복원됩니다.
- [ ] 전사 근거에서 실제 화자와 명제 revision을 찾을 수 있고, 같은 명제가 영역별로 중복 저장되지 않습니다.
- [ ] 평가만 실패해도 명제 목록·검토본은 남으며, 관계 실패 상태에서 확정 가능 응답이 나오지 않습니다.
- [ ] 수정·제외 후 오래된 관계와 늦은 AI 응답을 넣어도 사용자 변경을 덮거나 잘못된 관계를 확정 대상으로 삼지 않습니다.
- [ ] 준비·저장 요청 중복과 오래된 편집 요청을 처리해 검토본 중복이나 변경 유실이 없습니다.

## 열린 결정

<issue id="9c1a5404-13fa-4b0e-a28e-c60ae69d5ab1" href="https://linear.app/minswon/issue/APP-463/명제-기반-회의-맥락-보강-회의-안-연결-제안회의-평가">APP-463</issue>의 준비 판단에 필요한 전사·화자 버전과 화자 처리 대상의 저장 출처는 현 server dev `5a707584`에 없습니다. DiarizationJob 완료/MAPPED 상태, 현재 maxSequence 또는 createdAt/updatedAt을 과거 처리 대상의 증거로 합성하지 않습니다. 최소 저장 출처 정보의 실제 필드·수집 시점은 이 이슈의 server spec에서 구체화할 미확정 계약입니다. AI에 부재를 명시적으로 전달하며 대상 일치를 확인하기 전에는 준비 성공으로 처리하지 않습니다. 저장 사실의 제공은 server, 준비 판단·입력 구성은 AI 책임입니다. 정상 빈 회의는 따로 판정합니다.

음성 없는 회의·화자 분리 비활성·실패의 검토 진입 정책과 최종 명제 반영 완료 신호는 spec에서 닫습니다. 미확인 화자를 실제 사람으로 간주하거나 처리 실패를 성공으로 바꾸는 우회는 허용하지 않습니다.

---

* 선행: [APP-461](<https://linear.app/minswon/issue/APP-461>)·[APP-463](<https://linear.app/minswon/issue/APP-463>)의 AI 입력·결과 계약
* 후속: [APP-462](<https://linear.app/minswon/issue/APP-462>)·[APP-464](<https://linear.app/minswon/issue/APP-464>)
* PRD: [PRO-34](<https://github.com/team-minswon/docs/blob/main/projects/PRO-34-%ED%9A%8C%EC%9D%98-%EA%B2%B0%EA%B3%BC-%ED%99%95%EC%A0%95%EA%B3%BC-%ED%94%84%EB%A1%9C%EC%A0%9D%ED%8A%B8-%EC%97%B0%EA%B2%B0/prd.md>) — 명제의 analysis 직접 사용과 회의 평가는 이번 요청으로 추가된 범위이며, 기존 PRD·공유 계약에 이미 반영됐다는 뜻은 아닙니다.
* 코드 기준: `heymoa-server/.../proposal/`, `.../analysis/`. 런타임의 이전 기억 조회는 <issue id="798eb565-974c-4939-9870-0371372281ad" href="https://linear.app/minswon/issue/APP-462/analysis-검토-결과의-회의-단위-확정-저장">APP-462</issue> 제공자와 통합 검증합니다.

Source: PRO-34-I03 · docs `projects/PRO-34-회의-결과-확정과-프로젝트-연결/docs/issues/PRO-34-I03-proposal-store-review.md`
```

### Linear 댓글 원문

#### 댓글 7ca1e1a4-d20d-4a21-9b94-2ccf1a0ea71d

```json
{
  "id": "7ca1e1a4-d20d-4a21-9b94-2ccf1a0ea71d",
  "attachments": [],
  "createdAt": "2026-09-09T11:56:26.969Z",
  "updatedAt": "2026-09-09T11:56:26.874Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/199 → `pro-34/회의-결과-확정과-프로젝트-연결 @d2d764e8` (squash). docs: https://github.com/team-minswon/docs/pull/73 → main `f773dd3`.

**된 것**
- 화자 처리 대상·결과를 Job 성공과 같은 트랜잭션에 보관하고(V46), 분석 종결 순서와 같은 RR 스냅샷 원본 조회·출처 유무를 제공합니다(V47). 실제 PG 동시성 IT 로 늦은 watchdog 실패가 성공을 덮지 않음을 확인했습니다.
- 회의 분석 요청을 원본 스냅샷·전송 본문째 보관하고 AI 접수 응답·종결 callback 을 보관 사실과 대조해 저장합니다(V48·V50). 같은 입력의 부분 재생성은 이전 성공의 runId·resultVersion 을 보존합니다. 실제 AI route 가 만든 callback 3개를 fixture 로 두고 HTTP 두 번 수신 204·바이트 동일을 확인했습니다.
- 원장과 분리한 검토본(V49)과 회의 시작자용 public API 4개(생성·조회·항목 추가·수정, 판 CAS 409 / 부재 404). 실제 PG+HTTP 로 권한·CAS·동시 편집·생략/해제 검증.
- 검증 층 정리: wire·DTO 는 Bean Validation(`@Tsid`·`@AssertTrue`, 메시지가 사유 코드), application 은 저장 사실 대조, domain 은 `require` 가드. 사유는 enum 으로 예외가 듭니다. 값 객체는 `application/dto`, wire 는 `infra/ai/dto`.
- 생성 계약 57 경로(public +4, internal +1). 전체 gate 1476 테스트 통과. 리뷰 1회차(codex + subagent) P2 4건 반영.

**안 된 것**
- watchdog 연결(새 요청을 `RetryStaleAnalysisJobsService` 재시도에 태우기)과 구식 종료 완료 신호 전환. 후속 단위로 남깁니다.
- AI·web 실제 소비자 통합 검증. web 사본(`heymoa-web/openapi3.yml`)은 public 4 경로가 늘어 갱신이 필요합니다 — web 담당.
- 새 회의 분석 접수의 public 진입 endpoint. 지금은 `CaptureMeetingAnalysisRequestService` 까지만 있고 호출자는 테스트뿐입니다.
- `DispatchMeetingAnalysisRequestHandler` 의 AI 호출 실패 처리(재시도 정책과 함께 watchdog 단위에서).

**설계와 달라진 것**
- spec 은 도메인 결과 객체가 형식 불변식을 지키는 것으로 적었으나, 구현에서 형식 검사는 wire·DTO validator 로 올리고 domain 은 데이터만 남겼습니다. spec 의 "분석 수신의 책임 분리" 절에 반영했습니다.
- 검토 항목의 공백 규칙은 사용자 입력(DTO, 400)과 원장 복사(빈 문자열만 거절)를 구분합니다. 리뷰에서 원장이 허용하는 공백 명제가 검토본 생성을 막던 것을 잡았습니다.
- V48·V49 의 `note_id` FK 는 다른 노트 자식 표와 같이 `ON DELETE CASCADE` 입니다(리뷰 반영).

APP-462 는 이 병합 전 커밋 위에 있어 `pro-34` 위로 rebase 합니다.
```

#### 댓글 8f1eb2e4-6867-4686-975f-56e4361aeeb7

```json
{
  "id": "8f1eb2e4-6867-4686-975f-56e4361aeeb7",
  "attachments": [],
  "createdAt": "2026-09-09T11:45:25.958Z",
  "updatedAt": "2026-09-09T11:45:25.641Z",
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
PR 을 열었습니다: https://github.com/team-minswon/heymoa-server/pull/199 (base `pro-34/회의-결과-확정과-프로젝트-연결`, 오늘 `origin/dev` 에서 만들어 push).

리뷰 1회차(codex + subagent, 브랜치 전체)를 받아 반영했습니다. 상세는 PR 코멘트에 있습니다.
- 반영: V48·V49 `note_id` FK `ON DELETE CASCADE`(노트 삭제가 막히던 문제), 검토 항목 가드를 원장 기준(빈 문자열만 거절)으로, `MeetingAnalysisResultInvalidException` 명시 매핑, `List<@Tsid String>` 이 실제로는 검증되지 않던 것을 `@AssertTrue` 원소 검사로(코틀린이 타입 인자 애노테이션을 안 남김), 회의 분석 상태 전이 INFO 로그.
- 반려: 교환 테스트의 인수 테스트 이관, `RESULT_MISSING` 의 payload 이동, Capture 의 검토본 잠금.

`feature/app-460-analysis-review @61df231c`. 전체 gate 는 `89456a0b` 에서 1474 테스트 통과, 병합 전 한 번 더 돌립니다.

남은 것: 병합 승인(사용자), watchdog 연결·구식 종료 신호 전환(후속), APP-462 rebase.
```

#### 댓글 9547e98f-7294-44dc-bf65-cb297fa0932d

```json
{
  "id": "9547e98f-7294-44dc-bf65-cb297fa0932d",
  "attachments": [],
  "createdAt": "2026-09-09T11:17:52.539Z",
  "updatedAt": "2026-09-09T11:17:52.508Z",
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
자리 점검 결과를 반영해 `feature/app-460-analysis-review @6d367d32` push 했습니다. 관련 346 테스트 통과, 계약 57 경로·87 schema 불변.

**옮긴 것**
- 저장되지 않는 값 객체 8개(`MeetingAnalysisReceipt`·`MeetingRegionReceipt`·`MeetingRegionError`·`MeetingRetainedResult`·`MeetingAnalysisReference`·`MeetingAnalysisResult`·`MeetingRelationsResult`·`MeetingEvaluationResult`)를 domain → `application/dto`. domain 에는 엔티티·저장 값(`MeetingReviewItem`)·enum 만 남습니다.

**validator 단으로 모은 것**
- `common/presentation/api/validation` 에 `@Tsid` constraint(`TSID.isValid`, 정규식 없음)와 `Validator.check` 를 두고, `@Valid` 가 안 걸리는 callback·AI 접수 응답 Reader 도 같은 단을 탑니다.
- wire(`MeetingAnalysisReceiptPayload`)·영역 결과·참조·검토 DTO 의 규칙은 전부 애노테이션(`@Tsid`·`@NotBlank`·`@Min`·`@AssertTrue`)이고 메시지가 사유 코드입니다. Reader 가 위반 메시지를 `MeetingAnalysisRejectReason` 으로 옮깁니다. `init` 에서 던지던 예외는 없습니다.

**application 에서 뺀 것**
- `CaptureMeetingAnalysisRequestHandler` 의 `ObjectMapper` 와 문자열 영역 검사. 영역은 `List<MeetingAnalysisRegion>`, 보관 본문 되읽기는 `MeetingAnalysisRequestReader`(`reviewRevision`·`sameInputs`), 본문 조립과 원본 비교는 `MeetingAnalysisPayloadFactory`(`sourceSnapshot`·`sameSource`). handler 는 보관 사실 대조만 합니다.

발견한 함정 하나: 원본 동일성 비교에서 `valueToTree` 를 쓰면 Long 이 `LongNode` 로 나와 `readTree` 의 `IntNode` 와 안 같아 정상 재생성이 409 가 됩니다. 양쪽 다 문자열→`readTree` 로 맞췄고 교환 fixture 테스트가 이를 잡았습니다.

같은 잣대로 볼 남은 자리: project 도메인의 `ProjectAnalysisExecution`(init 형식 검사)과 callback DTO 들. APP-462 rebase 때 맞춥니다.
```

#### 댓글 c6a35ee0-d376-4fa3-9e9e-4d53c2d54c88

```json
{
  "id": "c6a35ee0-d376-4fa3-9e9e-4d53c2d54c88",
  "attachments": [],
  "createdAt": "2026-09-09T11:00:29.138Z",
  "updatedAt": "2026-09-09T11:00:29.117Z",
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
사용자 점검을 두 번 더 받아 검증 층을 다시 잡았습니다. `feature/app-460-analysis-review @d2461ce1` push. 관련 테스트 전부 통과, 생성 계약 57 경로·87 schema 불변.

**지적**: (1) 규칙 이름을 문자열 리터럴로 식별 — 에러 코드나 에러 클래스로 해야 함. (2) domain 결과 객체에서 TSID·공백 같은 전송 형식을 검사 — DTO 층의 일을 domain 에서 하고 domain 이 400 을 알게 됨.

**반영**
- 사유는 enum 코드로: `MeetingAnalysisRejectReason`·`MeetingAnalysisConflictReason`·`MeetingReviewRejectReason`(domain, `TranscriptAnalysisRejectReason` 관례). 예외 셋이 `reasons: List<Enum>` 을 들고 메시지는 코드 나열. 인자 없이 던지던 22곳 전부에 코드를 붙였습니다.
- 형식 검사를 wire·DTO 로: infra `MeetingAnalysisReceiptPayload` 하나가 AI 접수 응답·종결 callback·보관 원문을 같이 읽고 영수증 형식을 검사합니다(보관 본문용 Jackson mixin 제거). 영역 결과·참조 형식은 presentation `…ResultRequest`·`MeetingAnalysisReferenceRequest` 가, callback 전용 규칙(종결 여부·성공 영역 결과 유무)은 `MeetingAnalysisCallbackReader` 가 봅니다. `MeetingAnalysisCallbackRequest` 는 payload 로 흡수했습니다.
- domain(`MeetingAnalysisReceipt`·`Reference`·`RelationsResult`·`EvaluationResult`)은 데이터와 파생 집합만 남습니다. `MeetingReviewItem` 은 오래된 엔티티 관례대로 `require` 가드이고 공백·인용 중복은 Add/Update DTO 가 막습니다.
- application 의 보관 사실 대조(참조·인용 범위, 판·잠금)는 그대로입니다.

층 기준을 적어 둡니다. DTO = 계약 모양(400) / application = 저장 사실 대조(403·404·409) / domain = `require` 불변식(코드 버그). 오래된 도메인의 엔티티 `require` 102곳이 이미 이 관례라 analysis 만 맞춘 것입니다.
```

#### 댓글 a057066d-69e5-45ba-a52a-737e39ab58cd

```json
{
  "id": "a057066d-69e5-45ba-a52a-737e39ab58cd",
  "attachments": [],
  "createdAt": "2026-09-09T10:44:47.294Z",
  "updatedAt": "2026-09-09T10:44:47.271Z",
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
사용자 점검에서 나온 것을 `feature/app-460-analysis-review @77b9919a` 로 반영했습니다. 관련 346 테스트·spotlessCheck 통과, 생성 계약은 57 경로 그대로(schema 변화 없음)라 미러는 안 움직였습니다.

- **검증의 if 범람**: `reject("규칙 이름" to 조건, …) { 예외(it) }` 헬퍼(`common/domain/Invariants.kt`)로 깨진 규칙만 걸러 한 번에 던집니다. `MeetingAnalysisReceipt`·`MeetingRegionReceipt`·`MeetingRelationsResult`·`MeetingEvaluationResult`·`MeetingReviewItem` 의 불변식과 `MeetingAnalysisSourceMatchHandler` 의 원본 대조가 이름 붙은 규칙 목록이 됐고, 이유가 예외 메시지에 실려 로그에서 어느 규칙이 깨졌는지 보입니다. 인용 세 규칙은 `citationRules` 하나로 공유합니다.
- 회의 분석 요청 부재에 잡 예외를 쓰던 것을 `MeetingAnalysisRequestNotFoundException` → 404 `MEETING_ANALYSIS_REQUEST_NOT_FOUND` 로 분리했습니다.
- 본문 segmentId 형식 오류는 `InvalidTsidException` 하나로 통일했습니다.
- `proposals.content` 폭 500 이 `@Column` 과 `ProposalContent` 두 곳에 있던 것을 상수 하나로 묶었습니다(`Project.MAX_NAME_LENGTH` 관례).
- `MeetingReviewController` 네 응답을 `ResponseEntity<AppResponse<…>>` 로 통일했습니다.

domain 이 application 예외를 던지는 구조는 규칙(exception-handling)이 허용하는 방식이라 그대로 뒀습니다. APP-462 쪽 승인 요청의 생략/해제 표현은 이 브랜치의 `@JsonSetter` 방식으로 rebase 때 맞춥니다.
```

#### 댓글 a4f2529a-9924-44d9-a2be-ef25dcff7288

```json
{
  "id": "a4f2529a-9924-44d9-a2be-ef25dcff7288",
  "attachments": [],
  "createdAt": "2026-09-09T10:33:34.929Z",
  "updatedAt": "2026-09-09T10:33:34.895Z",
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
`fd20275e` 독립 리뷰(code-review 기준, 리뷰 subagent)를 받았습니다. P1·P2 없음, P3 둘입니다.

- P3 보류: 회의 분석 요청 JSON 을 `MeetingAnalysisPayloadFactory`(쓰기)와 `MeetingAnalysisRequestReader`(되읽기)가 각각 손으로 정의합니다. 왕복 IT 가 드리프트를 잡고 있어 지금 고치지 않습니다. APP-462 쪽 비교 요청도 같은 모양이라 두 이슈 통합 뒤 한 번에 정리할 후보입니다.
- P3 반려: `MeetingAnalysisResultInvalidException`·`InvalidTsidException` 이 `when` 분기 없이 기본 400 으로 떨어집니다. 규칙상 허용된 기본값이고 클라이언트가 가를 이유가 아직 없습니다.
- 리뷰가 확인한 것: 시작자 쓰기·구성원 조회·외부인 404, 검토본·항목 CAS 와 동시 편집 회귀, Validator 삭제 뒤 domain 결과 객체의 거절 조건 유지, jsonb 비교, `ProposalContent` 의 NFC·길이·빈 값, 커밋 뒤 로그, 테스트 명명·계약 문서화.

리뷰가 못 본 것은 제가 확인했습니다. Flyway 는 `origin/dev` 최댓값 V45, 이 브랜치 V46~V50, APP-462 V51~V57 로 이어지고 마이그레이션을 가진 다른 살아 있는 브랜치는 없습니다.

docs `docs/app-460/analysis-review @07626b9` 를 push 했습니다. 이전 세션이 써 둔 spec 절 세 개와 미러이며, 지금 clean 생성한 계약(57 경로)과 바이트가 같은 것을 확인했습니다. SHA256 `5b2473095fee7287…`.

남은 것: watchdog 연결(새 요청을 기존 `RetryStaleAnalysisJobsService` 재시도에 태우기), 구식 종료 완료 신호 전환, AI·web 통합 검증, pro-34 브랜치와 PR.
```

#### 댓글 5a6eab8a-0a38-4eed-af00-4f51885016ac

```json
{
  "id": "5a6eab8a-0a38-4eed-af00-4f51885016ac",
  "attachments": [],
  "createdAt": "2026-09-09T10:26:14.377Z",
  "updatedAt": "2026-09-09T10:26:14.329Z",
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
9/9 13:55 세션이 커밋하지 않고 남긴 82건을 확인하고 `feature/app-460-analysis-review @fd20275e` 로 push 했습니다. 이 트리에서 전체 1472 테스트와 spotlessCheck 를 지금 다시 돌려 통과를 확인한 뒤 커밋했습니다.

한 커밋에 세 단위가 들어 있습니다(squash 병합이라 나누지 않았습니다).
- **public 검토본 API**: `MeetingReviewController` — POST/GET `/v1/notes/{noteId}/meeting-review`, POST `…/items`, PATCH `…/items/{itemId}`. CAS 실패 `MEETING_REVIEW_CONFLICT` 409, 부재 `MEETING_REVIEW_NOT_FOUND` 404. ApiTest·DocsTest 포함.
- **수신 경계 재정리**: `MeetingAnalysisResultValidator` 제거 → presentation Reader·infra Reader·domain 결과 객체. callback 동일성은 PG jsonb 비교. 64비트 밖 실행 ID·근거 없는 관찰이 저장되던 결함 거절.
- **live·기존 분석 입력 책임**: `ProposalContent` 가 정규화·길이 소유, `ProposalContentValidator` 제거. analysis·proposal·project 경로 식별자를 `TSID` 타입으로. 새 정규식 없음.

**APP-462 와의 충돌 확인**(3-way 시험): 텍스트 충돌은 `GlobalExceptionHandler`·`Project.kt` 두 파일이고 양쪽 살리기로 끝납니다. `MEETING_REVIEW_NOT_FOUND` enum 을 양쪽이 같은 이름으로 추가해 병합 후 상수가 둘이 되므로 APP-462 쪽을 지웁니다. 사용자 결정으로 식별자 관례는 이 브랜치의 `TSID` 타입 방향으로 통일하며, APP-462 의 승인 API 는 rebase 때 맞춥니다.

남은 것: 이 커밋의 독립 리뷰, watchdog 연결, `docs/app-460/analysis-review` 계약 미러, AI·web 통합 검증, pro-34 브랜치와 PR. 병합하지 않았습니다.
```

#### 댓글 4ed7d80e-a9d8-44bf-b0ef-fe31be41fe5e

```json
{
  "id": "4ed7d80e-a9d8-44bf-b0ef-fe31be41fe5e",
  "attachments": [],
  "createdAt": "2026-09-08T12:51:23.204Z",
  "updatedAt": "2026-09-08T12:51:23.176Z",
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
서버 `feature/app-460-analysis-review @6a98c509`까지 push했습니다. owner spec은 `docs/app-460/analysis-review @16ae432`입니다.

별도 검토본 저장·시작자 권한·검토본/항목 CAS와 `inputs.reviewSnapshot`을 연결했습니다. 원장 head가 바뀌면 기존 originalProposalRef를 자동 교체하지 않고 새 접수를 충돌로 거부하며, 이전 요청 재전달과 과거 callback은 보존합니다.

부분 재생성은 같은 읽기의 원본 사실·검토 입력과 이전 종결 callback을 확인합니다. 연속 재시도에도 미요청 성공 영역의 최초 runId/resultVersion을 유지하고, 입력 버전·참조 변조는 저장 전에 거부합니다. 관련 PG/API/Docs 24개가 통과했습니다.

초기 AI 실제 route·PG가 생성한 callback 3개는 `0b05bec8`의 교환 fixture 9개로 보관했습니다. 서버 실제 HTTP 두 번 수신·204·바이트 동일·지연 receipt 보존을 확인했습니다. 합성 모델 어댑터를 사용한 초기 교환 검증이며 전체 제품 통합과 구분합니다. 검토본 실제 요청을 AI 담당에게 전달했고 실제 callback 수신 후 부분 요청 교환을 이어갑니다.

public 접수·조회·편집과 watchdog 연결, 최종 전체 gate·clean openapi3/계약 미러, APP-462 승인 통합은 남아 있습니다. 매 커밋 전체 테스트 없이 관련 검증 후 최종 gate로 진행합니다.
```

#### 댓글 82da6900-1b8a-47e6-858b-b84fe6f41b5d

```json
{
  "id": "82da6900-1b8a-47e6-858b-b84fe6f41b5d",
  "attachments": [],
  "createdAt": "2026-09-08T11:38:53.853Z",
  "updatedAt": "2026-09-08T11:38:53.837Z",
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
저장 사실과 AI 준비 판단 경계를 보강했습니다. spec `docs/app-460/analysis-review @fe2e544`에 실제 종결 순서 출처 `read.applyOrderKnown`을 명시했습니다. 과거 null은 ID·시각으로 합성하지 않고 실패 구간·상태와 함께 보존합니다. 후속 성공에 의한 복구 판단은 AI가 유지합니다.

서버 `feature/app-460-analysis-review`의 `785468d9`에 note → run 잠금 아래 종결 순서 저장과 REPEATABLE_READ 원본 조회를 구현했고, 후속 커밋에 종결 행의 출처 유무를 연결했습니다. 동시 종결·롤백·동일시각 역순 ID·legacy null 검증을 포함한 관련 IT 18개, 이번 출처 유무 보강의 조회 IT 6개와 spotlessCheck가 통과했습니다. 전체 gate나 실 AI 통합 검증 결과는 아닙니다.

AI 구현·계약 checkpoint 이후 요청 영속 보관과 callback 저장 경계를 닫아 전송을 연결합니다. 기존 dispatch는 재시도마다 원본을 다시 읽으므로 새 요청에 그대로 재사용하지 않습니다.
```

#### 댓글 7ce77610-4254-4fff-bfaf-94da0bb40a1f

```json
{
  "id": "7ce77610-4254-4fff-bfaf-94da0bb40a1f",
  "attachments": [],
  "createdAt": "2026-09-08T11:12:19.441Z",
  "updatedAt": "2026-09-08T11:12:19.323Z",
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
첫 구현 단위를 `feature/app-460-analysis-review @ b6133da2`에 push했습니다. 기존 Job에 실제 처리 전사 ID·결과 라벨을 성공과 같은 트랜잭션으로 보관합니다. 과거 출처 없는 성공과 실제 빈 대상을 구분하며, 동일 업체 응답으로 처리 대상을 넓히지 않습니다.

검증 중 늦은 watchdog 실패가 수신 성공을 덮는 경합을 실제 PostgreSQL 테스트로 재현했습니다. 같은 Job 잠금 아래 종결 여부를 재확인하도록 보강했고, 성공 상태만 있고 결과 본문이 없는 응답은 실제 빈 결과로 기록하지 않습니다. spec도 `docs/app-460/analysis-review @ 549b59f`에 반영했습니다.

선택한 관련 통합·API 테스트 44개와 spotlessCheck가 통과했습니다. 현재 raw 매핑 소속 대조·요청 스냅샷 제공·전체 gate·실제 AI/server 통합·병합은 아직 수행하지 않았습니다.
```

#### 댓글 404b6fe6-5ecd-462a-9ac8-832dd602c28f

```json
{
  "id": "404b6fe6-5ecd-462a-9ac8-832dd602c28f",
  "attachments": [],
  "createdAt": "2026-09-08T11:00:09.711Z",
  "updatedAt": "2026-09-08T11:00:09.636Z",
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
PRO-34 서버 작업을 착수합니다. 먼저 화자 매핑이 실제 읽은 전사 ID와 결과 라벨을 기존 Job의 성공 상태와 같은 트랜잭션으로 보관하는 최소 단위를 진행합니다.

[spec](https://github.com/team-minswon/docs/blob/docs/app-460/analysis-review/projects/PRO-34-회의-결과-확정과-프로젝트-연결/spec/APP-460/spec.md): `origin/docs/app-460/analysis-review @ 1082c9c`. AI의 `speakerSourceSegmentIds` checkpoint를 맞춘 뒤 구현합니다. 과거 성공의 backfill·인공 revision·새 outbox는 추가하지 않습니다.

서버 격리 worktree는 `.worktrees/app-460`, 브랜치는 `feature/app-460-analysis-review`입니다. APP-461 프로젝트 비교 계약과 APP-460 전체 검토 API의 열린 결정은 유지하며, 관련 검증 후 최종 gate 및 소비자 통합 검증을 거쳐 병합을 조율합니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-460",
  "uuid": "2376395e-a132-4f3f-b71b-61d9d75282fe",
  "title": "명제 기반 analysis·회의 평가 저장과 연결 검토",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-460/명제-기반-analysis회의-평가-저장과-연결-검토",
  "gitBranchName": "feature/app-460-명제-기반-analysis회의-평가-저장과-연결-검토",
  "createdAt": "2026-08-20T02:58:39.680Z",
  "updatedAt": "2026-09-14T04:47:44.670Z",
  "archivedAt": null,
  "completedAt": "2026-09-09T11:55:39.532Z",
  "startedAt": "2026-09-08T10:58:23.775Z",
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
      "id": "80021e7c-c7ac-4d63-8445-0fcc4ee13987",
      "title": "[APP-460] 명제 기반 analysis·회의 평가 저장과 연결 검토 spec 구현 반영",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/73"
    },
    {
      "id": "62396171-9700-413f-89db-6d6c71085a9d",
      "title": "[APP-460] 명제 기반 analysis·회의 평가 저장과 연결 검토",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/199"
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
      "startedAt": "2026-08-20T02:58:39.680Z",
      "endedAt": "2026-09-06T00:39:10.956Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-09-06T00:39:10.956Z",
      "endedAt": "2026-09-06T00:48:57.059Z"
    },
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-09-06T00:48:57.059Z",
      "endedAt": "2026-09-07T05:52:03.694Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-09-07T05:52:03.694Z",
      "endedAt": "2026-09-08T10:58:23.802Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-09-08T10:58:23.802Z",
      "endedAt": "2026-09-09T11:55:39.559Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-09-09T11:55:39.559Z",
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
        "id": "APP-464",
        "title": "회의 뒤 검토 화면 — 요약 · 그래프 · 섹션별 항목 관리 · 수정 기록 · 전체 할 일"
      },
      {
        "id": "APP-462",
        "title": "analysis 회의 단위 확정과 지식 그래프·agent 조회 반영"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-461",
        "title": "프로젝트 명제 연결·개념 요약과 agent 맥락 조회"
      },
      {
        "id": "APP-463",
        "title": "명제 기반 회의 맥락 보강 — 회의 안 연결 제안·회의 평가"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-570",
        "title": "PRO-34 스키마·마이그레이션 통일 — JSONB 참조 해체, 옛 관례 적용, V46~V57 을 하나로"
      }
    ],
    "duplicateOf": null
  }
}
```
