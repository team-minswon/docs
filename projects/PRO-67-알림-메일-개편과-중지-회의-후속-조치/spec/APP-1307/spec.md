# APP-1307 — 중지 회의 후속 행 — 후보 스캔 · 영업일 기한 · 시험 모드 · DB 운영 플래그

갱신: 2026-11-14

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1307/중지-회의-후속-행-후보-스캔-영업일-기한-시험-모드-db-운영-플래그)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

노트에는 중지 시각도 종료 사유도 없고, 중지한 뒤 일정을 가진 데이터가 어디에도 없다. 중지로 가는 경로는 코드에 네 곳이고 그 트랜잭션들은 녹음 정지·워치독의 핫패스다. 이 이슈가 끝나면 서버가 중지 한 번마다 후속 일정을 행 하나로 기억하고, 운영에 켜기 전에 시험 모드로 후보의 규모와 분포를 볼 수 있으며, 켜짐 값을 재시작 없이 바꿀 수 있다. 메일(I17)과 자동 종료(I18)는 이 행을 읽는다.

## 하는 것

- [ ] Flyway: `paused_meeting_followups`(유일 키 `(note_id, pause_session_id)`, 노트 FK `ON DELETE CASCADE`, `docs/erd.md`의 리마인더·자동 종료·안내 메일·닫힘 열과 CHECK), 처리할 행만 담는 부분 인덱스, 후보 쿼리를 위한 `notes (id) WHERE meeting_status = 'PAUSED'` 부분 인덱스. 자동 종료 열은 이 이슈에서 만들어 두고 실행기는 I18이 켠다
- [ ] **DB 운영 플래그 표**(`followup_operational_flags`): 리마인더 생산, 리마인더 소비, 자동 종료 실행(I18이 읽는다) 세 켜짐 값과 `eligible_since` 시각 값. 틱과 소비자가 **실행 직전에** 읽고 재시작 없이 바뀐다. 환경 변수는 기본값일 뿐이다. 표를 바꾸는 운영 절차(누가, 어디서, 바뀐 시각 기록)를 문서에 둔다
- [ ] 스캔 서비스와 스케줄러 어댑터(`api`의 `presentation/scheduler`): 노트가 `PAUSED`이고 열린 세션이 없고 `started_at`이 있는 세션이 있고 발화가 후보 기준 이상이며 `(note_id, pause_session_id)` 행이 없으면 `ON CONFLICT DO NOTHING`으로 행을 만든다. 중지 트랜잭션에는 리스너를 달지 않는다. **발화가 적은 회의는 행을 만들지 않는다**(후보에서 뺀다. 「분석 없이 종료」는 없다)
- [ ] 중지 시각(`paused_at`)은 `started_at`이 있는 마지막 세션의 `ended_at`이다. READY 만료로 끝난 시도는 쓰지 않는다. 워치독 중지는 닫은 시각이라 75\~105초쯤 늦으며, 기산점을 기존 「실제로 멈춘 시각」 정의(`MeetingAxis.abandonedUntil`)에 맞출지 닫은 시각을 그대로 쓸지 spec에서 정한다
- [ ] 영업일 계산 순수 함수를 둔다: `SERVICE_ZONE`(Asia/Seoul) 기준 월\~금만 세고 공휴일은 세지 않으며 시각은 그대로 둔다. 09시·19시 경계 포함 여부와 일요일의 다음 영업일은 예제로 고정한다
- [ ] 행을 만들 때 한 번 계산해 저장한다: 리마인더 기한(`paused_at` +1영업일, 발송 허용 시간 09\~19시(KST) 밖이면 다음 영업일 10시), 고정 자동 종료 기한 `base_auto_end_due_at`(`paused_at` +3영업일), 수신자(마지막 세션 시작자, 없으면 회의 시작자)
- [ ] 같은 노트의 옛 행은 `started_at`이 있는 더 새로운 세션이 생긴 것이 확인되면 `superseded`로 **닫는다.** 재개를 눌렀지만 녹음이 시작되지 않은 경우, 기능이 꺼진 경우, 허용 목록 밖인 경우는 닫지 않고 **보류**한다(행을 바꾸지 않는다). 이월은 상태가 아니라 `PENDING` 행의 `reminder_next_attempt_at` 이동이고 마감 시각을 채우지 않는다
- [ ] `eligibleSince`는 **처음 실제로 켤 때 한 번** 켠 시각의 3영업일 전으로 써 넣고 바꾸지 않는다. 단계를 올리거나 껐다 켜도 다시 정하지 않는다. 기한 값(1·3영업일), 틱당 상한, 하루 상한 같은 설정은 `@ConfigurationProperties`로 받고, 기존 최상위 `email:`과 혼동되지 않게 키 이름을 정리한다
- [ ] 시험 모드: 행을 만들지 않고 후보 건수, 경과 분포, 대상 사용자 수, 1·2·3·5영업일 기한 시나리오별 재개 충돌률, 발화량 분포, 분석 요청자 조건 불성립 건수, **사용자별 하루 메일 시뮬레이션**을 운영자 로그와 지표로만 남긴다. 시험 모드 계산은 공개 API 필드(`autoEndsAt` 등)에 나가지 않는다. 하루 몇 통이 한 사용자에게 몰리는지는 재고와 사건 수로 추정하지 않고 이 계산으로 직접 센다
- [ ] 관측 지표: 스케줄러 **마지막 성공 틱 시각**과 **기한이 지났는데 처리되지 않은 행 수**, 가장 오래 기다린 `PENDING` 행의 나이, 닫힘 사유별·보류 사유별 건수, 노트 삭제 시점에 열려 있던 행 수(삭제 경로에 걸 수 있는 훅이 있을 때)
- [ ] 효과 판단 질의를 문서에 둔다(`observability.md`): 분모는 리마인더 기한에 도달한 중지, 결과는 재개·직접 종료·여전히 중지·삭제·권한 변화로 나눈다. 제품 사건은 노트 id를 싣지 않으므로 이 행이 효과 판단의 정본이다
- [ ] 시험 워크스페이스(`TestTraffic`)의 노트를 후보로 읽을지 정한다

## 안 하는 것

* 리마인더 접수·발송: I17. 자동 종료 실행: I18. 안내 메일: I30
* 노트 응답과 화면의 안내: I19\~I21
* 오래된 중지분의 일괄 정리(`eligibleSince`보다 오래된 중지분은 행을 만들지 않는다)
* 방치된 READY 세션 때문에 `IN_PROGRESS`로 남은 노트

## 완료 기준

- [ ] 후보 쿼리가 세션 구성별로 맞게 고른다: 사용자 중지, 워치독 중지, READY 만료만 있는 노트, 열린 세션이 있는 노트, 종료된 노트, 시작한 적 없는 노트, 발화가 적은 노트(테스트)
- [ ] 같은 중지를 두 번 스캔해도 행이 하나다. 재개하고 녹음한 뒤 다시 중지하면 새 행이 생기고 옛 행은 `superseded`로 닫힌다. 재개를 눌렀지만 READY가 만료돼 다시 중지된 경우에는 같은 행이 그대로 유효하다(테스트)
- [ ] 영업일 예제가 맞는다: 월 14:00 → 리마인더 화 14:00, 종료 기한 목 14:00 / 목 14:00 → 금 14:00, 다음 화 14:00 / 금 22:30 → 리마인더 화 10:00, 종료 기한 수 22:30 / 토 11:00 → 월 11:00, 수 11:00. 경계(09:00, 19:00, 일요일)는 단위 테스트로 고정한다
- [ ] 시험 모드에서는 행이 하나도 만들어지지 않고 로그·지표만 남는다. `eligibleSince`보다 오래된 중지분은 행이 만들어지지 않는다. `eligibleSince`가 두 번째 켜기에 다시 쓰이지 않는다(테스트)
- [ ] 플래그 표 값을 끄면 한 틱 안에 스캔·접수가 멈추고 재시작이 필요 없다(테스트)
- [ ] 스케줄러 마지막 성공 시각과 기한 지난 미처리 행 수 지표가 있고, 스케줄러를 멈추면 경보 조건에 걸린다(장애 주입으로 사람이 경보를 받았는지 확인한다. 경보 담당자 한 명과 채널 하나가 `observability.md`에 적혀 있다)
- [ ] 노트를 지우면 행이 같이 지워진다. `IndexCoverageIT`·`DbConstraintNameIT`·`BoundaryRuleTest`·`PackageLayoutTest`가 통과한다
- [ ] 스캔 틱의 성공 로그는 처리 건수가 0이 아닐 때만 한 줄 요약이고, 같은 실패는 반복해서 남기지 않는다
- [ ] `./gradlew spotlessCheck build`가 통과한다

---

* 선행: 없음
* 후속: <issue id="964f20ce-d088-4061-957c-c2a9bec9c9e6" label="APP-1315" href="https://linear.app/minswon/issue/APP-1315/%EC%A4%91%EC%A7%80-%ED%9A%8C%EC%9D%98-%EB%A6%AC%EB%A7%88%EC%9D%B8%EB%8D%94-%EB%A9%94%EC%9D%BC-%EC%A0%91%EC%88%98-%EC%86%8C%EB%B9%84-%EC%9E%AC%ED%99%95%EC%9D%B8-%ED%95%98%EB%A3%A8-%EC%83%81%ED%95%9C-%EC%9D%B4%EC%9B%94-%EC%9E%90%EB%8F%99-%EC%A2%85%EB%A3%8C-%EC%98%88%EC%A0%95-%EC%A4%84" /> (PRO-67-I17), <issue id="daa0a213-0831-4282-9e9a-605ce36483f0" label="APP-1316" href="https://linear.app/minswon/issue/APP-1316/%EC%A4%91%EC%A7%80-%ED%9A%8C%EC%9D%98-%EC%9E%90%EB%8F%99-%EC%A2%85%EB%A3%8C-%EC%8B%A4%ED%96%89-%EB%A7%88%EA%B0%90-%EB%8C%80%EA%B8%B0-%EC%99%84%EC%B6%A9-%EB%B6%84%EC%84%9D-%EC%9A%94%EC%B2%AD%EC%9E%90-%EC%9E%AC%ED%8C%90%EC%A0%95" /> (PRO-67-I18), <issue id="e2f989e4-39e9-48c0-9e05-36636eaefd69" label="APP-1342" href="https://linear.app/minswon/issue/APP-1342/검토할-결과가-준비되었습니다-웹-알림-생성" /> (PRO-67-I22)
* 트랙(마일스톤): A-1 · 중지 회의 리마인더
* PRD: docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
* 프로젝트 문서: `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/state.md`, `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/erd.md`, `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/rollout.md`(적용 시작 시점, DB 운영 플래그), `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/observability.md`

Source: PRO-67-I16 · docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/issues/PRO-67-I16-server-pause-followups.md` @ `38bb1549`
```

### Linear 댓글 원문

#### 댓글 9f843e26-623c-457d-908b-d870e8e8021e

```json
{
  "id": "9f843e26-623c-457d-908b-d870e8e8021e",
  "attachments": [],
  "createdAt": "2026-10-21T16:30:18.336Z",
  "updatedAt": "2026-10-21T16:30:18.250Z",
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
머지: https://github.com/team-minswon/heymoa-server/commit/ccafb1ed (dev, PR #495). 운영 배포 전입니다.

사용자 결정(2026-10-22): `min-utterances` 기본값 10 유지, `dry-run` 기본 켜짐 상태의 시험 모드 로그를 보고 조정합니다.
안 된 것: 경보 장애 주입 확인(배포 뒤), `ended` 닫힘·보류 사유별 건수·상한은 APP-1315(I17)·APP-1316(I18)에서 답니다.
```

#### 댓글 00aca4b7-2666-41ca-a052-2062f6144571

```json
{
  "id": "00aca4b7-2666-41ca-a052-2062f6144571",
  "attachments": [],
  "createdAt": "2026-10-21T16:26:31.616Z",
  "updatedAt": "2026-10-21T16:26:31.577Z",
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
PR을 열었습니다(병합 전): https://github.com/team-minswon/heymoa-server/pull/495

**된 것**
- `paused_meeting_followups`·`followup_operational_flags` 표, 처리할 행 부분 인덱스, `idx_notes_paused`
- 영업일 순수 함수(이슈 예제 4개와 09:00·19:00·일요일 경계 단위 테스트), 1분 스캔(멱등 생성, `superseded` 닫기, READY 만료 재개는 같은 행 유지), `eligible_since` 최초 1회 기록, 시험 모드(행 없이 로그·지표), 플래그를 틱마다 DB에서 읽기, 노트 삭제 CASCADE — `ScanPausedMeetingFollowupsServiceIT` 12건
- 지표: 마지막 성공 틱 이후 초, 기한 지난 미처리 행 수, 가장 오래된 PENDING 나이, 생성·닫힘·제외 사유별 수. 시험 모드 「분석 요청자 조건 불성립」은 APP-1306 해소기로 셉니다

**설계와 달라진 것(③)**
- 워치독 중지 기산점: 닫은 시각(`ended_at`) 그대로 씁니다(1영업일 단위라 결과가 안 바뀌고 리스 열을 더 읽지 않음)
- 시험 워크스페이스(`TestTraffic`) 노트는 후보에서 뺍니다
- 플래그 표에 기본 행을 넣지 않았습니다(erd는 마이그레이션 기본 행). 행이 없으면 설정 기본값(모두 false)을 따릅니다
- `meeting-followup.dry-run` 기본 true. DB에서 생산 플래그를 켜도 설정을 바꿔 배포하기 전에는 시험 모드만 돕니다
- 발송 허용 시간(09:00 이상 19:00 미만) 밖이면 「그 시각 뒤의 첫 영업일 10:00」으로 해석했습니다(화 08:00 → 화 10:00)
- `min-utterances` 기본 10은 근거 없는 제안값입니다. 시험 모드 로그의 분포를 보고 정해 주세요

**안 된 것**
- `ended` 닫힘, 보류 사유별 건수, 틱당·하루 상한은 쓰는 쪽(I17·I18)에서 답니다. 노트 삭제 시 열린 행 수 지표는 걸 훅이 없어 안 달았습니다
- 장애 주입으로 경보 수신 확인, 경보 담당자·채널 기록은 배포 뒤 사람 몫입니다
- 운영 절차·효과 판단 질의·지표 이름은 docs 브랜치 `docs/pro-67/a1-server`에 써 두었고 아직 커밋 전입니다
```

#### 댓글 c5c2c8a2-6862-4ae2-bf64-3b805daa2534

```json
{
  "id": "c5c2c8a2-6862-4ae2-bf64-3b805daa2534",
  "attachments": [],
  "createdAt": "2026-10-21T15:54:30.807Z",
  "updatedAt": "2026-10-21T15:54:30.614Z",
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
착수합니다.

- `docs/erd.md`·`state.md`·`rollout.md`·`observability.md`를 정본으로 마이그레이션(`paused_meeting_followups`, `followup_operational_flags`, 부분 인덱스)부터 만들고, 영업일 순수 함수 → 후보 스캔 서비스와 스케줄러 어댑터 → 시험 모드 집계 → 지표 순서로 갑니다.
- spec에서 정하라고 남긴 두 가지(워치독 중지의 기산점, 시험 워크스페이스 포함 여부)는 구현하면서 정한 값을 ③ 댓글로 남기겠습니다.
- 트랙 A-1 서버 이슈들과 한 브랜치·PR 하나로 모읍니다(`feature/app-1306-pro-67-track-a1`). 장애 주입으로 사람이 경보를 받는 확인은 배포 뒤 일이라 이 PR 범위 밖입니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1307",
  "uuid": "9884bc21-ce5a-4404-ae8f-9dd1b60f93c5",
  "title": "중지 회의 후속 행 — 후보 스캔 · 영업일 기한 · 시험 모드 · DB 운영 플래그",
  "projectMilestone": {
    "id": "c357c8bf-9162-4c59-9692-ebac4a16ddab",
    "name": "A-1 · 중지 회의 리마인더"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1307/중지-회의-후속-행-후보-스캔-영업일-기한-시험-모드-db-운영-플래그",
  "gitBranchName": "feature/app-1307-중지-회의-후속-행-후보-스캔-영업일",
  "createdAt": "2026-10-21T15:40:50.343Z",
  "updatedAt": "2026-10-21T23:40:54.886Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T16:30:37.765Z",
  "startedAt": "2026-10-21T15:54:09.340Z",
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
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-21T15:40:50.343Z",
      "endedAt": "2026-10-21T15:54:09.356Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-21T15:54:09.356Z",
      "endedAt": "2026-10-21T16:30:37.782Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T16:30:37.782Z",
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
        "id": "APP-1342",
        "title": "「검토할 결과가 준비되었습니다」 웹 알림 생성"
      },
      {
        "id": "APP-1316",
        "title": "중지 회의 자동 종료 실행 — 마감 대기 · 완충 · 분석 요청자 재판정"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1306",
        "title": "회의 시작자가 워크스페이스를 떠났거나 없으면 종료해도 자동 분석이 접수되지 않습니다"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1307",
  "uuid": "9884bc21-ce5a-4404-ae8f-9dd1b60f93c5",
  "title": "중지 회의 후속 행 — 후보 스캔 · 영업일 기한 · 시험 모드 · DB 운영 플래그",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
  "projectId": "e674d366-83d9-404f-84d9-c9182df53b11",
  "parentId": null,
  "createdAt": "2026-10-21T15:40:50.343Z",
  "updatedAt": "2026-10-21T23:40:54.886Z",
  "url": "https://linear.app/minswon/issue/APP-1307/중지-회의-후속-행-후보-스캔-영업일-기한-시험-모드-db-운영-플래그"
}
```
