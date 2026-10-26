# APP-1334 — 알림 모달 · 알림 설정 web 사건 등록

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1334](https://linear.app/minswon/issue/APP-1334/알림-모달-알림-설정-web-사건-등록). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 배경

web 사건은 `AnalyticsEvent`에 등록한 이름만 보낼 수 있다. 알림 모달과 알림 설정을 쓰는 방식을 볼 사건이 없다. 이 이슈는 이름과 속성을 먼저 등록해 I09·I10이 같은 정의를 쓰게 한다.

## 하는 것

- [ ] `AnalyticsEvent`와 `WebEventProperties`에 등록한다: `notifications_opened`(`unread_count`), `notification_clicked`(`type`, `was_unread`), `notifications_all_read_clicked`(`count`), `notification_setting_changed`(`scope`, `type`, `channel`, `enabled`), `notification_settings_reset`
- [ ] 기존 `settings_tab_opened`의 `section`에 `notifications`를 더하고 `from`(`modal`, `settings`)을 추가한다
- [ ] 새 사건은 PostHog로만 보낸다. 속성은 종류·개수·`workspace_id`뿐이다
- [ ] docs의 사건 목록(`analytics-and-search.md` 3절)을 같은 흐름에서 갱신한다

## 안 하는 것

* 사건을 실제로 보내는 코드: I09, I10
* `note_opened.source`와 처리방침: I25. 타임라인 안내 사건: I26

## 완료 기준

- [ ] 등록하지 않은 이름은 타입 검사에서 실패하고 새 이름과 속성 타입이 위 정의와 같다(`pnpm typecheck`, 단위 테스트)
- [ ] 속성에 노트 id·이메일·이름·제목을 넣을 수 없다는 점이 타입 또는 테스트로 확인된다
- [ ] docs 사건 목록이 갱신돼 있다
- [ ] `pnpm test:run && pnpm verify`가 통과한다

---

* 선행: 없음
* 후속: <issue id="7fa61c61-8954-4a13-9629-21c62d391d0a" href="https://linear.app/minswon/issue/APP-1340/사이드바-알림-모달-초대-처리-서버-필터-60초-개수-폴링">APP-1340</issue> (PRO-67-I09), <issue id="dc630e71-10e8-4257-9e39-191c5eb3efdb" href="https://linear.app/minswon/issue/APP-1341/설정-계정-알림-탭과-메일-푸터용-리다이렉트-라우트">APP-1341</issue> (PRO-67-I10)
* 트랙(마일스톤): B · 알림 개편
* PRD: docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
* 프로젝트 문서: `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/observability.md`

Source: PRO-67-I32 · docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/issues/PRO-67-I32-web-notification-events.md` @ `1b02d393`
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1334",
  "uuid": "0c6f8389-d56c-477b-a89f-0ad3dbcf61d2",
  "title": "알림 모달 · 알림 설정 web 사건 등록",
  "projectMilestone": {
    "id": "e9e80485-0796-4c78-80c9-9a327c562cb1",
    "name": "B · 알림 개편"
  },
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1334/알림-모달-알림-설정-web-사건-등록",
  "gitBranchName": "feature/app-1334-알림-모달-알림-설정-web-사건-등록",
  "createdAt": "2026-10-21T23:36:37.612Z",
  "updatedAt": "2026-10-21T23:57:57.203Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T23:53:34.706Z",
  "startedAt": "2026-10-21T23:44:40.271Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-web",
    "Improvement"
  ],
  "attachments": [
    {
      "id": "23825034-6073-466b-997c-3fd97a0c5b72",
      "title": "[APP-1334·1333·1347] web 사건 목록에 알림·타임라인 안내 사건, 노트 목록 필터 없음 반영",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/260"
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
      "startedAt": "2026-10-21T23:36:37.612Z",
      "endedAt": "2026-10-21T23:44:40.291Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-21T23:44:40.291Z",
      "endedAt": "2026-10-21T23:53:34.725Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T23:53:34.725Z",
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
        "id": "APP-1341",
        "title": "설정 > 계정 > 알림 탭과 메일 푸터용 리다이렉트 라우트"
      },
      {
        "id": "APP-1340",
        "title": "사이드바 알림 모달 — 초대 처리 · 서버 필터 · 60초 개수 폴링"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1333",
        "title": "타임라인 첫 항목 안내 말풍선"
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



#### d0f672f1-6a0b-43e8-8695-eea9cf465cac


```json
{
  "id": "d0f672f1-6a0b-43e8-8695-eea9cf465cac",
  "attachments": [],
  "createdAt": "2026-10-21T23:57:57.262Z",
  "updatedAt": "2026-10-21T23:57:57.203Z",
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
머지: `pro-67/timeline-hint-events` 의 `ec9738c5` (로컬, 아직 dev·운영 미반영 — push 는 server 배포 뒤 감독이 합니다)

**된 것**
- `AnalyticsEvent`·`WebEventProperties` 에 `notifications_opened`(`unread_count`)·`notification_clicked`(`type`, `was_unread`)·`notifications_all_read_clicked`(`count`)·`notification_setting_changed`·`notification_settings_reset` 등록. 모두 `workspace_id` 를 싣습니다. `type`·`channel` 은 생성된 계약 enum 이라 종류가 늘면 orval 이 같이 넓힙니다
- `notification_setting_changed` 는 `scope` 로 가르는 유니온입니다 — `all`·`email` 은 `enabled` 만, `type` 일 때만 `type`·`channel` 이 필수
- `settings_tab_opened.section` 에 `notifications`, 필수 `from`(`modal`·`settings`). 지금 설정 창의 탭 이동은 `from: "settings"` 를 보냅니다
- 타입 테스트(`lib/analytics/track.test.ts`): 정의 일치, 노트 id·알림 id·이메일·이름·제목 키 불가, 등록 안 된 종류·범위 거절
- docs 사건 목록: docs PR #260 (squash `d89f4d22`)
- 게이트: test:run·lint·typecheck 는 이 브랜치에서, 5종 전체는 APP-1333 과 합친 상태에서 통과(e2e `meeting-review.spec.ts:147`·`:253` 이 병렬에서만 흔들리고 `--workers=1` 단독 통과)

**안 된 것**
- 실제 발화는 I09(APP-1340)·I10(APP-1341) 몫입니다

**설계와 달라진 것**
- `notification_settings_reset` 에 속성 「없음」 대신 `workspace_id` 를 실었습니다(시험 워크스페이스 거르기, 「종류·개수·workspace_id 뿐」 원칙 안)
```


#### d3c59845-cba7-411f-ae40-b7a1f0c04984


```json
{
  "id": "d3c59845-cba7-411f-ae40-b7a1f0c04984",
  "attachments": [],
  "createdAt": "2026-10-21T23:44:41.303Z",
  "updatedAt": "2026-10-21T23:44:41.283Z",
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
착수합니다. 브랜치 `feature/app-1334-notification-events`(묶음 `pro-67/timeline-hint-events`).

1. `lib/analytics/track.ts`의 `AnalyticsEvent`·`WebEventProperties`에 알림 모달·설정 사건 다섯 개를 등록합니다
2. `settings_tab_opened.section`에 `notifications`, `from`(`modal`·`settings`)을 더하고 지금 설정 화면의 호출은 `from: "settings"`로 맞춥니다
3. 금지 값(노트 id·이메일·이름·제목)을 받을 수 없다는 타입 테스트를 더합니다
4. docs `analytics-and-search.md` 3절을 docs PR로 갱신합니다
```
