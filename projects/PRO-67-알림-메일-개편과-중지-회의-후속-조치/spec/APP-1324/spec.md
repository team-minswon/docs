# APP-1324 — 시스템 메일 틀이 Outlook·다크 모드·좁은 폭에서 깨집니다 — 버튼 · 480 폭 · 다크 클래스 · 줄바꿈 · 글꼴 · 색

갱신: 2026-11-14

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1324/시스템-메일-틀이-outlook다크-모드좁은-폭에서-깨집니다-버튼-480-폭-다크-클래스-줄바꿈-글꼴-색)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

<issue id="1261cd25-bd9b-4087-a28f-bb06ee87e498" label="APP-1304" href="https://linear.app/minswon/issue/APP-1304/메일-공통-레이아웃-푸터-heymoa-제목-utm과-초대-메일-이전" /> 공통 메일 틀은 Outlook Windows(Word 렌더러)에서 알약 버튼이 글자 띠로 무너지고(`<a>` 의 padding·radius 무시), `max-width:480px` 이 무시되어 카드가 창 전체로 늘어납니다. 한글 글꼴 스택에 맑은 고딕이 없어 바탕·Times 로 떨어질 수 있습니다. 다크 모드 클래스가 여섯 개뿐이라 리마인더의 정보 표 선·예정 줄 상자가 다크에서 튑니다. `word-break` 지정이 없어 한글이 음절 한가운데서 끊기고 날짜·시각이 갈라집니다. 숨김 미리보기 뒤 채움이 없어 짧은 미리보기 뒤로 로고·제목 글자가 붙어 나옵니다. 푸터 흐림 색(`#78716c`, 4.40:1)은 12px 글자 AA(4.5:1)에 못 미칩니다.

## 하는 것

- [ ] 버튼을 `<td bgcolor>` 칸 안 `<a>` + `mso-padding-alt` 로, Outlook 용 `<v:roundrect>` VML 판을 조건부 주석으로
- [ ] Outlook 고스트 테이블(`<!--[if mso]><table width="480">`)로 폭 고정, 세로 간격은 `td padding`
- [ ] 다크 클래스 `.mail-line`(표 선)·`.mail-callout`(예정 줄 상자) 추가
- [ ] 카드·푸터 `td` 에 인라인 `word-break:keep-all;overflow-wrap:anywhere`. 본문 템플릿이 날짜·시각을 `white-space:nowrap` 으로 묶을 수 있게 하고, 초대 메일 만료 시각에 적용(회의 제목은 묶지 않음 — 긴 제목이 정보 표를 밀어 깨짐을 시안에서 확인)
- [ ] 글꼴 스택에 `'Malgun Gothic','맑은 고딕'`, mso 조건 `<style>` 로 맑은 고딕 강제
- [ ] 숨김 미리보기 뒤 `&#847;&zwnj;&nbsp;` 채움
- [ ] 버튼 `#292524`·15px·14×32(DESIGN.md Ink Primary), 흐림 `#6b6560`·푸터 줄 높이 1.9

## 안 하는 것

* 메일 문구 변경(<issue id="964f20ce-d088-4061-957c-c2a9bec9c9e6" label="APP-1315" href="https://linear.app/minswon/issue/APP-1315/중지-회의-리마인더-메일-접수-소비-재확인-하루-상한-이월-자동-종료-예정-줄" />·<issue id="67517477-1a00-45fb-81f8-55a43abe7a7b" label="APP-1318" href="https://linear.app/minswon/issue/APP-1318/자동-종료-안내-메일" /> 몫). 다크 모드 값 자체(dev 값 유지)
* 실제 메일 클라이언트(Litmus·실기) 확인 — 리마인더 발송 전 <issue id="964f20ce-d088-4061-957c-c2a9bec9c9e6" label="APP-1315" href="https://linear.app/minswon/issue/APP-1315/중지-회의-리마인더-메일-접수-소비-재확인-하루-상한-이월-자동-종료-예정-줄" /> 완료 기준에서 봅니다
* 로고 글꼴 변경(dev 그대로 Georgia)

## 완료 기준

- [ ] 렌더된 HTML 에 VML `v:roundrect`, `<!--[if mso]>` 고스트 테이블, `bgcolor="#292524"` 버튼 칸, `.mail-line`·`.mail-callout`, 인라인 keep-all, 맑은 고딕, 채움 문자, `#6b6560` 이 있다(시험)
- [ ] 흐림 색 대비가 `#f5f5f4` 바탕에서 4.5:1 이상이다(시험에서 계산)
- [ ] Chromium 600·360·320 폭에서 초대 메일 본문·푸터에 낱말 안 끊김이 없다
- [ ] `./gradlew spotlessCheck build` 통과

---

* 선행: <issue id="1261cd25-bd9b-4087-a28f-bb06ee87e498" label="APP-1304" href="https://linear.app/minswon/issue/APP-1304/메일-공통-레이아웃-푸터-heymoa-제목-utm과-초대-메일-이전" />(완료)
* 후속: <issue id="964f20ce-d088-4061-957c-c2a9bec9c9e6" label="APP-1315" href="https://linear.app/minswon/issue/APP-1315/중지-회의-리마인더-메일-접수-소비-재확인-하루-상한-이월-자동-종료-예정-줄" />, <issue id="67517477-1a00-45fb-81f8-55a43abe7a7b" label="APP-1318" href="https://linear.app/minswon/issue/APP-1318/자동-종료-안내-메일" />
* 근거: 10-22 메일 시안 검토 M-1·M-2·M-4·M-5·M-12·M-13·M-15·M-W1·M-W2·M-L6, 합의안 6절 V4\~V8·V10·V11
```

### Linear 댓글 원문

#### 댓글 e1a1c13b-a04c-4a5e-81e1-59686e2fb6a9

```json
{
  "id": "e1a1c13b-a04c-4a5e-81e1-59686e2fb6a9",
  "attachments": [],
  "createdAt": "2026-10-21T17:18:31.931Z",
  "updatedAt": "2026-10-21T17:18:31.901Z",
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
머지: https://github.com/team-minswon/heymoa-server/commit/8d7b9929 (dev, PR #497). 운영 배포 전입니다.

**된 것**
- Outlook 버튼(VML + `td bgcolor`), 480 고정 표, 다크 모드 `.mail-line`·`.mail-callout`, `keep-all`·`overflow-wrap:anywhere` 인라인, 날짜·시각 nowrap(회의 제목은 묶지 않음), 맑은 고딕, 미리보기 채움 문자, 버튼 색·푸터 대비 AA

**안 된 것**
- 실제 메일 앱 확인 전입니다. Outlook Windows 는 `keep-all` 을 무시해 한글이 음절 단위로 끊길 수 있고, Outlook 버튼 폭 200px 고정이라 버튼 문구가 약 12자를 넘으면 넘칠 수 있습니다

**설계와 달라진 것**
- 없습니다
```

#### 댓글 0a8ebeba-abbc-4c3b-ab2c-892cb102f6fd

```json
{
  "id": "0a8ebeba-abbc-4c3b-ab2c-892cb102f6fd",
  "attachments": [],
  "createdAt": "2026-10-21T17:14:06.131Z",
  "updatedAt": "2026-10-21T17:14:06.099Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/497 (APP-1323 과 함께, 병합 전)

- 커밋 e6905bae7: VML 버튼 + `td bgcolor` 버튼, 480 고스트 테이블, 맑은 고딕, `.mail-line`·`.mail-callout`, 인라인 keep-all, 만료 시각 nowrap, 미리보기 채움, 버튼 `#292524`, 흐림 `#6b6560`
- Chromium 600·360·320 × 라이트·다크: 낱말 안 끊김 0건, 넘침 없음
- 남은 것: 실제 Outlook·Gmail 앱·Apple Mail 확인(APP-1315 발송 전), VML 폭 200px 고정이라 긴 버튼 문구는 Outlook 에서 넘칠 수 있음
```

#### 댓글 b28b4a39-4052-4280-be0e-ed7f12f16c68

```json
{
  "id": "b28b4a39-4052-4280-be0e-ed7f12f16c68",
  "attachments": [],
  "createdAt": "2026-10-21T17:01:16.492Z",
  "updatedAt": "2026-10-21T17:01:16.457Z",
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
착수합니다. APP-1323 과 한 브랜치(`feature/app-1323-mail-layout-followups`)·PR 하나로, 커밋은 이슈마다 나눕니다.

1. 버튼을 `td bgcolor` + `mso-padding-alt` 로 바꾸고 VML `v:roundrect` 를 mso 조건 주석에 둡니다
2. 고스트 테이블·맑은 고딕 스택·mso 글꼴 강제·미리보기 채움·다크 클래스 두 개를 레이아웃에 더합니다
3. 카드·푸터 인라인 keep-all, 초대 만료 시각 nowrap, 버튼·흐림 색을 바꿉니다
4. 렌더 HTML 시험을 더하고 Chromium 600·360·320 으로 줄바꿈을 잽니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1324",
  "uuid": "a5185ae3-45b3-476f-a556-4239e13e74b5",
  "title": "시스템 메일 틀이 Outlook·다크 모드·좁은 폭에서 깨집니다 — 버튼 · 480 폭 · 다크 클래스 · 줄바꿈 · 글꼴 · 색",
  "projectMilestone": {
    "id": "c357c8bf-9162-4c59-9692-ebac4a16ddab",
    "name": "A-1 · 중지 회의 리마인더"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1324/시스템-메일-틀이-outlook다크-모드좁은-폭에서-깨집니다-버튼-480-폭-다크-클래스-줄바꿈-글꼴-색",
  "gitBranchName": "feature/app-1324-시스템-메일-틀이-outlook다크-모드좁은",
  "createdAt": "2026-10-21T17:01:05.506Z",
  "updatedAt": "2026-10-21T17:18:36.161Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T17:18:36.135Z",
  "startedAt": "2026-10-21T17:01:12.377Z",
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
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-21T17:01:05.506Z",
      "endedAt": "2026-10-21T17:01:12.397Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-21T17:01:12.397Z",
      "endedAt": "2026-10-21T17:18:36.155Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T17:18:36.155Z",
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
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1323",
        "title": "시스템 메일 틀 — 왼쪽 정렬 · 버튼 아래 문장 자리 · 푸터 종류 설명과 순서 · 큰 제목 h1"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1324",
  "uuid": "a5185ae3-45b3-476f-a556-4239e13e74b5",
  "title": "시스템 메일 틀이 Outlook·다크 모드·좁은 폭에서 깨집니다 — 버튼 · 480 폭 · 다크 클래스 · 줄바꿈 · 글꼴 · 색",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
  "projectId": "e674d366-83d9-404f-84d9-c9182df53b11",
  "parentId": null,
  "createdAt": "2026-10-21T17:01:05.506Z",
  "updatedAt": "2026-10-21T17:18:36.161Z",
  "url": "https://linear.app/minswon/issue/APP-1324/시스템-메일-틀이-outlook다크-모드좁은-폭에서-깨집니다-버튼-480-폭-다크-클래스-줄바꿈-글꼴-색"
}
```
