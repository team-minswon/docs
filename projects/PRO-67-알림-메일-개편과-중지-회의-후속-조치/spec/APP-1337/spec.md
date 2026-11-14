# APP-1337 — 알림 읽기 모델 전환 — 원본 조인 제거 · 서버 필터 · 기준 시각 모두 읽음 · 개수 조회

갱신: 2026-11-14

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1337/알림-읽기-모델-전환-원본-조인-제거-서버-필터-기준-시각-모두-읽음-개수-조회)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

알림 목록과 안 읽은 개수는 초대·워크스페이스·초대자를 inner join해서 읽는다. 원본이 지워지면 알림이 목록에서 사라지고, 읽음만 있어서 모두 읽음·안 읽음만 보기·개수만 가져오기가 없으며, 쪽당 50개가 고정이다. 알림은 지우지 않고 읽음·안 읽음으로 쌓아 두기로 했고(원본과 외래키·연쇄 삭제로 잇지 않는다), 알림 개수는 폴링도 푸시도 없다. 이 이슈가 끝나면 알림 행이 원본과 무관하게 목록에 남고, web이 필터·모두 읽음·개수 조회를 쓸 수 있다. 트랙 B에 속하며 이벤트 스트림(트랙 C)을 기다리지 않는다. 힌트(`notifications.changed`)는 스트림이 생긴 뒤 I29가 이 이슈의 원천에 붙인다.

## 하는 것

- [ ] 기존 행 백필(Flyway): `dedupe_key = WORKSPACE_INVITATION:<resource_id>`, `payload`에 초대 id·워크스페이스 id·이름·초대자 id를 채운다. 원본이 사라진 행은 `payload`를 비워 두고 일반 문구로 보이게 한다. 사람 이름은 담지 않는다. 멱등이고, 롤링이 끝난 뒤 같은 갱신을 한 번 더 돌리는 절차를 배포 점검표에 적는다
- [ ] 목록과 개수 조회에서 원본 inner join을 없앤다. 알림 행을 먼저 읽고 종류별로 필요한 원본만 배치 조회(또는 outer join)해 붙인다. 초대 카드는 초대 상태와 초대자의 워크스페이스 표시 이름이 살아 있는 값이어야 하므로 초대 종류만 원본을 읽고, 원본이 없으면 payload의 표시용 값만 낸다. 응답에서 `invitation`은 초대 행에 한해 지금처럼 채워 옛 web이 깨지지 않게 하고 새 종류 행에는 `payload`를 채운다. **옛 web 번들에는 새 종류 행을 내지 않는다**: 새 web이 요청에 붙이는 스키마 표식(이름은 spec, 예: `schema=2`)이 있을 때만 새 종류를 목록과 개수에 포함한다. 옛 번들이 열린 탭이 새 종류 행을 만나 목록 전체를 못 읽는 일을 막기 위해서다 목록과 개수가 같은 기준을 쓴다. `payload`·`dedupe_key`가 비어 있는 옛 초대 행도 폴백으로 보여 준다
- [ ] `GET /v1/notifications`에 `limit`과 `filter`(`ALL`·`UNREAD`·`ACTION_REQUIRED`)를 더한다. 필터는 페이지를 자르기 전에 적용하고 `(createdAt, id)` 복합 커서를 유지한다. 기존 응답 필드는 그대로 두고 `payload`를 더한다
- [ ] `GET /v1/notifications/unread-count`와 `PUT /v1/notifications/read`를 더한다. **모두 읽음은 요청이 싣는 기준 시각(**`upTo`**, 목록 응답이 서버 시각으로 내려준 값)까지 만든 알림만 읽음으로 바꾼다.** 요청 뒤에 도착한 알림은 읽음이 되지 않는다. 멱등이다
- [ ] 백필 전에 숨겨진 미읽음 수를 읽기 전용으로 세어 기록하고, 많으면 처리 방침(읽음 처리 등)을 정한다
- [ ] 계약 산출물을 갱신한다: `./gradlew clean openapi3`

## 안 하는 것

* 스키마 호환 단계: I05
* `notifications.changed` 힌트(생성·읽음·초대 처리): 스트림 이후 트랙 C의 I29
* 알림 생성: I07
* 알림 설정 저장소: I08(트랙 A). 알림 설정 화면: I10
* 알림 삭제, 안 읽음·처리 필요 외의 필터

## 완료 기준

- [ ] 원본 초대를 지워도 알림이 목록에 남는다(표시는 payload 기준, 이동 불가 정보 포함)(테스트)
- [ ] 같은 사용자의 `unread-count`와 `filter=UNREAD`를 끝까지 따라간 항목 수가 같다(테스트)
- [ ] `filter=ACTION_REQUIRED`는 대기 중인 초대만 낸다. 「더 보기」로 뒤쪽 페이지를 받아도 빠지는 항목이 없다(테스트)
- [ ] `PUT /v1/notifications/read`를 두 번 불러도 같은 결과다(테스트)
- [ ] 모두 읽음이 기준 시각 뒤에 도착한 알림을 읽음으로 바꾸지 않는다(테스트)
- [ ] 옛 web 번들의 응답 스키마(고정 픽스처)로 새 서버 응답을 해석해도 실패하지 않는다. 새 종류 행은 스키마 표식이 없는 요청에는 나오지 않는다(호환 테스트)
- [ ] `docs/migration.md`의 검산 질의 1\~3의 결과를 이슈 완료 댓글에 기록한다
- [ ] `./gradlew spotlessCheck build`가 통과한다. 계약 미러 커밋 SHA를 남긴다

## 위험과 열린 질문

* 조인을 없애면 숨어 있던 미읽음이 배지에 나타난다. 개수를 모르는 상태에서 착수하지 않는다(`docs/risks.md`).

---

* 선행: <issue id="3153e1be-6176-4749-86fe-cb890c1c2dec" label="APP-1332" href="https://linear.app/minswon/issue/APP-1332/%EC%95%8C%EB%A6%BC-%EC%A0%80%EC%9E%A5%EC%86%8C-%ED%98%B8%ED%99%98-%EB%8B%A8%EA%B3%84-payload-%EC%A4%91%EB%B3%B5-%EB%B0%A9%EC%A7%80-%ED%82%A4-%EC%A2%85%EB%A5%98-%EC%A0%9C%EC%95%BD-%EC%A0%9C%EA%B1%B0-%EB%A1%A4%EB%B0%B1-%ED%95%98%ED%95%9C" /> (PRO-67-I05)
* 후속: <issue id="7fa61c61-8954-4a13-9629-21c62d391d0a" label="APP-1340" href="https://linear.app/minswon/issue/APP-1340/사이드바-알림-모달-초대-처리-서버-필터-60초-개수-폴링" /> (PRO-67-I09), <issue id="b5fa57b8-96e2-49c2-bb18-67eb3c495876" label="APP-1343" href="https://linear.app/minswon/issue/APP-1343/노트-목록-채팅-알림-멤버십-힌트-원천과-구독-재계산" /> (PRO-67-I29)
* 트랙(마일스톤): B · 알림 개편
* PRD: docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
* 프로젝트 문서: `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/migration.md`(2\~4단계, 검산), `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/contract.md`(알림 목록과 읽음), `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/erd.md`

Source: PRO-67-I06 · docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/issues/PRO-67-I06-server-notification-read-model.md` @ `1b02d393`
```

### Linear 댓글 원문

#### 댓글 5f283423-eea7-4919-a49f-4c0a435d3125

```json
{
  "id": "5f283423-eea7-4919-a49f-4c0a435d3125",
  "attachments": [],
  "createdAt": "2026-10-22T01:03:44.261Z",
  "updatedAt": "2026-10-22T01:03:44.232Z",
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
- 운영 td: heymoa-server:**123**(`d71b313d`), 롤아웃 COMPLETED·2/2, ERROR 0
- 백필: Flyway `V20261022_0846` 성공, 배포 뒤 같은 두 UPDATE 재실행 영향 0행·0행. 질의 1 = 0/0, 질의 2 = 0, 질의 3 = 0(35행 전부 payload·dedupe_key 채워짐)
- 검토 결과 준비 알림은 플래그 꺼짐 — I09·I23 뒤 켬
```

#### 댓글 922a60a1-b769-4798-a322-a23861df792f

```json
{
  "id": "922a60a1-b769-4798-a322-a23861df792f",
  "attachments": [],
  "createdAt": "2026-10-22T00:46:31.822Z",
  "updatedAt": "2026-10-22T00:46:31.778Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/506 (미병합) · 계약 미러 https://github.com/team-minswon/docs/pull/262 (`7fd6424a`, 153경로)

**된 것**
- inner join 제거, 초대만 outer join. `limit`(1~100, 기본 50)·`filter`·스키마 표식 `schema=2`, 응답 `payload`·`serverTime`, `GET /v1/notifications/unread-count`, `PUT /v1/notifications/read`(`{upTo}` → `{readCount}`, 지금보다 뒤는 지금으로)
- 표식이 없으면 옛 기준(원본이 살아 있는 초대만)이라 옛 번들 응답이 이전과 같습니다
- 백필 `V20261022_0846`(NULL 칸만, 중복 `(user, resource)` 는 먼저 만든 행만 키). 롤링 뒤 재실행 절차를 점검표에 적었습니다
- `NotificationReadModelIT`: 원본 삭제 뒤 목록·옛 번들 제외, 개수=안 읽음 끝까지, 처리 필요 쪽 넘김, 기준 시각 모두 읽음 멱등

**안 된 것**
- 검산 질의 1~3 운영 결과: 운영 DB 접근 금지라 미측정

**설계와 달라진 것**
- 원본이 지워진 초대 알림은 표식 있는 요청에만 `invitation=null` 로 나옵니다(옛 번들은 계속 빠짐)
```

#### 댓글 41107026-eafc-464e-946c-c466e662c56b

```json
{
  "id": "41107026-eafc-464e-946c-c466e662c56b",
  "attachments": [],
  "createdAt": "2026-10-21T23:44:21.071Z",
  "updatedAt": "2026-10-21T23:44:21.036Z",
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
착수합니다. APP-1332와 같은 브랜치·PR(`feature/app-1332-notification-revamp`)에서 이어서 합니다.

순서: ① 백필 Flyway(멱등, NULL 칸만) → ② 목록·개수에서 inner join 제거, 초대만 outer join으로 살아 있는 값 → ③ `limit`·`filter`·스키마 표식, `unread-count`, `PUT /v1/notifications/read`(`upTo`) → ④ 호환·필터·멱등 테스트 → ⑤ `clean openapi3`와 docs 미러 PR(병합하지 않음).

숨은 미읽음 수 측정은 운영 DB 접근이 막혀 있어 이 세션에서 하지 않습니다. 배포 전 감독이 확인할 항목으로 PR에 적습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1337",
  "uuid": "f96dd992-39bb-4e88-9969-b8de6ccf6005",
  "title": "알림 읽기 모델 전환 — 원본 조인 제거 · 서버 필터 · 기준 시각 모두 읽음 · 개수 조회",
  "projectMilestone": {
    "id": "e9e80485-0796-4c78-80c9-9a327c562cb1",
    "name": "B · 알림 개편"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1337/알림-읽기-모델-전환-원본-조인-제거-서버-필터-기준-시각-모두-읽음-개수-조회",
  "gitBranchName": "feature/app-1337-알림-읽기-모델-전환-원본-조인-제거",
  "createdAt": "2026-10-21T23:37:22.710Z",
  "updatedAt": "2026-10-22T01:03:44.232Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T00:50:03.816Z",
  "startedAt": "2026-10-21T23:44:05.890Z",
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
      "id": "0581dc6c-8c3d-49c1-94d3-b73a248f3edc",
      "title": "[APP-1337·1342] 계약 미러: 알림 목록 필터·개수·모두 읽음과 ANALYSIS_READY",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/262"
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
      "startedAt": "2026-10-21T23:37:22.710Z",
      "endedAt": "2026-10-21T23:44:05.911Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-21T23:44:05.911Z",
      "endedAt": "2026-10-22T00:50:03.919Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T00:50:03.919Z",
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
        "id": "APP-1343",
        "title": "노트 목록 · 채팅 · 알림 · 멤버십 힌트 원천과 구독 재계산"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-1332",
        "title": "알림 저장소 호환 단계 — payload · 중복 방지 키 · 종류 제약 제거 · 롤백 하한"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-1331",
        "title": "사용자 단위 이벤트 스트림 `GET /v1/events` — 권한 재확인 · 연결 수명 · 분석·회의 상태 힌트 원천"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1337",
  "uuid": "f96dd992-39bb-4e88-9969-b8de6ccf6005",
  "title": "알림 읽기 모델 전환 — 원본 조인 제거 · 서버 필터 · 기준 시각 모두 읽음 · 개수 조회",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
  "projectId": "e674d366-83d9-404f-84d9-c9182df53b11",
  "parentId": null,
  "createdAt": "2026-10-21T23:37:22.710Z",
  "updatedAt": "2026-10-22T01:03:44.232Z",
  "url": "https://linear.app/minswon/issue/APP-1337/알림-읽기-모델-전환-원본-조인-제거-서버-필터-기준-시각-모두-읽음-개수-조회"
}
```
