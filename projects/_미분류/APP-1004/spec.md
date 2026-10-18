# APP-1004 — 회의 뒤 분석의 담당·기한이 검토 항목과 할 일에 붙지 않습니다

갱신: 2026-10-18

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1004/회의-뒤-분석의-담당기한이-검토-항목과-할-일에-붙지-않습니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

<issue id="fa2fa1ee-b9ca-4c18-b4d2-e08841544e66" href="https://linear.app/minswon/issue/APP-921/회의-뒤-분석-요약-먼저-받기-두-요청-회의-중-관계-서버-원장-승인-지식-변경분-조회-server">APP-921</issue>·922 이후 회의 뒤 분석의 담당·기한은 요청 B 의 `ITEM_ENRICHMENT` 영역에서 나옵니다. 그런데 서버는 지금도 RELATIONS 영역의 `assignments` 로만 검토 항목의 `assignee` 를 채웁니다. ai 는 RELATIONS 에 더 이상 담당을 싣지 않으므로 이 목록은 항상 비어 있고, 확정 때 할 일도 담당 없이 만들어집니다.

`ITEM_ENRICHMENT` 결과는 검토 응답의 `suggestedAssignment` 로만 나가는데, web(<issue id="d82400f7-6405-4422-8074-01e377eb3360" href="https://linear.app/minswon/issue/APP-607/ai-lane-고도화의-화면-반영-분석검토-진행-내부외부-근거">APP-607</issue> 전)은 이 값을 쓰지 않습니다. 사용자는 회의에서 정한 담당이 할 일에 붙는 것을 다시 볼 수 있어야 합니다.

## 증상과 근거

* 운영: 10-07 에 확정된 회의 1건의 할 일 18개가 모두 담당 없음입니다. 그 전 날짜(10-03·10-05·10-06)는 일부만 비었습니다. 운영 server `c0c98a8a`(td 84)와 ai `9559bdfe`(td 52)에 <issue id="fa2fa1ee-b9ca-4c18-b4d2-e08841544e66" href="https://linear.app/minswon/issue/APP-921/%ED%9A%8C%EC%9D%98-%EB%92%A4-%EB%B6%84%EC%84%9D-%EC%9A%94%EC%95%BD-%EB%A8%BC%EC%A0%80-%EB%B0%9B%EA%B8%B0-%EB%91%90-%EC%9A%94%EC%B2%AD-%ED%9A%8C%EC%9D%98-%EC%A4%91-%EA%B4%80%EA%B3%84-%EC%84%9C%EB%B2%84-%EC%9B%90%EC%9E%A5-%EC%8A%B9%EC%9D%B8-%EC%A7%80%EC%8B%9D-%EB%B3%80%EA%B2%BD%EB%B6%84-%EC%A1%B0%ED%9A%8C-server">APP-921</issue>·922 가 들어 있습니다.
* 랩(two-phase 꺼짐): 10-06 실행 `20261006T103517Z` 은 할 일 4/4 에 담당이 붙었습니다. <issue id="fa2fa1ee-b9ca-4c18-b4d2-e08841544e66" href="https://linear.app/minswon/issue/APP-921/%ED%9A%8C%EC%9D%98-%EB%92%A4-%EB%B6%84%EC%84%9D-%EC%9A%94%EC%95%BD-%EB%A8%BC%EC%A0%80-%EB%B0%9B%EA%B8%B0-%EB%91%90-%EC%9A%94%EC%B2%AD-%ED%9A%8C%EC%9D%98-%EC%A4%91-%EA%B4%80%EA%B3%84-%EC%84%9C%EB%B2%84-%EC%9B%90%EC%9E%A5-%EC%8A%B9%EC%9D%B8-%EC%A7%80%EC%8B%9D-%EB%B3%80%EA%B2%BD%EB%B6%84-%EC%A1%B0%ED%9A%8C-server">APP-921</issue>·922 가 들어간 뒤 세 실행(`20261007T120103Z` · `125623Z` · `133031Z`)은 모두 0/4 입니다. 같은 실행의 채팅은 담당자 셋을 정확히 답하므로 모델이 담당을 몰라서 생긴 일이 아닙니다.
* 경로:
  * `ReceiveMeetingAnalysisCallbackService` 의 `reviews.ensure(noteId, relations?.assignments.orEmpty())`: RELATIONS 담당만 넘깁니다.
  * `CreateMeetingReviewHandler.ensure`: 그 목록으로 `assignee` 를 채웁니다. 검토본이 이미 있으면 그대로 돌려줍니다.
  * `ApproveMeetingReviewHandler`: 확정은 `item.assignee` 만 씁니다.
  * ai `RelationResultDto`·`MeetingRelationsBody` 에서 assignments 가 빠졌고, `ItemEnrichmentResultDto.assignments` 만 남았습니다.
* two-phase 가 꺼진 환경은 `ITEM_ENRICHMENT` 를 아예 요청하지 않습니다(`MeetingAnalysisSchema` 의 legacy 영역 목록). 그래서 그 환경에는 담당을 만드는 호출도 없습니다.

## 하는 것

- [ ] `ITEM_ENRICHMENT` 종결 콜백을 저장할 때, 사람이 손대지 않은 검토 항목(`edited=false`)의 담당·기한에 결과를 반영합니다. 사람이 고친 항목은 덮지 않습니다.
- [ ] 반영 뒤 검토본 revision 을 올리고, 저장 커밋 뒤 `MeetingAnalysisChanged` 를 보냅니다.
- [ ] two-phase 가 꺼진 경로에서 담당을 어디서 받을지 정합니다: legacy 영역에 `ITEM_ENRICHMENT` 를 넣거나, 꺼진 경로를 없앱니다. 이슈 안에서 결정하고 근거를 PR 에 적습니다.
- [ ] 확정 뒤 할 일에 담당·기한이 실리는지 통합 시험으로 고정합니다.

## 안 하는 것

* `suggestedAssignment` 를 화면에 보여 주고 고르게 하는 것: <issue id="d82400f7-6405-4422-8074-01e377eb3360" href="https://linear.app/minswon/issue/APP-607/ai-lane-고도화의-화면-반영-분석검토-진행-내부외부-근거">APP-607</issue> 범위입니다.
* 이미 담당 없이 확정된 운영 할 일의 소급 보정. 필요하면 별도 작업으로 다룹니다.
* ai 의 담당 판정 품질.

## 완료 기준

- [ ] two-phase 켠 환경에서 요청 B 종결 뒤 검토 항목의 담당·기한이 채워지고, 확정한 할 일에 그대로 실립니다(통합 시험).
- [ ] 사람이 담당을 고친 항목은 요청 B 결과가 늦게 와도 바뀌지 않습니다(통합 시험).
- [ ] 랩 smoke 의 F2.6 「참여자 이름 담당」 판정이 다시 통과합니다(판정을 hard 로 되돌림).
- [ ] 운영 배포 뒤 새로 확정된 회의의 할 일에 담당이 붙는 것을 읽기 전용 조회로 확인합니다.

---

* 선행: 없음
* 관련: <issue id="fa2fa1ee-b9ca-4c18-b4d2-e08841544e66" href="https://linear.app/minswon/issue/APP-921/회의-뒤-분석-요약-먼저-받기-두-요청-회의-중-관계-서버-원장-승인-지식-변경분-조회-server">APP-921</issue> · <issue id="775fa386-bd7e-4dba-9a89-bc677a91608a" href="https://linear.app/minswon/issue/APP-922/회의-뒤-분석을-요약-먼저-화자-분리-뒤-담당으로-나눠-실행-ai">APP-922</issue> · <issue id="d82400f7-6405-4422-8074-01e377eb3360" href="https://linear.app/minswon/issue/APP-607/ai-lane-고도화의-화면-반영-분석검토-진행-내부외부-근거">APP-607</issue>
* 우선순위 2 High: 운영에서 새 회의의 할 일 담당이 모두 빠지고 있어서입니다.
```

### Linear 댓글 원문

#### 댓글 57c28250-ae7e-4136-a153-0ab63e726ba6

```json
{
  "id": "57c28250-ae7e-4136-a153-0ab63e726ba6",
  "attachments": [],
  "createdAt": "2026-10-08T04:08:51.049Z",
  "updatedAt": "2026-10-08T04:08:51.004Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
PR #424가 `dev`에 병합됐습니다(`9619323b`). 이어서 PRO-57(모듈 분리) PR #423도 병합 커밋으로 `dev`에 들어가(`42fdb7d3`) 이 수정은 새 구조 위에서 합쳐졌습니다.

**병합 때 한 일 (의미 충돌 하나를 잡았습니다)**
- 새 `ApplyItemEnrichmentToReviewHandler`는 변경 감지에 기대고 있었는데, #423에서는 도메인 모델이 변경 감지로 저장되지 않아 그대로 합치면 담당·기한이 DB에 안 남습니다. 텍스트 충돌에는 안 잡히는 것이라 `reviews.save(review)`를 명시했고, 단위 시험에 저장 횟수 단언(바뀐 항목이 있으면 1회, 없으면 0회)을 더했습니다.
- 핸들러가 `core`로 옮겨져서 로그는 구현 클래스가 아니라 포트(`MeetingReviewLifecycle`)로 부르게 했고 `enriched`·`enrichmentSkipped`를 포트에 더했습니다. 핸들러 단위 시험은 `core/src/test`로 옮겼습니다.
- 합친 뒤 시험 3건이 실패해 고쳤습니다: 사람이 고친 항목 IT의 준비 코드에 `save` 한 줄 부족(단언 불변), `afterCommit` 기준 목록에 `enriched` 한 줄, 합친 파일 스테이징 누락.

**합친 결과물 랩 시험** (`20261008T035211Z`, two-phase 켬): server 기동 healthy(`ApplicationKt` 48초), 마이그레이션 81개 새 위치에서 적용, ERROR 로그 0건, 반영 로그 `itemCount=4`, 할 일 4/4 담당 라벨·기한 2건, F2.6 통과, `db-closed`·`db-diarization`·`db-segments`·`db-tasks`·`db-drain`·`transcript` 통과. 남은 실패는 LLM 품질(F2.9 알려진 5회째, 채팅 답의 「확인되지 않았습니다」 금지어, F5.1 빈 답)과 `db-analysis-once`(two-phase가 켜져 있으면 요청이 A·B 두 건이라 `requests=2`, 모듈 분리 전 코드의 켠 환경 실행에서도 같음)입니다.

**안 된 것 / 남은 일**
- 완료 기준 4번: **운영 배포 뒤** 새로 확정된 회의의 할 일에 담당·기한이 붙는지 읽기 전용 조회로 확인해야 합니다. 배포는 `Deploy` 워크플로를 사람이 누르는 것이라 제가 하지 않았습니다.
- 랩 qa 키트의 `db-analysis-once` 점검이 two-phase를 반영하지 않습니다(점검 쪽 수정 필요, 별도).
- `dev`에서 아직 운영에는 나가지 않았습니다.

PR #424로 이슈의 코드 작업은 끝났고 위 4번이 배포 뒤 확인으로 남습니다. Done 처리합니다.
```

#### 댓글 67f56cb4-18a9-4a77-8f99-d316407bd9df

```json
{
  "id": "67f56cb4-18a9-4a77-8f99-d316407bd9df",
  "attachments": [],
  "createdAt": "2026-10-08T03:11:40.960Z",
  "updatedAt": "2026-10-08T03:11:40.888Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
PR: https://github.com/team-minswon/heymoa-server/pull/424 (`dev` 대상, 아직 병합 전)

**된 것**
- `ITEM_ENRICHMENT` 종결 콜백이 `edited=false` 검토 항목의 담당·기한에 결과를 반영합니다(새 `ApplyItemEnrichmentToReviewHandler`). 사람이 고친 항목과 이미 확정된 검토본은 건드리지 않고, 결과에 값이 없는 필드는 지금 값을 유지합니다. 바뀐 항목은 기존 `MeetingReview.replace`로 항목·검토본 revision이 오르고, `MeetingAnalysisChanged`는 콜백 서비스가 이미 부르던 `changed(noteId)`(커밋 뒤 리스너) 앞에서 반영해 「반영 → revision 상승 → 커밋 뒤 이벤트」 순서입니다. 롤백되면 반영과 이벤트가 같이 사라집니다.
- two-phase가 꺼진 경로: legacy 영역에 `ITEM_ENRICHMENT`를 더하는 쪽을 골랐습니다(`MeetingAnalysisStage.LEGACY` 한 줄). 운영은 `deploy/ecs/taskdef.json`이 `ANALYSIS_TWO_PHASE=true`라 요청 A·B가 그대로입니다. 꺼진 경로를 없애는 쪽은 시험·분기가 넓게 걸려 크다고 봤습니다. `LEGACY_REGIONS` 상수는 DB 기본값과 보관된 요청이 가정해 그대로 뒀습니다.
- 통합 시험: 인수 `MeetingAnalysisAcceptanceTest`(요청 B 종결 뒤 항목 담당·기한 → 확정한 할 일에 실림 / 사람이 고친 항목은 늦은 B 결과로 안 바뀜), IT 2건, Kotest 6건.
- 로컬 검증: `spotlessCheck build` 통과(2923 → 2932건, 감소·개명 0, 늘어난 9건이 전부 이번 시험), `clean openapi3` 해시가 `c0c98a8a`와 같음(계약 불변), 마이그레이션·새 의존성 없음.
- **랩 시험 (완료 기준 3번)**: 같은 ai·web에 server만 바꿔 smoke를 돌렸습니다. 운영과 같은 `c0c98a8a`(꺼짐): F2.6 실패, 담당 없는 할 일 5/5 (`20261008T020807Z`). 수정 코드·two-phase 꺼짐: F2.6 통과, 할 일 5/5 담당·기한 2건, 로그 `담당·기한 반영 완료: itemCount=5, revision=6` (`20261008T024200Z`). 수정 코드·two-phase 켬(운영과 같은 모양): F2.6 통과, 할 일 3/3 담당·기한 2건, `itemCount=3` (`20261008T025611Z`). 박스 qa 키트에서 F2.6을 다시 hard로 되돌려 커밋했습니다(박스 lab 저장소 `aff51f3`). env·박스 임시 사본·S3 번들은 모두 지웠습니다.

**안 된 것**
- 완료 기준 4번(운영 배포 뒤 새로 확정된 회의의 할 일에 담당이 붙는지 읽기 전용 조회)은 배포 뒤에 해야 합니다.
- 사람이 고친 항목이 늦은 요청 B 결과로 덮이지 않는 순서는 랩에서 만들지 않았고 통합 시험이 고정합니다.
- 이미 담당 없이 확정된 운영 할 일의 소급 보정(범위 밖), `suggestedAssignment` 화면 표시(APP-607).
- 랩 smoke의 남은 실패(F2.9 「[업체] 검토본」 `이슈·질문 없음`, F5.1 개념 요약 `UNAVAILABLE`)는 LLM 품질·빈 답(`first_answer_ms=없음`)이고 수정 전 기준선에도 있었습니다(F2.9는 수정 전 4항목 → 1항목).

**설계와 달라진 것**
- 없습니다. 이슈에 적힌 대로 legacy 영역에 `ITEM_ENRICHMENT`를 넣는 쪽을 골랐고 근거는 plan.md에 있습니다.

**남은 위험**
- PRO-57 PR #423이 같은 파일들을 `core`로 옮겼습니다. 어느 쪽이 먼저 `dev`에 들어가든 다른 쪽을 rebase해야 합니다(변경이 작아 풀기는 쉽습니다).
- 확정은 잠그기 전에 스냅샷을 읽는 기존 구조라, 그 사이 반영이 커밋되면 직렬화 실패가 나고 기존 재시도가 새 스냅샷으로 처리한다고 보았으나 별도 시험은 없습니다.
- 첫 랩 server 빌드는 `dev` Dockerfile이 `gradle.properties`를 복사하지 않는 기존 결함(OOM) 때문에 실패해, 박스의 임시 사본에서만 한 줄을 더해 우회했습니다(저장소는 불변).
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1004",
  "uuid": "a6b418d8-d4d1-4836-bda8-66d1e8755c71",
  "title": "회의 뒤 분석의 담당·기한이 검토 항목과 할 일에 붙지 않습니다",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1004/회의-뒤-분석의-담당기한이-검토-항목과-할-일에-붙지-않습니다",
  "gitBranchName": "feature/app-1004-회의-뒤-분석의-담당기한이-검토-항목과-할-일에",
  "createdAt": "2026-10-07T14:05:36.452Z",
  "updatedAt": "2026-10-08T04:08:51.004Z",
  "archivedAt": null,
  "completedAt": "2026-10-08T03:18:10.500Z",
  "startedAt": "2026-10-08T01:26:07.507Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-server",
    "Bug"
  ],
  "attachments": [
    {
      "id": "49a82c13-5f60-4356-82bc-8057ddefbd78",
      "title": "[APP-1004] 회의 뒤 분석의 담당·기한을 검토 항목과 할 일에 반영",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/424"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-07T14:05:36.452Z",
      "endedAt": "2026-10-08T01:26:07.514Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-08T01:26:07.514Z",
      "endedAt": "2026-10-08T03:18:10.512Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-08T03:18:10.512Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "696183c3-d16d-46db-be01-647f95ad40f6",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-607",
        "title": "AI lane 고도화의 화면 반영 — 분석·검토 · 진행 · 내부·외부 근거"
      },
      {
        "id": "APP-922",
        "title": "회의 뒤 분석을 요약 먼저 · 화자 분리 뒤 담당으로 나눠 실행 (ai)"
      },
      {
        "id": "APP-921",
        "title": "회의 뒤 분석 요약 먼저 받기 · 두 요청 · 회의 중 관계 서버 원장 · 승인 지식 변경분 조회 (server)"
      }
    ],
    "duplicateOf": null
  }
}
```
