# APP-1104 — 참여자 한 명으로 종료한 회의의 화자 분리가 화자 수 힌트 없이 돕니다 (server)

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1104/참여자-한-명으로-종료한-회의의-화자-분리가-화자-수-힌트-없이-돕니다-server)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 배경

회의가 종료되면 server 는 그 순간의 노트 참여자 수를 화자 분리 잡에 고정하고(`CreateDiarizationJobOnMeetingEnd`), pyannote 요청에 `maxSpeakers` 로 싣습니다(`DiarizationProperties.DiarizeOptions.forMeeting`, <issue id="abd0786b-3f67-453c-a679-f383fd15fb18" href="https://linear.app/minswon/issue/APP-720/화자-분리가-참여자-수를-모른-채-돌고-실시간-확정이-쉼-없는-발화에서-6초-늦다">APP-720</issue>). 그런데 **참여자가 2명 미만이면 화자 수를 싣지 않습니다.** 코드 주석의 이유는 「상한 1 이면 녹음기 하나를 여럿이 쓰는 회의가 한 화자로 뭉친다」입니다.

<issue id="40af0dfd-4570-45a0-9158-a4e2c38bfcd1" href="https://linear.app/minswon/issue/APP-1098/회의-종료-확인창의-참여자-지정-안내">APP-1098</issue>·<issue id="e5a52e56-26e7-428e-be0c-d77f2a0af18d" href="https://linear.app/minswon/issue/APP-1102/회의-종료-확인창의-참여자-표시와-참여자-지정하러-가기의-선택창-바로-열기">APP-1102</issue> 로 회의 종료 확인창이 참여자를 직접 보여 주고 지정을 안내하게 됐습니다. 사용자가 종료 때 참여자를 확인하므로, 참여자가 1명이면 말한 사람이 1명이라는 뜻으로 받아도 됩니다. 지금은 1명으로 종료해도 화자 수 힌트 없이 화자 분리가 돌아 안내 문구와 동작이 어긋납니다.

## 하는 것

- [ ] `forMeeting` 이 참여자가 1명 이상이면 그 수를 `maxSpeakers` 로 싣습니다(1명이면 `maxSpeakers=1`). 참여자가 없거나 수를 모르면(`null`, 0) 지금처럼 싣지 않습니다
- [ ] 환경변수로 화자 수(`numSpeakers`·`minSpeakers`·`maxSpeakers`)를 하나라도 줬으면 그쪽이 이기는 규칙은 그대로 둡니다
- [ ] 바뀐 규칙과 이유를 KDoc 에 적고 `DiarizationPropertiesTest` 등 관련 테스트를 고칩니다

## 안 하는 것

* `numSpeakers`(정확히 N명)로 보내는 것. 참여자에 말하지 않은 사람이 있으면 한 화자를 억지로 쪼개므로 상한(`maxSpeakers`)을 유지합니다
* web 안내 문구·모달. APP-1105 에서 합니다

## 완료 기준

- [ ] 참여자 1명이면 요청 본문에 `maxSpeakers: 1`, 2명 이상이면 그 수, 0명·null 이면 미포함임을 테스트로 확인
- [ ] 환경변수 화자 수가 있으면 회의별 값이 안 실림을 테스트로 확인
- [ ] `./gradlew spotlessCheck build` 통과

---

* 선행: 없음
* 후속: APP-1105(web 안내 문구)
* 관련: <issue id="40af0dfd-4570-45a0-9158-a4e2c38bfcd1" href="https://linear.app/minswon/issue/APP-1098/회의-종료-확인창의-참여자-지정-안내">APP-1098</issue>, <issue id="e5a52e56-26e7-428e-be0c-d77f2a0af18d" href="https://linear.app/minswon/issue/APP-1102/회의-종료-확인창의-참여자-표시와-참여자-지정하러-가기의-선택창-바로-열기">APP-1102</issue>
```

## 댓글 원문

### 댓글 fb3dc092-9f6b-4710-b6da-4005d7ec0947

```json
{
  "id": "fb3dc092-9f6b-4710-b6da-4005d7ec0947",
  "attachments": [],
  "createdAt": "2026-10-15T07:03:23.159Z",
  "updatedAt": "2026-10-15T07:03:23.096Z",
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
머지: https://github.com/team-minswon/heymoa-server/pull/459 (squash `a12e716`) · 운영 배포 완료(task definition `heymoa-server:104`, 이미지 `a12e716`, 2/2 실행, 실패 0). 배포 후 10분간 server WARN/ERROR 로그 0건.

**된 것**
- `DiarizeOptions.forMeeting` 이 참여자가 1명 이상이면 그 수를 `maxSpeakers` 로 싣습니다(1명이면 `maxSpeakers=1`). 참여자가 없거나(0) 수를 모르면(null) 싣지 않습니다. 환경변수로 화자 수를 하나라도 준 경우 그쪽이 이기는 규칙은 그대로입니다. 정확히 N명(`numSpeakers`)이 아니라 상한을 유지해 말하지 않은 참여자가 있어도 한 화자를 억지로 쪼개지 않습니다.
- 검증: `./gradlew spotlessCheck build` 통과(6m 29s), PR CI 통과. 테스트: `DiarizationPropertiesTest`(1명·3명·0명·null·환경변수 우선), `AssembleDiarizationJobServiceIT`(제출 본문 `"maxSpeakers":1`, 0명 미포함). `application.yml` 주석의 「2명 이상」을 고쳤습니다.
- 배포 직전 확인: 최근 24시간 화자 분리 잡은 2개였고 둘 다 생성 1.5초 뒤 제출돼 제출 전 대기 잡은 없었습니다(DB 연결용 lab 서버가 꺼져 있어 server 로그로 확인).

**codex 리뷰 (gpt-6.1-sol, 1회차)**
- P2 새 확인창을 거치지 않은 기존 미제출 1명 잡에 소급 적용 → 수용. 위 확인으로 배포 시점에 해당 잡 없음.
- P3 자동 등록된 작성자 1명을 단일 화자 답으로 간주 → 수용(의도한 정책, 사용자 확인). 노트 생성 시 작성자가 자동 참여자라 참여자를 안 바꾸고 종료하면 다화자 회의가 한 화자로 뭉칩니다. 종료 확인창(APP-1102·APP-1105)이 이를 경고합니다.
- P3 `application.yml` 주석 낡음 → 채택
- P3 배포·실제 종료 흐름 경계 테스트 → 미반영

**안 된 것**
- 운영에서 1명 참여자 회의를 종료해 `maxSpeakers=1` 이 실제로 제출되는지는 직접 확인하지 못했습니다(운영 시험 금지). 다음 1명 회의 종료 때 로그 `화자 분리 제출 완료: …, maxSpeakers=1` 로 확인할 수 있습니다.
- 참여자를 지정하지 않은 다화자 회의의 비율은 모릅니다. 참여자는 종료 시점에 고정되어 종료 뒤 참여자를 추가해도 이 잡에는 반영되지 않습니다(기존 설계).
- 실제 pyannote 호출은 하지 않았습니다(공식 API 는 `maxSpeakers >= 1` 허용).

**설계와 달라진 것**
- 없습니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1104",
  "uuid": "cfc17a42-a388-425a-bc97-c6af1c22fee0",
  "title": "참여자 한 명으로 종료한 회의의 화자 분리가 화자 수 힌트 없이 돕니다 (server)",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1104/참여자-한-명으로-종료한-회의의-화자-분리가-화자-수-힌트-없이-돕니다-server",
  "gitBranchName": "feature/app-1104-참여자-한-명으로-종료한-회의의-화자-분리가-화자-수",
  "createdAt": "2026-10-15T06:34:03.333Z",
  "updatedAt": "2026-10-15T07:03:23.096Z",
  "archivedAt": null,
  "completedAt": "2026-10-15T06:48:05.912Z",
  "startedAt": "2026-10-15T06:34:03.496Z",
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
  "attachments": [
    {
      "id": "29d0910a-0f22-44c5-a3fb-2f12c8bd476d",
      "title": "[APP-1104] 참여자 한 명으로 종료한 회의의 화자 분리가 화자 수 힌트 없이 돕니다 (server)",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/459"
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
      "startedAt": "2026-10-15T06:34:03.333Z",
      "endedAt": "2026-10-15T06:48:05.933Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-15T06:48:05.933Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [
      {
        "id": "APP-1105",
        "title": "회의 종료 확인창이 우측 상단 닫기 버튼과 배경 클릭으로 닫히지 않고 참여자 1명 안내가 사실과 어긋납니다"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1098",
        "title": "회의 종료 확인창의 참여자 지정 안내"
      },
      {
        "id": "APP-1102",
        "title": "회의 종료 확인창의 참여자 표시와 「참여자 지정하러 가기」의 선택창 바로 열기"
      }
    ],
    "duplicateOf": null
  }
}
```
