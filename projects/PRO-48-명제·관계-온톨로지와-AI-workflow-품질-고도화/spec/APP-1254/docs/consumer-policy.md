# 재연결 소비 정책

갱신: 2026-10-19. 제품 구현 전 합의한 초안이며 고정 실험 v2와 직렬화 일치를 주장하지 않는다.

서버 outbox는 NOTE_DELETION_RECONNECTION_REQUESTED와 operationId만 기존 SQS로 전달한다. AI 소비자는 내부 인증으로 claim-check input을 조회하고 결과를 result 경로로 보낸다. 큐의 at-least-once 전달과 callback 중복을 전제로 한다. operationId·inputVersion이 같은 완료 결과는 멱등 적용한다. 서로 다른 완료 결과는 충돌이다.

- GET 200: inputVersion에 고정된 스냅샷을 판정한다. 삭제된 회의 본문은 포함하지 않는다.
- GET 404/410: 삭제·승계된 작업이다. 메시지를 완료 처리하며 없는 작업을 복구하지 않는다.
- GET/POST 401/403: 설정 장애로 기록하고 재시도·DLQ로 보낸다. 정상 완료로 처리하지 않는다.
- GET/POST 409: 서버가 최신 입력으로 새 operation을 발급한다. 옛 메시지는 종료하고 새 메시지가 새 스냅샷을 읽는다.
- GET/POST 429/5xx·네트워크 실패: 같은 operation을 재시도한다. 서버 outbox는 전송을, AI 소비자는 실행과 callback을 재시도한다. 큐 상한 뒤에는 DLQ에서 복구한다.
- POST 400/422: 스키마·범위·coverage 오류다. 결과를 적용하지 않고 실패로 기록한다. 같은 잘못된 결과를 성공으로 처리하지 않는다.
- POST 200의 PARTIAL/UNKNOWN: 판정 이력을 보관하고 부분 적용하지 않는다. 격리를 유지하고 서버가 미해결 작업의 재시도를 발급한다. AI 소비자는 이 결과 전달 자체는 완료 처리한다.

COMPLETED는 모든 existingLinks의 정확히 한 번 assessments, REMOVE 집합 일치, UNKNOWN·미판정 0, 입력 scopeRef 전체의 후보 coverage 완료를 검증해야 한다. KEEP와 새 연결의 evidence는 현재 입력에 존재해야 한다. 삭제된 근거와 미해결 의존 연결은 허용하지 않는다. SUPERSEDES는 WHOLE_TARGET rationale과 생존 evidence가 필수이며 결정·할 일 자체의 상태를 바꾸지 않는다.

v2 실험과 달리 제품 스키마는 삭제 세대·원본 저장 위치·분석 requestId·evidence ID·dependsOnLinks·candidateScopes를 포함한다. inputVersion과 expectedFingerprint는 64자리 소문자 hex다. CONTINUES가 아니라 SUCCEEDS를 사용한다. 제품 판정 adapter는 추가 필드를 제거한 뒤 실험에 넣었다는 식으로 provenance를 잃어서는 안 된다. 실험은 고정된 증거로 남기고 제품 계약 검사는 제품 스키마로 별도 실행한다.
