# APP-1304 — 메일 공통 레이아웃 — 푸터 · `[HeyMoa]` 제목 · UTM과 초대 메일 이전

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1304](https://linear.app/minswon/issue/APP-1304/메일-공통-레이아웃-푸터-heymoa-제목-utm과-초대-메일-이전). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 배경

지금 메일 세 종류(초대, 회의 결과, 회의록 공유)는 레이아웃이 따로이고, 푸터·설정 링크·다크 모드·숨김 미리보기 문구가 없으며, 글자 로고가 연회색 바탕 위에서 읽기 어렵다. 시스템 메일 제목에 접두어가 없고 링크에 유입 표식이 없다. 이 이슈가 끝나면 신규 리마인더·자동 종료 안내가 쓸 공통 레이아웃과 초대 메일이 같은 틀을 쓰고, 선택 메일의 푸터에 수신거부를 넣을 자리가 있다. 알림 설정 링크는 설정 탭이 생기는 트랙 B 뒤에 I31이 더한다. 회의 결과·공유 메일은 이번에 바꾸지 않는다.

## 하는 것

- [ ] 공통 메일 레이아웃 하나를 둔다: 글자 로고(ink 색), 480px 폭 흰 카드와 hairline 테두리·20px 모서리, 알약 버튼 하나, 푸터. 종류별 템플릿은 본문 자리만 갖는다. 다크 모드와 숨김 미리보기 문구를 더한다
- [ ] 푸터는 필수 메일에 「끌 수 없는 필수 안내」 문구를, 선택 메일에 「이 종류의 메일 받지 않기」를 넣을 자리를 둔다. **이 단계의 선택 메일 푸터에는 수신거부 링크만 있다**(알림 설정 링크는 I31). 필수 메일은 받는 사람이 가입자가 아닐 수 있어 설정 링크를 넣지 않는다
- [ ] **첫 템플릿의 범위를 제한한다**: 기존 회의의 중지 상태 통지, 실제 예정 시각(자동 종료 줄), 상태 확인(「회의 열기」)만 담는다. 공통 레이아웃에도 재방문 권유·효익 홍보·광고 문구 자리를 두지 않는다. 최종 문안은 묶음으로 보고 분류를 검토한다(활성화 게이트, 법률 판단은 이 프로젝트의 범위 밖)
- [ ] 시스템 메일(초대 포함)의 제목은 `[HeyMoa] `로 시작한다. 사람이 시작한 회의 결과·공유 메일의 제목은 지금처럼 요청자가 정한 것이다
- [ ] 메일 안의 앱 링크에 고정 UTM(`utm_source=heymoa`, `utm_medium=email`, `utm_campaign=<메일 종류>`)을 붙인다. 노트 id·이메일 같은 식별자를 넣지 않고 수신거부·확인 링크에는 붙이지 않는다. `utm_campaign` 값의 구분자는 `analytics-and-search.md` 4절 규칙과 맞춘다
- [ ] 발신 표시 이름은 시스템 알림에 「HeyMoa」, 초대에 「{초대자} (HeyMoa)」로 한다. 발신 주소는 `no-reply@heymoa.app`을 유지하고 시스템 알림은 회신을 받지 않는다
- [ ] 초대 메일을 새 레이아웃·제목·표시 이름·UTM으로 옮긴다. 본문 템플릿은 루트(조립) 모듈의 `templates/email/`에 있고 세 템플릿은 공통 레이아웃 없이 각자 독립 HTML이다. 제목 접두어는 초대 메일 제목을 만드는 곳과 그 테스트를 함께 바꾼다

## 안 하는 것

* 리마인더 메일 본문과 발송: I17. 자동 종료 안내 메일: I30. 수신거부 링크의 동작: I13
* 푸터의 알림 설정 링크: I31(트랙 B)
* 회의 결과·회의록 공유 메일의 디자인 변경과 외부 수신자 주소 차단 목록
* 광고성 메일, 새 발신 주소(`notify@`)
* 개인정보 처리방침의 수집 범위를 넘는 열람 확인 픽셀·링크 재작성

## 완료 기준

- [ ] 초대 메일의 HTML·텍스트 본문 스냅샷 테스트가 새 레이아웃, `[HeyMoa] ` 제목, 표시 이름, UTM이 붙은 앱 링크를 확인한다
- [ ] 링크 생성 테스트: 앱 링크에는 UTM이 있고 노트 id·이메일 값이 쿼리에 없다. 수신거부·확인 링크에는 UTM이 없다
- [ ] 필수 메일 푸터에는 설정·수신거부 링크가 없고, 선택 메일용 푸터는 수신거부 링크 자리를 렌더한다. 홍보·재방문 권유 문구 자리가 레이아웃에 없다(테스트)
- [ ] 주요 메일 클라이언트(웹 메일, 모바일, 데스크톱)에서 라이트·다크 렌더링을 사람이 눈으로 확인하고 결과를 글로 이슈 완료 댓글에 적는다
- [ ] `./gradlew spotlessCheck build`가 통과한다

---

* 선행: 없음
* 후속: <issue id="964f20ce-d088-4061-957c-c2a9bec9c9e6" href="https://linear.app/minswon/issue/APP-1315/%EC%A4%91%EC%A7%80-%ED%9A%8C%EC%9D%98-%EB%A6%AC%EB%A7%88%EC%9D%B8%EB%8D%94-%EB%A9%94%EC%9D%BC-%EC%A0%91%EC%88%98-%EC%86%8C%EB%B9%84-%EC%9E%AC%ED%99%95%EC%9D%B8-%ED%95%98%EB%A3%A8-%EC%83%81%ED%95%9C-%EC%9D%B4%EC%9B%94-%EC%9E%90%EB%8F%99-%EC%A2%85%EB%A3%8C-%EC%98%88%EC%A0%95-%EC%A4%84">APP-1315</issue> (PRO-67-I17), <issue id="33061196-c610-4973-bf12-ba389e40e8ec" href="https://linear.app/minswon/issue/APP-1346/선택-메일-푸터의-알림-설정-링크">APP-1346</issue> (PRO-67-I31)
* 트랙(마일스톤): A-1 · 중지 회의 리마인더
* PRD: docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
* 프로젝트 문서: `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/integration.md`(메일 추적 세 층), `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/userflow.md`, `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/risks.md`(utm 값 규칙)

Source: PRO-67-I11 · docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/issues/PRO-67-I11-server-mail-layout.md` @ `38bb1549`
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1304",
  "uuid": "1261cd25-bd9b-4087-a28f-bb06ee87e498",
  "title": "메일 공통 레이아웃 — 푸터 · `[HeyMoa]` 제목 · UTM과 초대 메일 이전",
  "projectMilestone": {
    "id": "c357c8bf-9162-4c59-9692-ebac4a16ddab",
    "name": "A-1 · 중지 회의 리마인더"
  },
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1304/메일-공통-레이아웃-푸터-heymoa-제목-utm과-초대-메일-이전",
  "gitBranchName": "feature/app-1304-메일-공통-레이아웃-푸터-heymoa-제목-utm과-초대-메일",
  "createdAt": "2026-10-21T15:39:39.803Z",
  "updatedAt": "2026-10-21T23:40:53.051Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T16:30:33.869Z",
  "startedAt": "2026-10-21T15:54:15.236Z",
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
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-21T15:39:39.803Z",
      "endedAt": "2026-10-21T15:54:15.275Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-21T15:54:15.275Z",
      "endedAt": "2026-10-21T16:30:33.902Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T16:30:33.902Z",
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
        "id": "APP-1346",
        "title": "선택 메일 푸터의 알림 설정 링크"
      },
      {
        "id": "APP-1315",
        "title": "중지 회의 리마인더 메일 — 접수 · 소비 재확인 · 하루 상한 이월 · 자동 종료 예정 줄"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1324",
        "title": "시스템 메일 틀이 Outlook·다크 모드·좁은 폭에서 깨집니다 — 버튼 · 480 폭 · 다크 클래스 · 줄바꿈 · 글꼴 · 색"
      },
      {
        "id": "APP-1323",
        "title": "시스템 메일 틀 — 왼쪽 정렬 · 버튼 아래 문장 자리 · 푸터 종류 설명과 순서 · 큰 제목 h1"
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



#### 3f14ee98-0fc7-48f6-9780-a5c7ab194f49


```json
{
  "id": "3f14ee98-0fc7-48f6-9780-a5c7ab194f49",
  "attachments": [],
  "createdAt": "2026-10-21T16:30:24.399Z",
  "updatedAt": "2026-10-21T16:30:24.369Z",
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
안 된 것: 메일 클라이언트별 라이트·다크 화면 눈 확인(배포 뒤 사람).
```


#### 4dee8fb1-be23-49a0-aea2-6bca5fadfd29


```json
{
  "id": "4dee8fb1-be23-49a0-aea2-6bca5fadfd29",
  "attachments": [],
  "createdAt": "2026-10-21T16:26:41.744Z",
  "updatedAt": "2026-10-21T16:26:41.701Z",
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
- Thymeleaf 파라미터 프래그먼트로 공통 레이아웃 `templates/email/layout.html`(ink 글자 로고, 480px 카드·hairline·20px 모서리, 알약 버튼 하나, 다크 모드, 숨김 미리보기). 버튼·미리보기·푸터는 `MailLayout`이 넣어 홍보 문구 자리가 없습니다
- 푸터 두 변형: 필수(끌 수 없는 필수 안내, 링크 없음) / 선택(수신거부 링크만)
- 초대 메일 이전: 제목 `[HeyMoa] `, 표시 이름 「{초대자} (HeyMoa)」(이름이 비면 「HeyMoa」), 앱 링크 UTM `utm_source=heymoa&utm_medium=email&utm_campaign=invitation`. 수신거부·확인 링크엔 UTM 없음
- 평문 본문 스냅샷·링크·푸터 테스트

**설계와 달라진 것(③)**
- `utm_campaign` 값은 메일 종류를 소문자·하이픈으로 씁니다(`meeting-paused-reminder`). analytics-and-search.md 4절에 맞췄습니다

**안 된 것**
- 메일 클라이언트(웹·모바일·데스크톱) 라이트·다크 눈 확인 — 사람이 해야 합니다
- 시스템 메일 표시 이름 「HeyMoa」는 지금 시스템 메일이 초대뿐이라 리마인더(I17)에서 지정합니다
```


#### d4c10aeb-8a9c-4313-9d50-0900e6e175bd


```json
{
  "id": "d4c10aeb-8a9c-4313-9d50-0900e6e175bd",
  "attachments": [],
  "createdAt": "2026-10-21T15:54:35.508Z",
  "updatedAt": "2026-10-21T15:54:35.492Z",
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

- 루트 모듈 `templates/email/`의 세 템플릿과 초대 메일 발송 경로를 먼저 읽고, 공통 레이아웃(로고·카드·버튼·푸터·다크 모드·숨김 미리보기)을 두고 초대 메일을 옮깁니다.
- 제목 접두어 `[HeyMoa] `, 표시 이름, UTM 링크 생성기를 더하고 스냅샷·링크 테스트로 확인합니다. 회의 결과·공유 메일은 손대지 않습니다.
- 메일 클라이언트별 눈 확인은 사람이 할 일로 남깁니다. 트랙 A-1 서버 이슈들과 한 브랜치·PR 하나로 모읍니다.
```
