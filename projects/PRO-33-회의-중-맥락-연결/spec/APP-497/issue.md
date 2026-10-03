# heymoa-ai가 후보를 색인하려면 매 배치마다 후보 전체를 다시 받아야함

> Linear APP-497 · Done · heymoa-server, Feature, Bug · 생성 2026-08-25 · 완료 2026-08-31
> 프로젝트: [PRO-33] 실시간 회의 맥락 분류
> 연결: docs: APP-497 후보 operation 증분 피드를 server 계약 미러에 반영 — https://github.com/team-minswon/docs/pull/34
> 연결: [APP-497] 후보 operation 증분 피드 — feed_seq 커서와 REAFFIRM 근거 전달 — https://github.com/team-minswon/heymoa-server/pull/175

## 잘못된점

heymoa-ai가 shortlist(분석에 넣을 후보 고르기)를 어휘 3-gram 겹침에서 표면형·의미·식별자 3축 검색으로 바꾸려 합니다. 그러려면 후보를 `segmentId`로 역추적할 수 있는 색인이 필요하고, 그 연결이 evidence입니다.

그런데 **지금 server가 주는 어느 표면에도 그 재료가 없습니다.**

* `GET /internal/v1/notes/{noteId}/context-classification/snapshot`의 `candidates`에는 **evidence가 한 건도 없습니다.** `content`와 sequence 몇 개뿐입니다
* `GET /v1/notes/{noteId}/context-candidates/{candidateId}/revisions`는 revision마다 evidence를 주지만 **사용자 인증 경로**라 ai가 못 쓰고, `candidateId`를 먼저 알아야 해서 **검색을 하려고 부르는 용도**에는 닭과 달걀입니다

그래서 ai는 매 배치마다 후보 전체를 payload에 다시 싣습니다. **cycle 고정비 3,788 token 중 1,920이 그 재전송입니다.**

## 왜 지금인가

ai 쪽 실측에서 캐스케이드(호출을 둘로 가르기) 설계의 절감 근거가 무너졌고, 처방이 "호출을 가르자"에서 "후보 재전송을 줄이자"로 옮겨갔습니다. 이 이슈가 그 처방의 자리입니다.

## 무엇을 만드나

증분 피드 하나입니다. **cycle 밖**에서 백그라운드로 당겨 ai가 자기 색인에 append합니다 — 8초 예산에 안 들어갑니다.

```
GET /internal/v1/notes/{noteId}/context-candidate-operations?since=<cursor>&limit=<n>

행  { cursor, operation, candidateId,
      revisions: [ {revision, kind, content, status, closeReason, createdSequence,
                    evidence: [{segmentId, sequence, role}]} ],
      addedEvidence: [{segmentId, sequence, role}] }
```

### 왜 revision이 아니라 operation 단위인가

**REAFFIRM이 새 revision을 안 만들면서 기존 revision의 evidence를 늘리기 때문입니다**(`JdbcContextClassificationStore.reaffirmCandidate`). revision에 커서를 걸면 이미 내보낸 revision이 다시 안 나가서 그 근거가 색인에 영원히 안 들어갑니다. 그리고 REAFFIRM은 정의상 "같은 화제가 또 나왔다"라 **ai가 제일 원하는 신호**입니다.

* `CREATE`·`AMEND`·`CORRECT`·`RETRACT`·`RESOLVE` → `revisions` 채움, `addedEvidence` 비움
* `REAFFIRM` → `revisions: []`, `addedEvidence` 채움

`revisions`가 배열인 이유는 **RESOLVE 하나가 revision을 여럿 만들기** 때문입니다(질문을 닫는 revision + 결과 후보들). `saveOperationOutbox`가 이미 그 모양으로 다루고 있어 피드·outbox·WebSocket이 같은 단위가 됩니다.

### 커서

`context_operation_events.created_at` **기준** `(created_at, run_id, output_ordinal)` **복합입니다.**

⚠️ `runs.created_at`**을 쓰면 행을 영구 유실합니다.** run 행은 짧은 tx1(`REQUIRES_NEW`)이 apply 전에 먼저 커밋하는데 tx1은 Note 락을 안 잡습니다. 그래서 나중에 만들어진 run이 먼저 apply될 수 있고, 커서가 지나간 뒤 앞 run이 나타납니다.

`context_operation_events.created_at`은 apply 트랜잭션 안에서 쓰이고 apply는 `findByIdForUpdate(noteId)`로 **노트당 직렬화**되므로 커서 뒤로 행이 안 끼어듭니다.

⚠️ **TSID를 단독 커서로 쓰지 않습니다.** 같은 밀리초 안에서 순서가 랜덤입니다.

### 각 행은 불변입니다

`addedEvidence`는 "이 operation이 추가한 것"이라 언제 읽어도 같습니다. 전체 교체로 하면 같은 커서가 읽는 시점에 따라 다른 내용을 내서 replay 안전성이 깨집니다.

## 하는 것

- [ ] `context_operation_events`에 `note_id` 비정규화 + `(note_id, created_at, run_id, output_ordinal)` 인덱스
- [ ] 내부 조회 엔드포인트와 DAO
- [ ] DocsTest로 커서·불변성·REAFFIRM 분기를 계약에 고정
- [ ] docs repo 계약 미러

## 안 하는 것

* `lastEvidenceSequence`**를 피드에 싣지 않습니다.** revision 행의 값은 그 시점 값으로 굳고 head만 전진하는데, 피드에 실으면 그 비대칭을 설명할 자리가 하나 더 생깁니다. ai는 `addedEvidence`의 sequence로 직접 계산하기로 했습니다
* evidence line source 규칙(BATCH 전용)은 **안 건드립니다.** 완화안 셋이 검토됐고 전부 철회됐습니다 — 근거는 evidence가 revision에 붙고 revision이 불변이라 원문으로 가는 길이 이미 보존된다는 것입니다
* 후보 조회의 `evidenceTotalCount`는 **지금 안 넣습니다.** 자르는 곳이 없어 `evidence.size`와 항상 같고, web 실측도 head 근거 최대 2입니다. web이 접기 UI를 실제로 만들 때 넣습니다

## 근거

heymoa-ai 세션과의 계약 조율 라운드(2026-08-25). 실측은 web이 AWS 실전사 1,404발화를 돌린 것 — run 89건, 배치당 평균 15.8발화, 진짜 공백 21%.
