# APP-1148 — 데스크톱 첫 녹음 실패 뒤 권한 설정과 재실행 방법을 알 수 없습니다

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1148/데스크톱-첫-녹음-실패-뒤-권한-설정과-재실행-방법을-알-수-없습니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 현상

데스크톱 첫 녹음 시 AUDIO_CAPTURE_FAILED가 발생하고 앱 재시작 뒤 성공한 제보가 있습니다. 이 코드는 권한 문제 외 캡처 실패도 포함하므로 원인은 확정하지 않습니다. 현재 웹 오류 안내는 일반적인 재시도 문구여서 권한을 확인하거나 허용 후 앱을 다시 여는 방법을 알 수 없습니다.

## 하는 것

* 데스크톱 전용 캡처 오류 코드를 사람이 이해할 수 있는 안내로 표시합니다.
* 권한 거부·시스템 소리 입력 부재·일반 캡처 실패를 구분하고, 방금 권한을 허용한 경우 앱 완전 종료 후 다시 녹음하도록 안내합니다.
* 도움말의 문제 해결을 같은 흐름으로 갱신합니다.

## 안 하는 것

원인 단정, 자동 녹음 재시도·앱 자동 재시작, 온보딩에서 시스템 오디오 캡처 시작, 바이너리 재배포는 하지 않습니다. <issue id="25f2ad4c-337d-48c8-aeb0-9ad4c196d600" href="https://linear.app/minswon/issue/APP-1139/첫-구글-로그인가입-직후-새-노트-만들기가-되지-않고-앱을-다시-켜야-됩니다">APP-1139</issue>의 요청 중단과는 별개입니다.

## 완료 기준

* 기존 브라우저 마이크 오류와 서버 오류 안내를 유지합니다.
* 데스크톱 캡처 오류에 설정 확인과 필요한 경우 재실행 안내가 표시됩니다.
* 문구 분기 테스트와 기존 검사 통과.

선행: 없음
```

### Linear 댓글 원문

#### 댓글 8c2ec0f6-99c7-4439-938a-384a62f54b73

```json
{
  "id": "8c2ec0f6-99c7-4439-938a-384a62f54b73",
  "attachments": [],
  "createdAt": "2026-10-16T14:42:18.577Z",
  "updatedAt": "2026-10-16T14:42:18.529Z",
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
머지: https://github.com/team-minswon/heymoa-web/commit/964dea1e

된 것: 권한 거부·컴퓨터 소리 입력 부재·일반 캡처 실패를 나눠 안내합니다. 방금 권한을 허용한 경우에는 앱 완전 종료 후 다시 열어 녹음하도록 설명합니다. Electron IPC가 감싼 오류에도 적용되며, 기존 브라우저 DOMException과 서버 오류 안내를 유지합니다. 도움말에도 같은 재실행 방법을 적었습니다.

검증: 최종 단위 2,469개·lint(기존 경고 1개, 오류 0)·typecheck·build 통과. 다운로드 변경을 합친 전체 E2E 105개 통과. IPC 접두사 P2 수정 후 Codex 2차 리뷰에서 추가 결함을 발견하지 못했습니다.

안 된 것: 실제 첫 권한 환경에서의 캡처 실패 원인은 미확정입니다. 자동 녹음 재시도·자동 앱 재시작·새 바이너리 배포는 하지 않았습니다. 원격 웹 변경이므로 기존 앱에서 적용됩니다. minswon-official로 dev에 local squash merge하고 main으로 fast-forward·push했으며 Vercel 배포를 확인 중입니다.
```

#### 댓글 3be2026e-a7fc-41e0-b27e-76db3606ea83

```json
{
  "id": "3be2026e-a7fc-41e0-b27e-76db3606ea83",
  "attachments": [],
  "createdAt": "2026-10-16T14:40:06.013Z",
  "updatedAt": "2026-10-16T14:40:05.986Z",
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
Codex 1차 리뷰에서 Electron IPC가 오류 메시지에 접두사를 붙이면 새 안내 분기가 적용되지 않는 P2를 지적했습니다. IPC 접두사 뒤의 오류 코드를 인식하도록 고치고, 같은 오류의 원본·IPC 포장 형식이 동일한 안내를 내는 테스트를 추가했습니다. 캡처 동작 변경 없이 오류 표시 경계만 수정했습니다.
```

#### 댓글 948c0a64-5f09-4b28-a466-4eba3ffeceaf

```json
{
  "id": "948c0a64-5f09-4b28-a466-4eba3ffeceaf",
  "attachments": [],
  "createdAt": "2026-10-16T14:37:22.132Z",
  "updatedAt": "2026-10-16T14:37:22.110Z",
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
오류 문구 테스트에서 DOMException이 Error의 instanceof 검사에 잡히지 않는 환경을 확인했습니다. 브라우저의 실제 권한 거부도 마이크 안내로 처리하도록 DOMException을 함께 인식하게 했으며 회귀 테스트를 추가했습니다. 초기 전체 실행은 수정 전 모듈을 읽어 한 건 실패했고, 수정 후 전체 2,469개는 통과했습니다. 다운로드 변경과 합친 E2E 105개도 모두 통과했습니다. 앱의 캡처·권한 요청 시점과 자동 재시작 동작은 바꾸지 않았습니다.
```

#### 댓글 4a80e9f1-ea52-4679-9500-91343171fa33

```json
{
  "id": "4a80e9f1-ea52-4679-9500-91343171fa33",
  "attachments": [],
  "createdAt": "2026-10-16T14:31:19.024Z",
  "updatedAt": "2026-10-16T14:31:19.004Z",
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
권한 요청 시점은 유지하고, 데스크톱이 이미 전달하는 오류 코드에 맞춰 안내만 보완하겠습니다. 일반 캡처 실패를 권한 문제라고 단정하지 않으며, 방금 권한을 허용한 경우에만 앱 완전 종료 후 재실행을 안내합니다. 원격 웹 변경으로 적용하므로 새 바이너리는 배포하지 않습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1148",
  "uuid": "efa218fd-079f-4c40-b62b-9ffa3a1b7375",
  "title": "데스크톱 첫 녹음 실패 뒤 권한 설정과 재실행 방법을 알 수 없습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1148/데스크톱-첫-녹음-실패-뒤-권한-설정과-재실행-방법을-알-수-없습니다",
  "gitBranchName": "feature/app-1148-데스크톱-첫-녹음-실패-뒤-권한-설정과-재실행",
  "createdAt": "2026-10-16T14:31:02.805Z",
  "updatedAt": "2026-10-16T14:42:03.469Z",
  "archivedAt": null,
  "completedAt": "2026-10-16T14:42:03.423Z",
  "startedAt": "2026-10-16T14:31:02.979Z",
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
    "Bug"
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
      "startedAt": "2026-10-16T14:31:02.805Z",
      "endedAt": "2026-10-16T14:42:03.457Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-16T14:42:03.457Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-55] 데스크톱 회의 사운드 캡처",
  "projectId": "2778ac3d-e4fa-477a-96c3-2212e9685eb7",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1139",
        "title": "첫 구글 로그인(가입) 직후 새 노트 만들기가 되지 않고 앱을 다시 켜야 됩니다"
      }
    ],
    "duplicateOf": null
  }
}
```
