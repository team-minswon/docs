# APP-1114 — 회의록 이메일 보내기 — 받는 사람 입력 · 붙임 선택 · PDF 첨부 발송

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1114/회의록-이메일-보내기-받는-사람-입력-붙임-선택-pdf-첨부-발송)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

「공유하기」 메뉴의 「이메일로 보내기」는 「준비 중」입니다(<issue id="8a171622-7bc8-44ff-9638-4efa15c5e9e4" href="https://linear.app/minswon/issue/APP-1108/%EB%85%B8%ED%8A%B8-%EB%82%B4%EC%9A%A9%EC%9D%84-%ED%95%AD%EB%AA%A9%EB%B3%84%EC%9D%B4-%EC%95%84%EB%8B%88%EB%9D%BC-%ED%95%9C-%EB%B2%88%EC%97%90-%EB%B3%B5%EC%82%AC%EB%82%B4%EB%B3%B4%EB%82%BC-%EC%88%98-%EC%97%86%EC%8A%B5%EB%8B%88%EB%8B%A4">APP-1108</issue>). <issue id="58621ce4-00dc-492c-85d1-ee86aa48af9c" href="https://linear.app/minswon/issue/APP-1111/%ED%9A%8C%EC%9D%98%EB%A1%9D-pdf-%EB%82%B4%EB%B3%B4%EB%82%B4%EA%B8%B0%EC%99%80-%EC%9A%94%EC%95%BD%ED%83%80%EC%9E%84%EB%9D%BC%EC%9D%B8%EB%85%B9%EC%B7%A8%EB%A1%9D-%EC%A0%84%EC%B2%B4-%EB%B3%B5%EC%82%AC">APP-1111</issue>이 만든 회의록 PDF를 첨부해, 사용자가 직접 고르거나 입력한 주소로 보내는 화면입니다. 발송은 서버(<issue id="3c710c73-0ceb-4036-9718-9746058f2183" href="https://linear.app/minswon/issue/APP-1113/%ED%9A%8C%EC%9D%98%EB%A1%9D-%EB%A9%94%EC%9D%BC-%EA%B3%B5%EC%9C%A0-%EB%B0%9C%EC%86%A1-api-pdf-%EA%B2%80%EC%A6%9D-ses-%EC%B2%A8%EB%B6%80-%EB%B0%9C%EC%86%A1-%EB%B0%9C%EC%86%A1-%EC%A0%9C%ED%95%9C">APP-1113</issue>)가 하고, web은 PDF를 만들어 계약(<issue id="28c202fc-3448-49ed-9886-e3c0ec79e807" href="https://linear.app/minswon/issue/APP-1112/%ED%9A%8C%EC%9D%98%EB%A1%9D-%EB%A9%94%EC%9D%BC-%EA%B3%B5%EC%9C%A0-%EA%B3%84%EC%95%BD-pdf-%EC%B2%A8%EB%B6%80-%EC%97%85%EB%A1%9C%EB%93%9C-%EC%99%B8%EB%B6%80-%EC%88%98%EC%8B%A0%EC%9E%90-%EB%B0%9C%EC%86%A1-%EC%A0%9C%ED%95%9C">APP-1112</issue>)대로 올립니다(<issue id="28c202fc-3448-49ed-9886-e3c0ec79e807" href="https://linear.app/minswon/issue/APP-1112/회의록-메일-공유-계약-pdf-첨부-업로드-외부-수신자-발송-제한">APP-1112</issue>는 취소되고 계약은 <issue id="3c710c73-0ceb-4036-9718-9746058f2183" href="https://linear.app/minswon/issue/APP-1113/회의록-메일-공유-계약-pdf-검증-ses-첨부-발송-발송-제한">APP-1113</issue>이 정합니다). 서버 구현과 동시에 진행하고, 서버가 붙기 전에는 MSW 목으로 돕니다.

## 하는 것

- [ ] 「이메일로 보내기」를 누르면 다이얼로그를 엽니다(모바일은 하단 시트)
- [ ] 받는 사람: 칩 입력. 회의 참석자 → 워크스페이스 멤버 순으로 자동완성하고, 외부 주소는 직접 입력합니다. 쉼표·Enter·붙여넣기로 여러 개를 넣고, 형식이 틀린 주소는 칩에 표시하고 보내기를 잠급니다. 「참석자 모두 추가」 버튼
- [ ] 보낼 내용: 회의록은 기본 포함, 「안건별 경과」·「녹취록」은 토글(녹취록 기본 꺼짐). 녹취록을 켰는데 이름 없는 화자가 있으면 인라인 안내
- [ ] 메시지(선택)와 받는 사람이 보게 될 메일 미리보기
- [ ] 보내기 버튼은 「N명에게 보내기」. 누르면 PDF를 만들어 생성 훅으로 올리고, 성공은 토스트, 실패는 전역 토스트(제한·형식 오류는 계약 오류 코드의 서버 문구)
- [ ] MSW 목 핸들러로 서버 없이 전체 흐름이 돕니다

## 안 하는 것

* PDF 생성 자체(<issue id="58621ce4-00dc-492c-85d1-ee86aa48af9c" href="https://linear.app/minswon/issue/APP-1111/회의록-pdf-내보내기와-요약타임라인녹취록-전체-복사">APP-1111</issue>)
* 발송·검증·제한(<issue id="3c710c73-0ceb-4036-9718-9746058f2183" href="https://linear.app/minswon/issue/APP-1113/회의록-메일-공유-발송-api-pdf-검증-ses-첨부-발송-발송-제한">APP-1113</issue>)

## 완료 기준

- [ ] 목 환경에서 받는 사람 추가 → 붙임 선택 → 보내기 → 성공 토스트까지 e2e가 통과합니다
- [ ] 형식 오류 주소·상한 초과 수신자일 때 보내기가 잠기는 것을 컴포넌트 테스트가 지킵니다
- [ ] 390px 폭에서 다이얼로그가 깨지지 않습니다
- [ ] `pnpm test:run && pnpm lint && pnpm typecheck && pnpm build && pnpm test:e2e` 통과

---

* 선행: <issue id="58621ce4-00dc-492c-85d1-ee86aa48af9c" href="https://linear.app/minswon/issue/APP-1111/회의록-pdf-내보내기와-요약타임라인녹취록-전체-복사">APP-1111</issue> (PDF 생성 함수), <issue id="3c710c73-0ceb-4036-9718-9746058f2183" href="https://linear.app/minswon/issue/APP-1113/회의록-메일-공유-계약-pdf-검증-ses-첨부-발송-발송-제한">APP-1113</issue> 계약
* 후속: 없음
* 시안: 공유 다이얼로그 [https://claude.ai/artifact/NCbYuRrhGPJN4jK9bmEXqX](<https://claude.ai/artifact/NCbYuRrhGPJN4jK9bmEXqX>)
```

### Linear 댓글 원문

#### 댓글 a17b6740-178e-4d84-9a58-e2deb12d2768

```json
{
  "id": "a17b6740-178e-4d84-9a58-e2deb12d2768",
  "attachments": [],
  "createdAt": "2026-10-16T05:56:24.035Z",
  "updatedAt": "2026-10-16T05:58:18.703Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
머지: https://github.com/team-minswon/heymoa-web/commit/52ee309 (dev, main 승격 완료)

**된 것**
- 「공유하기 → 이메일로 보내기」: 회의록 PDF(「PDF로 내보내기」와 같은 생성기)를 첨부해 보냅니다. 녹취록은 고를 때만 붙고, 창을 열 때마다 꺼진 상태로 시작합니다
- 받는 사람: 칩 입력 공용 컴포넌트입니다. 참석자 → 멤버 순으로 후보를 띄우고, 직접 입력과 붙여 넣기를 받습니다. 최대 10명이고 주소 규칙은 서버와 같습니다
- 계약 반영: openapi 미러를 docs main(`0cf392e`, APP-1113)으로 갱신하고 orval을 돌려, 생성 훅 `useSendNoteShareMail`과 `useGetNoteShareMail`을 씁니다. 임시 호출(`lib/api/share-mail.ts`)은 지웠습니다
- 보낸 뒤 받는 사람마다 「보내는 중 · 보냄 · 보내지 못함」을 보여 줍니다. 202 직후 한 번 묻고, 2초마다 다시 묻다가 completed · 30초 · 오류 중 하나가 되면 멈춥니다. 남은 「보내는 중」은 「다시 확인」으로 다시 묻습니다. 「보냄」은 메일 서버가 받았다는 뜻일 뿐이라 「전달됨」으로 쓰지 않습니다
- 실패한 주소만 받는 사람 칸에 다시 채워 보낼 수 있습니다. 창을 닫은 뒤 나온 실패는 토스트로 알립니다
- 목: 서버와 같은 거절 순서와 문구, 시간당 30건(정시 기준 고정 창), 받는 사람별 상태(GET)로 응답합니다
- 검증 5종 통과(test 2440 · e2e 105). codex 리뷰 3회차에서 지적 없음

**안 된 것**
- 운영에서는 아직 메일 항목이 보이지 않습니다. 발송 API가 운영에 켜지기 전까지 목 환경에서만 엽니다. 서버 APP-1113 운영 배포와 S3 만료 규칙 적용 뒤 따로 켭니다
- 없는 주소로 반송된 것은 알 수 없습니다(서버 최소 구현에서 SES 이벤트 연결을 뺐습니다). 앱 알림(종)도 그때 함께 하기로 했습니다
- P3 1건이 남았습니다: 후보에서 아무것도 고르지 않은 채 ↑를 누르면 마지막이 아니라 끝에서 두 번째 후보로 갑니다

**설계와 달라진 것**
- 「안건별 경과」 붙임을 없앴습니다(APP-1111 양식 변경). 그래서 `AGENDA_LOG`는 보내지 않습니다
- 서버 계약이 최소 구현으로 줄었습니다(상태 PENDING/SENT/FAILED, 목록 API 없음). 그래서 창을 닫으면 결과를 다시 볼 수 없고, 대신 창을 닫은 뒤 나온 실패를 토스트로 알립니다
```

#### 댓글 eded2ca3-ff1c-4f20-883f-6879c97a6417

```json
{
  "id": "eded2ca3-ff1c-4f20-883f-6879c97a6417",
  "attachments": [],
  "createdAt": "2026-10-15T19:03:54.004Z",
  "updatedAt": "2026-10-15T19:03:53.968Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
codex 리뷰를 11회차까지 돌렸고, 11회차 이후 P1·P2는 없습니다(P3 1건). 브랜치 `feature/app-1114-meeting-minutes-email` @ `aa06e58`(로컬, 새 APP-1111 위로 rebase. 아직 push·머지 안 함).

**고친 것**
- 손으로 푼 충돌 자리에 남은 `}` 때문에 test·lint·typecheck가 깨졌던 것
- 「안건별 경과」 토글 제거: 붙임은 녹취록 하나이고, `AGENDA_LOG`는 더 보내지 않습니다
- 메일 항목도 녹취록이 온 뒤에만 엽니다. 받는 중이면 막고, 못 받았으면 「다시 불러오기」
- 받는 사람 입력: 다 친 주소를 후보로 바꾸지 않음 · 섞어 붙여 넣은 주소를 보존 · 선택 영역 붙여 넣기를 원문 그대로 · 후보는 click으로 고름 · 고른 후보를 목록 안으로 스크롤 · 멤버 조회 실패 시 재시도
- 열 때마다 녹취록 선택을 끕니다(쓰던 받는 사람·메시지는 남깁니다)
- 주소 규칙을 서버(`NoteShareMail.isValidEmail`)와 같게 맞춤
- 목: 시간당 30건(정시 기준 고정 창, 서버 `ValkeyNoteShareMailRateLimit`와 같음) · 429 `SHARE_MAIL_RATE_LIMITED` · 거절 순서를 서버와 같게(받는 사람 → 메시지 → 파일 → 상한)

**남은 것**
- P3: 아무것도 고르지 않은 상태에서 ↑를 누르면 마지막이 아닌 끝에서 두 번째 후보로 갑니다
- 발송 상태 조회 API와 화면(`GET share-mails/{mailId}`, 목록, 폴링)은 계약이 docs에 반영된 뒤에 진행합니다. 그전까지 openapi 미러·orval·`lib/api/share-mail.ts` 교체·머지는 하지 않습니다
```

#### 댓글 577fac45-d8f9-428d-b6b1-0deb79207321

```json
{
  "id": "577fac45-d8f9-428d-b6b1-0deb79207321",
  "attachments": [],
  "createdAt": "2026-10-15T14:14:59.647Z",
  "updatedAt": "2026-10-15T14:14:59.569Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
브랜치를 원격에 올렸습니다. `feature/app-1114-meeting-minutes-email` @ `76c0391` (APP-1111 `b5ea8ed` 위에 rebase)

- APP-1111과 같은 파일 넷(`review-actions`·`review-board`·`review-tab`·`track.ts`)을 함께 고쳐 충돌을 풀었습니다. 검토 화면이 회의록 재료를 한 번만 조립하고, 복사·PDF·메일 첨부가 같은 생성기를 씁니다. 목의 빈 PDF는 지웠습니다
- 발송 호출은 아직 `lib/api/share-mail.ts`의 임시 호출입니다. 서버 계약(APP-1113)이 docs를 거쳐 `openapi3.yml` 미러로 들어오면 생성 훅 `useSendNoteShareMail`로 import만 바꾸고 이 파일을 지웁니다
- 운영에서는 「이메일로 보내기」가 계속 「준비 중」이고 목 환경에서만 열립니다
- **검증 5종은 이 머신에서 돌리지 않았습니다.** 머신이 메모리 부족으로 재부팅돼 다른 서버에서 돌리기로 했습니다. 충돌을 손으로 푼 파일이 있어 그 결과를 꼭 확인해야 합니다
```

#### 댓글 547a50df-c960-4a51-9a05-ec7ecdb6a915

```json
{
  "id": "547a50df-c960-4a51-9a05-ec7ecdb6a915",
  "attachments": [],
  "createdAt": "2026-10-15T12:31:48.742Z",
  "updatedAt": "2026-10-15T12:31:48.694Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
착수했습니다. 브랜치 `feature/app-1114-meeting-minutes-email` (`.worktrees/app-1114`). APP-1111(PDF)·APP-1113(server)과 동시에 진행합니다.

1. 받는 사람 칩 입력을 공용 컴포넌트로 만들고, 주소 파싱·검증·중복 정리는 `lib/`의 순수 함수로 둡니다
2. 「회의록 보내기」 다이얼로그(모바일 하단 시트): 회의록 고정 + 안건별 경과·녹취록 토글, 메시지, 메일 미리보기
3. 아직 없는 둘은 연결 지점으로 비워 둡니다. PDF는 `buildPdf` 주입(APP-1111이 끝나면 `renderMinutesPdf` 연결), 발송은 서버 계약이 미러로 들어오면 생성 훅으로 바꿉니다
4. 그 전까지는 MSW 목으로 전체 흐름을 돌리고, 운영에서는 「준비 중」을 유지합니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1114",
  "uuid": "a3a2324f-dbd5-4954-a1ad-08380a03628c",
  "title": "회의록 이메일 보내기 — 받는 사람 입력 · 붙임 선택 · PDF 첨부 발송",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1114/회의록-이메일-보내기-받는-사람-입력-붙임-선택-pdf-첨부-발송",
  "gitBranchName": "feature/app-1114-회의록-이메일-보내기-받는-사람-입력-붙임-선택-pdf",
  "createdAt": "2026-10-15T11:52:10.718Z",
  "updatedAt": "2026-10-18T03:22:19.959Z",
  "archivedAt": null,
  "completedAt": "2026-10-16T05:56:22.848Z",
  "startedAt": "2026-10-15T12:31:08.072Z",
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
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-15T11:52:10.718Z",
      "endedAt": "2026-10-15T11:59:31.014Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-15T11:59:31.014Z",
      "endedAt": "2026-10-15T12:31:08.093Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-15T12:31:08.093Z",
      "endedAt": "2026-10-16T05:56:22.880Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-16T05:56:22.880Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [
      {
        "id": "APP-1111",
        "title": "회의록 PDF 내보내기와 요약·타임라인·녹취록 전체 복사"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-1113",
        "title": "회의록 메일 공유 — 계약 · PDF 검증 · SES 첨부 발송 · 발송 제한"
      },
      {
        "id": "APP-1120",
        "title": "회의록 이메일 보내기를 운영에서 켠다"
      }
    ],
    "duplicateOf": null
  }
}
```
