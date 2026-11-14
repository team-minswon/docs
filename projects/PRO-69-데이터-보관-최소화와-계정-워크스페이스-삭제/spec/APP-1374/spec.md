# APP-1374 — 회의 음성 삭제 — 화자 분리 종결 뒤 녹음 전용 삭제 · 기존 음성 일괄 삭제

갱신: 2026-11-14

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1374/회의-음성-삭제-화자-분리-종결-뒤-녹음-전용-삭제-기존-음성-일괄-삭제)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

녹음 조각과 합본은 노트를 지울 때까지 S3에 남는다. 음성을 읽는 곳은 화자 분리 조립 하나뿐이고 노트당 잡이 하나라 결과 뒤 지워도 다른 기능이 깨지지 않는다. 기존 `NOTE_AUDIO_PURGE`는 `share-mails/{id}/`까지 지워 살아 있는 노트에 쓸 수 없다. 이 이슈가 끝나면 화자 분리 결과(성공·실패)가 확정되는 순간 그 회의의 녹음이 지워지고, 이 기능 전에 쌓인 음성도 한 번에 지워진다.

## 하는 것

- [ ] 녹음 접두어(`notes/{id}/sessions/`, `notes/{id}/merged/`)만 지우는 아웃박스 이벤트를 새로 둔다. 공유 메일 PDF는 건드리지 않는다
- [ ] 삭제를 웹훅 본문이 아니라 화자 분리 잡의 종결 상태 전이(1회)에 jobId 단위로 묶는다. 폴링 복구 경로(`RecoverStaleDiarizationJobsService`)도 같은 전이를 지난다
- [ ] 리스 만료 뒤 늦게 끝난 옛 작업자가 합본을 다시 올리는 경우를 막는 지연 2차 정리를 둔다(노트 삭제와 같은 방식)
- [ ] 회의 종료 뒤 늦게 봉인된 조각의 처리(봉인 시 즉시 삭제 또는 30일 만료)를 spec에서 정한다
- [ ] 실패 시 즉시 삭제는 재시도 불가를 뜻한다는 것을 의도로 남긴다. 실패는 기존 `outbox.failed.rows`(eventType 태그)로 보이게 한다
- [ ] 기존 음성 일괄 삭제: 대상을 접두어 화이트리스트(`notes/*/sessions/`, `notes/*/merged/`)로 제한하고 진행 중이거나 화자 분리가 끝나지 않은 노트는 제외한다(DB 기준). `share-mails/`·`notes/warmup/`은 대상이 아니다
- [ ] 일괄 삭제는 dry-run으로 개수·용량을 출력하고 사람이 확인한 뒤에만 실행한다. 직후 삭제가 운영에 나간 뒤 한 번 돌린다. 절차·명령·결과 기록 위치를 `deploy/app/README.md`에 둔다

## 안 하는 것

* S3 수명주기·버킷 정책: <issue id="a10e38b6-a9c7-4255-ba33-33ea4155d1cf" label="APP-1375" href="https://linear.app/minswon/issue/APP-1375/heymoa-audio-음성-30일-수명주기와-버킷-정책-강화" />
* 노트 삭제 경로 변경 없음

## 완료 기준

- [ ] 화자 분리 성공·실패·폴링 복구 세 경로에서 녹음 객체가 지워지고 공유 메일 PDF는 남는다(통합 테스트)
- [ ] 중복 웹훅·재시도 잡이 다른 잡의 음성을 지우지 않는다(테스트)
- [ ] lab에서 회의를 끝내고 결과가 오면 `notes/{id}/` 녹음 객체가 0개다
- [ ] 일괄 삭제의 dry-run 개수와 실행 개수가 같고, 실행 뒤 화자 분리가 끝난 노트의 녹음 객체가 0개이며 `share-mails/` 객체 수는 그대로다
- [ ] `./gradlew spotlessCheck build`가 통과한다

## 위험과 열린 질문

지운 음성은 되돌릴 수 없다. 일괄 삭제는 dry-run 결과를 사람이 확인한다.

---

* 선행: 없음
* 후속: <issue id="f619e20d-523a-465d-9b0d-33eb4256b81f" label="APP-1376" href="https://linear.app/minswon/issue/APP-1376/차다인-님-문의-답변-발송" />, <issue id="9e40c091-80f0-43e1-9d82-5cf363d0de46" label="APP-1385" href="https://linear.app/minswon/issue/APP-1385/처리방침-약관-도움말-다시-쓰기와-이용-통계-보내기-제거" />
* PRD: docs `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/prd.md`

Source: PRO-69-I03 · docs `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/docs/issues/PRO-69-I03-server-audio-purge.md` @ `1ce8ca65`
```

### Linear 댓글 원문

#### 댓글 c2544839-9646-4d78-ac7d-ffc91f884fac

```json
{
  "id": "c2544839-9646-4d78-ac7d-ffc91f884fac",
  "attachments": [],
  "createdAt": "2026-10-22T23:38:05.037Z",
  "updatedAt": "2026-10-22T23:38:04.999Z",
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
## 기존 녹음 일괄 삭제 완료 (2026-10-23, 사용자 승인 · 바로 삭제 방식)

직전 plan 을 다시 돌려 승인한 dry-run 과 같은 것을 확인한 뒤 실행.

| 단계 | 결과 |
|---|---|
| plan(재계산) | 대상 161 노트(화자 분리 종결 135 + DB 에 없는 노트 26) · **48,742 객체 · 16.33 GB** |
| apply | 삭제 **48,742** · 오류 0 |
| verify | 대상 잔여 0 · `share-mails/` 4 → 4 |
| plan(재실행) | 남은 녹음 3,094 객체 = 중지 회의 14 노트뿐, 삭제 대상 0 |

중지 회의 14개·`share-mails/`·벤치마크 버킷은 건드리지 않았다. 이 뒤로 남는 녹음은 화자 분리 종결 때 자동 삭제되고, 놓친 것은 `notes/` 30일 만료가 지운다.

남은 것: lab 에서 회의 하나를 끝내 녹음 0개 확인(미실시) — 운영 로그 「회의 녹음 정리 완료」 관측으로 대신 확인 예정.
```

#### 댓글 502ecec2-fa46-4289-908c-522fa7609b2b

```json
{
  "id": "502ecec2-fa46-4289-908c-522fa7609b2b",
  "attachments": [],
  "createdAt": "2026-10-22T15:37:39.349Z",
  "updatedAt": "2026-10-22T15:37:39.326Z",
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
## 병합·배포 (2026-10-23)

- PR #522 squash 병합 → dev `3e9cd5c66`. CI(Build and format·이미지) 통과, `deploy.yml` → td `heymoa-server:136`, PRIMARY COMPLETED·failedTasks 0. 배포 뒤 20분 ERROR 0건(WARN 은 무관한 favicon OAuth 1건).

## 일괄 삭제 — dry-run 만 (삭제 전, 사람 확인 대기)

`scripts/purge-legacy-recordings.py plan`, 운영 DB 읽기 전용(`default_transaction_read_only=on` 확인).

| 판정 | 노트 | 객체 | 용량 |
|---|---|---|---|
| 지움: 화자 분리 종결 | 135 | 46,685 | 15.83 GB |
| 지움: DB 에 없는 노트(삭제된 노트 잔여) | 26 | 2,057 | 0.50 GB |
| **남김: 중지 회의** | 14 | 3,094 | 0.56 GB |
| 합계 대상 | 161 | **48,742** | **16.33 GB** |

녹음 객체 전체 51,836, `share-mails/` 4개(대상 아님). 진행 중·결과 대기 회의는 이 시점에 0건. 삭제는 dry-run 확인 뒤 `apply` 로 진행한다.
```

#### 댓글 b5ac80e9-a65c-432b-9be7-32acb53d22ca

```json
{
  "id": "b5ac80e9-a65c-432b-9be7-32acb53d22ca",
  "attachments": [],
  "createdAt": "2026-10-22T15:13:32.726Z",
  "updatedAt": "2026-10-22T15:13:32.670Z",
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
## 구현 (PR team-minswon/heymoa-server#522, APP-1375 README 와 묶음)

- 종결 전이(확인 대기로 보내기) 여섯 자리 — 웹훅·폴링 수신의 성공/업체 실패/계획 없음, 조립 `finish`(실패·무음 성공·보존 한도 초과), 종료 인터럽트 실패, 제출 유실 — 에서 같은 트랜잭션에 `NOTE_RECORDING_PURGE` 행 둘(즉시 + lease 만료 뒤 5분)을 쓴다(`RecordingPurgeHandler`). 전이는 잡 행 잠금 아래 `hasResult`·단계로 한 번이라 중복 웹훅·재시도·늦은 실패는 행을 더 안 만든다. payload 는 `jobId`·`cause`·`requestedAt`.
- `RecordingPurgeDispatcher` 가 `notes/{id}/sessions/`·`notes/{id}/merged/` 만 지운다. `share-mails/`·노트 삭제 경로는 그대로. 실패는 재시도 → `outbox.failed.rows{eventType=NOTE_RECORDING_PURGE}`, 성공 로그 「회의 녹음 정리 완료」(objectCount·bytes·lagMs).
- **늦게 봉인된 조각 — 결정: 봉인 시 즉시 삭제.** 잡이 이미 결과를 받았으면 봉인 이벤트(`NoteAudioSealedAfterMeetingEndEvent`)에서 `cause=late_audio` 행을 쓴다. 결과 전이면 뒤에 올 종결이 지운다. S3 30일 만료는 그물.
- 실패로 끝나도 지운다 = 실패 잡 재조립 없음(재시도 불가)을 `RecordingPurgeHandler` KDoc 에 의도로 남김.
- 경합 테스트 `RecordingPurgeIT` 14개: 세 경로(성공·실패·폴링 복구) + 보존 한도·제출 유실·인터럽트·조립 마감, 동시 중복 수신, 수신 ↔ 늦은 실패, 노트 삭제 ↔ 결과 수신 양방향, 늦은 봉인, 옛 작업자 합본 재업로드를 지연 정리가 지움. 디스패처는 공유 PDF·남의 노트·`notes/warmup/` 를 남김.
- 일괄 삭제: `scripts/purge-legacy-recordings.py`(plan → apply → verify, DB 읽기 전용), 절차는 `deploy/app/README.md`.
- 로컬 `./gradlew spotlessCheck build` 통과.

다음: CI → 병합 → 배포 → 일괄 삭제(결과는 이 이슈 댓글).
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1374",
  "uuid": "c267a720-2144-45e8-8fdb-0b4a5c8958cc",
  "title": "회의 음성 삭제 — 화자 분리 종결 뒤 녹음 전용 삭제 · 기존 음성 일괄 삭제",
  "projectMilestone": {
    "id": "2356eab2-c75a-47ad-b0e8-63534172d939",
    "name": "2 · 음성 남기지 않기"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1374/회의-음성-삭제-화자-분리-종결-뒤-녹음-전용-삭제-기존-음성-일괄-삭제",
  "gitBranchName": "feature/app-1374-회의-음성-삭제-화자-분리-종결-뒤",
  "createdAt": "2026-10-22T12:03:55.869Z",
  "updatedAt": "2026-10-22T23:38:04.999Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T15:20:52.189Z",
  "startedAt": "2026-10-22T15:04:50.341Z",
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
    "Feature"
  ],
  "attachments": [
    {
      "id": "47726a99-cc0d-41a8-a60d-a34fe03a4a5b",
      "title": "[APP-1374] 늦게 봉인된 음성은 봉인 시 즉시 삭제로 결정 반영",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/280"
    },
    {
      "id": "5f1b322d-ddec-44ff-937d-c29e763643d7",
      "title": "[APP-1374·1375] 화자 분리가 끝나면 회의 녹음을 지우고 음성 버킷에 30일 수명주기를 건다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/522"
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
      "startedAt": "2026-10-22T12:03:55.869Z",
      "endedAt": "2026-10-22T15:04:50.350Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-22T15:04:50.350Z",
      "endedAt": "2026-10-22T15:20:52.288Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T15:20:52.288Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-69] 데이터 보관 최소화와 계정·워크스페이스 삭제",
  "projectId": "d41297f4-3033-4d2e-a03f-a2232aa2fa54",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [
      {
        "id": "APP-1385",
        "title": "처리방침 · 약관 · 도움말 다시 쓰기와 「이용 통계 보내기」 제거"
      },
      {
        "id": "APP-1376",
        "title": "차다인 님 문의 답변 발송"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1375",
        "title": "heymoa-audio 음성 30일 수명주기와 버킷 정책 강화"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1374",
  "uuid": "c267a720-2144-45e8-8fdb-0b4a5c8958cc",
  "title": "회의 음성 삭제 — 화자 분리 종결 뒤 녹음 전용 삭제 · 기존 음성 일괄 삭제",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-69] 데이터 보관 최소화와 계정·워크스페이스 삭제",
  "projectId": "d41297f4-3033-4d2e-a03f-a2232aa2fa54",
  "parentId": null,
  "createdAt": "2026-10-22T12:03:55.869Z",
  "updatedAt": "2026-10-22T23:38:04.999Z",
  "url": "https://linear.app/minswon/issue/APP-1374/회의-음성-삭제-화자-분리-종결-뒤-녹음-전용-삭제-기존-음성-일괄-삭제"
}
```
