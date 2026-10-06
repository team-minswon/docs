# 회의 뒤 분석의 요약 먼저 실행 — 누적 송신 · 서버 관계 원장 · 화자 분리 뒤 담당 · 계약 정리

> heymoa-ai 는 요약이 끝나는 즉시 중간 콜백으로 내보내고, 회의 안 관계는 실시간 흐름이 서버 원장에 바로 덧붙이고 회의 뒤에는 다루지 않는다. 담당 · 기한은 화자 분리 뒤 두 번째 요청에서만 판정한다. 옛 모양을 지키느라 남은 계약 칸과 쓰이지 않는 평가 · 다듬기를 지운다.

- 이슈: [APP-922](https://linear.app/minswon/issue/APP-922) — 짝 [APP-921](https://linear.app/minswon/issue/APP-921)(heymoa-server). 흡수: APP-816 · APP-823 · APP-780 · APP-918 · APP-915 · APP-920 의 ai 몫
- 프로젝트: [PRO-48 명제·관계 온톨로지와 AI workflow 품질 고도화](../../prd.md)
- 영향받는 서비스: heymoa-ai · heymoa-server
- 계약 변경: `contracts/specs/openapi3-ai.yml` 의 회의 분석 요청 · 콜백 · 결과 본문과 프로젝트 분석 입력 · 콜백 (owner heymoa-ai — 이 이슈가 고친다)
- 근거 계약·ADR: [APP-921 spec](../APP-921/spec.md)(`docs/app-921/summary-first-analysis @ a4e416f`) — 콜백 누적 규칙 · 요청 A/B · 새 요약 모양 · 관계 본문 · 변경분 조회의 서버 쪽 정의 · `contracts/server-ai.md` §7 · ADR `heymoa-ai/docs/decisions/2026-10-01-dag-flows-use-langgraph.md`
- 읽은 문서: docs `origin/docs/pro-48/project-registration @ 340c3bb` · `origin/main @ ed44eb2`

## 문제

회의 뒤 분석(`MeetingExecutionService` → `MeetingGenerationService` → `LangGraphMeetingGeneration`)은 요청 하나에 영역 셋(RELATIONS · EVALUATION · SUMMARY)을 판정하고 종결 콜백 하나로 보낸다. heymoa-ai 코드에서 확인한 사실이다.

- **콜백이 종결 하나뿐이다.** 봉투 상태가 `TERMINAL` 로 고정이고(`infrastructure/server/schemas/meeting_callback.py`), 영역은 요청 순서 버퍼로 붙잡혔다 나간다(`meeting_graph.py` 의 `generate_regions`). 요약이 먼저 끝나도 가장 느린 영역을 기다린다.
- **요약이 관계에 묶여 있다.** 관계가 실패하면 요약을 같은 사유로 닫고(`close_summary`, gate 노드), 요약은 관계 키를 문장 · 클러스터마다 단다. 안건 요약의 실제 산출물(안건마다 제목 · 설명 · 결론 · 남은 질문, 회의 전체의 한 줄 요약 · 결정)을 옛 클러스터 · 단락 모양에 다시 끼워 맞춘다(`agenda/agendas.py` · `agenda/skeleton.py` · `agenda_summary.py`).
- **회의 안 관계를 두 번 판정한다.** 실시간 lane 이 도착 명제마다 판정해 원장(`relation_events`)에 쌓는데, 회의 뒤 다듬기(`relation_refinement_graph.py` · `relations/refinement.py`)가 다시 판정한다. 운영 한 회의에서 다듬기 호출 41번이 바꾼 관계 4 · 채운 관계 5 였다(note `0RTVKAGG0EFCE`).
- **회의가 끝나면 남은 도착분을 버린다.** 실시간 관계 흐름은 끝난 회의를 건너뛴다(`LiveRelationService._run_once` 의 `RelationSkip.ENDED`). 지금은 다듬기가 그 몫을 메운다.
- **원장 사건은 계약의 관계 본문을 못 채운다.** 원장 사건(`RelationEventVo`)에는 판정 · 인용이 없고 `reason` 은 근거 발화 식별자(`sequence:N`)다. 실시간 판정 모델은 후보 번호만 낸다(`live/relations/schema.py`). 원장은 판정 당시의 판을 가리키므로, 그 뒤 고쳐진 명제를 가리키는 관계는 요청 본문의 판과 맞지 않는다.
- **같은 쌍에 관계가 여러 개 붙는다.** 한 호출 안의 겹침은 `pair_policies` 가 정리하지만, 후보 고르기(`compose_candidates`)는 이미 이어진 쌍을 빼지 않고 기존 관계는 답을 적용할 때야 읽힌다(`stage.py` 의 `_query` → `_apply_answers`). 반대 방향 · 다른 도착 사이의 중복이 남는다. 우리 회의 3개 재생에서 관계의 약 30%였다(APP-823).
- **프로젝트 대비가 전부를 잰다.** 이번 회의 명제 전부 × 승인 항목 전부에 점수를 매기고(`ProjectCandidateService` → `find_eligible_scores`), 판이 바뀌면 처음부터 다시 모은다. 명제 430개 회의에서 준비만 117초였다.
- **승인 판이 오르면 전체를 다시 읽는다.** 색인 따라잡기(`ProjectIndexSyncService.catch_up`)가 `replace_all` 이다.
- **계약에 의미 없는 칸이 남아 있다.** `contexts` 는 늘 빈 목록이다(`relations/generation.py`). 평가는 서버가 읽지 않는다. 요청 `read` 의 판 칸 셋은 늘 null, `complete` · `consistent` 는 늘 참이고(프로젝트 입력도 같다), 콜백의 `requestId` · `noteId` · `projectId` · `requestedRegions` 는 서버가 요청으로 이미 아는 값을 되풀이한다. 담당의 후보 목록(`assigneeCandidates` · `dueCandidates`)은 서버가 범위 검사에만 모은다.
- **끊긴 실행은 처음부터 다시 돈다.** 인수 재시작이 영역 결과를 비운다(`MeetingAnalysisRunDto.restart`). 콜백이 하나뿐인 지금은 드러나지 않는다.

시간 실측(note `0RV1F3BQZSH5K`)은 heymoa-ai 보드 `.sticky/20-회의분석-설계/06-화자분리-분리.md` 에 있다. 짧은 회의 하나 기준이고 긴 회의 표본은 둘뿐이다.

## 설계

### 흐름

```mermaid
sequenceDiagram
    participant S as server
    participant A as heymoa-ai
    S->>A: 요청 A [SUMMARY, RELATIONS] · 화자 없음
    par 요약
        A->>A: 안건 요약 (관계 안 봄)
        A->>S: RUNNING [SUMMARY]
    and 관계
        A->>A: 프로젝트 대비 (좁힌 출발 명제)
    end
    A->>S: TERMINAL [SUMMARY, RELATIONS]
    S->>A: 요청 B [ITEM_ENRICHMENT] · 화자 있음
    A->>S: TERMINAL [ITEM_ENRICHMENT]
```

### 1. 요청과 영역

영역 실행은 요청의 `requestedRegions` 가 정한다. 요청에 단계 칸은 없다(APP-921 §1). 영역 enum 은 `AnalysisRegion`(`application/dto/meeting_analysis/result.py`)이다.

| 영역 | 무엇을 싣나 | 모델 호출 |
|---|---|---|
| `SUMMARY` | 새 요약 모양(§3) | 안건 경계 · 안건별 해석 · 결정 종합 |
| `RELATIONS` | 프로젝트 대비(`projectRelations` · `taskChanges`)만. 회의 안 관계는 서버 원장(§4) | 프로젝트 대비 |
| `ITEM_ENRICHMENT` (새 값) | 할 일 명제의 담당 · 기한(§6) | 담당 매핑 하나 |
| `EVALUATION` | 새로 만들지 않는다. 옛 요청에 들어 있으면 실패 사유로 닫는다 | 없음 |

화자 없는 요청 A(`speakersProcessed=false`, `speakerSourceSegmentIds=null`)는 준비 단계(`MeetingReadinessService`)가 이미 받는다. 담당 매핑은 관계 결과에 기대지 않으므로(`relations/assignments.py`) 요청 B 에서 혼자 돈다.

### 2. 누적 송신과 불변 보장

- 영역이 끝나는 대로 `RUNNING` 콜백을 보낸다. 실리는 영역은 그때까지 정해진 영역 전부이고 요청 순서대로다. 마지막에 요청한 영역 전부를 `TERMINAL` 로 보낸다. 영역 순서 버퍼는 걷는다.
- `RUNNING` 은 한 번만 보내고 실패해도 재시도하지 않는다. `TERMINAL` 이 모든 영역을 다시 싣고, 재시도는 지금처럼 `TERMINAL` 에만 있다.
- **한 번 실린 영역은 같은 runId 안에서 바뀌지 않는다.** 보장은 heymoa-ai 몫이다(APP-921 §2). 영역 결과는 실행 행에 영역마다 저장되므로(`update_region`), 인수 재시작은 저장된 영역을 남기고 남은 영역만 돌린다. 송신 재시도도 저장된 결과를 그대로 보낸다.
- 서버의 204(무시)는 정상으로, 409(충돌)는 불변 보장이 깨졌다는 뜻이므로 경고 로그와 지표로 남기고 오류로 올리지 않는다.

### 3. 요약 모양

SUMMARY 결과는 안건 요약의 산출물을 그대로 싣는다(APP-921 §3).

- 회의 전체: `headline`, `decisions[]`(결정 종합 문장)
- `sections[]`: `ordinal`, `title`, `agenda`(그 구간의 AGENDA 명제 참조, 없으면 null), `members[]`(그 구간 명제 참조), `description[]` · `conclusions[]` · `openItems[]`
- 문장: `text`, `proposals[]`

관계 키 · `center` · `also` · `slots` · `signals` 와 클러스터 · 단락 짝짓기는 지운다. 요약은 관계를 보지 않으므로 요약에 관계를 넣는 스위치(`MEETING_SUMMARY_RELATIONS_ENABLED`, `AgendaRoute.with_relations`)와 gate 노드 · `close_summary` 도 지운다. 주제마다의 관계는 서버가 RELATIONS 에서 집합 연산으로 고른다.

### 4. 회의 안 관계 — 서버 원장으로 (APP-816 흡수)

실시간 관계 흐름이 사건을 heymoa-ai DB 대신 서버 원장에 바로 덧붙인다. 회의 뒤 분석은 회의 안 관계를 다루지 않는다 — 콜백 RELATIONS 의 `relations` 칸은 없다(APP-921 §8). 요약 주제의 관계와 확정은 서버가 원장을 읽어 proposalId 로 붙인다.

```mermaid
sequenceDiagram
    participant A as heymoa-ai 실시간 관계
    participant S as server 관계 원장
    participant W as web
    A->>S: 판정 바퀴 하나의 사건 묶음 (바퀴 키)
    S->>S: 끝점이 이력에 있는 판인지 대조 · 노트 잠금 안 순번
    S-->>A: 사건마다 적용 · 거절 사유
    S-->>W: RelationChanged (커밋 뒤)
    Note over A: 회의가 끝나도 남은 도착분을 끝까지 판정한다
```

- **원장 port 하나**: `RelationEventRepository` 의 구현을 `HttpRelationLedger` 로 바꾸고 heymoa-ai DB `relation_events` 쓰기를 멈춘다. 조립 스위치(`runtime.relation_ledger`)는 지운다 — 원장은 하나다.
- **덧붙이기**: 판정 바퀴 하나의 사건을 한 요청으로 보낸다. 멱등 키는 바퀴 식별자이고, 같은 키로 다시 보내면 서버가 첫 응답을 돌려준다. 응답은 사건마다 적용 · 거절 사유를 1:1 로 준다. 거절된 사건은 사유별 지표로 남기고 다시 보내지 않는다.
- **쓰는 쪽은 하나**: 9월 시제품의 기존 사건 수 대조(`HttpRelationLedger.save_all` 의 `expected_relation_event_count`)는 뺀다. 같은 회의를 쓰는 쪽은 회의 담당(`RelationClaimRepository`)이 하나로 막는다.
- **실패한 묶음은 그대로 다시 보내지 않는다**: 덧붙이기가 실패하면 지금처럼 그 바퀴의 끝점 변화를 붙잡아 두고, 다음 tick 이 원장을 다시 읽어 바퀴를 새로 만든다. 서버에 이미 들어간 도착은 다시 읽은 이력에서 건너뛴다(`RelationRound.asked`). 멱등 키는 같은 요청이 전송 중에 두 번 가는 경우만 막는다. 원장에 먼저 쓰고 판정 완료(`save_judged`)를 나중에 기록하는 지금 순서(`RelationStage._write_round`)를 지킨다.
- **보내는 사건 종류**: ASSERTED(연다) · INVALIDATED · WITHDRAWN(닫는다) · FLAGGED · DIFF_FOR_REVIEW(여닫음을 바꾸지 않는 이력) 다섯이다. 병합은 INVALIDATED + ASSERTED(origin) 두 사건이다. REJUDGED · APPROVED · REJECTED 는 이번에 보내지 않는다 — 재판정을 연결할 때는 REJUDGED 대신 "표시 해제 + INVALIDATED"로 나눠 보내 서버 접기가 종류만 보게 한다. 목록에 없는 종류나 형식이 어긋난 사건이 하나라도 있으면 서버는 묶음 전체를 400 으로 거절하므로 보내기 전에 막는다. 사건 단위 거절 사유는 `UNKNOWN_REVISION` · `SAME_PROPOSAL` 둘뿐이다.
- **끝점 판**: 사건은 판정 당시의 판을 가리킨다. 서버는 그 판이 명제 이력에 있는지만 본다. 판이 낡았는지는 지금처럼 재확인 표시(FLAGGED)가 다룬다.
- **읽기**: 접기(`fold_relation_events`) · 사람 판단 보호 · 무효 뒤 재판정 금지는 heymoa-ai 가 서버 원장을 읽어 지킨다. 서버의 현재 관계 계산은 관계 키별 기계적 접기다.
- **회의 끝 남은 도착분**: 실시간 관계 흐름이 끝난 회의도 판정 안 된 열린 명제가 남아 있으면 끝까지 판정한다. 판정할 회의를 고르는 질의(`relation_queue_dao.find_unjudged_notes`)가 지금 진행 중(`ACTIVE`) · 종료 경계 없음(`boundary_sequence IS NULL`)인 회의만 고르므로, 이 두 조건을 빼고 "판정 안 된 열린 명제가 있는 회의"로 바꾼다. `RelationSkip.ENDED` 는 그 질의가 고르지 않는 회의에만 남는다. 요청 A 는 이를 기다리지 않는다 — 요약은 관계를 보지 않는다.
- **이관 없음 — 배포 관문**: 원장 사건을 옮기는 코드를 만들지 않는다. 옮길 대상은 배포 순간 진행 중인 회의뿐이고, 끝난 회의의 관계는 옛 콜백으로 이미 서버에 갔다. 그래서 진행 중인 실시간 회의(`ACTIVE` lane)가 0 일 때 배포한다. 0 이 아니면 끝날 때까지 기다린다. 회의가 계속 이어져 기다릴 수 없는 때가 오면 그때 재생을 따로 뗀다.
- 재확인 표시 관계의 재판정(`RelationRejudgeService`)은 이번에 운영에 연결하지 않는다. 그래서 REJUDGED 사건은 이번에 나가지 않는다.

### 5. 같은 쌍 관계 하나

- 후보 고르기 전에 서버 원장에서 그 회의의 열린 관계를 읽어, 출발 명제와 이미 이어진 명제(방향 무관)를 후보에서 뺀다. 지금 답 적용 때 읽는 기존 관계(`_context`)를 후보 질의 앞으로 옮긴다.
- 한 호출 안에서 같은 쌍에 여럿 나오면 지금처럼 `pair_policies` 가 정한다. 정책의 `COEXIST` 쌍은 의도된 예외로 남는다.

### 6. 담당 · 기한

- 요청 B 의 `ITEM_ENRICHMENT` 에서만 판정한다. 원소는 `{ proposal, assignee|null, due|null, citations }` 다. 후보 목록 칸은 새 계약에 없다 — 서버는 범위 검사에만 모았다.
- 요청 A 의 RELATIONS 에 `assignments` 는 없다. 프로젝트 대비의 할 일 담당 변경은 화자 없는 요청 A 에서 나오지 않는다(`project_relations.py` 의 `speakers_processed` 분기, APP-921 실패 표 "의도된 동작").

### 7. 프로젝트 대비 좁히기와 승인 지식 변경분

- 출발 명제를 주요 종류(결정 · 할 일 · 이슈 · 질문 · 현황 — 현황은 할 일 완료 · 취소의 주된 출발)로 거르고 그중 점수 상위만 남긴다. 상한은 회의 분석 정책(`application/policies/meeting_analysis.py`)의 새 필드이고 값은 재생으로 정한다.
- 허용되지 않은 종류 조합은 모델 출력 구조나 입력으로 막고, 선별은 마지막 방어로 남긴다. 버린 초안은 사유별 수로 남긴다.
- 색인 따라잡기는 서버의 `GET /internal/v1/projects/{projectId}/knowledge/changes?since=N` 으로 바뀐 항목만 upsert · 임베딩하고 끝난 항목을 지운다. 응답의 현재 판을 색인 판으로 저장한다.
- 프로젝트 분석과 회의 분석이 같은 색인을 동시에 따라잡을 수 있다. 항목 · 판을 키로 덮어써 결과가 같게 하고, 색인 판은 지금보다 클 때만 바꾼다. 잠금은 두지 않는다.
- 후보 모음 도중 판이 바뀌어도 다시 모으지 않는다. 관계 확장 조회는 판을 고정하지 않는다(APP-921 §7).

### 7-1. 회의에서 온 지식 관계의 빈 근거

회의 원장에서 확정된 지식 관계는 `reason` 이 null 이고 `evidence` 가 빈 목록이다(APP-921 §4 확정 저장, 사용자 결정 — 값을 지어내지 않음). 이 관계는 내부 지식 조회 응답과 프로젝트 분석 입력으로 heymoa-ai 에 온다.

- 받는 모양: 지식 조회 응답(`infrastructure/server/schemas/project_knowledge.py` 의 `ApprovedRelationBody.reason`, 지금 필수 문자열)과 프로젝트 분석 입력(`presentation/schemas/project_input.py` 의 승인 관계, 계약 `ProjectApprovedRelationBody.reason`)이 null · 빈 근거를 받게 바꾼다. 안 바꾸면 회의 관계 하나가 지식 조회 · 프로젝트 분석 요청 전체를 실패시킨다.
- 쓰는 곳: 채팅 탐색 렌더와 프로젝트 분석 프롬프트 렌더는 근거가 비면 그 칸을 생략하고, 근거가 필요하면 양 끝 항목의 `evidence` 를 본다. 빈 근거를 문장으로 채우지 않는다.

### 8. 계약 문장

`contracts/specs/openapi3-ai.yml` 은 owner 가 heymoa-ai 이므로 이 이슈가 APP-921 spec 에 맞춰 고친다.

| 자리 | 바꿈 |
|---|---|
| 콜백 봉투 | `schemaVersion` 추가, `status` `RUNNING` · `TERMINAL`, 누적 · 불변 규칙 문장. `requestId` · `noteId` · `projectId` · `requestedRegions` 삭제(경로 · 요청 행이 이미 안다). `runId` · `inputVersion` 은 남긴다 |
| 영역 | `ITEM_ENRICHMENT` 추가, SUMMARY ↔ RELATIONS 의존 문장 삭제. `EVALUATION` 은 옛 원문 읽기용으로만 남긴다 |
| SUMMARY 결과 | §3 모양으로 교체 |
| RELATIONS 결과 | `relations` · `contexts` · `assignments` 삭제 — 프로젝트 대비(`projectRelations` · `taskChanges`)만 |
| ITEM_ENRICHMENT 결과 | §6 원소 |
| 요청 | `schemaVersion` 추가 |
| 요청 `read` | `transcriptRevision` · `speakerRevision` · `speakerSourceRevision` · `complete` · `consistent` 삭제 |
| 프로젝트 입력 승인 관계 | `reason` nullable, `evidence` 빈 목록 허용(§7-1) |
| 프로젝트 입력 · 콜백 | `ProjectSnapshotBody.complete` · `consistent`, `ProjectAnalysisCallback.requestId` · `noteId` 삭제 |

AI 코드에서 이 칸들을 보던 분기(`MeetingReadinessService` 의 완전 · 일관 검사, `project_generation_service.py` 의 같은 검사)도 지운다. 서버 쪽 미러와 `openapi3-server.yml` 은 APP-921 이 고친다. 서버는 혼합 배포 동안 옛 원문을 관대하게 읽는다.

### 9. 지우는 것

| 무엇 | 자리 |
|---|---|
| 회의 뒤 관계 다듬기 | `relation_refinement_graph.py` · `relations/refinement.py` · `relations/ranking.py` · `relations/assembly.py` 의 다듬기 몫 · `dto/meeting_analysis/refinement.py` · 프롬프트 `meeting/relation-refine` · `-attach` · `-connect` · 정책 `relation_refinement` |
| 평가 | `meeting_analysis/evaluation.py` · 평가 노드 · 루브릭 · 프롬프트 `meeting/evaluation` · 정책 `evaluation` · 지표 |
| 요약의 관계 결합 | `MEETING_SUMMARY_RELATIONS_ENABLED` · gate 노드 · `close_summary` · `RelationKeyDto` 와 클러스터 · 단락 DTO |
| `contexts` | DTO · 계약 칸 |
| heymoa-ai DB 관계 원장 쓰기 | `relation_event_dao.py` 쓰기 경로 · 조립 스위치. 표는 이관이 끝난 뒤 따로 지운다 |
| RELATIONS 의 회의 안 관계 조립 | `relations/assembly.py` 의 회의 안 관계 몫 |

실패 처리는 lane 공통 규칙 하나로 모은다(어댑터 재시도 · 노드 시간 상한 · 영역 시도). 무엇을 어디로 모을지는 plan 이 정한다.

### 10. 배포 순서

1. server(APP-921): 관계 원장 API · RUNNING 수신 · 새 모양과 옛 모양 둘 다 수신 · `ITEM_ENRICHMENT` 수신 · 변경분 조회. 요청 모양은 그대로.
2. heymoa-ai(이 이슈): 위 전부. 진행 중인 실시간 회의가 0 일 때 배포한다(§4 배포 관문). 입력 모양은 요청의 `schemaVersion` 으로 고른다. 콜백은 늘 `schemaVersion` 2 의 새 모양이고, 서버는 콜백 안의 판으로 읽는다. 옛 모양 요청(세 영역 · 화자 있음)에도 새 모양으로 답하고 EVALUATION 은 실패 사유로 닫는다 — 옛 출력 코드를 남기지 않는다. 그 사이 옛 요청에는 ITEM_ENRICHMENT 가 없어 담당 제안이 빠지므로, ai 배포 직후 플래그를 켠다.
3. server 플래그로 요청 A 즉시 · 요청 B 를 켠다. 옛 모양 수신은 그 뒤 서버가 지운다.

PR 은 하나다(사용자 결정). 서버 1 이 먼저 나가야 한다 — 그 전에 이 이슈가 나가면 RUNNING 콜백과 새 모양이 거절된다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 중간 단계: 원장은 heymoa-ai 에 두고 회의 뒤 콜백 RELATIONS 에 원장 관계를 싣기 | 판정 당시 판과 요청 본문 판이 어긋난다 — KEEP 반응은 사건을 남기지 않아(`lifecycle.py` 의 `_react`) 명제를 한 번 다듬기만 해도 관계가 빠진다. 근거 · 인용 칸도 채울 수 없다. 사용자가 서버 원장으로 바로 가기로 했다 |
| 서버가 "현재 판"만 받기 | 명제가 고쳐지는 순간 경합으로 정상 사건이 거절된다. 이력에 있는 판인지만 보고 proposalId 로 붙인다(APP-921) |
| 도착마다 한 요청 | 왕복이 도착 수만큼 늘고 재시도가 중복을 만든다. 판정 바퀴 하나 = 한 요청, 바퀴 키 멱등 |
| 요청 A 가 남은 도착분 판정을 기다림 | 요약이 다시 그만큼 늦는다. 요약은 관계를 보지 않는다 |
| 플래그 전 옛 모양 요청에 옛 모양으로 답하기 | 옛 요약 조립 · 옛 RELATIONS · 평가가 한동안 두 벌로 남아 실패 지점이 된다. 대가(몇 분의 담당 제안 누락)가 더 작다 |
| 원장 사건 이관(재생) 스크립트 | 옮길 대상은 배포 순간 진행 중인 회의뿐이다. 진행 중 회의 0 에서 배포하면 재생 코드 · 그 시험 · 일부만 옮겨지는 실패 경로가 모두 없어진다 |
| 시제품의 기존 사건 수 대조 유지 | 묶음 전체가 거절돼 사건 단위 수락과 어긋난다. 쓰는 쪽은 회의 담당이 이미 하나로 막는다 |
| `RUNNING` 재시도 | `TERMINAL` 이 같은 영역을 다시 싣는다. 재시도는 실패 경로만 늘린다 |
| 옛 요약 모양 유지 | 안건 요약을 클러스터 · 단락에 다시 끼워 맞추는 변환과 관계 키 불일치 거절 위험이 남는다 |
| 같은 쌍 중복을 모델에 기존 관계를 보여 줘서 막기 | 프롬프트가 바뀌어 다시 재야 하고 토큰이 는다. 대신 이미 틀린 관계를 고칠 기회도 없다 |
| 회의 끝 남은 도착분 버리기 | 회의 마지막 결정의 관계를 잃는다. 판정해도 요약은 먼저 나간다 |
| 재확인 표시 관계를 이번에 다시 판정 | 호출이 표시 수만큼 는다. 표시는 원장에 남아 검토 화면에서 사람이 고친다 |
| 인수 때 처음부터 다시 생성 | 이미 보낸 영역이 달라져 서버 409 로 요청이 굳는다 |
| 다듬기 · 평가를 스위치로 남기기 | 경로가 두 벌이 되고 지우는 일이 따로 생긴다. 되돌림은 git revert |
| 다듬기가 더하던 관계를 "혼자 남은 명제만 한 번 판정"으로 보충 | 처리 시간 최소화가 목표다. 재생으로 빠진 관계를 읽고 쓸모가 크면 다음에 더한다 |
| 프로젝트 대비를 주요 종류로만 좁히기 | 상한이 없어 긴 회의에서 여전히 느리다 |
| PR 둘(계약 무관 · 계약 변경) | 사용자가 하나로 정했다 |

## 범위 밖

- 서버 수신 · 검토본 · 흐름 상태 · 노트 토픽 이벤트 · 변경분 조회 · 요약 web 응답 조립 — APP-921
- 재확인 표시 관계의 재판정 연결 — 재 보고 빠지는 관계가 많으면 따로 뗀다
- 지난 회의 명제와 잇기(회의 간 연결) — APP-827
- 화면 — APP-607
- 안건 요약 프롬프트 다듬기 — 필요해질 때 따로 뗀다

## 실패와 되돌리기

| 실패 | 감지 | 되돌리기 |
|---|---|---|
| 불변 보장이 깨져 409 | 409 경고 로그 · 지표, 서버 거절 로그 | 그 요청은 굳는다. 서버는 이미 저장한 요약을 남기고 REVIEWABLE 로 둔다(APP-921). 사용자 재요청으로 새 runId |
| 서버 원장 덧붙이기 실패(서버 장애 · 시간 초과) | 관계 흐름 실패 지표. 지금처럼 그 바퀴의 끝점 변화를 붙잡아 다음 tick 이 다시 띄운다 | 바퀴 키 멱등이라 다시 보내도 중복이 없다 |
| 사건 일부 거절(없는 명제 · 없는 판) | 사건별 거절 사유 지표 | 그 사건만 빠진다. 다시 보내지 않는다 |
| 진행 중 회의가 있는데 배포됨 | 배포 전 `ACTIVE` lane 수 확인 | 그 회의의 배포 전 관계는 heymoa-ai DB 에만 남는다. 회의가 끝나면 서버 원장에 없는 관계가 생긴다 — 그 회의만 heymoa-ai DB 사건을 손으로 옮긴다 |
| 끝난 회의의 남은 도착분이 판정되지 않음 | 끝난 회의별 판정 안 된 열린 명제 수 지표 | 질의 조건을 고쳐 다음 tick 에 판정된다 |
| 서버 원장을 읽지 못해 후보 제외 · 사람 판단 보호를 못 함 | 관계 흐름 실패 | 그 바퀴를 판정하지 않고 다음 tick 에 다시 한다. 읽지 못한 채 쓰지 않는다 |
| 후보에서 이어진 쌍을 빼서 틀린 관계가 고쳐지지 않음 | 수용한 위험. 재생으로 읽는다 | — |
| 다듬기가 더하던 관계가 빠짐 | 재생에서 빠진 관계를 읽는다 | 쓸모가 크면 다음에 보충 |
| 서버보다 먼저 배포 | RUNNING · 새 모양 거절 | 배포 순서로 막는다. 났으면 서버 배포 뒤 재요청 |

**못 되돌리는 지점**: 서버 원장으로 바꾼 뒤 생긴 사건은 heymoa-ai DB 에 없다. 코드를 되돌리면 그 사이 회의의 관계는 heymoa-ai 원장에서 비어 보인다 — 되돌리려면 서버 원장 사건을 heymoa-ai DB 로 다시 옮겨야 한다. 그래서 heymoa-ai DB `relation_events` 표는 이 이슈에서 지우지 않고 쓰기만 멈춘다. 그 밖의 지운 경로는 revert 로 돌아온다.

다듬기 제거로 관계가 줄어드는 것(운영 두 회의 73 → 26, 38 → 9)은 사용자가 처리 시간 최소화를 위해 수용했다.

## 배포 검증 절차

| 시점 | 무엇을 본다 |
|---|---|
| 배포 전 | 서버 원장 API 가 운영에 있고 짝 검사를 통과했다 · 진행 중인 실시간 회의(`ACTIVE` lane)가 0 이다 · heymoa-ai DB `relation_events` 표는 그대로다 |
| heymoa-ai 배포 직후 | 원장 덧붙이기 실패 지표와 사건별 거절 사유 지표 · 서버 `RelationChanged` 발행 수 · 첫 회의 하나로 서버 원장 현재 관계와 heymoa-ai 접기 결과 비교 |
| 첫 실제 회의 뒤 | 요약이 `RUNNING` 으로 먼저 저장됨 · 콜백 RELATIONS 가 400 없이 받아짐 · 회의 끝 남은 도착분이 서버 원장에 들어감 · 영역별 시간 |
| 되돌릴 때 | 서버 플래그를 끄고 진행 중 요청이 끝나길 기다린 뒤 코드를 되돌린다. 그 사이 회의의 관계는 서버 원장에서 읽힌다 |

## 열린 질문

- [ ] 다듬기를 빼서 빠진 관계의 쓸모 — 같은 회의 재생에서 빠진 관계를 읽어 판단
- [ ] 프로젝트 대비 출발 명제 상한 — 재생으로 정한다
- [ ] 긴 회의에서 요약 자체가 새 병목인지 — 재생의 영역 시간

## 성공 기준

- [ ] 짝 검사: 화자 없는 요청 A 에서 SUMMARY 가 실린 `RUNNING` 콜백이 `TERMINAL` 보다 먼저 서버에 저장되고, 새 요약 모양이 400 없이 받아진다
- [ ] 짝 검사: 요청 B 가 `ITEM_ENRICHMENT` 하나만 돌려준다
- [ ] 짝 검사: 회의 중 실시간 관계가 서버 원장에 덧붙고, 같은 바퀴를 다시 보내도 사건이 늘지 않는다
- [ ] 짝 검사: 회의 중 명제를 다듬은 뒤에도 그 관계가 서버 원장의 현재 관계에 남는다
- [ ] 단위 · 통합: 인수 재시작 뒤 보낸 콜백의 정해진 영역이 재시작 전과 같다
- [ ] 회의 뒤 분석 한 번에 관계 다듬기 · 평가 모델 호출이 없다(호출 로그)
- [ ] 회의가 끝난 뒤 남은 열린 명제도 실시간 흐름이 판정해 서버 원장에 덧붙인다 — 판정할 회의 질의가 끝난 회의를 고른다(통합)
- [ ] 덧붙이기가 실패한 바퀴를 다음 tick 이 다시 만들어도 서버 원장에 같은 관계가 두 번 열리지 않는다(통합)
- [ ] 같은 회의 재생에서 `COEXIST` 정책 쌍 밖의 같은 명제 쌍에 관계가 둘 이상 열린 경우가 없다
- [ ] 같은 회의 재생에서 요약이 서버에 닿는 시점과 전체 시간이 지금보다 줄고, 영역별 시간이 로그에 남는다
- [ ] 승인 판이 하나 오른 뒤 색인 따라잡기가 바뀐 항목만 읽는다(통합)
- [ ] 짝 검사: 회의 관계가 확정된 뒤 지식 조회 · 프로젝트 분석 요청이 `reason` null 관계를 받아도 실패하지 않는다
- [ ] 검사 넷 · 짝 검사 · 새 출력 스키마 smoke 가 통과한다
