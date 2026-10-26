# 회의 종료 직후 회의 기록 경험을 묻는 의견 창

- 이슈: [APP-1275](https://linear.app/minswon/issue/APP-1275)
- 프로젝트: [PRO-62 사용자 문의·피드백](../../prd.md)
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음(APP-1174 의 `POST /v1/feedbacks` 를 소비)

## 무엇이 문제인가

의견은 사이드바 「문의·피드백」을 직접 열어야만 보낼 수 있다. 회의 직후는 녹음·자막에서 불편했던 점이 가장 생생한 때인데, 그 순간에 묻는 자리가 없다. 종료 뒤 화자 분리와 요약이 몇 분 걸리므로 그 대기 시간에 짧게 묻는다.

## 이렇게 만들었다

- **언제**: 종료 확인창의 「회의 종료」를 누르고 1초 뒤. 확인창이 닫히고 요약 탭이 자리 잡은 것을 본 다음이다. 그사이 다른 노트로 가면 예약을 버리고, 돌아와도 뜨지 않는다. 창은 회차마다 새로 마운트해 지난 입력이 남지 않는다.
- **모양**: 요약 탭 위에 뜨는 창. 배경은 검정 40%, 블러 없음(뒤에서 진행 표시와 요약이 나타나는 것이 보이게), 폭 640px.
- **상태 줄**: 창 머리가 분석 흐름을 따라 「회의를 정리하고 있어요 · 창을 닫아도 계속돼요」에서 「요약이 준비됐어요」로 바뀐다. 분석이 실패하면 기다려도 끝나지 않으므로 「회의를 분석하지 못했어요 · 요약 탭에서 다시 분석할 수 있어요」로 바꾼다. 기다리는 중에 흐름 조회가 실패하면(캐시에 이전 데이터가 남아 있어도) 「요약 상태를 불러오지 못했어요」로 바꾼다 — 요약 탭도 같은 자리에서 재시도 화면이다. 요약 탭이 이미 폴링하는 흐름 캐시만 읽고 따로 요청하지 않는다.
- **묻는 것**: 요약은 아직 없으니 요약 품질이 아니라 방금 회의의 기록 경험이다. 「방금 회의, 아쉬운 점이 있었나요?」
- **입력**: 항목 4개 중 하나(녹음·소리 · 실시간 자막 · 속도·사용법 · 기타)와 선택 글. 항목 카드는 문의 창의 분류 카드와 같은 컴포넌트(`ChoiceCards`)다. 고른 항목에 따라 글칸 안내 문구가 바뀐다. 항목이나 글이 있어야 보낼 수 있다.
- **저장**: `POST /v1/feedbacks`, 분류 `OTHER`, 본문 머리 `[회의 종료 후] <항목>`. 서버가 Slack 으로 알리고, 사용자는 「내 문의」에서 답을 본다. 회의 내용은 자동으로 붙지 않는다.
- **빈도**: 같은 사용자에게 7일에 한 번. X · Esc · 바깥 클릭으로 닫으면 14일 쉰다. 「회의 후 의견 묻지 않기」는 다시 띄우지 않는다. 기록이 3분 미만인 회의에는 띄우지 않는다. 다음 차례와 끔 표시는 사용자별 브라우저 표시(`heymoa:u:{userId}:end-feedback-next-at` · `end-feedback-off`)다. 저장소를 못 읽거나 못 쓰면 간격을 지킬 수 없으므로 묻지 않는다.
- **크기**: 창 높이는 화면 높이 안으로 제한하고 안에서 스크롤한다. 낮은 가로 화면이나 긴 글에서도 보내기 버튼에 닿는다.
- **닫기**: 항목을 골랐거나 글을 쓰는 중에는 바깥 클릭으로 닫히지 않는다.
- **기록**: 띄움은 `feedback_opened`(`from: meeting_end`), 닫음은 `feedback_dismissed`(`from`, `forever`), 보냄은 기존 `feedback_sent` 가 센다.

## 검토한 다른 안

- **요약 탭 안 인라인 카드**: 진행 표시를 가리지 않지만, 화면 위에 뜨는 창을 택했다.
- **엄지(좋았어요 / 아쉬웠어요) 먼저**: 빼고 항목 선택만 남겼다.
- **매 회의마다 묻기**: 7일 간격으로 줄였다. 회의 끝 설문은 표본이나 쿨다운으로 묻는 것이 일반적이다(Teams 통화 평가 10%, Microsoft 회의 설문 연구의 7일 쿨다운).

## 시험

- 단위: 3분 미만 제외 · 7일 간격 · 닫으면 14일 · 묻지 않기 영구, 상태 줄 전환, 항목이나 글이 있어야 보내고 머리와 글이 함께 실림.
- 목 서버에서 종료 → 1초 뒤 창 → 항목 선택 → 보내기 → 「내 문의」 왕복을 브라우저로 확인.


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1275](https://linear.app/minswon/issue/APP-1275/회의-종료-직후-회의-기록-경험을-묻는-의견-창). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 제품 결과

회의를 종료하면 화자 분리와 요약이 도는 동안 요약 탭 위에 의견 창이 뜹니다. 사용자는 방금 회의의 기록 경험에서 아쉬웠던 점을 항목 하나와 선택 글로 남기고, 운영팀은 기존 문의와 같은 길(Slack 알림, 「내 문의」 답변)로 받습니다.

## 왜 필요한가

지금은 사용자가 사이드바의 「문의·피드백」을 직접 열어야만 의견을 보낼 수 있습니다. 회의 직후는 녹음·자막에서 불편했던 점이 가장 생생한 때인데, 그 순간에 묻는 자리가 없습니다. 종료 뒤 처리 대기 시간이 몇 분 걸리므로 그 시간에 짧게 묻습니다.

## 하는 것

- [ ] 종료 확인창의 「회의 종료」를 누르고 1초 뒤, 요약 탭 위에 의견 창을 띄웁니다. 배경은 검정 40%, 블러 없음, 폭 640px
- [ ] 창 머리의 상태 줄이 분석 흐름을 따라 「회의를 정리하고 있어요」에서 「요약이 준비됐어요」로 바뀝니다. 요약 탭이 이미 받아 오는 흐름 캐시만 읽습니다
- [ ] 항목 4개(녹음·소리, 실시간 자막, 속도·사용법, 기타)를 문의 창과 같은 2열 카드로 하나 고르고, 선택 글을 씁니다. 항목이나 글이 있어야 보낼 수 있습니다
- [ ] 보내면 `POST /v1/feedbacks` 에 분류 `OTHER`, 본문 머리 `[회의 종료 후] <항목>` 으로 저장합니다
- [ ] 같은 사용자에게 7일에 한 번만 띄웁니다. 닫으면 14일 쉬고, 「회의 후 의견 묻지 않기」를 누르면 다시 띄우지 않습니다. 기록이 3분 미만인 회의에는 띄우지 않습니다
- [ ] 띄움(`feedback_opened`, `from: meeting_end`)과 닫음(`feedback_dismissed`)을 PostHog 로 보냅니다. 보냄은 기존 `feedback_sent` 가 셉니다
- [ ] 문의 창의 분류 카드를 공용 컴포넌트로 꺼내 두 창이 같이 씁니다

## 안 하는 것

* 서버와 계약 변경. 기존 `POST /v1/feedbacks` 와 분류 `OTHER` 를 그대로 씁니다

## 완료 기준

- [ ] 목 서버에서 종료 → 1초 뒤 창 → 항목 선택 → 보내기 → 「내 문의」에 `[회의 종료 후]` 글이 보입니다
- [ ] 이유를 고르거나 글을 쓰는 중에는 바깥 클릭으로 닫히지 않고, X·Esc·바깥 클릭으로 닫으면 14일 동안 다시 뜨지 않습니다
- [ ] `pnpm test:run && pnpm lint && pnpm typecheck && pnpm build && pnpm test:e2e` 통과

## 의존 관계

* 선행: 없음 (<issue id="62ad3a2d-d5ae-48d5-b18f-734e37fdbbd4" href="https://linear.app/minswon/issue/APP-1177/문의피드백이-메일-앱에-의존해-보낼-수-없고-보낸-문의와-답변을-볼-수-없습니다">APP-1177</issue> 의 문의 API 소비)
* 후속: 없음

## 관련 문서

* PRD: docs `projects/PRO-62-사용자-문의-피드백/prd.md`

설계: docs `projects/PRO-62-사용자-문의-피드백/spec/APP-1275/spec.md`
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1275",
  "uuid": "89beb32d-7fc2-44e8-a974-45bfdd64e675",
  "title": "회의 종료 직후 회의 기록 경험을 묻는 의견 창",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1275/회의-종료-직후-회의-기록-경험을-묻는-의견-창",
  "gitBranchName": "feature/app-1275-회의-종료-직후-회의-기록-경험을-묻는-의견-창",
  "createdAt": "2026-10-21T06:51:11.048Z",
  "updatedAt": "2026-10-21T07:17:20.499Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T07:14:49.926Z",
  "startedAt": "2026-10-21T06:51:11.160Z",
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
    "Feature"
  ],
  "attachments": [
    {
      "id": "85db88d8-e5de-4417-a053-9da319abb81c",
      "title": "[APP-1275] 회의 종료 직후 의견 창 spec · 이벤트 목록",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/241"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-21T06:51:11.048Z",
      "endedAt": "2026-10-21T07:14:49.926Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T07:14:49.926Z",
      "endedAt": "2026-10-21T07:15:23.822Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-21T07:15:23.822Z",
      "endedAt": "2026-10-21T07:17:20.492Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T07:17:20.492Z",
      "endedAt": null
    }
  ],
  "createdBy": "한지원",
  "createdById": "9fc83db1-4485-4e07-8473-a56682c5e20e",
  "assignee": "한지원",
  "assigneeId": "9fc83db1-4485-4e07-8473-a56682c5e20e",
  "project": "[PRO-62] 사용자 문의·피드백",
  "projectId": "1065e30e-d40e-4e52-90a4-216c00611b6c",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1177",
        "title": "문의·피드백이 메일 앱에 의존해 보낼 수 없고, 보낸 문의와 답변을 볼 수 없습니다"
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



#### d054a6d3-4d4f-4f27-bbc5-c6b65e78fe1a


```json
{
  "id": "d054a6d3-4d4f-4f27-bbc5-c6b65e78fe1a",
  "attachments": [],
  "createdAt": "2026-10-21T07:17:19.257Z",
  "updatedAt": "2026-10-21T07:17:19.223Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

```markdown
머지: https://github.com/team-minswon/heymoa-web/commit/236d98f (dev)

**된 것**
- 종료 확인창의 「회의 종료」를 누르고 1초 뒤 요약 탭 위에 의견 창이 뜹니다. 배경 검정 40%(블러 없음), 폭 640px, 높이는 화면 안에서 스크롤합니다. 목 서버 브라우저에서 1.065초 뒤 뜨는 것과 812×375 에서 보내기 버튼에 닿는 것을 확인했습니다.
- 항목 4개 카드(문의 창과 같은 `ChoiceCards`)와 선택 글을 `POST /v1/feedbacks`(분류 `OTHER`, 머리 `[회의 종료 후] <항목>`)로 보내고 「내 문의」에 보이는 것을 확인했습니다.
- 상태 줄: 정리 중 · 요약 준비됨 · 분석 실패 · 조회 실패. 빈도: 7일 간격, 닫으면 14일, 「회의 후 의견 묻지 않기」 영구, 3분 미만 회의와 저장소를 못 쓰는 브라우저 제외. 다른 노트로 가면 예약을 버립니다. 단위 테스트로 확인합니다.
- PostHog: `feedback_opened`(`from: meeting_end`) · `feedback_dismissed`. docs#241 로 이벤트 목록과 spec 을 올렸습니다.

**안 된 것**
- `main` 승격은 하지 않았습니다.
- e2e `meeting-review.spec.ts` 「삭제하고 다시 열면 재노출하지 않는다」는 origin/dev 에서도 간헐적으로 실패하는 기존 불안정 시험이라 이번 범위 밖입니다. 최종 검증은 163/164 이고, 실패 하나가 이 시험입니다.

**설계와 달라진 것**
- 없습니다. dev squash 커밋의 파일 트리가 검증·codex 4회차를 마친 브랜치와 같아 병합 뒤 재검증은 생략했습니다.
```


#### 1c4209e3-1acb-489e-a4b7-915bdf97840a


```json
{
  "id": "1c4209e3-1acb-489e-a4b7-915bdf97840a",
  "attachments": [],
  "createdAt": "2026-10-21T07:12:45.254Z",
  "updatedAt": "2026-10-21T07:12:45.198Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

```markdown
codex 리뷰 2~4회차.

- 2회차 P2 두 건(`6419540`): 창 높이를 화면 안으로 제한하고 안에서 스크롤합니다(812×375 에서 보내기 버튼이 밀렸습니다). 흐름 첫 조회가 실패하면 「불러오지 못했어요」로 알립니다.
- 3회차 P2 세 건(`98fb4f6`): 「내 문의」 목록 갱신을 `useCreateFeedback` 훅 옵션으로 옮겼습니다. 저장소를 못 읽거나 못 쓰면 묻지 않습니다. 폴링이 실패하면 캐시가 남아 있어도 「불러오지 못했어요」로 바꿉니다.
- 4회차: 지적 없음.

e2e 는 회차마다 162/164 근처에서 서로 다른 시험이 실패했습니다. 그중 `meeting-review.spec.ts` 「삭제하고 다시 열면 재노출하지 않는다」는 origin/dev(`a7252a3`)에서도 `--repeat-each=3` 12번 중 2번 실패하는 기존 불안정 시험입니다. 다른 실패 시험(도움말 검색, 회의록 PDF, 스켈레톤 기하, 발화 화자 재지정)은 단독으로 다시 돌려 모두 통과했습니다.
```


#### ba790a03-9131-4c9f-bcc4-04726c4a09b3


```json
{
  "id": "ba790a03-9131-4c9f-bcc4-04726c4a09b3",
  "attachments": [],
  "createdAt": "2026-10-21T06:57:53.249Z",
  "updatedAt": "2026-10-21T06:57:53.210Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

```markdown
codex 리뷰 1회차(`codex exec review --base origin/dev`) — P2 세 건을 고쳤습니다(`c3306ea`).

- 다른 노트로 가면 예약된 의견 창을 버립니다. 전에는 숨기기만 해서 돌아왔을 때 다시 떴습니다.
- 창을 회차마다 새로 마운트해 지난 항목과 글이 다음 회의에 남지 않게 했습니다.
- 분석이 실패하면 상태 줄이 「정리하고 있어요」 대신 요약 탭의 다시 분석으로 안내합니다.

검증 1회차는 `test:run`·`lint`·`typecheck`·`build` 통과, `test:e2e` 162/164 입니다. 실패 둘은 `skeleton-geometry.spec.ts`(노트 정보 탭·할 일 목록 스켈레톤)로 이번 변경 밖이라 다시 돌려 확인합니다.
```


#### 5a1347d2-86f4-4fa8-85b3-6c7bf339d84b


```json
{
  "id": "5a1347d2-86f4-4fa8-85b3-6c7bf339d84b",
  "attachments": [],
  "createdAt": "2026-10-21T06:51:20.139Z",
  "updatedAt": "2026-10-21T06:51:19.513Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

```markdown
착수합니다. 로컬 워크트리에서 화면을 먼저 맞춰 본 상태입니다.

1. 검증 5종(`test:run`·`lint`·`typecheck`·`build`·`test:e2e`)을 통과시킵니다.
2. `codex exec review --base dev` 를 받고 P1·P2 를 고칩니다.
3. docs 에 `projects/PRO-62-사용자-문의-피드백/spec/APP-1275/spec.md` 를 올리고, PRO-58 이벤트 목록에 `feedback_dismissed` 를 더합니다.
4. dev 에 squash 머지합니다.
```
