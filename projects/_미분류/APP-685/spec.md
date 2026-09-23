# 서버가 조회 중에 이미 읽은 것을 응답과 이벤트에 싣는다

갱신: 2026-09-23

> web 이 서버 대신 하고 있는 일 — 폭포수·팬아웃·폴링·값 지어내기 — 의 뿌리는 「서버가 손에 쥔 것을 안 준다」 하나다. 응답과 이벤트가 그것을 싣게 하고, 그 결과 web 에서 죽는 코드를 같이 걷는다.

- 이슈: [APP-685](https://linear.app/minswon/issue/APP-685) · web 짝 [APP-686](https://linear.app/minswon/issue/APP-686)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-server (heymoa-web 은 APP-686)
- 계약 변경: **있다** — REST 응답·요청 스키마, AsyncAPI 노트 토픽·전사 이벤트
- 근거: [web 이 server 에 지불하는 것](https://claude.ai/artifact/6Jdo9kFtnNDbdXcQj71CfT) · [heymoa 수리 순서](https://claude.ai/artifact/67HofUBDVj6ZVH6ZSXCnxW)
- 읽은 코드: server `4924b38b` · web `25d658a` · docs `origin/main @ 10e0b5d`
- 검증 기록: [2026-09-23 lab 검증과 배포 전 판단](docs/lab-verification-2026-09-23.md)

## 문제

web↔server 를 두 번 훑었다. 1차는 API 모양, 2차는 사용자 흐름이다. 발견을 묶으면 원인이 셋으로 접힌다.

**서버가 조회 중에 읽은 값을 버린다.** `NoteAccessHandler` 의 private `requireNoteMember` 가 `requireProjectMember` 로 `Project` 행을 읽고 `return note` 한다. `AssigneeHandler.names()` 는 `User` 엔티티를 통째로 로드해 `name` 만 꺼낸다. 그 버린 값을 web 이 왕복을 더 사서 다시 받는다 — 노트 화면은 2단 폭포수 뒤에 잠기고 그동안 회의 시작 버튼이 잠긴다.

**목록의 단위가 화면의 단위와 다르다.** 공개 목록 경로 19개 중 페이지네이션·필터·검색 파라미터를 가진 것이 0개다. 워크스페이스를 보는 화면이 프로젝트 단위 엔드포인트만 있어 프로젝트 수만큼 팬아웃하고, 거기에 10초·30초 폴링이 곱해진다.

**이벤트가 사실을 알면서 「무언가 바뀌었다」만 말한다.** `recording.stopped` 의 payload 가 `transcriptionSessionId` 하나다. 노트를 연 멤버 전원이 그 신호를 REST 왕복으로 번역한다. STOMP 구독 거절은 프레임을 조용히 버려서 클라이언트가 성공한 줄 알고, 그 복구망으로 30초 안전 폴링이 셋 깔렸다.

그리고 **권한이 한 컬럼에 얹혀 있다.** `meetingStartedById` 가 ① 오디오를 보내는 기기의 주인 ② 재개할 수 있는 사람 ③ 회의록 관리자를 겸하는데, 값은 먼저 버튼 누른 사람으로 영구 고정된다. ①만 근거가 있다 — 남의 마이크는 내가 못 끄기 때문이다. ②·③은 근거가 없고, 실사용에서 「회의를 끝낼 사람이 없다」로 나타났다.

## 설계

### 1. 응답에 이미 읽은 값을 싣는다

`NoteAccessHandler` 의 **private 공통 경로**가 `Project` 를 들고 나오게 한다. `NoteResponse` 를 내는 엔드포인트는 셋이고 — `POST /v1/projects/{projectId}/notes`(`requireProjectMember`) · `GET /v1/notes/{noteId}`(`requireNoteMember`) · `PATCH /v1/notes/{noteId}`(`requireNoteMemberForUpdate`) — 셋이 서로 다른 public 함수를 타므로 public 하나만 고치면 나머지가 빈 값으로 나간다. **기존 시그니처는 남기고 `requireNoteWithProject` 를 더한다** — 반환 타입을 바꾸면 호출부 23곳과 mockk 스텁 8파일이 깨진다.

`AssigneeHandler.names()` 가 이름 대신 이름·사진 쌍을 담는다. `users.findAllByIdIn` 이 이미 `User` 를 로드하므로 쿼리가 안 는다.

`AnalysisResultResponse.sourceCandidates` 를 지운다. `meeting_item_source_candidates` 에 **쓰는 코드가 `src/main` 에 없어** 그 필드는 운영에서 나간 적이 없고, 3초 폴링마다 항상 0행을 긁는 쿼리 하나가 같이 사라진다.

### 2. 회의 권한을 `meetingStartedById` 에서 뗀다

`TranscriptionSession` 에 `startedByUserId` 를 둔다. 지금 세션에는 소유자 필드가 **아예 없어서** ①을 노트 컬럼으로 대신하고 있다. 그 필드가 생기면 ①은 세션으로 옮겨가고 `meetingStartedById` 는 **기록으로만** 남는다.

`NotMeetingStarterException` 을 던지는 자리는 여섯이다. 다섯을 지우고, `TranscriptionSessionLifecycleHandler.requireStarter` 하나만 남겨 근거를 세션 소유자로 바꾼다. 재개 제한도 지운다 — **시작은 누구나 되는데 재개는 시작자만인 비대칭**에 근거가 없다.

### 3. 종료가 열린 세션을 봉인하고 닫는다

`meeting-end` 가 ACTIVE 세션에 409 를 던지는 것이 web 의 「STOMP `stop` → `completed` 대기 → REST」 순서를 강제하고, 실패하면 워치독까지 회의가 물린다. 거절 대신 닫는다.

**닫기만 하면 안 된다.** 회의 종료·stale 세션 재시작·워치독은 열린 녹음을 같은 규칙으로 정리한다. `stop` 을 못 받았으니 `TRUNCATED` 로 봉인하고, 저장된 오디오 표시와 정지 이벤트도 함께 처리한다.

**그리고 오디오가 안 멈춘다.** `RuntimeContext` 는 인스턴스 인메모리라 2태스크에서 종료 요청이 스트림과 다른 박스일 수 있다. 닫은 뒤에도 오디오가 Soniox·S3 로 계속 나가고 `PersistTranscriptSegmentHandler` 가 던지기 시작한다. **409 를 없앤다는 것은 「web 이 먼저 스트림을 끊는다」는 전제를 서버가 포기한다는 뜻**이고, 그 전제가 지금 오디오 경로를 받치고 있다. 오디오 수신 쪽이 세션 상태를 보고 스스로 접는 길을 같이 낸다.

종료 시점에 마지막 오디오가 스트림 메모리 버퍼에만 있으면 `audioRetained=false` 로 먼저 커밋될 수 있다. `MEETING_ENDED` 세션의 오디오 샘플 수가 아직 정산되지 않았을 때는 자동 분석을 보류한다. 늦은 `sealAudio` 가 오디오를 보존하면 화자 분리 잡을 만들고 분석을 다시 판정한다. 스트림이 돌아오지 않으면 종료 2분 뒤 예약 정산이 0개로 봉인해 대기를 푼다.

### 4. 워크스페이스 단위 조회

`NoteQueryDaoImpl` 의 where 절을 `BooleanExpression` 으로 빼 조립부를 재사용한다. `/internal/v1/workspaces/{id}/notes` 는 **재사용 대상이 아니다** — heymoa-ai 전용이고 인증 주체가 없다. 겹치는 것은 조인 한 줄이고 투영도 다르다.

기존 엔드포인트는 **전부 남긴다.** 경로 템플릿을 POST 와 공유해 GET 만 지워도 경로 수가 안 줄고, `/members`·`/guests` 는 관리 필드(`role`·`joinedAt`·`noteCount`) 때문에 후보 조회와 별개로 남아야 한다.

**`?limit=` 은 이번에 넣지 않는다.** `LIST_ORDER` 가 메모리 정렬이라 상한을 붙여도 전건을 읽는다. 그 주석이 예고한 「`min(started_at)` 서브쿼리로 SQL 에 내린다」가 선행이고, `findRecordingMetrics`·`findParticipantsByNoteIds` 가 자르기 **전** noteIds 로 도는 순서도 뒤집어야 한다. 별건이다.

### 5. 전사 계약

`assignedName` 을 **지우기만 한다.** 객체로 바꾸지 않는다 — `GET /v1/notes/{noteId}` 가 이미 참여자를 `participantId·userId·guestId·name·email·image` 로 전부 주고, FK 가 `ON DELETE CASCADE` 라 전사에 실린 `assignedParticipantId` 는 예외 없이 그 목록 안에 있다. 객체를 실어도 web 의 얼굴 열쇠가 먼저 보는 `guestId`·`userId` 가 없어 참여자 목록이 여전히 필요하고, 조용한 화자 줄은 어차피 그 목록에서만 만들어진다. 지우면 `coalesce` stringTemplate 과 조인 둘이 같이 죽는다.

커서 키는 **`(startedAtMs, sequence)` 복합**이다. `segmentId`(TSID)는 삽입 시각, `sequence` 는 도착 순서이고 공개 전사의 정렬은 그 둘이 아니다. `startedAtMs` 단독은 유일하지 않다. 커서가 오면 `recording`·`gaps`·`diarization` 을 생략한다 — 셋 다 발화를 안 보는 별도 소스라 그것만으로 쿼리 여섯이 빠진다.

벌크는 **「본문에 실린 라벨만 교체」인 멱등 벌크**다. 엄밀한 전체 교체로 만들면 본문에 없는 라벨의 `confirmed` 를 지우는 길이 처음 열리는데, 그것을 되돌릴 API 가 없고 web 이 그 사실에 의존한다.

### 6. 이벤트가 상태를 싣는다

네 값 중 셋은 발행 지점에서 엔티티만으로 만들어진다. `recordedDurationMs` 는 `session.noteOffsetMs + 이 세션 길이` 라는 순수 산술이고, `noteOffsetMs` 가 곧 앞선 종료 세션들의 합이다. `meetingStartedAt` 은 `notes` 컬럼으로 승격한다. 정상 행의 REST 조회는 이 컬럼을 읽고, 롤링 중 구 서버가 남긴 null 행에만 최초 세션 시작 시각으로 보정한다.

**조립은 발행 지점(커밋 전)에서 한다.** 커밋 후 매퍼에서 조회하면 `open-in-view: false` 라 호출마다 임시 커넥션을 잡는다 — 전사 핫패스에 커넥션 획득을 얹는 짓이다.

**선행 조건이 하나 있다.** `sumEndedDurationMs` 는 `date_part('epoch') * 1000` 으로 양끝을 초 단위로 버리고 `NoteQueryDaoImpl` 은 ms 다. 세션당 최대 ~2초 벌어진다. 이벤트를 `noteOffsetMs` 위에 세우면서 그대로 두면 **새로고침할 때마다 녹음 시계가 튄다.** SQL 쪽을 ms 로 먼저 맞춘다.

`READY_TIMEOUT` 구멍도 같이 막는다. `activate()` 가 `interrupt(READY_TIMEOUT)` + `pauseMeeting()` 을 하고 **이벤트를 하나도 안 낸다.** `noRollbackFor` 라 그 상태 변경은 커밋되므로, 상태가 `IN_PROGRESS → PAUSED` 로 바뀌었는데 아무도 모른다.

### 7. STOMP 가 거절을 말한다

**ERROR 프레임은 못 쓴다.** Spring 의 `StompSubProtocolHandler` 가 ERROR 를 쓴 뒤 `finally { session.close(PROTOCOL_ERROR) }` 한다 — 한 노트 구독 거절이 그 탭의 녹음까지 끊는다. receipt 도 불가능하다(simple broker 에 개념이 없다).

거절된 구독의 STOMP 세션에 `/user/queue/note-subscriptions` **MESSAGE 프레임**을 보낸다. 메시지에 노트 id 와 거절 사유를 싣고, web 은 이 queue 를 먼저 구독해 `NOT_MEMBER`·`ALREADY_SUBSCRIBED`·`TOO_MANY_SUBSCRIBERS` 를 처리한다. 멤버십 재검사로 이미 성립한 구독을 해제할 때도 같은 queue 로 알린다. 다른 탭이나 같은 사용자의 다른 세션에는 전달하지 않는다.

simple broker 는 구독 등록 완료 receipt 를 주지 않는다. web 이 SUBSCRIBE 를 보낸 직후 REST catch-up 을 시작하면 그 조회와 broker 등록 사이의 이벤트를 놓칠 수 있다. 성공 확인 또는 replay 계약을 만들기 전까지 web 은 연결 중 **60초 단일 안전 재조회**로 이 창의 영구 불일치를 막는다. 기존 30초 재조회 세 벌은 제거한다.

`subscriptions` 맵이 인스턴스 로컬인 것은 **이번에 안 고친다.** 설정 주석이 「이 값만 인스턴스 하나 기준」이라고 이미 적은 의도된 상태이고, 공유하려면 구독 레지스트리와 리더 선출이 따라온다. 계약 정비와 결합 관계가 없다.

종료 사유를 녹음자 queue 로 미는 것은 **새 팬아웃 경로**가 필요하다 — `connections` 맵이 인스턴스 로컬이라 다른 인스턴스의 녹음자에게 못 보낸다. 노트 토픽과 작업량이 다르므로 마지막에 둔다.

### 8. `analysisRunning`

`analyses/flow` 가 아니라 **`analyses/latest`** 에 붙인다. `GetLatestAnalysisService` 가 이미 `latest` 와 `shown` 을 둘 다 읽으므로 비교 하나면 되고(0 조회), flow 에 합치면 그 두 조회를 흡수해 7 → 9 가 된다. 흐름 상태와 재요약 여부는 주어가 다르다 — 흐름은 회의, running 은 요약 잡이다.

싼 상태 전용 경로는 **만들 수 없다.** `ReadMeetingAnalysisFlowHandler` 는 우선순위 사슬이고 각 분기가 답을 내기 위해 그 조회를 한다 — 버릴 수 있는 조회가 없고 이미 short-circuit 되어 있다.

## 배포 순서 — 두 제약이 충돌한다

| 항목 | 강제 | 왜 |
|---|---|---|
| 권한(2·3) | **server 먼저** | web 이 먼저면 버튼이 보이는데 403. web 에 `NOT_MEETING_STARTER` 분기가 0건이라 전용 안내조차 없다 |
| 전사 이벤트(7) | **web 먼저** | web zod 가 전부 `strictObject`. 필드를 더하면 옛 web 이 거부하는데, **private queue 의 거부는 `onClose(1008)` + `close()` 라 녹음 중인 세션이 끊긴다** |

노트 토픽 쪽 거부는 `try{}catch{}` 무음 삼킴이라 안전하지만, private queue 는 치명적이다. **전사 계약과 노트 토픽 계약을 같은 PR 에 넣으면 이 차이가 보이지 않는다.**

**해법: web 의 실시간 스키마를 먼저 forward-compatible 하게 만든다(PR-W0).** 알 수 없는 키를 거부하지 않게 하면 이후 모든 이벤트 필드 추가가 순서 자유가 된다. 드리프트 탐지를 잃지만, 그쪽은 server 의 `AsyncApiContractTest` 와 `AsyncApiMessageCoverageTest`(계약 선언 ↔ DocsTest 전수 대조)가 이미 강하게 지킨다.

그리고 참여자 교체 합치기는 **요청 스키마 변경**이다. `guestIds` 를 필수로 넣으면 배포 중인 옛 web 의 참여자 저장이 전부 400 이 된다 — `List<String>? = null`(= 안 건드림)로 받는다.

## PR 분할

| | 내용 | 순서 |
|---|---|---|
| **W0** | web 실시간 zod forward-compatible | **맨 처음** |
| S1 | 응답 필드 셋 + `sourceCandidates` 제거 | 자유 |
| S2 | 권한 모델 + 세션 409 + 오디오 수신 접기 | server → web |
| S3 | 워크스페이스 집계 조회 | 순수 추가 |
| S4 | 전사 계약 (`assignedName` 과도기 · 커서 · 벌크) | 자유 |
| S5 | 쓰기 반환 + 알림 | 자유 (참여자만 nullable 주의) |
| S6 | 시계 ms 통일 → 노트 토픽 payload + `analysisRunning` | W0 이후 |
| S7 | STOMP 거절 + `membership.revoked` + 종료 사유 queue | W0 이후, 마지막 |

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| `requireNoteMember` 반환 타입을 `Pair<Note,Project>` 로 | 호출부 23곳 + mockk 스텁 8파일이 깨진다. 함수를 더하면 0곳 |
| `assignedName` → `assignedParticipant{...}` 객체 교체 | prop-drill 을 하나도 못 없앤다. 얼굴 열쇠가 보는 `guestId`·`userId` 가 없고 조용한 화자 줄은 참여자 목록에서만 만들어진다 |
| SUBSCRIBE 거절을 ERROR 프레임으로 | Spring 이 ERROR 뒤 세션을 닫는다. 구독 하나 거절이 그 탭의 녹음을 끊는다 |
| `analysisRunning` 을 `analyses/flow` 에 | flow 가 `latest`·`shown` 두 조회를 흡수해 7 → 9. `latest` 에 붙이면 0 조회 |
| `/internal/v1/workspaces/{id}/notes` 재사용 | 인증 주체가 없다(`workspaceId` 만 받는다). 브라우저에 열면 워크스페이스 id 만으로 남의 회의 목록이 나온다 |
| `?limit=` 을 이번에 포함 | 메모리 정렬이라 상한이 전건 읽기를 못 막는다. 정렬을 SQL 로 내리는 별건이 선행 |
| 벌크를 엄밀한 전체 교체로 | 본문에 없는 라벨의 `confirmed` 를 지우는 길이 열리는데 되돌릴 API 가 없다 |
| `subscriptions` 맵 공유를 같이 | 의도된 상태이고 구독 레지스트리·리더 선출이 따라온다. 계약 정비와 결합 없음 |

## 테스트가 못 잡는 것 — 손으로 봐야 한다

**restdocs 다섯이 검사를 지워도 안 깨진다.** 403 을 문서화한 테스트가 전부 **서비스 목이 던지게 해서** 문서를 찍는다. 코드에서 예외가 사라져도 초록불인 채 **일어날 수 없는 403 을 계약에 계속 내보낸다.** 손으로 지워야 하고, 다 지우면 REST 계약에서 `NOT_MEETING_STARTER` 가 통째로 사라진다 — 남는 던지는 자리는 STOMP 전용이므로 REST 코드를 재사용하지 말고 가른다.

**「응답 본문 = 갱신된 값」을 지키는 자리가 하나뿐이다.** 컨트롤러 DocsTest 는 서비스가 목이라 원리적으로 못 지키고, web 목도 상태 코드와 본문을 안 본다. `EndMeetingServiceIT` 에서 **종료 반환값과 직후 `GetNoteService` 결과를 비교**하는 것이 유일하게 거짓말 못 하는 형태다.

**`isProjectTaskQueryKey` 는 URL 정규식이다.** 새 키 `/v1/workspaces/{id}/tasks` 가 안 걸려 회의 확정 후 할 일 목록 무효화가 **에러도 경고도 없이** 멈춘다. 증상은 낡은 목록이 남는 것뿐이다.

**계측은 쿼리 수가 아니라 읽은 행 수로 한다.** 집계 조회는 쿼리 수를 `~7N → ~6` 으로 줄이지만 `SpeakerAssigneeQueryDaoImpl.effectiveParticipants` 는 `noteId IN × label IN` 교차곱 상위집합을 읽고 메모리에서 버리는 구조라, 워크스페이스로 넓히면 읽고 버리는 행이 프로젝트 수배가 된다.

**AsyncAPI 미러에 드리프트 검사가 없다.** server 원본과 web 미러를 기계로 대조하는 테스트가 없다 — 손으로 맞춘다.

## 실패와 되돌리기

종료 뒤 2분이 지나도록 스트림이 정산되지 않으면 예약 정산이 분석 대기를 푼다. 그 뒤 실제 오디오가 도착하면 `audioRetained` 와 화자 분리 잡은 보정되지만 이미 시작한 분석 요청은 자동으로 다시 만들지 않는다. lab 에서는 늦은 오디오·화자 잡·분석 요청 순서를 같은 노트 id 로 대조한다.

서버를 직전 이미지로 되돌릴 때 nullable 컬럼 둘은 남긴다. Flyway 이력을 유지한 채 컬럼만 수동 삭제하면 재배포 때 컬럼을 다시 만들지 않아 기동이 실패한다.

## 마이그레이션

| 무엇 | 판단 |
|---|---|
| `transcription_sessions.started_by_user_id` | `VARCHAR(13)` nullable + FK. **backfill 한다** — 세션을 만드는 유일한 자리가 시작자만 통과시키므로 `기존 모든 세션의 생성자 = 그 노트의 시작자`가 불변식이다. NOT NULL 은 V11 이전 노트 때문에 불가 |
| `notes.meeting_started_at` | 첫 `activate()` 에서 찍는다. 정상 행은 이 컬럼을 조회하고, 롤링 중 구 서버가 쓴 null 행만 세션의 최초 시작 시각으로 보정한다. 신 서버가 재개하면 이전 세션의 시작 시각을 컬럼에 복구한다 |
| 인덱스 | **만들지 않는다.** `?status=`·`?assigneeUserId=`·`?q=` 에 맞는 인덱스가 없고 `pg_trgm` 도 없지만, 측정 없이 만들면 최근 지운 것과 같은 운명이다 |
| 파일명 | 시각 기반이 현행(`V2026MMDD_HHMM__*`). 정수 번호는 `V46` 에서 멈췄다 |

롤링 중 구 서버는 새 컬럼을 쓰지 않는다. 구 서버가 모두 내려간 뒤 다음 SQL을 한 번 실행해 그동안 생긴 null 값과 잘못 늦게 기록된 값을 보정한다. 이 작업은 배포 절차에 포함하며 Flyway 마이그레이션을 다시 실행하지 않는다.

```sql
UPDATE notes n
SET meeting_started_at = s.first_started_at
FROM (
  SELECT note_id, min(started_at) AS first_started_at
  FROM transcription_sessions
  WHERE started_at IS NOT NULL
  GROUP BY note_id
) s
WHERE n.id = s.note_id
  AND (n.meeting_started_at IS NULL OR n.meeting_started_at > s.first_started_at);
```

## 안 하는 것

성공 코드 통일 · `Idempotency-Key` · `authorize` 302 → 200 · 계약 생성 자동화(그에 딸린 `participant` `$ref`·`assignee` `oneOf`·목록/상세 통합·`required` 둘) · 안건. 합의로 잘라냈다.

`ProjectAssigneeBody`(ai 로 **나가는** 쪽)에 `image` 를 넣지 않는다. `AssigneeResponse` 와 쌍둥이라 같이 고치는 것이 일관적으로 보이지만, ai 의 `Wire` 베이스가 `extra="forbid"` 라 **422 로 거절한다.**

## 미결

- 재요약이 성공하면 검토본 항목 id 가 갈리는지 — 갈리면 그 사이 사용자가 고른 `included` 가 존재하지 않는 항목을 가리킨다. `analysisRunning` 으로 `ReviewBoard` 를 잠글지가 여기 달렸다.
- `turn.started`/`turn.ended` 의 발생 지점. `UtteranceAccumulator` 경계와 겹쳐 이번 조사에서 확정하지 못했다.
- `meeting_item_source_candidates` 테이블 DROP — 이 변경 뒤 읽지도 쓰지도 않는 사장 상태가 된다. 별건 결정.
