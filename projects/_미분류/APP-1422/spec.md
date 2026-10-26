# APP-1422 — 서버 테스트 전수조사 — 불필요 테스트 정리와 핵심 흐름 보강

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1422](https://linear.app/minswon/issue/APP-1422/서버-테스트-전수조사-불필요-테스트-정리와-핵심-흐름-보강). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
heymoa-server 테스트를 세 영역(계정·회의·에이전트/인프라)으로 나눠 감사하고 codex 적대적 리뷰를 거친 최종안만 실행합니다.

## 범위

* 거울·mock 호출 수만 보는 테스트, 같은 단언이 다른 층에 있는 테스트 삭제(대체 커버를 직접 확인한 것만)
* 같은 준비·실행을 반복하는 테스트 병합
* 테스트가 없던 핵심 흐름 보강: 탈퇴 정리 재개, 워크스페이스 삭제·승계 메일, 도구 토큰 갱신 실패, 회의 종료→분석 요청 커밋 경계, 회의 읽기 비멤버 404, 노트 삭제 뒤 분석 콜백, outbox 디스패처 없음·중복 등록, 탈퇴 정리 실패 시 outbox markFailed
* 동작 수정 2건: 관리자 승계 메일은 수신자가 더 이상 ADMIN이 아니면 보내지 않음 / 도구 토큰 갱신이 provider 쪽 거절(invalid_grant 등)이면 재인증 오류로 응답

## 완료 조건

* 로컬 `./gradlew spotlessCheck build` 통과
* dev 머지(배포 없음)
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1422",
  "uuid": "d0aa9363-8eaf-4c44-8d35-72d7fdcc8993",
  "title": "서버 테스트 전수조사 — 불필요 테스트 정리와 핵심 흐름 보강",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1422/서버-테스트-전수조사-불필요-테스트-정리와-핵심-흐름-보강",
  "gitBranchName": "feature/app-1422-서버-테스트-전수조사-불필요-테스트-정리와-핵심-흐름",
  "createdAt": "2026-10-24T07:47:26.961Z",
  "updatedAt": "2026-10-24T13:47:03.131Z",
  "archivedAt": null,
  "completedAt": "2026-10-24T08:16:30.661Z",
  "startedAt": "2026-10-24T07:47:27.019Z",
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
      "id": "16e3b064-6006-492f-825b-e0c742035f88",
      "title": "[APP-1422] 서버 테스트 전수조사 — 불필요 테스트 정리와 핵심 흐름 보강",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/534"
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
      "startedAt": "2026-10-24T07:47:26.961Z",
      "endedAt": "2026-10-24T08:16:30.676Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-24T08:16:30.676Z",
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
    "relatedTo": [],
    "duplicateOf": null
  },
  "projectSnapshot": null
}
```


### 댓글



#### b60df009-bd4f-4e0f-8fee-564f06cf8e7b


```json
{
  "id": "b60df009-bd4f-4e0f-8fee-564f06cf8e7b",
  "attachments": [],
  "createdAt": "2026-10-24T08:16:44.639Z",
  "updatedAt": "2026-10-24T08:16:44.616Z",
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
#534로 dev에 병합했습니다(26ad6ed6). 배포는 하지 않았습니다.

- 테스트 메서드 28개를 지웠습니다(파일 7개는 통째로). 병합·축소 4건, 추가 17건입니다. 테스트 수는 4148에서 4127로 줄었습니다.
- 관리자 승계 메일은 이제 수신자가 지금도 ADMIN일 때만 보냅니다.
- 도구 토큰을 갱신할 때 provider가 4xx로 거절하면 `OAUTH_REAUTH_REQUIRED`로 응답합니다. 429, 5xx, 네트워크 실패는 전처럼 일시 오류로 둡니다.
- 탈퇴 정리 중에 실제로 예외가 나는 경우를 IT로 확인했습니다. 실패한 행에만 markFailed가 걸리고 다음 행은 계속 처리됩니다.
- 로컬에서 `./gradlew spotlessCheck build`가 통과했습니다.

후속 과제(범위 밖): `ToolCredentialsHandler`에서 provider 하나만 실패해도 자격 모음 전체가 깨집니다.
```
