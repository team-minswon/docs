# APP-1196 — 처리방침·약관이 현재 서비스의 전송·보관 항목과 맞지 않습니다

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1196](https://linear.app/minswon/issue/APP-1196/처리방침약관이-현재-서비스의-전송보관-항목과-맞지-않습니다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 현상

`/privacy`·`/terms`(구글 로그인 동의 화면에 링크된 주소)가 지금 서비스와 맞지 않습니다.

* 계정 삭제 화면·API가 없는데 「계정 삭제가 처리되면」처럼 적혀 있습니다
* 음성 파일 파기 주기·국외 이전 정보가 「확인 중」으로 남아 있습니다
* LLM이 중계 게이트웨이를 거쳐 openai·azure로 가는데 OpenAI 직접으로 적혀 있습니다
* 문의·피드백(Slack·로그), 외부 AI 에이전트 연동, 회의록 공유 메일(SES·PDF), 데스크톱 컴퓨터 소리 녹음, 임시 참여자, 브라우저 저장소, Soniox 회의 맥락 전송이 빠져 있습니다
* 개인정보 보호책임자·권리 행사 기한, 약관의 해지·준거법·관할·14세 미만 조항이 없습니다

## 할 일

* 처리방침 1\~10조를 사실에 맞게 다시 쓰고, 7조를 사업자별 항목으로, 새 조항은 맨 뒤에 붙입니다(`#section-5` 참조 유지)
* 약관 2·4·6·8조 갱신, 해지·준거법·관할 조항 추가
* 시행일 2026-10-18 즉시 시행, 두 페이지 개정 안내
* `legal-pages.test.tsx` 갱신

## 범위 밖

* 계정 삭제 기능, 참석자 고지 UI, 책임 제한 문구의 법적 유효성(법률 검토 대상)
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1196",
  "uuid": "d5b471ce-e825-4a05-b7ec-54d0c181b34f",
  "title": "처리방침·약관이 현재 서비스의 전송·보관 항목과 맞지 않습니다",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1196/처리방침약관이-현재-서비스의-전송보관-항목과-맞지-않습니다",
  "gitBranchName": "feature/app-1196-처리방침약관이-현재-서비스의-전송보관-항목과-맞지",
  "createdAt": "2026-10-18T08:13:00.405Z",
  "updatedAt": "2026-10-19T07:53:20.219Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T08:26:52.925Z",
  "startedAt": "2026-10-18T08:13:00.465Z",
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
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-18T08:13:00.405Z",
      "endedAt": "2026-10-18T08:26:52.941Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T08:26:52.941Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-61] 전사 인식 맥락과 용어 사전",
  "projectId": "eac85311-3cd6-43df-8342-117cf425c9ae",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  },
  "projectSnapshot": {
    "id": "P-APP-69",
    "uuid": "eac85311-3cd6-43df-8342-117cf425c9ae",
    "name": "[PRO-61] 전사 인식 맥락과 용어 사전",
    "status": {
      "id": "cc05a1f2-ffbc-4963-ab6d-6ed84107ae61",
      "name": "Completed",
      "type": "completed"
    },
    "completedAt": "2026-10-23T09:50:04.977Z",
    "url": "https://linear.app/minswon/project/pro-61-전사-인식-맥락과-용어-사전-2c37c46d4c87"
  }
}
```


### 댓글



#### 7af7747c-9fb9-41fd-85fa-b9095f8dad5f


```json
{
  "id": "7af7747c-9fb9-41fd-85fa-b9095f8dad5f",
  "attachments": [],
  "createdAt": "2026-10-18T08:26:51.386Z",
  "updatedAt": "2026-10-18T08:26:51.278Z",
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
머지: dev·main `d779e946f0f24402af4c1922c2d50d03ab422d9e`

**된 것**
- 처리방침 3·4조: 데스크톱 컴퓨터 소리(OS 권한), Soniox 회의 맥락(프로젝트·회의 제목·참석자 이름·사전 안건·용어 사전·주제·배경), 외부 AI 에이전트(워크스페이스 전체·전사 열람, 90일 미사용 만료, 해제), 웹 검색(이용하는 경우 검색어만)
- 처리방침 1조: 임시 참여자·비가입 참석자 이름, 공유 메일 수신자·메시지·PDF, 문의(계정·내용·화면 주소·환경 요약)
- 처리방침 5조: `sidebar_state` 쿠키, localStorage `heymoa:` 값, sessionStorage 녹음 탭 식별자. 「이용 통계 보내기」는 브라우저·기기별이고 Vercel Analytics·Speed Insights에는 적용되지 않음
- 처리방침 6조: 음성 파일 「확인 중」 → 「필요한 기간 보관, 노트 삭제 시 함께 삭제」, 공유 PDF 30일
- 처리방침 7조: 사업자별 항목(Soniox, pyannote.ai, OpenRouter+OpenAI·Azure, AWS(SES), Vercel, Google, PostHog, Grafana Cloud, Slack). 「확인 중」 문단 삭제
- 약관 2·4·6조 기능 갱신, 8조 메일·초대·문의 남용 금지
- 상단 변경 안내(notice)와 그 렌더 분기 삭제, 시행일 2026-10-18
- 검증: vitest(app/(static) 12개), lint, typecheck, `pnpm build`(/privacy·/terms 정적 생성, 빌드 HTML에서 문구 확인), e2e `landing.spec.ts` 3개, codex 리뷰 지적 없음

**안 된 것 (사용자 지시로 범위 제외)**
- 계정 삭제 절차, 보관 기간 표, 개인정보 보호책임자, 14세 미만, 탈퇴·준거법·관할 조항 신설
- 전체 e2e는 돌리지 않았습니다

**확인 못 해 일반 표기**
- Soniox·pyannote.ai·OpenRouter·OpenAI·Azure·Vercel·Google·Grafana Cloud·Slack의 처리 국가와 보유 기간 → 「해당 사업자의 처리 지역」「해당 사업자의 정책에 따름」
- 운영에서 웹 검색 사용 여부 → 「이용하는 경우」

**법적 검토 필요**
- 국외 이전 국가 미기재, 9조 책임 제한 문구, 고지 없이 즉시 시행한 점(10조 30일 약속과의 관계), 보호책임자·구제 방법 미기재

**설계와 달라진 것**
- 사용자 정정으로 신설 조항과 개정 안내 문구를 넣지 않았습니다
```


#### 690191aa-fd01-4516-ae57-7bda7115008a


```json
{
  "id": "690191aa-fd01-4516-ae57-7bda7115008a",
  "attachments": [],
  "createdAt": "2026-10-18T08:13:18.610Z",
  "updatedAt": "2026-10-18T08:13:18.585Z",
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
착수합니다. server·ai·web 코드로 각 항목(계정 삭제, 음성 보관, LLM 게이트웨이, 문의, 에이전트 연동, 공유 메일, 데스크톱, Soniox 맥락, 브라우저 저장소)을 먼저 확인하고, 확인 안 되는 사실은 일반 표기로 씁니다. 조 번호는 유지하고 새 조항은 맨 뒤에 붙입니다(`/privacy#section-5` 참조 유지). 시행일은 2026-10-18 즉시 시행입니다.
```
