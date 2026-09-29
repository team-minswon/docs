# 제약 위반을 이름으로 가르고 그 이름이 스키마와 어긋나면 깨지게 한다

> DB 제약 위반을 정상 응답으로 접는 다섯 자리가 두 갈래로 반대 방향으로 틀려 있었고, 하나는 500 을 내고 하나는 아무 신호 없이 틀린다.

- 이슈: [APP-674](https://linear.app/minswon/issue/APP-674)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음
- 근거 계약·ADR: 없음
- 읽은 문서: docs `origin/main @ 9eb41b9`

## 문제

DB 제약 위반을 받아 정상 응답으로 접는 자리가 다섯인데, **판정이 두 갈래로 갈려 반대 방향으로 틀린다.**

### 갈래 A — 이름을 손으로 맞춘다 (2곳)

| 자리 | 맞추는 이름 |
|---|---|
| `StartTranscriptionSessionService` | `uk_transcription_sessions_note_open` |
| `ProjectAnalysisCaptureRace` | `pk_project_analysis_requests` · `pk_project_concept_summaries` |

마이그레이션에서 인덱스를 다시 만들며 이름을 바꾸면 못 알아본다. `DataIntegrityViolationException` 이 캐치올까지 올라가 **사용자가 409 대신 500 을 받는다.** 그 사실을 알려 줄 검사가 없다.

### 갈래 B — 이름을 아예 안 본다 (3곳)

```kotlin
StartAgentChatTurnHandler:30          catch (_: DataIntegrityViolationException)
CreateWorkspaceInvitationService:76   catch (e: DataIntegrityViolationException)
CompleteToolConnectionService:27      catch (e: DataIntegrityViolationException)
```

무슨 위반이든 하나로 읽는다. 외래키 위반도, NOT NULL 위반도, 엉뚱한 유일 제약도 각각 「이미 진행 중인 턴이 있다」·「이미 보낸 초대가 있다」·「재시도하면 된다」가 된다.

구체적으로 덮이는 것이 둘 있다.

- `CreateWorkspaceInvitationService` 는 `uk_workspace_invitations_token_digest` 위반(토큰 충돌)도 「이미 대기 중인 초대」로 답한다. **그건 중복 초대가 아니라 토큰 생성 버그다.**
- `CompleteToolConnectionService` 의 `upsert` 는 `findByWorkspaceIdAndProviderForUpdate` 로 **workspace+provider** 를 잠근다. `uq_tool_connections_user_provider` 가 터지면 재시도해도 같은 이유로 또 실패하는데 그것도 재시도한다.

### 어느 쪽이 더 나쁜가

**A 는 못 알아봐서 500 이고, B 는 너무 많이 알아봐서 조용히 틀린다.** 500 은 알람이라도 울리지만 B 는 **아무 신호가 없다.** 사용자는 엉뚱한 안내를 받고 버그는 묻힌다.

### 지금 깨진 것은 없다

이름 다섯이 오늘 전부 마이그레이션에 실재하는 것을 확인했다. **미래의 드리프트만 남은 문제다.**

## 설계

### 이름을 한 곳에 모은다

코드가 **이름으로 알아보는** 제약을 `DbConstraint` 한 곳에 모은다. 흩어져 있으면 무엇을 지켜야 하는지 셀 수가 없다.

### 다섯 자리가 같은 판정을 쓴다

지금은 `StartTranscriptionSessionService` 의 private 확장과 `ProjectAnalysisCaptureRace` 의 자체 집합이 따로 돈다. 하나로 합치고 B 의 세 자리도 그것을 쓴다.

**기대한 제약이 아니면 다시 던진다.** 예상 못 한 제약 위반은 버그이고 500 + ERROR 가 맞는 응답이다.

| 자리 | 기대하는 제약 |
|---|---|
| `StartAgentChatTurnHandler` | `uq_agent_chat_turns_live` |
| `CreateWorkspaceInvitationService` | `uk_workspace_invitations_pending` |
| `CompleteToolConnectionService` | `uq_tool_connections_workspace_provider` |

### 이름이 스키마와 어긋나면 깨지게 한다

`DbConstraintNameIT` 가 Flyway 로 적용된 스키마를 읽어 상수의 이름이 실재하는지 대조한다. **코드와 DB 라는 두 출처를 비교하는 검사라 거울이 아니다.** 마이그레이션에서 이름을 바꾸면 그 순간 빨개진다.

## 목이 진짜를 안 흉내 내고 있었다

`StartAgentChatTurnHandlerTest` 가 `DataIntegrityViolationException("uq_agent_chat_turns_live")` 를 던졌다. **메시지에 이름만 적고 `ConstraintViolationException` 을 원인 사슬에 안 달았다.** 판정이 보는 것은 그쪽이라, 이름을 보기 시작하자 그 목이 무너졌다.

이름을 안 보던 시절에는 목이 무엇을 들고 오든 통과했으니, **그 검사는 처음부터 판정을 안 보고 있었다.** 목을 진짜에 맞추고 「기대 밖 위반은 그대로 올린다」를 더한다.

## 안 하는 것

`StartTranscriptionSessionServiceIT` 의 `동시 생성 요청은 하나만 성공한다` 가 DB 제약 경로를 안 지난다. **12회 반복해 재니 12회 전부 선검사 경로**였다. 두 경로가 같은 예외 타입(`ActiveTranscriptionSessionException`)을 던져 검사가 어느 쪽인지 가릴 수 없는 것이 원인이고, 범위가 달라 따로 둔다. `DbConstraintNameIT` 도 그 catch 를 지나지는 않는다.

## 검증

- 상수의 이름 하나를 일부러 틀리게 두고 빨간 것을 본다
- 기대하지 않은 제약 위반이 다시 던져지는 것을 본다
- `./gradlew spotlessCheck build`

## 배포 뒤 볼 것

**응답은 안 바뀐다** — 이름 다섯이 실재하므로 기존 경로가 그대로다.

볼 것은 **갈래 B 세 경로의 500 이 새로 생기는가**다. 생기면 지금까지 조용히 묻히던 버그가 드러난 것이고, 어떤 제약이 터졌는지부터 읽는다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

- PR: heymoa-server #250 → dev `ff4ce47b`. spec docs `main @ 0c6fe5a`.
- `DbConstraint` 에 이름 여섯을 모았고 `ProjectAnalysisCaptureRace` 는 흡수되어 지웠다. `DbConstraintNameIT` 는 `uk_transcription_sessions_note_open` 을 `...openX` 로 바꿔 빨간 것을 확인했다.
- 설계는 그대로 갔다. 목 발견(위 「목이 진짜를 안 흉내 내고 있었다」)은 구현 중에 나왔다.
- 남은 것: `StartTranscriptionSessionServiceIT` 동시 생성 검사가 제약 경로를 안 지나는 문제(12/12 선검사). 배포 뒤 갈래 B 에서 새 500 이 나는지는 이슈에 기록이 없다.
