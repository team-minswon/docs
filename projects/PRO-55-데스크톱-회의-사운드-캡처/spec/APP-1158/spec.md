# APP-1158 — Homebrew Mac 배포를 Apple Silicon 전용으로 전환

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1158/homebrew-mac-배포를-apple-silicon-전용으로-전환)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

사용자 요청으로 Intel Mac 신규 배포를 중단합니다. 웹·앱 CI 변경과 함께 Homebrew Cask와 생성기에서도 Intel 파일 선택을 제거해야 합니다.

## 하는 것

* homebrew-tap Cask에 Apple Silicon 아키텍처 요구사항을 명시하고 ARM ZIP·해시만 사용합니다.
* Cask 생성기·공개 파일 검증·테스트·README를 같은 범위로 정리합니다.
* 기존 0.1.2 ARM 공개 파일을 재검증해 Cask를 갱신하고 push합니다.

## 범위 밖

과거 공개 Intel 파일·이미 설치된 앱은 삭제하지 않습니다. 앱 재설치나 권한 초기화를 하지 않습니다.

## 완료 기준

* 생성기 테스트와 brew audit가 통과합니다.
* 공개 Cask가 ARM만 요구하며 버전·다운로드 해시가 검증됩니다.
* 변경과 검증 기록을 남긴 뒤 완료 처리합니다.

대상 저장소: homebrew-tap
선행: 없음
```

### Linear 댓글 원문

#### 댓글 03354887-8948-49a3-a743-cc8f30758a7a

```json
{
  "id": "03354887-8948-49a3-a743-cc8f30758a7a",
  "attachments": [],
  "createdAt": "2026-10-16T18:02:13.685Z",
  "updatedAt": "2026-10-16T18:02:13.658Z",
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
반영: homebrew-tap main `ee38551` · 문서 main `a16a4e0c`.

**된 것**
- Cask·생성기·공개 파일 검증에서 ARM ZIP·해시만 사용하며 `depends_on arch: :arm64`를 명시했습니다.
- 공개 README는 Apple Silicon 지원만 표시하고 별도 중단 안내는 넣지 않았습니다.
- 생성기·게시자 테스트 4개, codex 리뷰, `brew audit --cask --online` 통과. 실제 공개 0.1.2 ARM ZIP을 스트리밍 해시로 검증했고 `brew info`에서 ARM 요구사항·URL·버전을 확인했습니다.

**안 된 것**
- 앱 재설치·권한 초기화는 하지 않았습니다. 기존 공개 파일과 설치된 앱은 변경하지 않았습니다.

**설계와 달라진 것**
- 사용자 요청으로 Mac 신규 배포를 Apple Silicon만 제공하도록 정리했습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1158",
  "uuid": "1b6fa9b8-edd9-40a6-b2cc-03dc39d8564a",
  "title": "Homebrew Mac 배포를 Apple Silicon 전용으로 전환",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1158/homebrew-mac-배포를-apple-silicon-전용으로-전환",
  "gitBranchName": "feature/app-1158-homebrew-mac-배포를-apple-silicon-전용으로-전환",
  "createdAt": "2026-10-16T17:47:17.566Z",
  "updatedAt": "2026-10-16T18:02:15.484Z",
  "archivedAt": null,
  "completedAt": "2026-10-16T18:02:15.445Z",
  "startedAt": "2026-10-16T17:47:17.634Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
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
      "startedAt": "2026-10-16T17:47:17.566Z",
      "endedAt": "2026-10-16T18:02:15.475Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-16T18:02:15.475Z",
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
        "id": "APP-1157",
        "title": "데스크톱 다운로드 고정 주소와 릴리스 파일 자동 연결"
      }
    ],
    "duplicateOf": null
  }
}
```
