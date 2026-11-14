# APP-1342 — 「검토할 결과가 준비되었습니다」 웹 알림 생성

갱신: 2026-11-14

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1342/검토할-결과가-준비되었습니다-웹-알림-생성)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

회의 분석이 끝나도 화면을 떠난 사람은 알 길이 없다. 자동 종료된 회의는 사용자가 그 순간 보고 있지 않으므로 결과 준비를 알림으로 알려야 한다. 알림 문구는 「분석 완료」가 아니라 「검토할 결과가 준비되었습니다」다. 트리거가 요약이 먼저 준비되는 시점(검토 가능)이고 담당·연결 정보는 이후 채워질 수 있기 때문이다. 이 이슈가 끝나면 분석 흐름이 검토 가능해지는 순간 분석 요청자에게 웹 알림이 노트당 한 번 생긴다. 트랙 B에 속한다. 후속 행(I16)은 트랙 A에서 이미 만들어져 있으므로 자동 종료분 구분(`autoEnded`)을 payload에 싣는다.

## 하는 것

- [ ] 계기는 분석 변경 이벤트(`MeetingAnalysisChangedEvent`)의 흐름이 검토 가능(`REVIEWABLE`)이 되는 것이다. 알림은 이 이벤트를 듣는 `shared/application/event`의 이벤트 타입으로 만든다
- [ ] **표시용 값의 출처를 정한다.** 알림 도메인은 `note`·`analysis`보다 아래 층이라 노트 제목과 워크스페이스 이름을 직접 읽을 수 없고, 지금 이 이벤트에는 노트 id와 흐름만 있다. 이벤트에 값(제목·워크스페이스 이름·수신자)을 싣는 방식과 분석 쪽 리스너가 값을 채운 `NotificationRequested`를 만들어 주는 방식 중 하나를 spec에서 고른다
- [ ] 리스너는 커밋 뒤 + 새 트랜잭션으로 둔다. 이 이벤트는 분석 콜백을 저장하는 트랜잭션 안에서 발행되므로 동기 리스너의 알림 INSERT가 실패하면 분석 콜백 처리 자체가 롤백된다. 대가는 커밋 직후 프로세스가 죽으면 알림 하나를 잃는 것이고 소급 스위퍼는 두지 않는다
- [ ] `dedupe_key = ANALYSIS_READY:<noteId>`로 노트당 한 번만 만든다. 「노트당 한 번」은 **실제로 만들어진 알림이 노트당 한 건**이라는 뜻이다. 웹 알림이 꺼져 있는 동안의 검토 가능 사건은 행을 만들지 않고, 나중에 켜도 소급해서 만들지 않는다. 재분석·재요청으로 다시 만들지 않는다. 과거에 끝난 분석을 소급해 만들지 않는다. 유일 키는 `(user_id, dedupe_key)`다
- [ ] 수신자는 분석 요청 행의 요청자(`requested_by`)로 제안한다(PRD의 열린 결정)
- [ ] payload에는 워크스페이스 id·이름, 노트 id·제목, 자동 종료 여부(`autoEnded`)와 자동 종료일 때 중지 영업일 수를 담는다. 자동 종료 여부는 후속 행(`auto_end_status=ENDED`)을 노트 id로 조회해 안다. 문장은 담지 않는다. 제목·워크스페이스 이름은 알림이 만들어진 순간의 사본이며 노트를 지워도 지우지 않는다(처리방침 개정에서 고지)
- [ ] 정책 표(I08)에 웹 선택 알림 종류 `ANALYSIS_READY`를 더한다(메일 없음, 기본값 웹 켜짐). 생산은 DB 운영 플래그로 켜고 끈다. **호환 reader(I05)가 서버 전체에 나가고 새 종류를 그릴 수 있는 web(I23)이 배포된 뒤에만 켠다**(활성화 게이트, `rollout.md`)
- [ ] 리스너를 더하므로 이벤트 리스너 기준 목록에 줄을 더하고, `MeetingAnalysisChangedEvent`의 발행 줄이 적은 「받는 쪽은 노트 토픽 리스너뿐」 문장을 고친다

## 안 하는 것

* 알림 행의 렌더링·이동·자동 읽음: I23
* 분석 실패 알림, 분석 완료 메일, 자동 종료 안내 메일
* 디스패처: I07. 정책 표와 설정 저장소: I08
* `notifications.changed` 힌트: 트랙 C의 I29

## 완료 기준

- [ ] 흐름이 검토 가능이 되면 요청자에게 알림이 정확히 한 건 생긴다. 같은 노트의 재분석에서는 생기지 않는다(테스트)
- [ ] 자동 종료된 노트의 알림은 `autoEnded`가 참이고 중지 영업일 수를 담는다. 일반 종료는 거짓이다(테스트)
- [ ] 웹 알림을 끈 사용자에게는 행이 생기지 않고, 켠 뒤에도 그 사이 사건으로 행이 생기지 않는다(테스트)
- [ ] 알림 생성이 실패해도 분석 콜백 저장이 롤백되지 않는다(테스트)
- [ ] 요청자가 설정에서 웹 알림을 껐으면 설정을 따른다(테스트)
- [ ] payload에 사람 이름이 없다. 소급해서 만든 알림이 없다
- [ ] 이벤트 리스너 기준 목록이 갱신돼 `EventListenerTimingBaselineTest`가 통과한다. `./gradlew spotlessCheck build`가 통과한다

## 위험과 열린 질문

* 담당·기한은 화자 분리 뒤 보강될 수 있다. 이 내부 처리 순서는 알림 문구에 쓰지 않는다. 알림 시점은 기존 「검토 가능」 판정을 따른다.

---

* 선행: <issue id="4d3f04b0-7b06-4962-a10d-7af35938a96e" label="APP-1338" href="https://linear.app/minswon/issue/APP-1338/%EC%95%8C%EB%A6%BC-%EB%94%94%EC%8A%A4%ED%8C%A8%EC%B2%98-%EC%A0%95%EC%B1%85-%ED%91%9C-%EA%B8%B0%EB%B0%98-%EC%9B%B9-%EC%95%8C%EB%A6%BC%EB%A9%94%EC%9D%BC-%EC%A0%91%EC%88%98%EC%99%80-%EC%B4%88%EB%8C%80-%EC%95%8C%EB%A6%BC-%EC%9D%B4%EC%A0%84" /> (PRO-67-I07), <issue id="9884bc21-ce5a-4404-ae8f-9dd1b60f93c5" label="APP-1307" href="https://linear.app/minswon/issue/APP-1307/%EC%A4%91%EC%A7%80-%ED%9A%8C%EC%9D%98-%ED%9B%84%EC%86%8D-%ED%96%89-%ED%9B%84%EB%B3%B4-%EC%8A%A4%EC%BA%94-%EC%98%81%EC%97%85%EC%9D%BC-%EA%B8%B0%ED%95%9C-%EC%8B%9C%ED%97%98-%EB%AA%A8%EB%93%9C-db-%EC%9A%B4%EC%98%81-%ED%94%8C%EB%9E%98%EA%B7%B8" /> (PRO-67-I16)
* 후속: <issue id="f211d0e2-f559-47da-a10d-5ec8833788aa" label="APP-1345" href="https://linear.app/minswon/issue/APP-1345/알림-목록의-검토-결과-준비-행과-자동-읽음" /> (PRO-67-I23)
* 트랙(마일스톤): B · 알림 개편
* PRD: docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
* 프로젝트 문서: `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/architecture.md`(B), `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/erd.md`(payload), `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/risks.md`(수신자, 요약만 먼저 준비된 시점)

Source: PRO-67-I22 · docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/issues/PRO-67-I22-server-analysis-ready-notification.md` @ `1b02d393`
```

### Linear 댓글 원문

#### 댓글 9ec3355e-4caa-4c31-9331-b7d3e8c51579

```json
{
  "id": "9ec3355e-4caa-4c31-9331-b7d3e8c51579",
  "attachments": [],
  "createdAt": "2026-10-22T04:18:57.208Z",
  "updatedAt": "2026-10-22T04:18:57.173Z",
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
**운영 활성화**: 2026-10-22 13:12:51 KST(`updated_at` 04:12:51Z), lab 경유로 `followup_operational_flags` 에 `analysis_ready_produce=true` INSERT. 켜기 전 롤백 하한 질의 `SELECT count(*) FROM notifications WHERE type <> 'WORKSPACE_INVITATION'` = 0. web I09·I23(main `12f82310`, Vercel success) 뒤에 켰다. 다른 플래그(`reminder_produce`·`reminder_consume`·`auto_end_execute` true, `eligible_since`)는 전후 같다.

관찰(13:18 KST까지): 그 사이 분석이 끝난 노트가 없어 `ANALYSIS_READY` 행 0, 관련 로그 없음 — 실제 생성은 아직 미관측.

⚠️ 이제 새 종류 행이 한 건이라도 생기면 #506 이전 server 판으로 되돌리지 않는다.

**끄는 방법**: lab 경유 `UPDATE followup_operational_flags SET enabled=false, updated_at=now() WHERE flag_key='analysis_ready_produce';`(재시작 없음, 이미 만든 행은 남음).
```

#### 댓글 8da27c81-9ebf-4e06-837b-0b552cbfc714

```json
{
  "id": "8da27c81-9ebf-4e06-837b-0b552cbfc714",
  "attachments": [],
  "createdAt": "2026-10-22T01:03:50.143Z",
  "updatedAt": "2026-10-22T01:03:50.100Z",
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
- 운영 td: heymoa-server:**123**(`d71b313d`), 롤아웃 COMPLETED·2/2, ERROR 0. Flyway `0847`(플래그 키 CHECK) 성공
- 백필 재실행 영향 0행·0행
- **검토 결과 준비 알림은 플래그 꺼짐 — I09·I23 뒤 켬.** `followup_operational_flags` 에 `analysis_ready_produce` 행 없음(기본 false). 켜는 문장은 PR 본문 배포 점검표 참고
- 롤백 하한: 지금 `type <> 'WORKSPACE_INVITATION'` 행 0 이라 아직 이전 판으로 되돌릴 수 있음
```

#### 댓글 ce4fee00-a9df-48a8-83f0-1c501f0a25d2

```json
{
  "id": "ce4fee00-a9df-48a8-83f0-1c501f0a25d2",
  "attachments": [],
  "createdAt": "2026-10-22T00:46:41.965Z",
  "updatedAt": "2026-10-22T00:46:41.934Z",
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
- `REVIEWABLE` 이면 커밋 뒤 새 트랜잭션에서 분석 요청자(요청 A 의 `requestedBy`, 현재 멤버일 때만)에게 `ANALYSIS_READY` 요청. payload: 워크스페이스 id·이름, 노트 id·제목, `autoEnded`, 자동 종료면 `pausedBusinessDays`. 사람 이름 없음
- 생산 플래그 `analysis_ready_produce`(운영 플래그 표에 키 추가, 기본 꺼짐). 꺼져 있으면 새 트랜잭션도 열지 않습니다
- 실패는 WARN 후 버림 — 콜백 저장은 커밋된 채(시험 있음). 리스너 기준선(order·retry)과 이벤트 KDoc 갱신

**설계 선택(②)**
- 표시용 값은 「분석 쪽 리스너가 값을 채운 `NotificationRequested`」 방식
- 소급 방지: 요청 A 가 1분 안에 바뀐 사건만 만듭니다(관계만 다시 받은 옛 노트·웹을 켠 뒤의 같은 분석에서 만들지 않게). 이벤트가 원인 요청 id 를 싣게 되면 그것으로 바꿉니다

**열린 것**
- 수신자는 PRD 열린 결정의 추천안(분석 요청자)으로 구현했습니다 — 사람 확정이 필요합니다. 플래그 뒤라 꺼진 채 나갑니다
```

#### 댓글 9dc9bba1-bf71-4bfb-b826-5a09fa463a36

```json
{
  "id": "9dc9bba1-bf71-4bfb-b826-5a09fa463a36",
  "attachments": [],
  "createdAt": "2026-10-21T23:44:27.162Z",
  "updatedAt": "2026-10-21T23:44:27.117Z",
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
착수합니다. 선행 APP-1307은 Done, APP-1338은 같은 PR 안에서 풉니다(`feature/app-1332-notification-revamp`).

순서: ① 분석 쪽 리스너가 `MeetingAnalysisChangedEvent`(흐름 `REVIEWABLE`)를 커밋 뒤·새 트랜잭션으로 받아 값을 채운 `NotificationRequested`를 만든다(제안된 두 방식 중 `NotificationRequested` 쪽) → ② 수신자는 분석 요청 행의 요청자(PRD 열린 결정의 추천안, 플래그 뒤라 꺼진 채 나갑니다) → ③ `ANALYSIS_READY` 정책 표 한 줄과 DB 운영 플래그(기본 꺼짐) → ④ 노트당 한 번·자동 종료 구분·롤백 분리 테스트.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1342",
  "uuid": "e2f989e4-39e9-48c0-9e05-36636eaefd69",
  "title": "「검토할 결과가 준비되었습니다」 웹 알림 생성",
  "projectMilestone": {
    "id": "e9e80485-0796-4c78-80c9-9a327c562cb1",
    "name": "B · 알림 개편"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1342/검토할-결과가-준비되었습니다-웹-알림-생성",
  "gitBranchName": "feature/app-1342-「검토할-결과가-준비되었습니다」-웹",
  "createdAt": "2026-10-21T23:39:15.781Z",
  "updatedAt": "2026-10-22T04:18:57.173Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T01:03:58.464Z",
  "startedAt": "2026-10-21T23:44:09.426Z",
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
      "startedAt": "2026-10-21T23:39:15.781Z",
      "endedAt": "2026-10-21T23:44:09.445Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-21T23:44:09.445Z",
      "endedAt": "2026-10-22T01:03:58.488Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T01:03:58.488Z",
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
    "blocks": [],
    "blockedBy": [
      {
        "id": "APP-1307",
        "title": "중지 회의 후속 행 — 후보 스캔 · 영업일 기한 · 시험 모드 · DB 운영 플래그"
      },
      {
        "id": "APP-1338",
        "title": "알림 디스패처 — 정책 표 기반 웹 알림·메일 접수와 초대 알림 이전"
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
  "id": "APP-1342",
  "uuid": "e2f989e4-39e9-48c0-9e05-36636eaefd69",
  "title": "「검토할 결과가 준비되었습니다」 웹 알림 생성",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
  "projectId": "e674d366-83d9-404f-84d9-c9182df53b11",
  "parentId": null,
  "createdAt": "2026-10-21T23:39:15.781Z",
  "updatedAt": "2026-10-22T04:18:57.173Z",
  "url": "https://linear.app/minswon/issue/APP-1342/검토할-결과가-준비되었습니다-웹-알림-생성"
}
```
