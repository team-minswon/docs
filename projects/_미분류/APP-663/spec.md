# 담당 풀기의 노트별 원본 읽기 제거

> 검토 화면·할 일 목록·지식 조회가 담당을 풀 때 노트마다 분석 원본 전체를 읽던 것을 (노트, 라벨) 집합 한 질의로 바꿔, 응답 시간이 회의 길이와 무관해지게 한다.

- 이슈: [APP-663](https://linear.app/minswon/issue/APP-663) — [APP-581](https://linear.app/minswon/issue/APP-581)의 「리뷰 P3 반복 질의」와 이웃, [APP-664](https://linear.app/minswon/issue/APP-664)(인덱스)와 짝
- 프로젝트: 없음 (`_미분류`). 검토 화면은 [PRO-34](../../PRO-34-회의-결과-확정과-프로젝트-연결/prd.md)가 만든 것이고, 이 이슈는 그 조회의 비용만 다룬다
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음 — `GET /v1/notes/{noteId}/meeting-review` · 할 일 목록 · 프로젝트 지식 조회의 응답 필드와 값은 그대로다
- 근거 계약·ADR: 없음
- 읽은 문서: docs `origin/main @ e9babd1`, 동시성 감사 아티팩트 [F22·F23](https://claude.ai/artifact/8rhmB1LpoZixVZfYwcq5ow)

## 문제

`AssigneeHandler.resolve` 는 라벨 담당(화자 라벨)이 있는 노트마다 `MeetingAnalysisSourceQueryDao.findByNoteId` 를 불러 그 노트의 분석 원본 전체를 읽는다. 원본 읽기는 발화·화자 분리 잡·매핑·실행·제안 헤드와 인용·참여자·안건을 각각 읽고, 실행(`transcript_analysis_runs`)마다 `proposal_changes` 를 한 번씩 따로 센다. 담당을 풀기 위해 실제로 필요한 것은 그 노트·라벨의 발화별 지정과 라벨 지정뿐이다.

부르는 자리는 다섯이다: 검토 화면 조회(`MeetingReviewController`), 프로젝트 할 일 목록(`ProjectTaskQueryDaoImpl`), 프로젝트 지식 조회(`ProjectKnowledgeQueryDaoImpl` — heymoa-ai 가 회의 분석 중에 부르는 내부 API 를 포함), 할 일 생성·수정(`CreateProjectTaskService`·`UpdateProjectTaskService`). `assignable` 도 라벨 존재 하나를 보려고 같은 원본을 읽는다.

운영 RDS 에서 잰 값이다. 실행이 380개인 노트 하나로 검토 조회의 `proposal_changes` 루프만 psql 로 재현했다(SSM 터널 경유라 왕복이 앱보다 길다). 사용자가 앱 로그에서 본 값은 같은 요청에 `SELECT … FROM proposal_changes` 382번, 약 1.5초다.

| 항목 | 값 |
|---|---|
| 실행별 `proposal_changes` 조회 한 문장의 DB 실행 시간 | 0.3~0.6 ms (시퀀셜 스캔, 4,153행 걸러 냄) |
| 380문장 루프 벽시계 (터널 경유) | 7.7 s |
| 같은 목록을 `GROUP BY run_id` 한 문장으로 | 7 ms |

문장 하나는 싸고 문장 수가 비용이다. 인덱스([APP-664](../APP-664/spec.md))는 문장 하나를 줄일 뿐 문장 수를 줄이지 못한다.

코드 주석은 「담당이 노트 수십 개에 걸치면 느려진다」고 조건을 달았다. 실제 조건은 노트 수가 아니라 노트 안의 실행 수라, 긴 회의 하나면 노트 하나에서도 난다.

## 설계

**담당 풀기는 자기 질의를 가진다.** `analysis/application` 에 라벨 담당 전용 조회 포트를 두고, `analysis/infra/persistence` 가 Querydsl 로 구현한다. 입력은 (노트, 라벨) 쌍의 집합, 출력은 쌍마다 「그 라벨 발화들의 유효 참여자 집합」이다. 유효 참여자는 발화별 지정(`segment_speaker_assignments`)이 있으면 그것, 없으면 라벨 지정(`speaker_assignments`)이고, 둘 다 없으면 「없음」도 집합의 원소로 센다 — 지금 코드가 `distinct` 로 세는 것과 같은 의미다.

질의 하나: `transcript_segments` 를 노트·라벨 IN 으로 읽고 발화별 지정과 라벨 지정을 각각 LEFT JOIN 한 뒤 (노트, 라벨, 유효 참여자) 로 묶는다. 결과는 쌍 수 × 참여자 수 행이라 발화 수와 무관하다.

`resolve` 의 판정은 그대로다: 유효 참여자 집합이 정확히 하나이고 그 하나가 「없음」이 아닐 때만 `note_participants` 로 계정·임시 참여자를 찾아 사람으로 내리고, 아니면 노트·라벨 그대로 내린다. 참여자 행 조회와 이름 조회는 지금처럼 IN 한 번씩이다. 지워진 사람이 결과에서 빠지는 규칙(이름 조회에서 못 찾으면 제외)도 그대로다.

`assignable` 의 라벨 판정은 같은 포트의 존재 질의(노트·라벨로 발화가 하나라도 있는가)로 바꾼다.

원본 읽기(`MeetingAnalysisSourceQueryDaoImpl.findByNoteId`)는 담당 풀기에서 빠지지만 다른 호출자(분석 요청·검토 원본 조회)가 남으므로, 실행별 변경 수를 `proposal_changes` 를 `run_id` 로 묶은 한 질의로 세도록 같이 고친다. 실험 브랜치 `실험/동시성-감사` 의 같은 변경(F23)을 가져온다.

문장 수는 Hibernate `Statistics.queryExecutionCount` 로 단언한다. 실행 1개 노트와 실행 N 개 노트, 라벨 담당 1개와 K 개에서 문장 수가 같아야 한다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 원본 읽기를 그대로 두고 실행별 count 만 `GROUP BY` 로 접는다(F23 만) | 원본 읽기 자체가 노트당 십여 문장에 발화 전체(tokens 포함)를 싣는다. 검토 화면은 어차피 원본을 따로 읽지 않으므로 담당 때문에 원본을 읽을 이유가 없다 |
| `AssigneeHandler` 에 노트별 캐시 | 요청 안에서 같은 노트를 두 번 푸는 자리가 없고, 요청 사이 캐시는 지정이 바뀔 때 무효화가 필요하다. 질의 하나로 되는 일에 상태를 둘 이유가 없다 |
| 발화 프로젝션(`TranscriptQueryDao.findAllByNoteId`)만 읽고 나머지는 안 읽는다 | 발화 수만큼의 행을 여전히 실어 온다. 필요한 것은 (라벨, 참여자) 집합이지 발화 목록이 아니다 |
| `ProjectKnowledgeQueryDaoImpl` 의 담당 이중 풀이까지 같이 고친다 | [APP-581](https://linear.app/minswon/issue/APP-581) 이 같은 자리를 이미 적어 뒀다. 이 이슈는 풀기 한 번의 비용만 다룬다 |

## 범위 밖

- `ReadProjectKnowledgeHandler` 가 할 일을 두 번 읽고 담당을 두 번 푸는 것 — [APP-581](https://linear.app/minswon/issue/APP-581)
- 발행 스위퍼(`PublishTranscriptAnalysisRunService`)의 실행·변경 이중 루프 — 사용자 요청 경로가 아니고 advisory lock 안의 배치라 따로 본다
- `proposal_changes(run_id)` 인덱스 — [APP-664](../APP-664/spec.md)
- 검토 화면 조회의 다른 비용(콜백 원문 파싱, 제안 보기) — 이번 실측에서 문장 수의 본체가 아니었다

## 실패와 되돌리기

**판정이 달라지는 것이 유일한 위험이다.** 발화별 지정과 라벨 지정의 우선순위, 「없음」을 집합 원소로 세는 것, 정확히 하나일 때만 사람으로 내리는 것 — 셋 중 하나가 어긋나면 담당이 사람에서 라벨로, 또는 라벨에서 엉뚱한 사람으로 바뀐다. 데이터는 바뀌지 않고 읽는 모양만 바뀌므로 되돌리기는 이 커밋의 revert 하나다.

감지: 기존 `AssigneeHandlerIT`(한 참여자로 지정됐을 때만 사람, 아니면 라벨) 가 판정을 지키고, 새 IT 가 발화별 지정이 라벨 지정을 이기는 경우와 섞였을 때 라벨로 남는 경우를 추가로 단언한다. 문장 수 IT 는 회귀를 막는다.

`assignable` 이 존재 질의로 바뀌면서 라벨이 있는데 발화가 없는 노트(발화 삭제 뒤)의 판정이 달라지는가 — 지금도 발화 기준(`utterances.any`)이라 같다.

## 열린 질문

- 없습니다

## 성공 기준

- [ ] 문장 수 IT: 실행 1개·5개 노트, 라벨 담당 1개·3개에서 `resolve` 한 번의 `queryExecutionCount` 증가분이 같다
- [ ] `AssigneeHandlerIT` 의 기존 판정 셋과 새 판정 둘(발화별 지정 우선, 섞임은 라벨)이 통과한다
- [ ] 운영 배포 뒤 실행 380개 노트의 검토 조회에서 `proposal_changes` 조회가 노트당 1문장이다 — 이슈 댓글에 배포 전후 값을 남긴다

---

<!--
규약
- 날짜를 쓰지 않는다. git이 안다.
- 상태·담당·진행률을 쓰지 않는다. Linear이 정본이다.
- 계약 스키마를 베끼지 않고 가리킨다.
- 구현 코드 블록을 쓰지 않는다. 그건 plan과 코드의 몫이다.
- 이 파일은 docs 레포의 projects/_미분류/APP-663/spec.md 에 저장한다.
-->
