# 서버가 문의를 접수·저장하고 내 문의 조회와 Slack 알림을 제공한다

- 이슈: [APP-1174](https://linear.app/minswon/issue/APP-1174)
- 프로젝트: [PRO-62 사용자 문의·피드백](../../prd.md)
- 영향받는 서비스: heymoa-server · 운영(Grafana)
- 계약 변경: 있음 — `POST /v1/feedbacks`(201), `GET /v1/feedbacks`

## 무엇이 문제인가

메일 방식은 데스크톱에서 못 열고 접수 · 답 추적이 안 된다. 운영자가 알림을 받고 답을 사용자에게 돌려줄 자리가 없다.

## 이렇게 만들었다

- **저장**: 표 `feedbacks`(id · user_id · kind · message(1,500자) · answer(3,000자) · answered_at). `answer` 와 `answered_at` 은 둘 다 있거나 둘 다 없어야 한다(제약). 답은 운영자가 DB 에서 채우고 API 는 읽기만 한다.
- **접수**: 분류 네 값과 내용을 받는다. 앞뒤 공백을 지운다. 사용자당 시간당 5건(Valkey `INCR` 시간 칸, 공유 메일 제한과 같은 방식)을 넘으면 429 `FEEDBACK_RATE_LIMITED`.
- **조회**: 내 문의 최신 50건. 응답에 `answer` · `answeredAt`(없으면 null).
- **알림**: 접수 로그 한 줄 `문의 접수 완료: feedbackId · userId · kind · userName · message`. Grafana 규칙 「heymoa 문의 접수」(로그 알림 그룹 `heymoa-log-alerts`)가 이 줄을 읽어 기존 연락 지점으로 보낸다. 이 줄만 로그 규칙의 예외로 이름과 본문을 싣는다(PRD 「정한 것」).
- 새 도메인 `feedback` 은 층 순서에서 알림 뒤에 둔다(user 를 읽기 때문).

## 시험

- 접수 · 한도 초과 · 공백 정리 단위 시험, 문서화 시험(성공 · 429 · 빈 내용 400 · 조회), 분류 값 계약 시험, 층 순서 시험.

## 완료 기준

- 접수한 문의가 DB 에 저장되고 조회에 나온다. Slack 도착의 운영 확인은 PRD 에 적은 대로 남아 있다.


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1174](https://linear.app/minswon/issue/APP-1174/사용자-문의피드백을-서버가-접수저장하고-slack-알림과-내-문의-조회를-제공하는-api가-없습니다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 배경

web 의 문의·피드백 창(<issue id="74192702-2a38-4760-bc58-eabd8a76aa8e" href="https://linear.app/minswon/issue/APP-1173/서비스-안에서-문의피드백을-보낼-수-없습니다-사이드바에서-열리는-문의-창이-필요합니다">APP-1173</issue>·1176)은 `mailto:`·복사로만 보냅니다. 데스크톱 앱은 `mailto:` 를 못 열고, 접수·상태·답변을 추적할 수 없습니다. 메일 대신 서버가 접수해 DB 에 쌓고, Slack 알림은 Grafana 로그 알림으로, 답변은 운영자가 DB 에 직접 넣습니다(사용자 결정). 사용자는 창에서 자기 문의와 답변을 조회합니다.

## 하는 일

- [ ] `feedbacks` 표(Flyway): id(TSID)·user_id·kind·body·screen_path·client_env·status(RECEIVED/ANSWERED)·answer·answered_at·created_at·updated_at
- [ ] `POST /v1/feedback`(로그인): kind(`INCIDENT`·`QUESTION`·`SUGGESTION`·`OTHER`)·body(최대 1500자)·screenPath·clientEnv 를 받아 저장합니다. 사용자당 시간당 5건 제한(429 `FEEDBACK_RATE_LIMITED`)
- [ ] `GET /v1/feedback`(로그인): 내 문의 최신순 최대 50건(분류·내용·상태·답변·시각)
- [ ] 로그는 `문의 접수 완료: feedbackId, userId, kind, length` 만(본문·이메일 금지). Grafana 로그 알림 2개(장애·오류 error / 그 밖 info)는 별도 작업으로 이 이슈에서 만듭니다
- [ ] 단위·API·문서화 테스트, docs repo 계약 미러

## 하는 일 아닌 것

어드민 화면, Slack 스레드 답변, 답변 알림(종), 첨부 파일, 회의 내용 자동 첨부.

## 후속 (web)

창의 전송을 이 API 로 바꾸고 「내 문의」 탭을 만듭니다(heymoa-web 별도 이슈).
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1174",
  "uuid": "44fa98e1-625a-4da7-bf6b-906c22f25a28",
  "title": "사용자 문의·피드백을 서버가 접수·저장하고 Slack 알림과 내 문의 조회를 제공하는 API가 없습니다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1174/사용자-문의피드백을-서버가-접수저장하고-slack-알림과-내-문의-조회를-제공하는-api가-없습니다",
  "gitBranchName": "feature/app-1174-사용자-문의피드백을-서버가-접수저장하고-slack-알림과",
  "createdAt": "2026-10-18T03:44:55.499Z",
  "updatedAt": "2026-10-18T07:42:30.065Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T04:18:34.491Z",
  "startedAt": "2026-10-18T04:05:36.922Z",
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
      "id": "a51f1795-1de0-448c-9849-990b78579edf",
      "title": "[APP-1174] 사용자 문의·피드백을 서버가 접수·저장하고 내 문의 조회를 제공합니다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/468"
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
      "startedAt": "2026-10-18T03:44:55.499Z",
      "endedAt": "2026-10-18T04:05:36.947Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-18T04:05:36.947Z",
      "endedAt": "2026-10-18T04:18:34.510Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T04:18:34.510Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-62] 사용자 문의·피드백",
  "projectId": "1065e30e-d40e-4e52-90a4-216c00611b6c",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1177",
        "title": "문의·피드백이 메일 앱에 의존해 보낼 수 없고, 보낸 문의와 답변을 볼 수 없습니다"
      },
      {
        "id": "APP-1176",
        "title": "문의·피드백 분류를 장애·오류, 사용 문의, 기능 제안, 기타로 넓힙니다"
      },
      {
        "id": "APP-1173",
        "title": "서비스 안에서 문의·피드백을 보낼 수 없습니다 — 사이드바에서 열리는 문의 창이 필요합니다"
      }
    ],
    "duplicateOf": null
  },
  "projectSnapshot": {
    "id": "P-APP-70",
    "uuid": "1065e30e-d40e-4e52-90a4-216c00611b6c",
    "name": "[PRO-62] 사용자 문의·피드백",
    "status": {
      "id": "cc05a1f2-ffbc-4963-ab6d-6ed84107ae61",
      "name": "Completed",
      "type": "completed"
    },
    "completedAt": "2026-10-23T09:49:19.120Z",
    "url": "https://linear.app/minswon/project/pro-62-사용자-문의피드백-3485bfa067b9"
  }
}
```


### 댓글



#### 4b105617-4fc5-4f0e-b60b-54155abaaf74


```json
{
  "id": "4b105617-4fc5-4f0e-b60b-54155abaaf74",
  "attachments": [],
  "createdAt": "2026-10-18T04:46:41.491Z",
  "updatedAt": "2026-10-18T04:46:41.373Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/468 (dev 853d802), 운영 배포 완료(deploy.yml 성공).

**된 것**
- `POST /v1/feedbacks`(201, 사용자당 시간당 5건·초과 429 `FEEDBACK_RATE_LIMITED`), `GET /v1/feedbacks`(최신 50건), `feedbacks` 테이블. 답변은 운영자가 `answer`·`answered_at` 을 DB 에 직접 채웁니다
- 접수 로그 `문의 접수 완료` → Grafana 규칙 「heymoa 문의 접수」(heymoa-log-alerts) → 기존 IRM 연락처 → Slack. 보낸 사람 이름과 본문이 그대로 실립니다
- docs 계약 미러는 로컬 커밋 973e3815 (push 는 사용자 확인 대기), web 미러·orval 은 APP-1177 에 반영

**안 된 것**
- 운영 접수·Slack 도착 실측은 아직입니다(web 배포 뒤 한 건 보내 확인)
- docs repo push

**설계와 달라진 것**
- logging 규칙은 사용자 글·이름을 로그에 남기지 않게 하지만, 요청에 따라 이 한 줄만 예외로 이름·본문을 싣습니다(PR 본문에 명시)
- 상태 열 없이 `answer` 유무로 답변 여부를 가릅니다. 병합 순서가 docs 미러보다 먼저였습니다(규칙은 미러 먼저)
```
