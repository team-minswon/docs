# 삭제 후처리 실험 근거

갱신: 2026-10-19. 현재 개발 추적은 [APP-1253](https://linear.app/minswon/issue/APP-1253) 하나다. 원본 실험의 APP-1255·worktree 표기는 실행 당시 기준이며 이슈 통합 뒤에도 증거를 바꾸지 않는다.

- [단일 후속 비교 보고서](prompt-comparison/report.md): 실행 전 고정한 같은 5사례와 후보를 대상으로 현행 YAML 3프롬프트와 삭제 지시 추가본을 비교했다. 실제 26호출에서 현행 3/5, 삭제 지시 5/5였다. 실비는 USD 0.007400940이며 provider는 응답에 표시되지 않았다. 기준선의 두 실패 때문에 record/replay의 종료 코드는 1이다. 실험 전체 성공으로 바꾸지 않는다.
- [검증 기록](prompt-comparison/verification.json): 고정 입력·프롬프트·양쪽 렌더와 record/replay 결과를 대조했다.
- [고정 입력](prompt-comparison/inputs.json) · [프롬프트 해시](prompt-comparison/prompt-manifest.json) · [실제 결과](prompt-comparison/record-results.json) · [재생 결과](prompt-comparison/replay-results.json).
- [그룹 후속안](group-followup/plan.md) · [그룹 fixture](group-followup/cases.json): 선택적 2×2·합류·분기·그룹 혼합 방지와 중복·실패 경계의 사전 검토 자료다.
- [그룹 실호출 보고서](group-results/report.md) · [종합 대조](group-results/verification.json): 새 그룹 프롬프트의 고정 4사례가 기대 간선과 일치했다. 실제 4호출·실비 USD 0.001376980이며 최종 재생의 외부 호출과 카세트 누락은 0이다. 첫 실행은 보조 후처리 코드 오류로 종료 1이며, 고정 파일을 유지하고 첫 응답만 재생해 복구했다. 기존 chain_links의 fan-in 투영은 2개를 1개로 줄여 간선 하나를 잃었다. 새 다중 출력과 기존 선택기의 표현 제약을 구분한다.
- [Sol 독립 3회 보고서](sol-three-runs/report.md) · [사전 정답지](sol-three-runs/gold.json) · [대조 기록](sol-three-runs/verification.json): 기존 9사례와 시간·빈 후속 3사례를 같은 묶음으로 Codex 구독에서 세 번 실행했다. exact 기준 33/33과 부분 변경 제약 3/3을 충족했고 12사례의 간선·관계 종류·진단 상태가 세 실행에서 일치했다. API 게이트웨이 호출은 없었지만 구독 사용량은 소모했으며 청구 실비는 미계측이다. 빈 후속도 묶음 모델 호출 안에서 판정했으므로 제품의 모델 무호출 no-op 검증은 아니다. 부분 변경의 SUCCEEDS와 PARTIAL_SCOPE_NOT_REPRESENTABLE은 정확한 부분 관계 표현의 해결이나 제품 채택 결정이 아니다. semanticState·assessmentReason은 실험 진단이며 제품 계약 필드를 추가하지 않는다.
- [Server 입력·적용 실험안](server-input-and-application.md): 기존 단일 source 초안의 확인 근거와 전용 API·그룹·신선도·중복 적용 미검증을 구분한다.
- [추가 20입력 Sol 3회](sol-twenty-inputs/report.md): 새 의미 12사례와 변형 8개를 독립 프로세스 3회로 확인했다. exact 51/54·부분 변경 제약 6/6이며 제목과 소속 명제가 다른 사례의 안건 누락은 세 실행 모두 실패로 보존했다. 전원 일치가 정답을 뜻하지 않는다. 저장 응답 재채점과 변형 불변성을 의미 기준 충족과 구분하며 모델·제품 정책을 추가 변경하지 않았다.

소수 합성 입력의 단일 실행이다. 일반적인 그룹 품질·검색 재현율·부분 범위 표현·제품 API/DB 적용·운영 프롬프트 변경을 검증한 결과가 아니다. 부분 변경 사례의 삭제 지시 결과는 CONFLICTS_WITH이지만 wire에 부분 범위는 없다. 이 한계를 근거 없이 해결됐다고 판단하지 않는다. 그룹 실험의 ID와 inputVersion은 합성 별칭이며 Server의 TSID 직렬화·originalRequestId는 미검증이다. 시간·빈 대상·실패의 14검사는 실호출이 아닌 대역 검사다.

원본은 /tmp/web-deletion-prompt-exp-20261019 및 /tmp/web-deletion-group-followup-20261019에 있고, 이 폴더는 등록 시점의 고정 증거 사본이다. 인증 정보·HTTP headers·환경 파일을 포함하지 않는다. 실행 카세트와 runner는 원본에 남아 있으며 이 문서 묶음만으로 새 유료 실행을 시작하지 않는다.

group-results는 /tmp/ai-deletion-groups-v2-20261019의 보고서·계획·입력·프롬프트·출력 schema·manifest·응답·검증 기록을 바꾸지 않고 복사한 증거다. 카세트·wire 기록·실행 코드는 원본에 남아 있다. 보고서의 /tmp 재현 경로는 실행 당시 위치다.

sol-three-runs는 /tmp/ai-deletion-sol3-20261019의 고정 입력·정답지·프롬프트·schema·manifest·보고서·채점 기록과 세 실행의 invocation·response·result·replay-score 사본이다. CLI 원시 이벤트·stderr·실행 코드는 원본에 남아 있다. 저장된 세 응답을 다시 채점해 각 12사례 통과와 저장 채점 일치를 확인했다. 모델 호출은 추가하지 않았다. Server 실제 wire·SQS·DB·임베딩 삭제·보관본 정리 검증은 이 결과에 포함하지 않는다.

sol-twenty-inputs는 /tmp/ai-deletion-sol20-20261019의 고정 정의·입력·정답·프롬프트·schema·manifest·보고서·대조 기록과 세 실행의 invocation·response·result·replay-score 사본이다. 원본과 byte 동일함을 확인했다. 원시 CLI 이벤트·실행 코드는 원본에 보존하며 이 등록은 모델을 다시 호출하지 않는다.
