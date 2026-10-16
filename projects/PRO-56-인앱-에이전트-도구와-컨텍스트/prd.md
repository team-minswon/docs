# [PRO-56] 인앱 에이전트 도구와 컨텍스트 — PRD 원문 보존

갱신: 2026-10-16

Linear 프로젝트의 설명을 보존한 문서다. 현재 구현·제품 결정의 유효성은 미확인이다. 이번 이관은 아래 100개 선정 이슈에 한정하며 프로젝트 전체 이슈를 이관했다는 뜻은 아니다.

## 프로젝트 요약 원문

```markdown
대화에서 요청한 변경을 에이전트가 승인 카드로 보여 주고, 승인하면 화면 편집과 같은 권한 절차로 반영합니다
```

## 프로젝트 설명 원문

````markdown
> **무엇을 바꾸는가**: 앱 안 에이전트는 읽고 답하는 데서 멈추고, 바꾸는 일은 사용자가 화면을 찾아가 직접 합니다 → 대화에서 요청한 변경을 에이전트가 승인 카드로 보여 주고, 승인하면 화면 편집과 같은 권한 절차로 반영되어 화면에 바로 보입니다

## 왜 지금

회의가 끝나면 사용자는 화자를 지정하고, 검토 항목과 할 일을 고치고, 결과를 팀에 알립니다. 이 일을 지금은 전부 손으로 합니다. 에이전트가 승인 뒤 실행할 수 있는 쓰기는 Linear·GitHub뿐이고, 노트가 회의 중인지 검토 중인지도 모릅니다. 에이전트 안에서는 profile 하나가 지시문·컨텍스트·도구를 한꺼번에 정해서, 행동을 하나 더하려면 세 벌을 함께 고쳐야 합니다.

## 사용자 결과

* 대화에서 "담당이 빈 할 일은 나에게 줘"라고 하면, 바뀔 내용이 승인 카드로 보이고 승인하면 반영됩니다
* 검토 항목 수정, 할 일 생성·수정, 화자 지정, 회의 생성, 멤버·참석자에게 결과 메일 보내기를 같은 방식으로 합니다
* 승인한 변경은 열려 있는 화면에 새로고침 없이 보입니다
* 거절하면 아무것도 바뀌지 않습니다. 권한 없음, 확정된 검토, 다른 사람이 먼저 고친 경우에는 바뀌지 않았다는 사실과 이유를 답으로 받습니다
* 회의 중과 검토 중에 에이전트가 미리 보는 자료와 안내가 달라집니다

## 범위와 경계

**하는 것**

* server의 기존 쓰기 서비스를 요청자 이름으로 부르는 내부 경로와, 턴 시작 때 찍은 노트 상태
* 채팅 agent를 도구·컨텍스트·지시 세 층으로 나누고, 노트 상태가 컨텍스트·지시문·모델 강도만 고르게 함
* 승인 뒤 쓰기를 실행하는 `heymoa` provider
* 승인한 변경의 화면 반영과 읽히는 승인 카드

**하지 않는 것**

* 검토 확정과 녹음 시작. 확정은 사람이 화면에서 합니다
* 개인 메일 계정 발송과 바깥 주소 메일
* 외부 에이전트(MCP) 쓰기. \[PRO-54\] 후속으로 남기되, server 쓰기 서비스는 MCP가 재사용할 수 있게 둡니다
* 관계 조회 재귀 쿼리. 지금은 한 번에 두 단계 이상 읽는 곳이 없어 측정을 먼저 합니다

## 주요 결정

* heymoa 데이터의 판정은 server 쓰기 서비스 한 곳에서 합니다. ai는 승인 뒤 부르기만 합니다
* 도구 목록은 노트 상태와 무관하게 고정합니다. 규칙이 server와 ai에 두 벌로 생기지 않고, 프롬프트 앞부분이 고정되어 캐시가 맞습니다
* 노트 상태는 server가 턴 시작 때 찍고, 승인 재개 때도 같은 값을 보냅니다
* 배포는 server → ai(쓰기 스위치 꺼짐) → web → 스위치 켜기 순서입니다

## 완료 기준

- [ ] 다섯 행동과 Linear 이슈 생성이 승인 카드를 거쳐 반영되고, 거절하면 아무것도 바뀌지 않습니다(heymoa-server와 함께 띄운 짝 검사)
- [ ] 승인한 변경이 검토·할 일·노트 목록·스크립트 화면에 새로고침 없이 보입니다
- [ ] 권한 없음·확정된 검토·버전 충돌을 사용자가 이유와 함께 답으로 받습니다
- [ ] 첫 글자 지연이 기존 되돌리는 신호를 넘지 않습니다
- [ ] 운영자가 쓰기 거절 비율과 메일 발송 실패를 지표로 보고, 실패한 메일을 다시 보낼 수 있습니다

## 구현 순서

```mermaid
flowchart LR
    A927["APP-927 · server<br/>내부 쓰기 경로 · 턴 노트 상태"] --> A929["APP-929 · ai<br/>heymoa 쓰기 provider"]
    A928["APP-928 · ai<br/>상태별 컨텍스트 · 지시문 층"] --> A929
    A929 --> A930["APP-930 · web<br/>승인한 변경의 화면 반영"]
```

| 이슈 | 제품 결과 | 선행 조건 |
| -- | -- | -- |
| <issue id="9ad0c19e-db86-47b7-a272-36737119eacd" href="https://linear.app/minswon/issue/APP-927/에이전트-쓰기용-내부-경로와-턴-노트-상태">APP-927</issue> | ai가 승인받은 쓰기를 요청자 이름으로 server에 보내고, 턴에 노트 상태가 실립니다 | 없음 |
| <issue id="6e5220e8-de2f-4262-a54c-12aca6df318c" href="https://linear.app/minswon/issue/APP-928/채팅-agent의-상태별-컨텍스트와-지시문-층">APP-928</issue> | 에이전트가 노트 상태에 맞는 자료와 안내로 답하고, 도구 목록은 상태와 무관하게 같습니다 | 없음 |
| <issue id="1b84f9bc-3bc8-4f1f-9cb7-3f85b8b352d8" href="https://linear.app/minswon/issue/APP-929/채팅-agent의-heymoa-쓰기-provider">APP-929</issue> | 대화에서 요청한 변경을 승인 뒤 반영하고, 거절되면 이유를 알립니다 | <issue id="9ad0c19e-db86-47b7-a272-36737119eacd" href="https://linear.app/minswon/issue/APP-927/에이전트-쓰기용-내부-경로와-턴-노트-상태">APP-927</issue>, <issue id="6e5220e8-de2f-4262-a54c-12aca6df318c" href="https://linear.app/minswon/issue/APP-928/채팅-agent의-상태별-컨텍스트와-지시문-층">APP-928</issue> |
| <issue id="232bf114-7f02-4883-b72b-bddc2ba17bc5" href="https://linear.app/minswon/issue/APP-930/승인한-에이전트-변경의-화면-반영">APP-930</issue> | 승인한 변경이 화면에 새로고침 없이 보이고, 승인 카드가 무엇이 바뀌는지 보여 줍니다 | <issue id="1b84f9bc-3bc8-4f1f-9cb7-3f85b8b352d8" href="https://linear.app/minswon/issue/APP-929/채팅-agent의-heymoa-쓰기-provider">APP-929</issue> |

## 관련 문서

* PRD: docs `projects/PRO-56-인앱-에이전트-도구와-컨텍스트/prd.md`
* 이슈 지도: docs `projects/PRO-56-인앱-에이전트-도구와-컨텍스트/docs/issue-map.md`
* Source: PRO-56 @ `5a5505e`
````

## 프로젝트 메타데이터

```json
{
  "id": "P-APP-64",
  "uuid": "63a78939-3f66-4ad6-a11f-084c240ba211",
  "icon": null,
  "color": "#5e6ad2",
  "name": "[PRO-56] 인앱 에이전트 도구와 컨텍스트",
  "url": "https://linear.app/minswon/project/pro-56-인앱-에이전트-도구와-컨텍스트-f911611a29a2",
  "resourceCount": 0,
  "createdAt": "2026-10-06T10:32:26.521Z",
  "updatedAt": "2026-10-06T10:34:01.227Z",
  "startedAt": null,
  "completedAt": null,
  "canceledAt": null,
  "startDate": null,
  "startDateResolution": null,
  "targetDate": null,
  "targetDateResolution": null,
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "labels": [],
  "initiatives": [],
  "lead": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "leadTeam": {
    "id": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
    "name": "App",
    "key": "APP"
  },
  "status": {
    "id": "ec53fb0d-6101-4681-a6dc-d6b80eb59fba",
    "name": "Backlog",
    "type": "backlog"
  },
  "teams": [
    {
      "id": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
      "name": "App",
      "key": "APP"
    }
  ],
  "milestones": []
}
```
