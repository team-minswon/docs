# APP-1332 — 알림 저장소 호환 단계 — payload · 중복 방지 키 · 종류 제약 제거 · 롤백 하한

갱신: 2026-11-14

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1332/알림-저장소-호환-단계-payload-중복-방지-키-종류-제약-제거-롤백-하한)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

`notifications.type`은 DB CHECK(`ck_notifications_type`)로 `WORKSPACE_INVITATION` 하나에 고정돼 있고, 엔티티는 종류를 enum 문자열로 읽으며, 읽기 모델은 초대·워크스페이스·초대자를 inner join한다. 새 종류를 만들면 롤링 배포 중 옛 인스턴스가, 그리고 새 종류 행이 생긴 뒤 옛 판으로 되돌린 서버가 새 종류 문자열을 읽지 못한다(운영 ECS는 롤링 배포이고 롤백도 같은 방식이다). 이 이슈는 알림 저장소 전환의 첫 단계로, 사용자에게 보이는 변화 없이 스키마와 읽기 코드를 새 종류에 호환되게 만든다. 이 이슈가 끝나도 새 종류는 만들어지지 않는다. 트랙 B에 속하며 트랙 A와 C를 기다리지 않는다.

## 하는 것

- [ ] Flyway 마이그레이션: `notifications`에 `payload jsonb`(null 허용)와 `dedupe_key`(null 허용)를 더하고 `ck_notifications_type`을 없앤다. `UNIQUE (user_id, dedupe_key)`를 건다(`NULL`끼리는 충돌하지 않아 옛 행에 영향이 없다). `payload` 크기 상한 CHECK와 안 읽은 행 부분 인덱스 `(user_id) WHERE read_at IS NULL`을 같이 더한다(인덱스 생성은 `lock_timeout`을 앞에 둔다)
- [ ] 도메인 `Notification`과 엔티티가 `payload`·`dedupe_key`를 갖는다. 새로 만드는 초대 알림은 지금처럼 만들되 `payload`·`dedupe_key`를 채울 수 있는 길을 열어 둔다(실제 채움은 I07)
- [ ] 알 수 없는 종류를 만나도 목록·읽음 처리 요청이 깨지지 않게 읽는다. 옛 코드는 알 수 없는 종류 문자열을 가진 행을 불러오는 순간 예외가 날 것으로 추정한다(실행으로 확인하지 못했다). 알 수 없는 종류는 목록에 내지 않거나 일반 표시로 낸다(spec에서 정한다)
- [ ] 종류를 하나로 못박은 곳을 함께 고친다: `ExposedEnumContractTest`의 종류 고정, `NotificationControllerDocsTest`의 종류·초대 필드 기술, 도메인 `NotificationType`·팩토리, 픽스처(`Fixtures`)
- [ ] 이 배포에서는 새 종류를 만들지 않는다. **새 종류의 생산은 호환 reader가 서버 전체(모든 인스턴스)에 나간 것을 확인한 뒤에만 켠다**(활성화 게이트, `rollout.md`)
- [ ] **롤백 하한**을 배포 점검표에 적는다: 새 종류 행이 한 건이라도 생긴 뒤에는 이 이슈의 호환 reader보다 오래된 server 판으로 되돌리지 않는다. 옛 판은 알 수 없는 종류의 행을 불러오는 순간 enum 변환 실패로 목록·읽음 요청이 500이 될 것으로 추정한다(실행으로 확인하지 못했다)

## 안 하는 것

* 응답 DTO에서 `invitation`을 선택 필드로 바꾸는 계약 변경: I06(필수 필드를 지우는 변경은 새 web이 나간 뒤에 한다)
* 기존 행 백필, 목록·개수 조회 전환, API 확장: I06
* 정책 표·디스패처·초대 알림 이전: I07
* 새 종류의 생산: I07, I22

## 완료 기준

- [ ] 로컬에서 마이그레이션이 적용되고 기존 `notifications` 행이 그대로 남는다
- [ ] 이전 판의 코드(롤링 중 옛 인스턴스를 흉내 낸 테스트)가 새 스키마에서 초대 알림을 만들고 읽는다
- [ ] DB에 알 수 없는 종류의 행을 직접 넣어도 `GET /v1/notifications`와 `PUT /v1/notifications/{id}/read`가 500이 아니다(테스트)
- [ ] 롤백 시험: 새 종류의 행을 넣은 상태에서 이 이슈 이전 판의 코드로 단일 조회·읽음을 해 보고, 실패하면 그 결과(옛 판은 롤백 하한 아래라는 근거)를 이슈 완료 댓글에 적는다
- [ ] `(user_id, dedupe_key)`가 같은 두 행은 둘째가 거절된다(테스트)
- [ ] `./gradlew spotlessCheck build`가 통과한다

## 위험과 열린 질문

* 기존 알림 행 수와 숨겨진 미읽음 수는 아직 세지 않았다(`미확인`). 이 이슈 착수 때 `docs/migration.md`의 질의 1을 읽기 전용으로 돌려 기록한다. 결과는 I06의 처리 방침을 정한다.

---

* 선행: 없음
* 후속: <issue id="f96dd992-39bb-4e88-9969-b8de6ccf6005" label="APP-1337" href="https://linear.app/minswon/issue/APP-1337/알림-읽기-모델-전환-원본-조인-제거-서버-필터-기준-시각-모두-읽음-개수-조회" /> (PRO-67-I06), <issue id="4d3f04b0-7b06-4962-a10d-7af35938a96e" label="APP-1338" href="https://linear.app/minswon/issue/APP-1338/알림-디스패처-정책-표-기반-웹-알림메일-접수와-초대-알림-이전" /> (PRO-67-I07)
* 트랙(마일스톤): B · 알림 개편
* PRD: docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
* 프로젝트 문서: `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/migration.md`(1단계), `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/erd.md`

Source: PRO-67-I05 · docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/issues/PRO-67-I05-server-notification-store-compat.md` @ `1b02d393`
```

### Linear 댓글 원문

#### 댓글 e4606425-411a-402e-a800-2d46633ba16e

```json
{
  "id": "e4606425-411a-402e-a800-2d46633ba16e",
  "attachments": [],
  "createdAt": "2026-10-22T01:03:42.213Z",
  "updatedAt": "2026-10-22T01:03:42.129Z",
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
⑤ 운영 배포 완료 (2026-10-22 KST)

- PR: https://github.com/team-minswon/heymoa-server/pull/506 (dev `d71b313d`)
- 운영 td: heymoa-server:122(`7254c4c2`) → **:123**(`d71b313d`), 롤아웃 COMPLETED·2/2·failedTasks 0, 배포 뒤 server ERROR 0
- Flyway `20261022.0845`·`0846`·`0847` 성공
- 배포 전 읽기(migration.md): 질의 1 hidden_total 0·hidden_unread 0, 질의 2 중복 0행. 알림 행 35개(전부 WORKSPACE_INVITATION)
- 배포 뒤 `V20261022_0846` 두 UPDATE 재실행: 영향 0행·0행. payload/dedupe_key NULL 0, 질의 3 = 0
- 리마인더(`reminder_consume`·`reminder_produce`)·자동 종료(`auto_end_execute`) 켜짐 그대로, `MEETING_FOLLOWUP_DRY_RUN=false` 유지
- 검토 결과 준비 알림은 플래그 꺼짐 — I09·I23 뒤 켬(`analysis_ready_produce` 행 없음)
- web `124e7721` main 반영(Vercel Production success)
```

#### 댓글 e388e3b5-60a8-422a-a788-87694cd1469d

```json
{
  "id": "e388e3b5-60a8-422a-a788-87694cd1469d",
  "attachments": [],
  "createdAt": "2026-10-22T00:46:27.819Z",
  "updatedAt": "2026-10-22T00:46:27.787Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/506 (미병합)

**된 것**
- `V20261022_0845`: `payload jsonb`·`dedupe_key`·`(user_id, dedupe_key)` 유일·미읽음 부분 인덱스, `ck_notifications_type` 제거(`lock_timeout 5s`). 롤백 하한과 확인 질의를 마이그레이션 주석과 PR 점검표에 적었습니다
- 엔티티가 종류를 문자열로 읽습니다. 모르는 종류는 목록·개수에서 빠지고 단일 읽음 처리는 됩니다(`NotificationStoreCompatIT`: 옛 인스턴스 INSERT·모르는 종류·유일 키)
- **롤백 시험(실행함)**: origin/dev `e4f335a0` 코드에 `ANALYSIS_READY` 행을 넣고 돌렸습니다. 목록은 성공(inner join 이 거름), 단일 읽음 처리는 `InvalidDataAccessApiUsageException: No enum constant ...NotificationType.ANALYSIS_READY` 로 실패(500) — 옛 판은 롤백 하한 아래입니다

**안 된 것**
- 운영 기준선(질의 1) 측정: 운영 DB 접근 금지라 세지 않았습니다. 배포 전 점검표 항목입니다

**설계와 달라진 것**
- 없습니다(「알 수 없는 종류」는 목록에서 빼는 쪽을 골랐습니다)
```

#### 댓글 5027c67f-dd06-45a9-9142-926e1c2a1af7

```json
{
  "id": "5027c67f-dd06-45a9-9142-926e1c2a1af7",
  "attachments": [],
  "createdAt": "2026-10-21T23:44:18.374Z",
  "updatedAt": "2026-10-21T23:44:18.348Z",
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
착수합니다. 브랜치 `feature/app-1332-notification-revamp`(origin/dev `e4f335a0`)에서 트랙 B 서버 묶음(APP-1332·1337·1338·1342)을 한 PR로 올리고 이슈마다 커밋을 나눕니다.

순서: ① Flyway(`payload jsonb`·`dedupe_key`·CHECK 제거·`(user_id, dedupe_key)` 유일·미읽음 부분 인덱스) → ② 엔티티가 종류를 문자열로 읽어 알 수 없는 종류에도 목록·읽음이 500이 나지 않게 → ③ `ExposedEnumContractTest`·DocsTest·Fixtures 정리 → ④ 옛 판 흉내·알 수 없는 종류·유일 제약 테스트.

운영 DB 기준선 질의(`migration.md` 질의 1)는 이 세션에서 돌리지 않습니다(운영 DB 접근 금지 지시). 감독이 사람 허락 아래 읽기 전용으로 셀 항목으로 넘깁니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1332",
  "uuid": "3153e1be-6176-4749-86fe-cb890c1c2dec",
  "title": "알림 저장소 호환 단계 — payload · 중복 방지 키 · 종류 제약 제거 · 롤백 하한",
  "projectMilestone": {
    "id": "e9e80485-0796-4c78-80c9-9a327c562cb1",
    "name": "B · 알림 개편"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1332/알림-저장소-호환-단계-payload-중복-방지-키-종류-제약-제거-롤백-하한",
  "gitBranchName": "feature/app-1332-알림-저장소-호환-단계-payload-중복",
  "createdAt": "2026-10-21T23:36:11.349Z",
  "updatedAt": "2026-10-22T01:03:42.129Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T00:50:09.355Z",
  "startedAt": "2026-10-21T23:44:04.125Z",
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
      "id": "a473da5c-fc07-4e8f-89c6-a607e3d9b07e",
      "title": "[APP-1332·1337·1338·1342] 알림 저장소 호환·읽기 모델·디스패처·검토 결과 준비 알림",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/506"
    },
    {
      "id": "ee74b0b4-6a9b-4624-bb72-e0a1ef056bcd",
      "title": "[APP-1337·1342] 계약 미러: 알림 목록 필터·개수·모두 읽음과 ANALYSIS_READY",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/262"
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
      "startedAt": "2026-10-21T23:36:11.349Z",
      "endedAt": "2026-10-21T23:44:04.161Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-21T23:44:04.161Z",
      "endedAt": "2026-10-22T00:50:09.374Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T00:50:09.374Z",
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
        "id": "APP-1338",
        "title": "알림 디스패처 — 정책 표 기반 웹 알림·메일 접수와 초대 알림 이전"
      },
      {
        "id": "APP-1337",
        "title": "알림 읽기 모델 전환 — 원본 조인 제거 · 서버 필터 · 기준 시각 모두 읽음 · 개수 조회"
      }
    ],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1332",
  "uuid": "3153e1be-6176-4749-86fe-cb890c1c2dec",
  "title": "알림 저장소 호환 단계 — payload · 중복 방지 키 · 종류 제약 제거 · 롤백 하한",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
  "projectId": "e674d366-83d9-404f-84d9-c9182df53b11",
  "parentId": null,
  "createdAt": "2026-10-21T23:36:11.349Z",
  "updatedAt": "2026-10-22T01:03:42.129Z",
  "url": "https://linear.app/minswon/issue/APP-1332/알림-저장소-호환-단계-payload-중복-방지-키-종류-제약-제거-롤백-하한"
}
```
