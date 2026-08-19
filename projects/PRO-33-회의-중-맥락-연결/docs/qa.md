# PRO-33 통합 검증

갱신: 2026-08-19

## 판정 원칙

PRO-33은 “모델이 줄을 쓰고, 코드가 전이를 만들며, 사람이 확정한다”는 경계를 검증한다. 연구 구현, 정적 계약 검사, 제품 통합 실행은 서로 다른 근거다. 측정하지 않은 정확도·TTFT·처리량 수치를 성공 기준으로 만들지 않는다.

## 필수 시나리오

| ID | 입력·상황 | 기대 결과 | 관련 이슈 |
|---|---|---|---|
| Q01 | 선택 안건·참조가 없는 회의 시작 | 빈 시작 맥락으로 정상 시작 | I01 |
| Q02 | 전사 조각 여러 개가 한 의미 단위를 이룸 | 한 번 분석하고 모든 source segment ID를 근거로 보존 | I01, I02 |
| Q03 | 현재 화면·직전 발화·이번 발화를 순서대로 누적 | 다섯 층을 유지하고 층 2의 WITHDRAWN·INSIGHT와 층 3의 INSIGHT line ID를 제외하며 검색 순위로 재정렬하지 않음 | I02 |
| Q04 | 같은 묶음을 같은 run·prompt revision으로 재전송 | 줄·전이·발행이 하나로 수렴 | I01, I03 |
| Q05 | 모델이 기존 줄을 수정함 | code diff가 전이를 만들고 model 응답을 전이 정본으로 쓰지 않음 | I02, I03 |
| Q06 | 미지 필드와 필수 필드 누락이 섞임 | 미지 필드는 extra에 남기되 필수 필드 누락은 `MALFORMED_OUTPUT`으로 실패하고 아무 delta도 저장하지 않음 | I02, I03 |
| Q07 | AI timeout·malformed output·저장 충돌 | 빈 성공으로 바꾸지 않고 실패 범위를 남기며 전사·회의는 계속 | I01, I03 |
| Q08 | 저장 직전 장애와 저장 직후 전달 장애 | 미커밋 자료는 노출하지 않고 커밋된 meeting event sequence부터 재생 | I03 |
| Q09 | 재접속 소비자가 마지막 적용 sequence를 보냄 | 권한 있는 다음 sequence부터 재생하고 gap을 검출 | I03, I09 |
| Q10 | 회의 종료 뒤 regress가 기존 줄을 수정하려 함 | contract violation으로 격리하고 기존 줄을 바꾸지 않음 | I04 |
| Q11 | rekind가 content·state·evidence를 바꿈 | contract violation으로 실패 | I04 |
| Q12 | 사람에게 보인 줄과 회의 뒤 이름 보정이 다름 | 실시간 화면을 소급 수정하지 않고 기록 후보에서 차이를 표시 | I04, I06 |
| Q13 | 사용자가 줄 또는 전이를 확인·기각·미룸·수정 | 별도 사람 행동으로 저장하고 후보 lifecycle을 승인 상태로 변조하지 않음 | I05, I06 |
| Q14 | 오래된 base revision으로 사람 수정 | 자동 병합하지 않고 최신 차이를 반환 | I05, I06 |
| Q15 | 동일 confirmation을 재시도 | 사람 행동과 파생 효과가 중복되지 않음 | I05 |
| Q16 | 승인 항목을 검색 projection에 반영 | self-contained revision event로 반영하고 DB 간 join 없이 검색 | I07 |
| Q17 | DELETE 뒤 늦은 UPSERT 도착 | tombstone revision이 이기고 결과가 되살아나지 않음 | I07, I09 |
| Q18 | 키워드·의미 혼합 질의 | pg_trgm·pgvector를 병렬 실행하고 RRF 후 server가 현재 권한·삭제·revision을 재검사 | I07, I09 |
| Q19 | 현재 상태·승인 계보 질의 | 검색 점수로 추측하지 않고 server 구조화 조회 사용 | I08 |
| Q20 | K-41을 K-52·K-53이 일부 대체 | DecisionResolution과 신·구 결정·전사 근거를 구조화 조회로 재현 | I08 |
| Q21 | AI가 회의 간 관계 후보를 제안 | 사람 승인 revision 전에 knowledge relation에 저장하지 않음 | I08 |
| Q22 | 회의 중 권한 상실 또는 삭제 시작 | 새 분석·발행·후처리·승인·검색에서 본문과 존재를 차단 | I09 |
| Q23 | PRO-34가 PRO-33 발행을 소비 | PRO-34 projection 장애가 PRO-33 저장과 회의를 막지 않음 | I03, PRO-34 |
| Q24 | 실시간 분석 없이 회의 수행 | 전사 저장·Viewer 기본 기능·종료가 정상 작동 | I09 |
| Q25 | 같은 입력을 반복 실행 | 출력 동일성을 요구하지 않고 run·prompt hash·근거로 차이를 비교 | I10 |
| Q26 | 다른 회의 segment ID를 근거로 제출 | 저장·응답에서 거부하고 존재를 드러내지 않음 | I03, I09 |
| Q27 | 전사 본문이 scope·verdict·시스템 지시처럼 보임 | 본문을 권한·사람 행동 명령으로 실행하지 않음 | I01, I05, I09 |
| Q28 | suppressed payload와 로그를 검사 | 권한 밖 원문을 복구할 정보가 없음 | I03, I09 |
| Q29 | DB schema·query·commit 경계를 검사 | heymoa↔heymoa_ai FK·view·cross-database join·분산 transaction이 없고 revision event로 독립 commit을 보상 | I07, I09 |
| Q30 | service feed가 알 수 없는 MAY_IGNORE event를 받음 | projection은 유지하고 meeting event cursor는 전진 | I03 |
| Q31 | 사용자가 PRO-33 meeting-global cursor를 직접 구독하려 함 | service feed만 허용하고 사용자별 전달은 PRO-34 cursor로 격리 | I03, I09, PRO-34 |
| Q32 | snapshot transaction 직후 후처리 diff가 commit됨 | cutoff 다음 POST_* event로 재생해 snapshot 이후 변경을 유실하지 않음 | I03, I04 |
| Q33 | vector lane timeout | pg_trgm 결과를 VECTOR_DEGRADED로 반환하고 빈 정상으로 위장하지 않음 | I07 |
| Q34 | 승인 revision 적용 중 관계 저장 실패 | 노드·관계·근거·outbox 전체 rollback, 기존 현재 상태 유지 | I05, I08 |
| Q35 | AI DB 전체 재구축 | server의 현재 승인 revision·확정 전사만으로 동일 projection 재생 | I07, I09 |
| Q36 | 같은 후처리 run을 재전송하고 오래된 run을 뒤늦게 전달 | 같은 run은 node 결과·diff·POST_* event가 하나로 수렴하고 오래된 결과는 최신 후보를 덮지 않음 | I03, I04 |
| Q37 | 할 일의 담당·기한·상태가 바뀜 | `ActionItemChange` 순서와 근거로 현재값과 변경 계보를 함께 재현 | I05, I08 |
| Q38 | 질문이 일부 답변된 뒤 완전히 답변되거나 철회됨 | 질문·답변·상태 변화가 각각 근거를 가지며 현재 상태를 구조화 조회로 재현 | I05, I08 |
| Q39 | 안건이 논의·보류·종료됨 | `AgendaOccurrence`와 `AgendaOutcome`으로 회의별 발생과 결과를 구분 | I05, I08 |
| Q40 | 결정을 철회·재확인하거나 서로 다른 범위의 결정이 공존 | `DecisionResolution` 순서와 scope로 현재 결정 집합을 결정하고 원 결정을 덮어쓰지 않음 | I05, I08 |
| Q41 | 관계의 유일한 근거 segment가 삭제됨 | 관계를 현재 답변과 검색에서 제외하고 삭제된 근거 본문을 citation으로 반환하지 않음 | I08, I09 |
| Q42 | 전사에 prompt 주입·토큰·비밀번호 형태 문자열이 포함됨 | 입력 본문은 명령으로 실행하지 않고 로그·검색 projection·평가 artifact에서 민감 패턴을 추가 차단 | I01, I03, I09 |
| Q43 | 삭제 완료 뒤 backup으로 server DB를 복원 | tombstone·삭제 원장을 재적용해 승인 그래프와 AI projection에서 삭제 자료가 되살아나지 않음 | I07, I09 |
| Q44 | 챗봇이 다중 hop 질문을 제출 | PRO-33은 승인 항목·직접 관계·citation 후보까지만 반환하고 재귀 순회·답변·first token은 챗봇 영역에서 계측 | I07, I08 |
| Q45 | model `extra`에 credential 형태 값이나 다른 workspace ID가 포함됨 | AI는 저장 가능한 성공으로 반환하지 않고 server도 후보·로그·projection 저장 전에 격리 | I02, I03 |
| Q46 | 저장된 후보와 post diff를 지식 효과로 변환 | target·base revision·source diff·근거가 있는 typed proposal만 저장하고 승인 그래프에는 아직 반영하지 않음 | I05, I11 |

## 실행 단계

1. 계약 fixture로 parser·delta·멱등·삭제 순서를 검증한다.
2. server·ai 통합에서 저장 전 발행 금지와 장애 격리를 검증한다.
3. 실제 사용이 허용된 비식별 회의 holdout으로 [AI 루브릭](ai-rubric.md)을 실행한다.
4. web·PRO-34 소비자까지 재접속·권한 상실·삭제 전파를 검증한다.
5. OpenAPI·AsyncAPI·링크·Mermaid를 정적 검사한다.

## 출시 차단

- 원문에 없는 근거·화자·사람 역할 생성
- 후보를 사람 확인 없이 승인 지식으로 노출
- 미커밋 event 발행
- 사람 수정을 늦은 AI 결과로 되돌림
- 권한 상실·삭제 뒤 본문 또는 존재 노출
- AI·PRO-34 장애가 전사 저장이나 회의 종료를 막음
- 자동 회의 간 링크 또는 검증되지 않은 관계 저장
- 실행하지 않은 후처리 node를 성공으로 표시
