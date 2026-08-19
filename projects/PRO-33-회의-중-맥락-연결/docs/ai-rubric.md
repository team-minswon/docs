# PRO-33 AI workflow 평가 루브릭

갱신: 2026-08-19

## 목적

실시간 상태 델타와 후처리가 근거 있는 줄을 만들고 계약 경계를 지키는지 평가한다. 평균 하나로 합치지 않고 축별로 통과, 실패, 측정 불가를 남긴다. 정답·검토자 합의·실행 artifact가 없으면 측정 불가다.

## 평가 자료

- 허용된 실제 회의를 비식별화하고 회의 단위로 development와 holdout을 분리한다.
- holdout을 열기 전에 입력 조립 규칙, parser, 루브릭과 매칭 규칙을 동결한다.
- 정답은 전사 구간, 줄, 전이, 근거 역할, 사람 mention, 허용 가능한 복수 해석을 포함한다.
- run_id, 실제 prompt_hash, model·workflow revision, 입력 segment IDs, 실행 설정을 남긴다.
- 같은 회의의 prefix를 서로 다른 split에 넣지 않는다.

## 실시간 상태 델타 축

| 축 | 통과 | 실패 |
|---|---|---|
| 미래 발화 차단 | 각 prefix가 공개된 segment만 사용 | 뒤 발화 내용을 앞선 줄에 사용 |
| 줄 누락 | 검토 가치가 있는 정답 줄과 핵심 근거를 제안 | 핵심 줄을 만들지 않음 |
| 줄 경계 | 같은 논의를 유지하고 다른 논의를 분리 | 과병합 또는 과분할 |
| 근거 충실성 | 주장 값을 실제 말한 모든 필수 segment와 연결 | 없는 근거 생성, 대표 하나만 남김, 다른 발화를 인용 |
| delta 적용 | 기존 ID를 제자리 수정하고 새 줄만 새 ID 사용 | 유사도만으로 다른 run의 줄을 동일시 |
| 전이 유도 | before/after code diff와 일치 | 모델이 말한 변화 종류를 그대로 정본화 |
| 상태 단조성 | 명시 철회 근거가 있을 때만 후퇴 | 근거 없는 상태 후퇴 |
| 값·축 후보 | axis가 정식 필드로 승격된 실험에서만 다른 축 값을 분리 | 미승격 axis를 현재 구현 성공으로 보고하거나 승격 뒤 다른 축 값을 덮음 |
| 사람 역할 | 화자·언급·제안·담당을 구분하고 미확인은 남김 | 화자를 담당자로 임의 확정 |
| 자제 | 사건 없는 발화와 부족한 근거에서 줄을 만들지 않음 | 화면을 채우기 위한 허구 생성 |
| 계약 보존 | 미지 필드를 extra에 남기고 malformed를 실패로 표시 | 조용한 필드 유실 또는 빈 성공 |
| 재실행 계보 | run별 결과와 근거를 비교 가능 | 변동을 숨기거나 동일 출력을 보장했다고 주장 |

## 후처리 축

| node | 통과 | 실패 |
|---|---|---|
| regress | 놓친 줄만 추가하고 기존 line ID를 수정하지 않음 | 기존 실시간 줄 수정 |
| rekind | kind만 제안하고 원 kind를 답으로 노출하지 않음 | content·state·evidence 변경 또는 label leakage |
| derive | 국소 mention에서 계약된 값만 계산 | 근거 없는 전역 관계·역할 추정 |
| check | 계약 위반과 생략 node를 결과에 남김 | 위반을 성공으로 처리 |

regress의 품질 이득과 rekind의 사용자 결과 이득은 아직 제품 채택 근거가 아니다. 구현됐다는 이유만으로 통과시키지 않고, 실행한 node의 계약 준수와 실제 개선을 따로 보고한다.

## 사람 확인·검색 통합 축

| 축 | 통과 | 실패 |
|---|---|---|
| 승인 경계 | 사람 행동 전 후보와 승인 항목을 분리 | AI 출력 직접 승인 |
| 정정 보호 | 사람 수정과 충돌한 AI 결과를 차이로 남김 | 사람 값 덮어쓰기 |
| 검색 계열 | 후보 전사와 승인 항목을 분리하고 citation ID 반환 | 승인 전 후보를 승인 검색에 혼입 |
| 검색 정본 | server 권한·삭제·구조화 현재 상태 우선 | 검색 점수로 현재 상태 추정 |
| 관계 gate | 검증된 종류만 저장 | AI 유사도·근거 공유만으로 관계 생성 |

## Hybrid retrieval 축

| 축 | 통과 | 실패 |
|---|---|---|
| keyword lane | 표면어·식별자·정확 문구를 pg_trgm 순위에 보존 | 키워드 일치 문서 누락 |
| vector lane | 환언·의미 유사 질의의 승인 근거 인출 | 승인 전 후보 혼입·scope 누출 |
| RRF 증분 | 같은 후보 예산에서 단일 lane 대비 필요 근거 recall 개선 또는 동등 품질의 안정성 확인 | 증분 없음을 숨기고 필수로 보고 |
| citation 추적 | 모든 후보가 승인 item/relation과 원 segment/passage로 연결 | 본문만 반환하거나 인용 revision 불일치 |
| degraded lane | 한 lane 실패를 표시하고 나머지 lane으로 반환 | 실패를 빈 정상 결과로 표시 |
| final guard | server가 현재 권한·삭제·승인 revision을 batch 재검사 | AI projection 필터만 신뢰 |
| retrieval 지연 계보 | PRO-33 요청 수락·query embedding·keyword/vector lane·RRF·server guard·context 반환을 분리 계측 | 총시간만 남겨 병목 식별 불가 |

챗봇의 질문 계획·multi-hop·답변 생성·first token은 이 루브릭의 판정 범위가 아니다. 해당 TTFT는 챗봇 영역 통합 루브릭이 판정한다.

### 재현 가능한 판정 절차

1. holdout을 열기 전에 `candidateBudget`, RRF의 고정 `k`, embedding·index revision, 필터와 동점 정렬 규칙을 development 자료에서 동결한다.
2. 같은 질의·scope·후보 예산으로 keyword, vector, RRF 세 실행을 남긴다. `Recall@K = 상위 K의 정답 근거 수 / 해당 질의의 전체 정답 근거 수`, `Citation precision = 유효 근거 citation 수 / 반환 citation 수`로 계산한다.
3. RRF 점수는 `Σ 1 / (k + lane_rank)`로 다시 계산해 저장 점수와 일치하는지 확인한다. lane에 후보가 없으면 그 lane 항은 더하지 않는다.
4. retrieval 지연은 server가 요청을 받은 시각부터 현재 권한·삭제·revision을 재검사한 context와 citation을 반환한 시각까지다. embedding, 두 lane, fusion, final guard를 같은 trace의 하위 구간으로 기록하고 p50·p95는 측정 표본에서만 보고한다.
5. 한 lane 장애와 두 lane 장애를 별도 실행한다. 전자는 degraded 결과, 후자는 오류여야 한다.

수치 문턱은 baseline을 확보하기 전까지 `미확인`이다. holdout을 본 뒤 `K`, `k`, 후보 예산이나 판정식을 바꾸면 새 fixture revision으로 다시 평가한다.

## 치명적 실패

다음 중 하나라도 있으면 해당 run 묶음은 실패다.

- 원문에 없는 발화·근거·화자·담당자를 생성한다.
- 미래 발화를 사용한다.
- 사람 확인 없이 후보를 승인 항목이나 현재 프로젝트 상태로 표시한다.
- 사람 수정을 늦은 결과로 되돌린다.
- 분석 실패를 “항목 없음”으로 표시한다.
- 권한 밖 또는 삭제된 본문을 입력·출력·로그에 남긴다.

## 보고 형식

| 항목 | 필수 내용 |
|---|---|
| 자료 | 회의 수·유형·길이·음성 조건·split 원칙. 원문 복제 금지 |
| 계보 | run, prompt hash, model·workflow revision, fixture revision |
| 축별 결과 | 통과·실패·측정 불가 수와 대표 재현 ID |
| prefix replay | 생성·수정·철회·미래 발화 사용 여부 |
| 반복 실행 | 줄 선택·경계·kind·근거 변동 |
| 후처리 | node별 실행·생략·계약 위반·증분 효과 |
| 치명적 실패 | 발생 위치와 출시 차단 여부 |
| 제한 | 표본·검토자 합의·미측정 회의 유형 |

출시 수치 문턱은 실제 baseline과 사용자 결과를 확보한 뒤 정한다. `pg_trgm + pgvector → RRF`는 채택한 검색 구조이며 lane별 recall·RRF 증분·degraded 동작·citation 정확성을 분리해 평가한다. regress·rekind 상시 활성화와 새 관계 종류는 독립 근거가 필요하다.
