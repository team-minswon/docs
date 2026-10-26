# APP-1315 — 중지 회의 리마인더 메일 — 접수 · 소비 재확인 · 하루 상한 이월 · 자동 종료 예정 줄

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1315](https://linear.app/minswon/issue/APP-1315/중지-회의-리마인더-메일-접수-소비-재확인-하루-상한-이월-자동-종료-예정-줄). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 배경

회의를 중지하고 종료하지 않으면 분석이 돌지 않는데, 사용자에게 이를 알릴 수단이 없다. 앱을 떠난 사람에게는 메일뿐이다. 이 이슈가 끝나면 중지한 회의마다 정해진 시각에 한 통의 리마인더 메일이 마지막 세션 시작자에게 간다. 메일은 같은 사용자의 초대 메일과 같은 큐·소비 슬롯·SES를 쓰므로 접수 상한과 소비 때의 재확인이 필수다. 메일 본문은 기존 회의의 **중지 상태 통지**로 한정한다. 재방문 권유와 효익 문구는 넣지 않는다.

## 하는 것

- [ ] 메일 종류 `PAUSED_MEETING_REMINDER`, 메시지 데이터 클래스, 본문(공통 레이아웃 I11), 아웃박스 이벤트 종류(48자 이내)와 디스패처, 큐 소비자를 더한다. 제목은 `[HeyMoa] "{회의명}" 회의가 아직 종료되지 않았습니다` 꼴이다(문안은 spec. 회의 제목은 메일과 알림에 넣기로 정했다). 버튼은 「회의 열기」 하나이고 링크는 그 노트로 가며 UTM이 붙는다. 선택 메일 푸터에 수신거부(I13)를 둔다
- [ ] 본문은 실제 중지 일수를 쓴다. 켜는 날 이미 기한이 지난 회의는 늦게라도 바로 보내고(예: 「2일째」) 제품 사건의 `late`가 참이다
- [ ] **자동 종료 예정 줄**: 리마인더를 마감하는 시점에 `auto_end_announced`를 판정한다. 참이면 보내는 시점에 확정한 최종 기한으로 「계속 중지 상태라면 ○일 ○시 이후 자동 종료될 예정입니다.」 한 줄을 넣는다. 거짓이면 줄을 빼고 그 행의 자동 종료를 `SKIPPED(not_announced)`로 닫는다. 판정은 ① 자동 종료 실행 플래그가 켜져 있고 허용 목록 안이다 ② 분석 요청자를 현재 멤버로 풀 수 있다(I15의 해소기) ③ 이 회의가 후보 조건을 만족한다. 줄은 중립 통지이고 권유 문구가 아니다
- [ ] 접수 서비스(틱): DB 플래그(리마인더 생산)를 읽고, `reminder_next_attempt_at`이 도래한 `PENDING` 행을 **가장 오래 기다린 행(**`reminder_due_at`**)부터** 잠금 없이 읽고(틱당 접수 상한), 행마다 트랜잭션에서 노트 → 후속 행 순서로 잠근 뒤 재판정한다. 닫아야 하면(삭제·종료·실제 녹음이 시작된 더 새로운 세션) 닫고, 재개 시도 중·허용 목록 밖은 **보류**(행을 바꾸지 않음)하며, 수신자의 이메일·멤버십·사용자 설정을 확인한 뒤 영구 사유면 `SKIPPED`로 마감하고 아니면 아웃박스 행을 쓰고 `reminder_queued_at`을 채운다
- [ ] 소비자(트랜잭션 하나, 잠금 순서 노트 → 후속 행 → 카운터): 행이 `PENDING`이고 이 메시지의 접수 표식인지, DB 플래그(리마인더 소비)·시험 모드 아님·허용 목록(꺼졌으면 발송하지 않고 이월), 노트 상태(폐기·보류 구분), 수신자의 이메일과 그 워크스페이스의 현재 멤버 여부(떠난 사람에게 제목이 새지 않게), 사용자 설정, 발송 허용 시간(밖이면 다음 영업일 10시로 이월), 사용자당 하루 상한 예약(`user_mail_daily_counters`, 리마인더와 자동 종료 안내가 같은 상한 묶음)을 다시 확인한다. **상한을 넘으면 건너뛰지 않고 다음 영업일 10시로 이월한다.** 이월한 행은 마감하지 않으므로 자동 종료 기한 계산이 마감 시각을 오해하지 않는다. 이월 횟수는 운영 지표로 센다(제품 사건은 만들지 않는다)
- [ ] **SES 거절을 둘로 나눈다.** 받는 주소 탓(`recipient_invalid`)은 후속 행을 `SKIPPED`로 마감하고 던지지 않는다. 요청이나 내용 탓(`request_or_content_rejected`, 발신 정보·형식·한도 등)은 우리 쪽 결함이므로 지표와 경보를 따로 두고 던져 롤백한다(예약도 돌아간다). 지금 `EmailRejectedException` 처리는 회의록 공유 메일 경로에만 있다
- [ ] 성공하면 보낸 뒤에 `SENT`(= SES 접수)와 발송 시각을 기록하고, 자동 종료 기한을 `max(기존 값, 마감 시각 +1영업일)`로 올리고, 지표와 제품 사건 `meeting_paused_reminder_sent`(`idle_days`, `late`)를 남긴다
- [ ] 재시도 기한(가시성 제한 120초의 몇 배, 값은 spec)을 넘긴 `reminder_queued_at` 행과 DLQ로 간 메시지는 `delivery_failed`로 마감한다. DLQ 신규 유입, 오래된 `PENDING`, 소스 큐 적체에 경보를 두고 사람이 행을 마감하는 절차를 `observability.md`에 둔다
- [ ] 발신 표시 이름은 「HeyMoa」, 주소는 `no-reply@heymoa.app`을 유지하고 회신을 받지 않는다. 홍보 문구를 섞지 않는다

## 안 하는 것

* 묶음 메일, 대체 수신자, 하루 한 통 묶음
* 자동 종료 실행: I18. 자동 종료 안내 메일: I30. 후속 행과 스캔: I16
* 알림 행(중지 리마인더는 메일만이다)
* 수신거부 링크의 동작: I13. 메일 레이아웃: I11
* 분석 완료 메일

## 완료 기준

- [ ] 소비자 테스트가 재확인 항목마다 있다: 중복 배달(이미 처리됨), 기능 꺼짐 시 발송 없이 이월, 허용 시간 밖 소비 시 이월, 노트가 종료·더 새로운 녹음 세션으로 바뀜 시 닫힘, 재개 시도 중 시 닫지 않고 보류, 이메일 없음·멤버 아님·설정 끔 시 건너뜀, 하루 상한 초과 시 다음 영업일로 이월(건너뛰지 않음)하고 이월 행이 마감 시각을 갖지 않음
- [ ] 같은 사용자에게 대기 행이 여럿이면 오래 기다린 행부터 나간다(테스트)
- [ ] 한 사용자에게 같은 날 상한을 넘겨 보내지 않는다. 인스턴스 둘이 동시에 예약해도 같다. 발송이 던지면 예약이 돌아온다(테스트)
- [ ] 받는 주소 탓 거절은 `SKIPPED(recipient_invalid)`가 되고 큐에 되돌아가지 않으며, 요청·내용 탓 거절은 별도 지표가 오르고 던져진다(테스트)
- [ ] 예고 판정이 참인 회의의 본문에는 서버가 계산한 실제 날짜·시각이 든 자동 종료 예정 줄이 있고, 거짓인 회의(요청자를 풀 수 없음, 자동 종료 플래그 꺼짐, 허용 목록 밖)에는 줄이 없고 자동 종료가 닫힌다(본문 테스트). 본문에 재방문 권유·효익 문구가 없다
- [ ] 이메일이 없는 수신자는 던지지 않고 건너뛰며 INFO 로그 `reason=no_email`이 남는다
- [ ] `mail.send{kind=PAUSED_MEETING_REMINDER}` 지표가 생기고, 제품 사건 속성에 이메일·이름·제목·noteId가 없다(테스트)
- [ ] lab 또는 로컬에서 기한을 분 단위로 줄여 중지 → 메일 접수 → 소비 → 발송까지 한 번 돌린다
- [ ] **활성화 게이트(운영에서 생산 플래그를 켜기 전)**: ① 수신거부(I13·I14)와 착지 화면(I21)이 운영에 나가 있다 ② DLQ 신규 유입·오래된 `PENDING`·소스 큐 적체·스케줄러 마지막 성공/미처리 행 경보가 있고 장애 주입으로 사람이 받았다 ③ SES 전달·반송·컴플레인 이벤트가 운영자에게 도착한다(I12) ④ 개인정보 처리방침이 개정돼 있다(불리한 변경은 30일 전 고지) ⑤ 첫 템플릿 분류 검토를 마쳤다 ⑥ 시험 모드로 후보 건수를 확인했다. 이 항목들을 배포 점검표에 적는다
- [ ] 새 이벤트 종류를 옛 인스턴스의 큐 리스너가 받으면 DLQ로 가므로 롤링 배포가 모든 인스턴스에 끝난 뒤에 생산 플래그를 켠다는 점을 배포 점검표에 적는다
- [ ] `./gradlew spotlessCheck build`가 통과한다

## 위험과 열린 질문

* 사용자당 하루 3통과 틱당 20건은 근거 없는 제안값이다. 시험 모드 결과로 조정한다.
* 메일 본문의 정확한 문안과 제목은 spec에서 정한다. 최종 문안은 묶음으로 보고 분류를 검토한다(법률 판단은 이 프로젝트의 범위 밖).

---

* 선행: <issue id="a629acb2-4d3e-4d75-8fdd-9e54776b33f9" href="https://linear.app/minswon/issue/APP-1306/%ED%9A%8C%EC%9D%98-%EC%8B%9C%EC%9E%91%EC%9E%90%EA%B0%80-%EC%9B%8C%ED%81%AC%EC%8A%A4%ED%8E%98%EC%9D%B4%EC%8A%A4%EB%A5%BC-%EB%96%A0%EB%82%AC%EA%B1%B0%EB%82%98-%EC%97%86%EC%9C%BC%EB%A9%B4-%EC%A2%85%EB%A3%8C%ED%95%B4%EB%8F%84-%EC%9E%90%EB%8F%99-%EB%B6%84%EC%84%9D%EC%9D%B4-%EC%A0%91%EC%88%98%EB%90%98%EC%A7%80-%EC%95%8A%EC%8A%B5%EB%8B%88%EB%8B%A4">APP-1306</issue> (PRO-67-I15), <issue id="9884bc21-ce5a-4404-ae8f-9dd1b60f93c5" href="https://linear.app/minswon/issue/APP-1307/%EC%A4%91%EC%A7%80-%ED%9A%8C%EC%9D%98-%ED%9B%84%EC%86%8D-%ED%96%89-%ED%9B%84%EB%B3%B4-%EC%8A%A4%EC%BA%94-%EC%98%81%EC%97%85%EC%9D%BC-%EA%B8%B0%ED%95%9C-%EC%8B%9C%ED%97%98-%EB%AA%A8%EB%93%9C-db-%EC%9A%B4%EC%98%81-%ED%94%8C%EB%9E%98%EA%B7%B8">APP-1307</issue> (PRO-67-I16), <issue id="4449beeb-8ab1-44f0-93bd-69c0f66764dc" href="https://linear.app/minswon/issue/APP-1303/%EC%95%8C%EB%A6%BC-%EC%84%A4%EC%A0%95-%EC%A0%80%EC%9E%A5%EC%86%8C%EC%99%80-%EC%A0%95%EC%B1%85-%ED%91%9C-%EC%84%9C%EB%B2%84">APP-1303</issue> (PRO-67-I08), <issue id="1261cd25-bd9b-4087-a28f-bb06ee87e498" href="https://linear.app/minswon/issue/APP-1304/%EB%A9%94%EC%9D%BC-%EA%B3%B5%ED%86%B5-%EB%A0%88%EC%9D%B4%EC%95%84%EC%9B%83-%ED%91%B8%ED%84%B0-heymoa-%EC%A0%9C%EB%AA%A9-utm%EA%B3%BC-%EC%B4%88%EB%8C%80-%EB%A9%94%EC%9D%BC-%EC%9D%B4%EC%A0%84">APP-1304</issue> (PRO-67-I11), <issue id="b5a60d6b-1cbf-412d-a483-384070eb27aa" href="https://linear.app/minswon/issue/APP-1311/%EB%A9%94%EC%9D%BC-%EC%88%98%EC%8B%A0%EA%B1%B0%EB%B6%80-%EC%84%9C%EB%AA%85-%ED%86%A0%ED%81%B0-list-unsubscribe-%EC%9B%90%ED%81%B4%EB%A6%AD-%ED%97%A4%EB%8D%94">APP-1311</issue> (PRO-67-I13), <issue id="44e4645f-fc96-47ae-8afd-578d478cab8c" href="https://linear.app/minswon/issue/APP-1308/%EC%95%8C%EB%A6%BC%EB%A9%94%EC%9D%BC-%EC%84%9C%EB%B2%84-%EC%A0%9C%ED%92%88-%EC%82%AC%EA%B1%B4-%EB%93%B1%EB%A1%9D">APP-1308</issue> (PRO-67-I24)
* 후속: <issue id="daa0a213-0831-4282-9e9a-605ce36483f0" href="https://linear.app/minswon/issue/APP-1316/중지-회의-자동-종료-실행-마감-대기-완충-분석-요청자-재판정">APP-1316</issue> (PRO-67-I18), <issue id="67517477-1a00-45fb-81f8-55a43abe7a7b" href="https://linear.app/minswon/issue/APP-1318/자동-종료-안내-메일">APP-1318</issue> (PRO-67-I30)
* 트랙(마일스톤): A-1 · 중지 회의 리마인더
* PRD: docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
* 프로젝트 문서: `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/state.md`, `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/integration.md`, `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/architecture.md`(메일 발송 경로), `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/rollout.md`(활성화 게이트)

Source: PRO-67-I17 · docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/issues/PRO-67-I17-server-pause-reminder-mail.md` @ `98bd48cb`
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1315",
  "uuid": "964f20ce-d088-4061-957c-c2a9bec9c9e6",
  "title": "중지 회의 리마인더 메일 — 접수 · 소비 재확인 · 하루 상한 이월 · 자동 종료 예정 줄",
  "projectMilestone": {
    "id": "c357c8bf-9162-4c59-9692-ebac4a16ddab",
    "name": "A-1 · 중지 회의 리마인더"
  },
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1315/중지-회의-리마인더-메일-접수-소비-재확인-하루-상한-이월-자동-종료-예정-줄",
  "gitBranchName": "feature/app-1315-중지-회의-리마인더-메일-접수-소비-재확인-하루-상한",
  "createdAt": "2026-10-21T15:43:12.354Z",
  "updatedAt": "2026-10-21T18:20:52.869Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T18:20:52.821Z",
  "startedAt": "2026-10-21T17:52:46.840Z",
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
      "id": "4cd30ab0-82cf-496b-b730-0dc3f885a8fc",
      "title": "[APP-1315·1316·1317·1318] 중지 회의 리마인더·자동 종료·안내 메일과 노트 응답 자동 종료 정보",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/499"
    },
    {
      "id": "497c5dff-3c00-43b8-9d9b-9c4f9670428b",
      "title": "[APP-1315·1316·1317·1318] server 계약 미러와 PRO-67 리마인더·자동 종료 구현 결과",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/256"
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
      "startedAt": "2026-10-21T15:43:12.354Z",
      "endedAt": "2026-10-21T17:52:46.869Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-21T17:52:46.869Z",
      "endedAt": "2026-10-21T18:20:52.853Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T18:20:52.853Z",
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
        "id": "APP-1318",
        "title": "자동 종료 안내 메일"
      },
      {
        "id": "APP-1316",
        "title": "중지 회의 자동 종료 실행 — 마감 대기 · 완충 · 분석 요청자 재판정"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-1324",
        "title": "시스템 메일 틀이 Outlook·다크 모드·좁은 폭에서 깨집니다 — 버튼 · 480 폭 · 다크 클래스 · 줄바꿈 · 글꼴 · 색"
      },
      {
        "id": "APP-1323",
        "title": "시스템 메일 틀 — 왼쪽 정렬 · 버튼 아래 문장 자리 · 푸터 종류 설명과 순서 · 큰 제목 h1"
      },
      {
        "id": "APP-1304",
        "title": "메일 공통 레이아웃 — 푸터 · `[HeyMoa]` 제목 · UTM과 초대 메일 이전"
      },
      {
        "id": "APP-1311",
        "title": "메일 수신거부 — 서명 토큰 · `List-Unsubscribe` 원클릭 헤더"
      },
      {
        "id": "APP-1307",
        "title": "중지 회의 후속 행 — 후보 스캔 · 영업일 기한 · 시험 모드 · DB 운영 플래그"
      },
      {
        "id": "APP-1308",
        "title": "알림·메일 서버 제품 사건 등록"
      },
      {
        "id": "APP-1303",
        "title": "알림 설정 저장소와 정책 표 (서버)"
      },
      {
        "id": "APP-1306",
        "title": "회의 시작자가 워크스페이스를 떠났거나 없으면 종료해도 자동 분석이 접수되지 않습니다"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-1312",
        "title": "메일 링크 착지 상태별 안내와 `note_opened` 출처 계측"
      }
    ],
    "duplicateOf": null
  },
  "projectSnapshot": {
    "id": "P-APP-75",
    "uuid": "e674d366-83d9-404f-84d9-c9182df53b11",
    "name": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
    "status": {
      "id": "ec53fb0d-6101-4681-a6dc-d6b80eb59fba",
      "name": "Backlog",
      "type": "backlog"
    },
    "completedAt": null,
    "url": "https://linear.app/minswon/project/pro-67-알림메일-개편과-중지-회의-후속-조치-1a88112faf34"
  }
}
```


### 댓글



#### cd8bb125-bd30-4d47-b791-b50a9b23b928


```json
{
  "id": "cd8bb125-bd30-4d47-b791-b50a9b23b928",
  "attachments": [],
  "createdAt": "2026-10-21T18:21:27.358Z",
  "updatedAt": "2026-10-21T18:21:27.317Z",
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
머지: https://github.com/team-minswon/heymoa-server/commit/598bcf2b (dev, PR #499). 계약 미러 docs#256(`288d3191`).

**된 것**
- 접수 틱 + 큐 소비자, 발송 직전 재확인(노트 상태·플래그·수신자·발송 시간·하루 상한), 하루 3통 초과분은 다음 영업일 10시 이월(`user_mail_daily_counters`), SES 거절 두 갈래, 15분 미처리 `delivery_failed`
- 문구는 docs 축소안(`98bd48cb`) 그대로. 시험 메일 6종을 사용자 주소로 발송해 확인 요청(제목 [시험])
- 기본값 안전: dry-run 기본 참, 플래그 기본 꺼짐 — 배포만으로는 발송 없음(`PausedMeetingFollowupFlowIT:93`)

**안 된 것**
- 운영 수신거부 서명 키 미등록(키 없이 소비 플래그를 켜면 DLQ). 플래그를 켜지 않았습니다
- SES 거절 분류(`BadRequest`/`MessageRejected`)는 운영 발송으로 확인 필요

**설계와 달라진 것**
- 수신거부와 설정 끔을 건너뜀 사유 `muted` 하나로 셉니다
```


#### 4b15a8b5-20b7-497d-ae80-fcf178aebded


```json
{
  "id": "4b15a8b5-20b7-497d-ae80-fcf178aebded",
  "attachments": [],
  "createdAt": "2026-10-21T17:52:49.950Z",
  "updatedAt": "2026-10-21T17:52:49.840Z",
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
착수합니다. 선행(APP-1303·1304·1306·1307·1308·1311·1323·1324)은 모두 Done 입니다.

순서: ① 후속 행 모델·저장소 확장과 `user_mail_daily_counters` 마이그레이션 → ② 접수 틱(노트 → 후속 행 잠금, 보류·닫기·건너뜀) → ③ 소비자(재확인·허용 시간·하루 상한 이월·SES 거절 둘로 나눔) → ④ 본문(공통 틀·`afterAction`·`footerKindNotice`·수신거부 `links()`) → ⑤ 기본값 안전 테스트(플래그 행 없음 → 접수·소비 안 함).
APP-1316·1317·1318 과 한 브랜치(`feature/app-1315-paused-meeting-reminder-auto-end`)·PR 하나로 모읍니다. plan 문서 없이 진행합니다(이슈 본문과 docs `state.md` 가 순서를 정합니다). 플래그는 켜지 않습니다.
```
