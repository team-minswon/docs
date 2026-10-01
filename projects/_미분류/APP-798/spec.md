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
