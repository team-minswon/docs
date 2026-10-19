# 서비스 다섯 곳의 순수 판단 분리

> 분기·계산·분류 같은 판단이 락·DML·이벤트와 한 클래스에 섞여 IT로만 검증되던 다섯 곳에서 판단만 순수 함수로 뺐다. 동작·호출 순서·로그·지표는 그대로다.

- 이슈: [APP-798](https://linear.app/minswon/issue/APP-798) (대상 조사: [APP-793](../APP-793/spec.md))
- PR: [heymoa-server#315](https://github.com/team-minswon/heymoa-server/pull/315)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음
- 읽은 문서: server `dev @ c9a629b5`

## 문제

판단이 서비스 안에 있으면 그 판단 하나를 검증하려고 Spring 컨텍스트·Postgres·fixture를 올려야 한다. 분기 경계(깊이 10/11, 임계값 같음/초과 등)를 촘촘히 보기 어려워 IT가 대표 케이스만 지켰다.

## 설계

판단은 입력만 읽는 순수 함수로 두고, 락·DML·flush·이벤트 발행·로그·예외 변환은 서비스에 그대로 둔다. 서비스는 판정 결과를 받아 이전과 같은 자리에서 같은 일을 한다.

| 서비스 | 뺀 것 | 위치 | 지킨 순서 |
|---|---|---|---|
| `ReplaceNoteParticipantsService` | added/removed, 낡은 목록(`isStale`), 허용(`notAllowed`) | `note/domain/ParticipantReplacement` | 노트 락 → 읽기 → 충돌 판정 → 허용 판정 → 삭제 → 저장 |
| `CreateWorkspaceInvitationService` | 속도 제한 임계값 비교 | `InvitationRateLimitProperties.isExceeded` | COUNT 3회 → 비교 → warn → 예외 |
| `AssembleDiarizationJobService` | 실패 분류 `CircuitOpen`/`Interrupted`/`Other` | `diarization/application/AssemblyFailure` | 차단기 → 인터럽트(표시를 지우고 되살림) → 노트 삭제 여부 → FAILED |
| `SettleAgentChatTurnHandler` | outcome 지표 라벨, 종료 프레임 조립, 답 선택 | `TurnFrames`, `TurnOutcome.metricLabel()` | 조건부 UPDATE → afterCommit |
| `EndMeetingService` | 종료 가드 세 분기 | `Note.endBlock` / `EndBlock` | 락 → 가드 → `endMeeting` → 이벤트 |

`Note.endBlock`은 `IN_PROGRESS`일 때만 `isRecording`을 지연 호출한다. `AssemblyFailure`는 원인 사슬 깊이 10과 `SocketTimeoutException` 제외를 그대로 옮겼다.

## 검증

- 새 단위 케이스 약 37건. 구현 전에 컴파일 실패를 확인했고, 합친 뒤 `Note.endBlock`·`AssemblyFailure` 깊이를 일부러 깨뜨려 4건이 빨개지는 것을 확인한 뒤 원복했다.
- `./gradlew spotlessCheck build` 2,381건 실패 0.
- codex 적대적 리뷰: dev와 줄 단위 대조에서 동작 변경 없음. P2(새 `describe` 이름 한글화)와 P3(상한 초과값 케이스)만 반영.
- 미세한 차이: 낡은 목록 예외의 `expectedCount`가 `expected?.size`다. `isStale`이 true면 `expected`는 null이 아니라 값이 같다.

## 하지 않은 것

- **IT 케이스는 줄이지 않았다.** IT는 락·DB와 함께 지키는 케이스라 단위가 같은 회귀를 지킨다고 확신하지 못했다. `EndMeetingServiceIT`에서 종료됨·시작 전만 보는 케이스는 후속으로 줄일 수 있다.
- 중간 난이도(`StartTranscriptionSessionService`, `FailStaleAgentChatTurnsService`)와 `ToolApprovalResolutionHandler`는 이번 범위 밖이다. 대상과 지킬 순서는 [APP-793](../APP-793/spec.md)의 표에 있다.

## 되돌리는 신호

- 분리한 판단이 서비스가 아닌 다른 호출부에서 재사용되기 시작해 시그니처가 늘면, 이름과 위치를 다시 본다.
- 락 순서나 인터럽트 표시 순서를 바꾸는 변경이 이 함수들 주변에서 필요해지면 서비스 쪽에서 하고, 판정 함수는 입력만 읽는다는 성질을 유지한다.

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-798/서비스-다섯-곳의-순수-판단이-db-호출과-한-클래스에-섞여-있어-단위로-검증하지-못한다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 무엇을 바꾸는가

[APP-793](<https://linear.app/minswon/issue/APP-793>) 조사에서 나온 위험 낮은 다섯 곳이다. 분기·계산·분류 같은 **판단만 순수 함수(도메인·값 객체)로 빼고**, 락·DML·flush·이벤트 발행·로그의 순서는 서비스에 그대로 둔다. 동작은 바뀌지 않는다. 뺀 판단은 컨텍스트·DB 없는 단위 테스트로 검증하고, 그만큼 IT가 겹쳐 확인하던 케이스를 줄인다.

| 대상 | 뺄 판단 | 지킬 순서 |
| -- | -- | -- |
| `ReplaceNoteParticipantsService` | 참여자 집합 계산(added/removed/allowed)과 expected 충돌 판정 | 노트 락 → 비교 |
| `CreateWorkspaceInvitationService` | 속도 제한 임계값 비교 | COUNT 호출 순서, warn 로그 |
| `AssembleDiarizationJobService` | 실패 분류(차단기·인터럽트·그 밖) | 인터럽트 표시를 지우고 되살리는 순서 |
| `SettleAgentChatTurnHandler` | outcome 지표 라벨, 종료 프레임 조립 | 조건부 UPDATE → afterCommit |
| `EndMeetingService` | 종료 가드 세 분기(ENDED·NOT_STARTED·녹음 중) | 락 → 가드 → 이벤트 |

## 하지 않는 것

* 중간 난이도 이상(`StartTranscriptionSessionService`, `FailStaleAgentChatTurnsService`, `ToolApprovalResolutionHandler` 등)은 이 이슈 밖.
* API·DB·설정·로그 문구의 변경 없음.

## 다 됐다고 판단하는 기준

- [ ] 빼낸 판단마다 단위 테스트를 먼저 쓰고 빨간 것을 확인했다
- [ ] 서비스의 락·DML·이벤트·로그 호출 순서가 변경 전과 같다(PR에 대조 근거)
- [ ] 겹치던 IT 케이스는 단위가 같은 회귀를 지키는 것이 확인된 것만 줄였다
- [ ] `./gradlew spotlessCheck build` 통과
```

### Linear 댓글 원문

#### 댓글 f6dc79ad-049c-4474-81de-758c19a19895

```json
{
  "id": "f6dc79ad-049c-4474-81de-758c19a19895",
  "attachments": [],
  "createdAt": "2026-10-01T05:53:18.804Z",
  "updatedAt": "2026-10-01T05:53:18.754Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/315 (병합 b9869d55) · docs: `projects/_미분류/APP-798/spec.md`

**된 것**
- 다섯 서비스의 순수 판단을 도메인·값 객체로 분리: `ParticipantReplacement`, `InvitationRateLimitProperties.isExceeded`, `AssemblyFailure`, `TurnFrames`/`TurnOutcome.metricLabel()`, `Note.endBlock`/`EndBlock`
- 락·DML·flush·이벤트·로그 호출 순서는 그대로. codex 가 dev 와 줄 단위로 대조해 동작 변경을 찾지 못함
- 새 단위 케이스 약 37건. 구현 전에 컴파일 실패 확인, 합친 뒤 구현을 일부러 깨뜨려 4건이 빨개지는 것 확인. `spotlessCheck build` 2,381건 실패 0
- codex P2(describe 이름 한글화)·P3(상한 초과값 케이스) 반영

**안 된 것**
- IT 케이스는 줄이지 않음 — 락·DB 와 함께 지키는 케이스라 단위가 같은 회귀를 지키는지 확신하지 못함. `EndMeetingServiceIT` 순수 분기 케이스는 후속 가능
- 머지 시점에 PR 의 CI 체크(`Build and format`)는 대기 중이었음. 배포는 하지 않음 — 운영 코드를 건드렸으니 배포 전 `운영SHA..배포SHA` 확인 필요
- 중간 난이도 후보(`StartTranscriptionSessionService`, `FailStaleAgentChatTurnsService`, `ToolApprovalResolutionHandler` 등)는 이슈 안 만들고 APP-793 spec 표에만 둠

**설계와 달라진 것**
- 낡은 목록 예외의 `expectedCount` 가 `expected?.size` — `isStale` 이 true 면 null 이 아니라 값은 같음. 그 밖에는 없습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-798",
  "uuid": "a7d5e89b-a0f7-484e-b3d7-8a2ba55bbe5f",
  "title": "서비스 다섯 곳의 순수 판단이 DB 호출과 한 클래스에 섞여 있어 단위로 검증하지 못한다",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-798/서비스-다섯-곳의-순수-판단이-db-호출과-한-클래스에-섞여-있어-단위로-검증하지-못한다",
  "gitBranchName": "feature/app-798-서비스-다섯-곳의-순수-판단이-db-호출과-한-클래스에",
  "createdAt": "2026-10-01T05:44:43.926Z",
  "updatedAt": "2026-10-01T06:08:54.280Z",
  "archivedAt": null,
  "completedAt": "2026-10-01T05:52:52.566Z",
  "startedAt": "2026-10-01T05:44:43.994Z",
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
      "id": "97de9244-fd87-4596-be45-b5e05d7b56bd",
      "title": "[APP-798] 서비스 다섯 곳의 순수 판단을 빼 단위로 검증한다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/315"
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
      "startedAt": "2026-10-01T05:44:43.926Z",
      "endedAt": "2026-10-01T05:52:52.582Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-01T05:52:52.582Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f7d3137b-2703-4c4e-bee9-dcf68d952b97",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-793",
        "title": "server 테스트 스위트에 중복 케이스·고정 대기·분열 컨텍스트가 남아 있다"
      },
      {
        "id": "APP-799",
        "title": "server 테스트에 겹치는 IT 케이스와 큰 지원 코드가 남아 있다 (2차)"
      }
    ],
    "duplicateOf": null
  }
}
```
