# APP-1317 — 노트 응답의 자동 종료 예정 일시 · 종료 주체 · 사유

갱신: 2026-11-14

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1317/노트-응답의-자동-종료-예정-일시-종료-주체-사유)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

노트 응답에는 종료 시각만 있고 종료 사유와 종료 주체가 없다. 사유를 알림에만 넣으면 알림을 끈 사람과 정리 이후에 들어온 사람이 설명을 잃는다. 메일을 받지 못한 사람(이메일 없음, 수신거부)에게는 노트 화면이 유일한 예고다. 이 이슈가 끝나면 노트 응답이 중지 중인 회의의 자동 종료 예정 일시와 종료된 회의의 종료 주체·사유를 후속 행에서 읽어 준다.

## 하는 것

- [ ] 노트 응답에 자동 종료 정보를 더한다. 중지 중이고 **자동 종료가 예고된 회의**(행이 있고 `auto_end_announced`가 참이고 리마인더가 마감되고 상태가 `PENDING`)이면 자동 종료 예정 일시(`auto_end_due_at`)를, 종료됐으면 종료 주체(`USER`·`SYSTEM`)와 사유, 자동 종료면 중지한 시각과 영업일 수를 낸다. 값은 후속 행에서 읽고 노트 테이블에 열을 더하지 않는다
- [ ] 예고되지 않은 회의(기능 꺼짐, 허용 목록 밖, 분석 요청자를 풀 수 없음, 행 없음, **시험 모드**)에서는 예정 일시를 내지 않는다. 지키지 못할 예정일을 약속하지 않기 위해서다. 시험 모드 계산은 운영자 로그에만 남는다
- [ ] 후속 행이 없는 옛 노트와 사람이 종료한 노트는 새 필드가 비어 지금과 같다
- [ ] 노트 상세를 조립하는 쿼리에 후속 행 조회를 한 번만 더한다
- [ ] 계약 산출물을 갱신한다: `./gradlew clean openapi3`

## 안 하는 것

* 노트 화면의 안내 표시: I20, I21
* 노트 목록 응답에 중지 기간을 싣는 것: I27
* 알림 문구: I22, I23

## 완료 기준

- [ ] 예고된 노트는 예정 일시를 내고, 예고되지 않은 이유 각각(기능 꺼짐, 허용 목록 밖, 요청자 없음, 행 없음, 시험 모드)에서는 비어 있다(테스트)
- [ ] 자동 종료된 노트는 종료 주체 `SYSTEM`과 사유·중지한 시각을 내고, 사람이 종료한 노트와 옛 노트는 지금 응답과 같다(테스트)
- [ ] 노트 상세 조회의 쿼리 수가 하나 늘어난 것을 넘지 않는다(테스트 또는 쿼리 로그)
- [ ] `./gradlew spotlessCheck build`가 통과한다. 계약 미러 커밋 SHA를 남긴다

---

* 선행: <issue id="daa0a213-0831-4282-9e9a-605ce36483f0" label="APP-1316" href="https://linear.app/minswon/issue/APP-1316/%EC%A4%91%EC%A7%80-%ED%9A%8C%EC%9D%98-%EC%9E%90%EB%8F%99-%EC%A2%85%EB%A3%8C-%EC%8B%A4%ED%96%89-%EB%A7%88%EA%B0%90-%EB%8C%80%EA%B8%B0-%EC%99%84%EC%B6%A9-%EB%B6%84%EC%84%9D-%EC%9A%94%EC%B2%AD%EC%9E%90-%EC%9E%AC%ED%8C%90%EC%A0%95" /> (PRO-67-I18)
* 후속: <issue id="ae62f438-179c-4a14-89c6-022faf9cf7ea" label="APP-1319" href="https://linear.app/minswon/issue/APP-1319/노트-상단의-자동-종료-예정-자동-종료됨-안내" /> (PRO-67-I20)
* 트랙(마일스톤): A-2 · 중지 회의 자동 종료
* PRD: docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
* 프로젝트 문서: `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/contract.md`(노트 응답의 자동 종료 정보), `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/state.md`

Source: PRO-67-I19 · docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/issues/PRO-67-I19-server-note-auto-end-info.md` @ `38bb1549`
```

### Linear 댓글 원문

#### 댓글 f3dc12bc-48c5-4744-ab28-c606c7cff6e9

```json
{
  "id": "f3dc12bc-48c5-4744-ab28-c606c7cff6e9",
  "attachments": [],
  "createdAt": "2026-10-21T18:21:33.083Z",
  "updatedAt": "2026-10-21T18:21:33.047Z",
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
머지: https://github.com/team-minswon/heymoa-server/commit/598bcf2b (dev, PR #499). 계약 미러 docs#256.

**된 것**
- 중지 중 노트 `autoEnd.scheduledAt`, 자동 종료된 노트 `SYSTEM`·`PAUSE_TIMEOUT`·중지 시각·영업일 수
- 감독 결정으로 노트 상세 최상위 `pausedAt` 추가(목록 APP-1310 과 같은 정의) — web 중지 띠가 메일 링크로 들어온 노트의 일수를 알기 위해

**안 된 것**
- 노트 상세 쿼리 수 증가가 하나뿐인지는 코드로만 확인

**설계와 달라진 것**
- `endedBy=USER` 는 계약 enum 에만 두고 내지 않습니다(사람 종료 노트는 `autoEnd` null)
```

#### 댓글 d8146527-e2b3-49d2-b17f-230e1fff11fc

```json
{
  "id": "d8146527-e2b3-49d2-b17f-230e1fff11fc",
  "attachments": [],
  "createdAt": "2026-10-21T18:11:06.145Z",
  "updatedAt": "2026-10-21T18:11:06.114Z",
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
착수합니다. 선행 APP-1316 은 같은 브랜치에서 구현해 같은 PR 안에서 해결됩니다.

정한 것: 노트 응답에 `autoEnd`(nullable 객체: `scheduledAt`·`endedBy`·`reason`·`pausedAt`·`pausedBusinessDays`)와 감독 지시로 최상위 `pausedAt`(목록 항목과 같은 정의, 마지막 녹음 세션 `ended_at`)을 더합니다. 예정 시각은 예고된(리마인더 마감·`auto_end_announced` 참·`PENDING`) 중지 노트에만, 그리고 지금 실행 조건(플래그·시험 모드 아님·허용 목록)이 맞을 때만 냅니다 — 메일 예정 줄·자동 종료 실행과 같은 판정 함수입니다. 사람이 종료한 노트와 옛 노트는 `autoEnd` 가 null 입니다(`USER` 값은 계약 enum 에만 두고 지금은 내지 않습니다). 상세 조회의 추가 쿼리는 후속 행 1회(예고된 중지 노트만 플래그 표 1회 더)이고 `pausedAt` 은 기존 시각 집계에서 계산해 쿼리가 늘지 않습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1317",
  "uuid": "28292683-aae8-453e-8251-f3b942f9a306",
  "title": "노트 응답의 자동 종료 예정 일시 · 종료 주체 · 사유",
  "projectMilestone": {
    "id": "58d3bb0d-4d09-462e-986d-773f3ae4095e",
    "name": "A-2 · 중지 회의 자동 종료"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1317/노트-응답의-자동-종료-예정-일시-종료-주체-사유",
  "gitBranchName": "feature/app-1317-노트-응답의-자동-종료-예정-일시-종료",
  "createdAt": "2026-10-21T15:44:08.791Z",
  "updatedAt": "2026-10-21T18:21:40.475Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T18:21:40.445Z",
  "startedAt": "2026-10-21T18:11:02.514Z",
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
    "Improvement"
  ],
  "attachments": [
    {
      "id": "b7240e0d-ef0d-4640-84b2-cd184e4f318a",
      "title": "docs 미러 PR #256 (531b568e)",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/256"
    },
    {
      "id": "1d14ecdd-21f4-4f4b-bf11-0d66359a7de7",
      "title": "server PR #499",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/499"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-21T15:44:08.791Z",
      "endedAt": "2026-10-21T18:11:02.540Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-21T18:11:02.540Z",
      "endedAt": "2026-10-21T18:21:40.469Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T18:21:40.469Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
  "projectId": "e674d366-83d9-404f-84d9-c9182df53b11",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [
      {
        "id": "APP-1319",
        "title": "노트 상단의 자동 종료 예정 · 자동 종료됨 안내"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-1316",
        "title": "중지 회의 자동 종료 실행 — 마감 대기 · 완충 · 분석 요청자 재판정"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-1312",
        "title": "메일 링크 착지 상태별 안내와 `note_opened` 출처 계측"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1317",
  "uuid": "28292683-aae8-453e-8251-f3b942f9a306",
  "title": "노트 응답의 자동 종료 예정 일시 · 종료 주체 · 사유",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
  "projectId": "e674d366-83d9-404f-84d9-c9182df53b11",
  "parentId": null,
  "createdAt": "2026-10-21T15:44:08.791Z",
  "updatedAt": "2026-10-21T18:21:40.475Z",
  "url": "https://linear.app/minswon/issue/APP-1317/노트-응답의-자동-종료-예정-일시-종료-주체-사유"
}
```
