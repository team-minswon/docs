# APP-1338 — 알림 디스패처 — 정책 표 기반 웹 알림·메일 접수와 초대 알림 이전

갱신: 2026-11-14

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1338/알림-디스패처-정책-표-기반-웹-알림메일-접수와-초대-알림-이전)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

초대 알림은 초대를 저장한 트랜잭션 안의 동기 리스너가 만들고, 초대 메일은 아웃박스와 큐로 따로 나간다. 알림 종류마다 이 두 길을 따로 만들어야 하고, 이메일이 없는 사용자는 처리 규칙이 없다. 설정 저장소와 정책 표는 트랙 A의 I08이 이미 만들었다. 이 이슈가 끝나면 알림 요청 하나가 웹 알림 행과 메일 접수를 I08의 설정에 따라 만들고, 새 알림 종류를 정책 표 한 줄로 더할 수 있다. 트랙 B에 속하며 이벤트 스트림(트랙 C)을 기다리지 않는다.

## 하는 것

- [ ] `NotificationRequested`(종류, 수신자, 원본 id, 표시용 payload, `dedupeKey`)와 `core`의 디스패처를 둔다. 같은 `dedupeKey`의 두 번째 생성은 무시한다(`(user_id, dedupe_key)` 유일 제약이 막는다)
- [ ] 설정은 I08의 확인 포트로 읽는다. 필수 알림은 설정을 무시한다
- [ ] 이메일이 없거나 형식이 틀리면 메일만 생략하고 웹 알림은 그대로 만든다. 던지지 않고 INFO 로그 `reason=no_email`만 남긴다
- [ ] **웹 알림을 끈 사람에게는 행을 만들지 않는다.** 꺼져 있는 동안의 사건은 나중에 켜도 소급해서 만들지 않는다(개수와 목록이 같은 기준을 쓴다)
- [ ] 서버 도메인 층 순서에서 `notification`은 `note`·`analysis`보다 아래라 제목을 직접 읽을 수 없다. 낮은 층이 높은 층의 이벤트를 듣는 것은 `shared/application/event`의 이벤트 타입으로 하고, 표시용 값은 원인을 발행하는 쪽이 채운다. 이 규칙을 디스패처 구조에 반영한다
- [ ] 초대 알림을 디스패처로 옮긴다. 초대를 저장한 트랜잭션 안에서 동기로 만들고 던지면 초대도 롤백되는 지금의 의미를 유지한다. 초대 메일은 기존 outbox 경로를 그대로 두고 정책 표에 필수로 등록한다
- [ ] 서버 제품 사건 `notification_created`(`type`)를 `ProductEventName`에 등록하고 보낸다. `notification_mail_skipped`(`kind`, `reason`)는 I24가 등록한 이름을 쓴다
- [ ] 리스너를 더하는 만큼 `EventListenerTimingBaselineTest` 기준을 같은 PR에서 고친다

## 안 하는 것

* 설정 저장소와 API: I08(트랙 A)
* 새 알림 종류의 생산: 분석 완료는 I22. 중지 리마인더와 자동 종료 안내는 알림 행을 만들지 않고 메일만이다(I17, I30)
* `notifications.changed` 힌트: 트랙 C의 I29가 원천에 붙인다
* 메일 레이아웃: I11. 수신거부: I13. 초대 메일 경로의 재작성

## 완료 기준

- [ ] 초대를 만들면 알림 행이 정확히 하나 생기고 같은 키의 재생성은 무시된다. 알림 생성이 던지면 초대도 롤백된다(기존 테스트가 유지된다)
- [ ] 테스트용 가짜 종류를 정책 표에 한 줄 더하는 것만으로 알림 행이 만들어지고, DB 마이그레이션과 조회 쿼리 변경이 필요 없다(테스트)
- [ ] 필수 종류는 어떤 설정 값에서도 만들어지고, 선택 종류는 설정 값(기본값 포함)을 따른다(표 테스트)
- [ ] 웹 알림을 끈 사용자에게 행이 만들어지지 않고, 나중에 켜도 그 사이의 사건이 생기지 않는다(테스트)
- [ ] 이메일이 없는 수신자에게 웹 알림은 만들어지고 메일 접수는 생략되며 `reason=no_email`이 남는다(테스트)
- [ ] 이벤트가 `ProductEventName`에 등록된 이름으로만 나가고 속성에 이메일·이름·제목·noteId가 없다(테스트)
- [ ] **활성화 게이트**: 새 알림 종류를 만드는 코드는 호환 reader(I05)가 서버 전체에 배포된 뒤에만 켠다. 이 이슈가 배포돼도 새 종류는 만들어지지 않는다
- [ ] `./gradlew spotlessCheck build`가 통과한다

---

* 선행: <issue id="3153e1be-6176-4749-86fe-cb890c1c2dec" label="APP-1332" href="https://linear.app/minswon/issue/APP-1332/%EC%95%8C%EB%A6%BC-%EC%A0%80%EC%9E%A5%EC%86%8C-%ED%98%B8%ED%99%98-%EB%8B%A8%EA%B3%84-payload-%EC%A4%91%EB%B3%B5-%EB%B0%A9%EC%A7%80-%ED%82%A4-%EC%A2%85%EB%A5%98-%EC%A0%9C%EC%95%BD-%EC%A0%9C%EA%B1%B0-%EB%A1%A4%EB%B0%B1-%ED%95%98%ED%95%9C" /> (PRO-67-I05), <issue id="4449beeb-8ab1-44f0-93bd-69c0f66764dc" label="APP-1303" href="https://linear.app/minswon/issue/APP-1303/%EC%95%8C%EB%A6%BC-%EC%84%A4%EC%A0%95-%EC%A0%80%EC%9E%A5%EC%86%8C%EC%99%80-%EC%A0%95%EC%B1%85-%ED%91%9C-%EC%84%9C%EB%B2%84" /> (PRO-67-I08), <issue id="44e4645f-fc96-47ae-8afd-578d478cab8c" label="APP-1308" href="https://linear.app/minswon/issue/APP-1308/%EC%95%8C%EB%A6%BC%EB%A9%94%EC%9D%BC-%EC%84%9C%EB%B2%84-%EC%A0%9C%ED%92%88-%EC%82%AC%EA%B1%B4-%EB%93%B1%EB%A1%9D" /> (PRO-67-I24)
* 후속: <issue id="e2f989e4-39e9-48c0-9e05-36636eaefd69" label="APP-1342" href="https://linear.app/minswon/issue/APP-1342/검토할-결과가-준비되었습니다-웹-알림-생성" /> (PRO-67-I22), <issue id="b5fa57b8-96e2-49c2-bb18-67eb3c495876" label="APP-1343" href="https://linear.app/minswon/issue/APP-1343/노트-목록-채팅-알림-멤버십-힌트-원천과-구독-재계산" /> (PRO-67-I29)
* 트랙(마일스톤): B · 알림 개편
* PRD: docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
* 프로젝트 문서: `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/architecture.md`(B), `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/erd.md`, `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/rollout.md`(트랙 B 게이트), `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/observability.md`

Source: PRO-67-I07 · docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/issues/PRO-67-I07-server-notification-dispatcher.md` @ `1b02d393`
```

### Linear 댓글 원문

#### 댓글 1b270d5e-f002-438c-8b42-2b54f531a64d

```json
{
  "id": "1b270d5e-f002-438c-8b42-2b54f531a64d",
  "attachments": [],
  "createdAt": "2026-10-22T01:03:46.860Z",
  "updatedAt": "2026-10-22T01:03:46.831Z",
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
- 백필 재실행 영향 0행·0행(이미 Flyway 가 모두 채움)
- 배포 뒤 30분 안에 초대가 없어 디스패처 경유 초대 알림 로그(`알림 생성 완료`)는 아직 관측 못 함. 다음 초대 때 확인
- 검토 결과 준비 알림은 플래그 꺼짐 — I09·I23 뒤 켬
```

#### 댓글 1e54f21f-bbea-431a-97d7-190688f98feb

```json
{
  "id": "1e54f21f-bbea-431a-97d7-190688f98feb",
  "attachments": [],
  "createdAt": "2026-10-22T00:46:36.711Z",
  "updatedAt": "2026-10-22T00:46:36.682Z",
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
- `shared` 이벤트 `NotificationRequested`(원인 쪽이 payload 를 채움, `dedupeKey = <종류>:<원본 id>`)와 동기 `NotificationDispatcher`. 웹으로 받지 않으면 행 없음, 중복은 `ON CONFLICT DO NOTHING`
- 초대 알림을 이 길로 옮겼습니다. 「알림이 던지면 초대도 롤백」 기존 시험 유지, 초대 메일은 outbox 그대로
- 제품 사건 `notification_created(type)` 등록·발행. 리스너 기준선·architecture 규칙 문장 갱신

**안 된 것 / 설계와 달라진 것(③)**
- **메일 분기와 `reason=no_email` 은 만들지 않았습니다.** 지금 메일이 있는 종류는 모두 각자 길이 있어(초대=outbox, 중지 회의=후속 행) 디스패처로 메일을 접수하는 종류가 없습니다. 첫 메일 종류가 디스패처로 올 때 더합니다
- 「가짜 종류 한 줄」 시험은 정책 표가 enum 이라 시험용 종류를 끼울 수 없어, 실제 새 종류 `ANALYSIS_READY` 가 마이그레이션·조회 변경 없이 행이 되는 것으로 대신했습니다
```

#### 댓글 afa402c2-4ad9-4b84-bdab-1bbdedea21db

```json
{
  "id": "afa402c2-4ad9-4b84-bdab-1bbdedea21db",
  "attachments": [],
  "createdAt": "2026-10-21T23:44:23.734Z",
  "updatedAt": "2026-10-21T23:44:23.700Z",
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
착수합니다. 선행 APP-1303·1308은 Done, APP-1332는 같은 PR 안에서 풉니다(`feature/app-1332-notification-revamp`).

순서: ① `shared/application/event`에 `NotificationRequested`, `core`에 디스패처 → ② I08 정책 표·설정 확인 포트 연결(필수는 설정 무시, 웹 끔이면 행 없음) → ③ 초대 알림을 디스패처로 옮기되 초대 트랜잭션 안 동기·롤백 의미 유지 → ④ `notification_created` 사건 → ⑤ 리스너 기준 목록 갱신과 표 테스트.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1338",
  "uuid": "4d3f04b0-7b06-4962-a10d-7af35938a96e",
  "title": "알림 디스패처 — 정책 표 기반 웹 알림·메일 접수와 초대 알림 이전",
  "projectMilestone": {
    "id": "e9e80485-0796-4c78-80c9-9a327c562cb1",
    "name": "B · 알림 개편"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1338/알림-디스패처-정책-표-기반-웹-알림메일-접수와-초대-알림-이전",
  "gitBranchName": "feature/app-1338-알림-디스패처-정책-표-기반-웹",
  "createdAt": "2026-10-21T23:37:46.891Z",
  "updatedAt": "2026-10-22T01:03:56.959Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T01:03:56.927Z",
  "startedAt": "2026-10-21T23:44:07.662Z",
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
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-21T23:37:46.891Z",
      "endedAt": "2026-10-21T23:44:07.690Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-21T23:44:07.690Z",
      "endedAt": "2026-10-22T01:03:56.952Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T01:03:56.952Z",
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
      },
      {
        "id": "APP-1342",
        "title": "「검토할 결과가 준비되었습니다」 웹 알림 생성"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-1332",
        "title": "알림 저장소 호환 단계 — payload · 중복 방지 키 · 종류 제약 제거 · 롤백 하한"
      }
    ],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1338",
  "uuid": "4d3f04b0-7b06-4962-a10d-7af35938a96e",
  "title": "알림 디스패처 — 정책 표 기반 웹 알림·메일 접수와 초대 알림 이전",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
  "projectId": "e674d366-83d9-404f-84d9-c9182df53b11",
  "parentId": null,
  "createdAt": "2026-10-21T23:37:46.891Z",
  "updatedAt": "2026-10-22T01:03:56.959Z",
  "url": "https://linear.app/minswon/issue/APP-1338/알림-디스패처-정책-표-기반-웹-알림메일-접수와-초대-알림-이전"
}
```
