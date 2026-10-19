# 보류한 일반 분석 flag 계약

이 문서는 현재 구현 지시가 아닙니다. Server 범위는 [APP-1251](../../APP-1251/spec.md), AI 범위는 [APP-1253](../../APP-1253/spec.md)으로 통합하며 [세 레포 처리 아티팩트](../../APP-1251/docs/deletion-handoff.md)를 따릅니다. 아래 내용은 비교 근거로만 보존합니다.

갱신: 2026-10-19. 기존 operation·input/result/event 스키마는 보류한 실험 자료이며 이 계약으로 제품 경로를 구현한다.

기존 회의 분석 요청의 최상위 선택 필드 reconnectLinksOnly는 생략 시 false다. true는 schemaVersion=2와 requestedRegions=[RELATIONS]만 허용한다. 기존 callback·인증·오류 봉투·큐 이벤트는 재사용한다. callback에 모드 필드를 더하지 않고 서버와 AI가 requestId의 저장된 모드로 구분한다.

true 요청은 현재 회의의 명제·발화와 확정 안건 및 생존 priorNotes로 meetingLinks/conflicts/agendaLinks만 계산한다. projectRelations/taskChanges/contexts/relations/assignments는 빈 목록이다. APPROVED 도착 연결은 새로 계산하지 않는다. 요약·검토본·승계 항목과 기존 일반 결과의 프로젝트 연결은 그대로 유지한다.

안건 연결은 sourceAgendaId·targetAgendaId만 쓴다. sourceRef·targetRef를 발급하거나 새로운 안건을 만들지 않는다. 현재 확정 안건이 없으면 명제만 판정하며 agendaLinks=[]는 정상이다. 안건 읽기나 후보·검증 실패는 RELATIONS FAILED로 반환한다.

Server는 삭제 TX에서 영향 source별 로컬 outbox에 식별자만 기록한다. dispatcher는 현재 source가 없으면 종료하고, 있으면 같은 requestId로 기존 분석 요청·발행 의도를 멱등 생성한다. AI 큐 소비자는 기존 본문 GET과 callback POST를 사용한다. 404는 종료, 네트워크·5xx는 기존 재시도, 무효 입력 callback 409는 종료한다. 새 큐·operation·전체 assessments를 도입하지 않는다.

삭제 입력을 쓴 이전 요청은 본문 GET과 지연 callback에서 차단한다. 과거 성공 fallback도 삭제된 연결을 다시 노출하지 않는다. 성공한 최신 링크전용 안건 연결은 이전 SUMMARY 연결보다 우선한다. 링크전용 실패는 과거 무효 연결로 되돌아가지 않는다.
