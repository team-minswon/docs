# APP-1436 — 「내 에이전트」 패널 화면 개편 — 머리글·진행 줄·기록·빈 상태·멘션 (web)

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1436/내-에이전트-패널-화면-개편-머리글진행-줄기록빈-상태멘션-web)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 무엇을

「내 에이전트」 채팅 패널의 배치·위계·상태를 정리한다. 새 기능(재생성·고정·검색·피드백)은 넣지 않는다. 기존 기능(이름 바꾸기·삭제 확인창·중지·승인 카드·근거 회의록 이동)은 유지한다.

## 범위

* **머리글**: 대화 화면은 \[기록(시계)\] 제목 \[⋯ 이름 바꾸기·삭제\] \[+ 새 대화\] \[닫기\]. 기록 화면은 \[←\] 대화 기록 \[+\] \[닫기\]이고 ←가 기록 버튼과 같은 자리다. 범위 부제·머리글 휴지통·목록 위 「뒤로가기」 줄은 뺀다. 삭제는 기존 확인창 경로를 그대로 쓴다.
* **진행 줄**: 흐르는 동안 「생각 중 · N초」와 지금 하는 일 한 줄(thinking 이벤트의 마지막 줄 또는 도는 도구). 일정 시간 새 이벤트가 없으면 「응답이 늦어지고 있어요」로 바꾼다. 끝나면 「N초 동안 생각 · 회의록 N건」 한 줄로 접히고, 펼치면 단계가 시간순으로 나온다. 진행 문장이 본문 token으로 섞인 옛 대화는 그대로 그린다.
* **본문**: 14.5px, 줄 간격 1.7, 문단 간격이 줄 간격보다 넓다. 참고 회의록은 접지 않은 칩 줄(3개 넘으면 +N)이고, 누르면 그 회의록으로 간다. 복사·시각 줄은 데스크톱에서 hover/focus 때, 마지막 답과 터치 기기에서는 늘 보인다.
* **아래로 버튼·스크롤바**: 버튼은 컴포저 위 오른쪽 아래에 두고 바닥이 아닐 때만 페이드한다. 스크롤바는 hover·스크롤 중에만 보인다.
* **컴포저**: 범위가 붙어 있으면 입력창 위에 「…에서 물어봐요」 한 줄과 범위 빼기 버튼. 범위가 없으면 「@로 회의록 고르기」 안내와 @ 버튼. 답 받는 중에는 보내기 자리에 중지가 선다.
* **@ 멘션**: 입력창에 붙은 작은 목록(약 6줄), 섹션 머리, 회의록 날짜는 오른쪽에 흐리게, 하단에 키 안내. 편집기에 `aria-controls`·`aria-activedescendant`를 단다.
* **기록**: 묶음은 오늘·어제·지난 7일·이전. 줄은 제목과 시각이고, hover/focus·현재 대화·터치에서는 ⋯가 시각 자리에 선다. 빈 기록 문구를 둔다.
* **빈 상태**: 큰 카드 4개 대신 인사 한 줄, 설명 한 문장, 예시 질문 3\~4줄. 예시는 입력창을 채우기만 하고 바로 보내지 않는다. 노트에서 열면 그 회의 예시가 첫 줄이다. 연동 안내는 연동이 없을 때만 작은 한 줄로 둔다.
* **크기·아이콘**: 머리글 아이콘 버튼 34px, 그 밖 32px, 터치 기기 44px. 아이콘은 lucide 기존 의미를 유지하고 노트·프로젝트 아이콘과 색은 바꾸지 않는다.
* **모션**: 패널 여닫기, 대화↔기록 전환, 진행 줄 접힘, 아래로 버튼에만 쓰고 transform·opacity만 바꾼다. 높이가 바뀌는 머리글·컴포저·진행 줄은 자리를 예약한다. prefers-reduced-motion을 따른다.
* **반응형·접근성**: 폭 360\~520에서 깨지지 않고, 768 미만에서는 전체 화면 시트다. 패널 이름은 「내 에이전트」이며 Esc는 기록 화면에서 대화로 돌아간다.
* **mock(MSW)**: 이름 변경 PATCH, `titleSource`, AI 제목이 늦게 바뀌는 `chats.changed`, 기록 묶음 시드, thinking 이벤트 스트림과 옛 token 경로 예시, 빈 상태, @ 목록, 에러 케이스를 넣는다.
* **계측**: 기존 이벤트를 유지하고 `chat_example_clicked` {kind}를 더한다.

## 완료 기준

* 단위 테스트와 e2e(1440·1024 패널 시나리오)를 통과한다. lint·typecheck·build도 통과한다.
* 1440·1024·390 스크린샷을 남긴다.
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1436",
  "uuid": "d52b506f-f22e-4d4e-8025-f3473da69970",
  "title": "「내 에이전트」 패널 화면 개편 — 머리글·진행 줄·기록·빈 상태·멘션 (web)",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1436/내-에이전트-패널-화면-개편-머리글진행-줄기록빈-상태멘션-web",
  "gitBranchName": "feature/app-1436-「내-에이전트」-패널-화면-개편",
  "createdAt": "2026-10-24T15:10:43.324Z",
  "updatedAt": "2026-10-24T17:09:56.788Z",
  "archivedAt": null,
  "completedAt": "2026-10-24T16:22:05.196Z",
  "startedAt": "2026-10-24T15:10:43.448Z",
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
      "startedAt": "2026-10-24T15:10:43.324Z",
      "endedAt": "2026-10-24T16:22:05.230Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-24T16:22:05.230Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1446",
        "title": "「내 에이전트」 진행 줄의 「생각하는 중」 중복과 「맨 아래로」 버튼 위치 되돌리기, 질문 고정 위치 검증"
      },
      {
        "id": "APP-1442",
        "title": "「내 에이전트」 입력창을 개편 전 형태로 되돌리고 범위 칩 줄바꿈만 남김"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1436",
  "uuid": "d52b506f-f22e-4d4e-8025-f3473da69970",
  "title": "「내 에이전트」 패널 화면 개편 — 머리글·진행 줄·기록·빈 상태·멘션 (web)",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-10-24T15:10:43.324Z",
  "updatedAt": "2026-10-24T17:09:56.788Z",
  "url": "https://linear.app/minswon/issue/APP-1436/내-에이전트-패널-화면-개편-머리글진행-줄기록빈-상태멘션-web"
}
```
