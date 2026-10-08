# 프로젝트 분석 큐 전환의 lab 시험과 운영 배포 (server → ai)

> 큐 전환은 server([APP-787](../APP-787/spec.md))와 ai([APP-786](../APP-786/spec.md))를 함께 배포해야 한다. ai 의 HTTP 접수 경로가 지워졌기 때문이다. lab 시험 뒤 server → ai 순으로 운영에 배포했다.

- 이슈: [APP-792](https://linear.app/minswon/issue/APP-792)
- 프로젝트: [PRO-53 프로젝트 분석 SQS 전환](../../prd.md)
- 영향받는 서비스: heymoa-server, heymoa-ai, 인프라
- 선행: [APP-785](../APP-785/spec.md) · APP-787

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-08, 250건 한도 정리).

- lab(env-001, server `0b60b9c0` · ai `ae5986e3`): 기본·밀림·재시작(SIGKILL) 통과. 풀 분리 부하(회의 5건 이상 동시 종료)는 비용 때문에 재지 못했고 후속 이슈는 없다. 이후 APP-845 가 자리 풀을 큐별 일꾼 수로 대체했다.
- 배포 전 차이: 운영 server `198f5868` → `0b60b9c0` 은 server #312 하나, 운영 ai `409212c3` → `ae5986e3` 은 ai #201 하나였고 남의 커밋은 없었다. ai 마이그레이션 0023 은 열 하나 추가다.
- 운영 배포(2026-10-01): server(task def 65 → 66, 이미지만 다름) → ai(35 → 36). 둘 다 ECS 2/2 COMPLETED, 로그 ERROR 0, ai 로그에 `Running upgrade 0022 -> 0023`.
- 배포 뒤: 프로젝트 큐·DLQ 0, 빈 수신 27건/5분(ai 가 소비 중).
- 운영 실제 동선(2026-10-01 14:37 KST, 검증 워크스페이스 테스트 프로젝트): 가짜 마이크로 약 1분 녹음(전사 16발화) → 회의 종료 → 회의 분석 큐로 약 30초 만에 REVIEWABLE → 검토 확정(approvalVersion 16) → 프로젝트 지식 변경 → server 큐 발행(발행 시작 뒤 0.09초에 완료) → ai 실행(`queued_ms=584`, 생성 9.2초, save_result 13ms) → 콜백 성공. 큐·DLQ 0, ERROR 0.
- 같은 시험에서 회의 분석 WARN 1쌍이 났다. EVALUATION 영역의 `INVALID_OUTPUT`(모델이 입력 표에 없는 라벨을 참조, `meeting_references.resolve_label`)이며 나머지 두 영역은 성공했다. 이번 변경과 무관한 기존 동작이다.
- 검증용 시험 데이터로 테스트 프로젝트에 노트 1건과 확정된 항목이 남아 있다.
- 되돌리기: server·ai 이미지를 각각 이전 SHA(`198f5868` · `409212c3`)로 배포하되 둘을 함께 되돌린다.
