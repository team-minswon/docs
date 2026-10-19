# Codex sol 3회 생존 연결 기준선 실험

사용자 직접 요청에 따라 이전 5개 단일 사례와 4개 그룹 사례를 새 /tmp run에서 재사용합니다. 기존 산출물·제품·운영 prompt·다른 WT·Linear/docs는 바꾸지 않습니다. %0은 새 지시가 이전 완료 안내보다 우선함을 확인했습니다.

기존 teacher 코드가 사용하는 Codex 구독 gpt-6-sol/medium으로 동일 12사례 묶음을 새 프로세스에서 세 번 독립 실행합니다. CLI 실행 총3회·동시1·실험 재시도0입니다. 이전 Luna API는 추가 호출하지 않습니다. ChatGPT 구독 인증을 확인했고, child 환경에서 API key 환경변수는 제거합니다. 구독 사용량은 소모되며 별도 API 청구액이나 실제 provider 비용을 USD0이라고 측정한 것으로 주장하지 않습니다.

원본 문장·시각·근거는 유지하며 로컬 숫자 ID를 canonical TSID로, groupId를 중립 이름으로 정규화합니다. 모델에는 inputs.json과 두 지시 파일만 전달합니다. gold.json·원본 사례명·이전 모델 결과·삭제된 원문/명제/사슬·프로젝트 승계 항목은 보내지 않습니다. 독립 실행 간 이전 응답을 전달하지 않습니다.

| 새 사례 | 이전 기준선 | 채점 |
|---|---|---|
| case01 | 생존 근거로 명시 대체 | SUPERSEDES와 안건 C→A |
| case02 | 삭제된 연결 맥락 없이는 DB 대상 불명 | 연결 없음 + INSUFFICIENT_EVIDENCE |
| case03 | 주문/결제처럼 명시적 다른 대상 | 연결 없음 + UNRELATED |
| case04 | 최근 무관 후보보다 이전 관련 후보 | A만 대체·안건 연결, D 제외 |
| case05 | 복합 결정의 일부 DB만 변경 | 안건 C→A, 전체 SUPERSEDES 금지, PARTIAL_SCOPE_NOT_REPRESENTABLE; 명제 단일 정답은 없음 |
| case06 | 선택적 2x2 | 대각선 2개만 명제 대체·안건 연결 |
| case07 | 주문/채용 그룹 분리 | 그룹별 내부 1개씩, 범위 밖 유사 항목 제외 |
| case08 | fan-in | 후속1→선행2 간선을 각각 보존 |
| case09 | fan-out | 후속2→선행1 간선을 각각 보존 |
| case10 | 기존 시간 fixture 변형 | 이전·동시·미래를 raw로 제공, 이전만 연결 |
| case11 | 위 fixture에서 이전 후보 제거 | NO_ELIGIBLE_PREDECESSOR와 빈 배열 |
| case12 | 기존 빈후속 fixture | NO_SUCCESSOR와 빈 배열 |

11개는 사전 exact 정답, case05는 사전 제약만 채점합니다. 12/12를 보고해도 12개 의미 정답이 확립됐다는 뜻은 아닙니다. partial 사례의 모델 관계 종류는 별도 기록합니다. 실험 진단 semanticState는 제품 계약 필드가 아닙니다.

빈후속/부적격 시간 사례도 묶음 안에서 모델이 답하므로 제품의 모델 호출 0회 경로를 검사하지 않습니다. 기존 strict 준비 필터를 거치지 않은 실제 모델의 간선 배제를 검사합니다. 제품 API/SQS/DB 적용·검색·삭제 정리는 이번에도 미검증입니다. Sol 묶음 CLI와 Luna 개별 API는 모델·경로·문맥 크기가 달라 통제된 우열 비교가 아닙니다.

모델 실행 전 입력/정답/프롬프트/schema/runner/source hashes를 저장합니다. 응답·이벤트·종료 코드·사용량을 기록하고 저장 응답을 다시 채점해 일치를 확인합니다. 독립3회에서 합의한 간선과 흔들린 간선을 구분하며, 다수결을 정답으로 덮어쓰지 않습니다. shell/apps/plugins/multi-agent 등 도구를 비활성화하고 빈 작업 폴더·read-only·ephemeral로 실행합니다. 런처 수준 재시도는 없으며 CLI 내부의 연결 처리 횟수는 별도 계측하지 못합니다.
