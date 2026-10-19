# 기존 회의 분석 경로의 링크전용 실행

> 현재 명제와 확정 안건으로 회의 연결만 계산하고 프로젝트 대비·요약·항목 보강을 실행하지 않는다.

- 갱신: 2026-10-19
- 이슈: [APP-1255](https://linear.app/minswon/issue/APP-1255)
- 프로젝트: [PRO-48](../../prd.md)
- 영향받는 서비스: heymoa-ai
- 계약 변경: 기존 요청의 선택 필드 reconnectLinksOnly
- 근거 계약: [server-ai](../../../../contracts/server-ai.md) · [최소 계약](../APP-1254/docs/reconnect-links.md)
- 읽은 문서: docs origin/main @ 043c9c9

## 문제

RELATIONS 일반 실행은 프로젝트 후보와 제안을 함께 계산한다. 안건 연결은 현재 SUMMARY 경로에서 생성된다. link_agendas의 실패를 빈 목록으로 바꾸면 계산 실패가 연결 없음 성공으로 보일 수 있다.

## 설계

CreateMeetingAnalysisRequest부터 요청·잡 DTO와 snapshot_job까지 reconnectLinksOnly를 전달한다. 기본 false이며 기존 false 스냅샷의 바이트를 유지한다. true는 schemaVersion=2, requestedRegions=[RELATIONS]에만 허용한다. 같은 requestId에서 일반·링크전용 모드가 섞이지 않도록 검사한다.

LangGraphMeetingGeneration relations 노드에 링크전용 분기를 둔다. 저장된 확정 안건과 현재 명제로 link_meetings·link_agendas만 실행한다. generate_summary·일반 generate_relations의 프로젝트 후보 조회·item_enrichment를 부르지 않는다. 결과는 기존 RELATIONS DTO의 meeting_links·conflicts·agenda_links를 재사용한다.

확정 agendaId가 있는 안건만 사용하며 임시 안건 fallback·새 source_ref·정착은 하지 않는다. 안건이 없으면 명제 연결만 계산하고 agenda_links=[]로 성공할 수 있다. 안건 읽기·후보·검증·명제 연결 중 하나라도 실패하면 RELATIONS FAILED로 끝내고 빈 성공으로 바꾸지 않는다.

시간과 기존 previous 사슬은 유한한 이전 후보를 고르는 순서다. 실제 이어짐·대체·충돌은 생존 근거로 판정한다. 삭제 원문은 입력에서 제외하며 프로젝트 승계 항목과 별도 프로젝트를 변경하지 않는다. 기존 큐 소비·본문 조회·callback과 재시도 경로를 유지한다.

## 검토한 다른 안

- 새 operation·전체 assessments·독립 API: 사용자 재검토로 보류했다.
- 전체 SUMMARY/RELATIONS 재실행: 원문 요약과 프로젝트 제안까지 변경한다.
- 판정 실패를 빈 목록으로 반환: 관계 없음과 실패를 구분하지 못한다.

## 범위 밖

APP-1253 캐시 정리와 Server 적용은 별도 이슈다. 승인된 항목의 내용·상태, 프로젝트 대비 결과, 원문 요약을 변경하지 않는다. 고정 실험 v2를 제품 성공 근거로 간주하지 않는다.

## 실패와 되돌리기

실패를 기존 FAILED 영역으로 전달한다. Server는 무효 이전 연결을 다시 노출하지 않는다. AI 소비자를 먼저 배포한 뒤 Server의 링크전용 발행을 켠다. false인 기존 요청은 기존 동작을 유지한다.

## 열린 질문

없습니다.

## 성공 기준

- [ ] 일반 모드의 직렬화와 실행 회귀가 유지된다.
- [ ] 링크전용에서 요약·프로젝트 대비·보강 호출이 없고 확정 안건만 사용한다.
- [ ] 안건 없음은 정상 처리하고 조회·판정 실패는 FAILED로 구분한다.
- [ ] Server와 현재 입력·성공 callback·실패·모드 혼합·지연 결과를 공동 재현한다.
