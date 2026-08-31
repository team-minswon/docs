# heymoa-server 가 확정 전사를 꺼내는 내부 조회 표면 둘을 열고, 회의 종료 경계를 계약으로 선언한다

갱신: 2026-08-25

- 이슈: [APP-451](https://linear.app/minswon/issue/APP-451) — 후속 [APP-452](https://linear.app/minswon/issue/APP-452) · [APP-453](https://linear.app/minswon/issue/APP-453)
- 프로젝트: [PRO-33 실시간 회의 맥락 분류](../../prd.md)
- 영향받는 서비스: heymoa-server
- 계약 변경: `/internal/v1` 조회 엔드포인트 둘 신설. `notes` 에 컬럼 하나 추가
- 읽은 문서: docs `origin/main @ 25a152e`

> ⚠️ **경로 이름 둘은 병합 직전 개명됐다** — `/internal/v1/transcript-updates` →
> `/internal/v1/notes/transcript-cursors`, `/internal/v1/notes/{noteId}/transcript-segments` →
> `/internal/v1/notes/{noteId}/transcript`. 본문의 경로 문자열은 초안 시점 기록으로 남긴다
> (APP-451 완료 댓글의 결정 — 근거도 거기 있다). 정본은 생성 계약
> [contracts/specs/openapi3-server.yml](../../../../contracts/specs/openapi3-server.yml)이다.

**이 문서는 델타만 적는다.** 토큰 누적, 발화 확정, 저장, 화면 팬아웃은 이미 코드에 있고 이
작업에서 바뀌지 않는다. 여기 적는 것은 새로 생기는 계약과 그 계약이 **선언하는 의미**다.

## 무엇이 문제인가

heymoa-ai 가 실시간으로 분류할 확정 전사를 꺼낼 표면이 없다. 지금 분석 입력을 만드는 경로는
회의 종료 때 `AnalysisDispatchHandler` 가 `TranscriptQueryDao.findAllByNoteId` 로 노트 전체를
한 번에 싣는 것뿐이고, 확정 발화 단위로 실시간 입력을 만드는 자리는 없다.

회의가 끝났다는 사실과 그 시점의 마지막 순서도 밖에서 알 수 없다. 그 값이 없으면 소비자는
"이 회의는 더 볼 것이 없다"를 판정하지 못해 미완으로 영영 남긴다.

### 확인한 사실

전부 현재 `dev` 의 코드와 마이그레이션에서 확인했다.

| 무엇 | 값 | 어디 |
|---|---|---|
| 노트 범위 순서 | `sequence` 는 노트 안에서 단조 증가한다 | `V25` 가 `uk_transcript_segments_note_sequence UNIQUE (note_id, sequence)` 를 건다 |
| 순서 하한 | `sequence > 0` | `V1` 의 `ck_transcript_segments_sequence` |
| 진행 중 세션 유일성 | 노트당 열린 세션 하나 | `V1` 의 `uk_transcription_sessions_note_open (note_id) WHERE status IN ('READY','ACTIVE')` |
| 종료 시각 컬럼 | **없다** | `notes` 에 `meeting_ended_at` 이 없다 |
| 종료된 회의의 새 세션 | 거부 | `StartTranscriptionSessionService` 가 `meetingStatus == ENDED` 에서 던진다 |
| 종료된 회의의 세션 활성화 | 거부 | `TranscriptionSessionLifecycleHandler.activate` |
| ACTIVE 세션이 있을 때 회의 종료 | **409 로 거부** | `OpenTranscriptionSessionCleanupHandler` 가 `ActiveTranscriptionSessionException` 을 던진다. `interrupt()` 가 닿는 것은 READY 세션뿐이다 |
| 저장 시 상태 검사 | 세션 상태만 본다 | `PersistTranscriptSegmentHandler` 가 `session.status != ACTIVE` 면 거부하고 `note.meetingStatus` 는 안 본다 |
| 단일 키 최대 순서 | `coalesce(max, 0)` | `TranscriptSegmentJpaRepository.maxSequence` |
| 회의 시작 시각 | 컬럼이 아니라 파생 | `NoteQueryDaoImpl` 이 세션 `startedAt` 의 최솟값으로 만든다 |
| READY 만료 | 1분 | `application.yml` 의 `ready-timeout` |
| `pauseMeeting()` 호출부 | **여섯 곳.** 전부 세션을 터미널로 만든 직후다 | `RecoverTranscriptionSessionsHandler` · `StartTranscriptionSessionService` · `CloseStaleTranscriptionSessionsService` · `TranscriptionSessionLifecycleHandler` 셋 |
| 현재 `/internal/v1` 경로 수 | **3** | 분석 콜백 · 워크스페이스 노트 · 노트 컨텍스트. pyannote webhook 은 `/v1/webhooks/pyannote` 라 여기 안 든다 |
| internal 인증 | 경로 단위로 이미 강제 | `InternalTokenAuthenticationFilter` |
| 문서화 자동 처리 | `/internal/` 접두사면 `internalToken` security 와 공통 401 을 붙인다 | `OpenApi3Normalizer` |
| 최장 단일 발화 | 2,045자 · 131초 | server `longestUtteranceMs` 로그. **표본 1건이라 하한으로만 유효하다** |
| 최근 30일 전사 세션 | 84건 | Grafana Loki |

### 짐작

- 폴링 간격과 배치 임계 — 실시간 lane 이 아직 돌지 않아 왕복 시간을 모른다
- 최근 종료 창 30분 — 감으로 정했다. 아래 불변식 ⑤ 때문에 정합성에 안 걸린다

## 이렇게 만든다

보조 문서 둘로 나눠 그렸다.

| 문서 | 무엇 |
|---|---|
| [`docs/domain-erd.md`](docs/domain-erd.md) | 변경 범위 ERD, 각 표가 이 계약에서 하는 일, 인덱스가 안 느는 이유, `V30` 마이그레이션 판단 |
| [`docs/openapi.yaml`](docs/openapi.yaml) | 두 엔드포인트의 검토용 REST 계약 제안 |

### 전달은 pull 이다

heymoa-server 는 알림을 보내지 않는다. heymoa-ai 가 폴링해서 당겨간다. 근거는 여섯이고,
**넷째가 혼자서 결론을 낸다.**

1. 정합성이 이미 pull 에 있다 — 원본이 `transcript_segments` 이고 소비자는 워터마크만 든다
2. 조회가 이미 최적이다 — `uk_transcript_segments_note_sequence` 를 그대로 타는 범위 스캔이라 인덱스 추가가 없다
3. 규모 — 최근 30일 전사 세션 84건. discovery 는 회의 수와 무관하게 요청 하나다
4. **되돌리기가 비대칭이다** — push 는 나중에 얹어도 이 계약을 안 바꾸는 add-only 이고, 지금 만들어 두고 안 쓰면 버리는 코드다. 실측 없이 최적화를 먼저 만드는 순서가 거꾸로였다
5. HA 에 유리하다 — pull 은 무상태라 server 가 N 대여도 아무 인스턴스나 응답한다
6. **상태 동기화 버그 한 부류가 사라진다** — 소비자의 마감 가드가 pull 뒤로 가면 미처리량을 당겨온 것에서 계산하므로 "알림 유실로 메모리 상태와 실제가 어긋난다" 는 개념 자체가 없어진다

배치 조율은 heymoa-ai 가 소유한다. 버퍼, 배치 마감 판정, 워터마크, 워치독, 회의별 직렬화가
전부 그쪽이다. 그 판단의 지배 변수인 AI 호출 왕복 시간을 그쪽만 관측하고, 조율을 server 의
전사 리스너에 두면 전사 세션 락을 쥔 채 HTTP 를 불러 그 회의의 오디오 경로가 멈춘다.

### 두 표면의 역할이 다르다

```
GET /internal/v1/transcript-updates                       # 파라미터 없음
    → 어느 노트에 일이 있나. **힌트**다

GET /internal/v1/notes/{noteId}/transcript-segments?after={sequence}&limit={n}
    → 그 노트의 확정 전사와 경계. **정본**이다
```

- 둘 다 `AppResponse` 공통 봉투를 쓰고, 목록은 배열이 아니라 객체로 감싼다
  (`InternalWorkspaceNotesResponse` 선례)
- `order by sequence asc` 다. **화면용 조회를 재사용하지 않는다** — 그쪽은
  `started_at_ms, sequence` 정렬이라 기준이 다르다
- `limit` 은 **건수 안전 가드**다. 기본 100 · 최대 500. 한 segment 가 2,045자일 수 있어
  건수가 문자 수를 못 묶는다. 실질 절단은 소비자가 문자 수로 하고 모자라면 더 당긴다.
  `maxChars` 를 계약에 만들지 않는다
- **커서를 입력으로 받지 않는다.** `?since={watermark}` 같은 형태를 두면 소비자 인스턴스마다
  응답이 달라져 무상태와 캐시가 깨지고, server 가 남의 상태를 알게 된다. diff 는 소비자가
  자기 워터마크로 로컬에서 한다
- `meeting_ended_at` 은 **응답에 안 싣는다.** 창 판정은 server 내부 구현이고 소비자는 시각이
  아니라 순서만 쓴다. 안 쓸 필드를 계약에 두면 다음 사람이 쓴다
- 목록 필드명은 `notes` 다. 항목의 키가 `noteId` 이고 시스템에 `meetingId` 라는 식별자가
  없다 — note 가 `meetingStatus` 를 **가질** 뿐이라, `meetings` 로 부르면 "note 하나에
  meeting 이 여럿인가" 라는 없는 질문이 생긴다
- `speakerLabel` 은 실시간에 항상 `null` 이지만 **응답에서 빼지 않는다.** 빼면 회의 후 경로가
  같은 엔드포인트를 못 쓴다
- 토큰이 없거나 틀리면 401 이고 본문은 같은 봉투에 `error.code = "UNAUTHORIZED"` 다.
  **소비자는 이것을 재시도 불가로 다뤄야 한다** — 배포 문제라 재시도로 낫지 않고, 초 단위
  폴링에서 재시도하면 조용히 계속 실패하면서 아무도 모르게 된다

### 이 표면은 분류 입력 표면이 아니다

[APP-453](https://linear.app/minswon/issue/APP-453) 이 여는
`GET /internal/v1/notes/{noteId}/context-classification/snapshot` 은 **다른 표면**이다. 그쪽은
heymoa-ai 가 이미 정한 batch 범위를 받아 후보 material 과 함께 하나의 일관된 분석 입력으로
고정한다.

세 표면은 서로를 대체하지 않는다. snapshot 은 `noteId` 를 요구해서 discovery 를 대신할 수
없고, `toSequence` 를 요구해서 이 문서의 segments 조회를 대신할 수 없다. **이 spec 에
snapshot 의 계약을 적지 않는다.**

### 진행 중 판별 — server 내부 판정

계약 표면에 올라오지 않는다. discovery 가 무엇을 "진행 중" 으로 볼지는 server 가 정한다.

```sql
n.meeting_status = 'IN_PROGRESS'
AND EXISTS (SELECT 1 FROM transcription_sessions s
            WHERE s.note_id = n.id
              AND (s.status = 'ACTIVE'
                   OR (s.status = 'READY' AND s.ready_expires_at > now())))
```

**`meeting_status` 만 보면 안 된다.** 세션을 만들고 WebSocket 을 안 붙인 채 `ready-timeout`
1분이 지나면 그 노트는 `IN_PROGRESS` 로 무기한 남는다 — `pauseMeeting()` 은 다음 요청이 와야
실행되고 워치독은 `ACTIVE` 만 본다. 전사는 한 줄도 안 오는데 목록에는 계속 뜬다. 단독 필터의
가장 큰 오탐 원인이다.

**`PAUSED` 를 넣지 않는다.** `pauseMeeting()` 을 부르는 여섯 곳이 전부 세션을 `interrupt` 나
`complete` 로 터미널로 만든 직후라, `PAUSED` 는 "지금 안 쌓인다" 가 확정된 상태다. 새
세그먼트는 `ACTIVE` 세션에서만 나온다. 재개하면 `startMeetingBy` 가 `IN_PROGRESS` 로
되돌리므로 `PAUSED` 는 끝난 회의가 아니라 **쉬는 중**이다.

**조각이 끊긴 `ACTIVE` 세션은 걸러내지 않는다.** 재개 가능성이 있는 쪽으로 본다.

`Note.isMeetingActive()` 를 재사용하지 않는다. 그것은 공유 챗봇 게이트의 단일 출처이고 여기에
세션 조건을 끼우면 그 의미가 바뀐다.

### 질의 — 이 레포의 첫 Querydsl 집계

노트별 `max(sequence)` 를 한 번에 구하려면 `groupBy` 와 `max()` 가 필요한데, 이 레포에는
Querydsl SQL 집계 선례가 없다. 기존 집계는 전부 JPQL `@Query` 이고 단일 키다. 여러 키를 한
번에 다루는 기존 해법은 `in(ids)` 로 원시 행을 긁어 Kotlin 에서 접는 것이다.

여기서는 새 패턴을 쓴다. 노트당 발화가 수천 행이라 원시 행을 다 긁으면 전송량이 그만큼
커진다. `@QueryProjection` Q DTO 와 `groupBy(noteId)`, `sequence.max()` 로 가고 빈 리스트
가드를 앞에 둔다. `Projections.constructor` 는 쓰지 않는다.

**발화 0건 노트는 group by 결과에 행이 아예 안 나온다.** 호출부에서 `?: 0L` 로 접어 아래
불변식 ④ 를 맞춘다. 기존 `maxSequence(noteId)` 가 `coalesce(..., 0)` 으로 0 을 돌려주는 것과
동작이 다르므로 이 차이를 명시한다.

## 선언하는 의미

이 작업에서 **가장 값이 나간 부분**이다. 검토에서 걸린 여섯 중 다섯이 "지금 우연히 그런 것"
과 "그러기로 약속한 것" 이 구분 안 된 자리였다.

**① pull 이 정본, discovery 는 힌트다.**
discovery 가 `maxSequence = 100` 을 말한 뒤 도착한 발화가 있으면 pull 이 101 이상을 함께
준다. 그때 정본은 pull 응답이다. discovery 의 역할은 "어느 노트에 일이 있나" 하나로 고정한다.

**② `finalizedAt` 은 확정 시각이다.**
컬럼은 `AuditableEntity` 의 `created_at` 을 그대로 쓰지만 응답 필드명과 의미는 "발화가
확정되어 저장된 시각" 이다. 지금은 둘이 같지만 그 일치는 계약이 아니라 우연이고, 배치 삽입이나
백필, 재처리가 생기면 부기 컬럼은 정직하게 삽입 시각을 계속 말하는 반면 소비자의 배치
타이밍만 조용히 거짓말한다. **삽입 시각과 갈리는 변경을 하려면 이 필드를 함께 고쳐야 한다.**

**③ `boundarySequence` 는 확정 후 불변이다.**
회의는 종료 후 재개되지 않으며 그 회의의 `sequence` 는 더 늘지 않는다. 강제하는 자리가 셋이고
전부 코드로 확인했다.

| 무엇 | 어디 |
|---|---|
| 종료된 회의에 새 전사 세션 생성 거부 | `StartTranscriptionSessionService` |
| 라이프사이클 활성화 차단 | `TranscriptionSessionLifecycleHandler.activate` |
| ACTIVE 세션이 있으면 회의 종료를 409 로 거부 | `OpenTranscriptionSessionCleanupHandler` |

셋째가 핵심이다. **회의 종료는 ACTIVE 세션이 없을 때만 성공**하므로 종료 시점에 그 노트에는
살아 있는 스트림이 아예 없고, 종료 뒤에는 새 세션 생성도 기존 READY 활성화도 막힌다. 따라서
`S` 는 늘어날 수 없고 새로 추적할 상태가 없다.

"회의 재개" 를 넣으려는 사람은 이 셋을 고치게 되고 그때 이 줄을 밟는다. 소비자는 이 값을 자기
저장소에 복사해 워치독 조건으로 쓴다 — 불변이어야 그 복사가 캐시이고, 아니면 이중 정본이다.

**④ `null` 과 "끝남" 은 같이 오지 않는다.**
`meetingEnded == true` 이면 `boundarySequence` 는 항상 non-null 이다. `null` 은 오직 "아직 안
끝났다" 만 뜻한다. 확정 발화가 하나도 없는 회의는 `0` 이고 `maxSequence` 도 같은 규약을
따른다. `sequence` 가 1 부터라서(`ck_transcript_segments_sequence`) `0` 이 "아직 아무것도
없음" 의 안전한 sentinel 이다.

**⑤ 최근 종료 창은 지연 최적화다.**
정합성은 소비자가 자기 미완 노트를 note 단위로 조회해 회수하는 것으로 보장한다. 창 길이는
정상 운영의 정합성에 영향을 주지 않으며, 창보다 긴 정지에서만 회수 범위를 정한다. 그래서 창
값 30분은 감으로 정해도 되는 값이다.

이 구조는 `meetingEnded` 와 `boundarySequence` 를 **두 엔드포인트 모두에** 싣는 것이
떠받친다. discovery 에만 두면 창 길이가 정합성 경로로 들어온다.

**⑥ 장기 정지 중 discovery에 한 번도 잡히지 않은 회의는 현재 회수하지 못한다.**
소비자가 창 길이 이상 정지하면 그 사이 시작하고 끝난 회의는 실시간 후보 없이 남는다. 실시간
진행 상태 행도 생기지 않아 소비자의 미완 노트 목록으로 찾을 수 없다. 현재 APP-458은 후보를
다시 만들지 않으므로 의도된 복구라고 볼 수 없다. 별도 종료 회수 목록이나 후처리 producer가
생길 때까지 알려진 누락 위험으로 남긴다.

## 무엇을 포기했나

| 대안 | 왜 안 골랐나 |
|---|---|
| server 가 알림을 push 한다 | push 가 사는 것은 폴링 간격만큼의 지연뿐이다. 나중에 얹어도 이 계약을 안 바꾸는 가산 변경이라, 실측 전에 만들면 버리는 코드가 된다 |
| server 가 배치를 만들어 넘긴다 | 묶는 기준이 모델 예산과 왕복 시간이라 server 가 관측하지 않는다. 그리고 전사 리스너가 세션 락을 쥔 채 돌아 오디오 경로와 다툰다 |
| `?since={watermark}` 커서를 입력으로 받는다 | 소비자 인스턴스마다 응답이 달라져 무상태와 캐시가 깨지고 server 가 남의 상태를 알게 된다 |
| discovery 를 페이지네이션으로 넓힌다 | 여러 페이지를 도는 동안 상태가 바뀌어 무상태 폴링의 자기 교정이 깨진다. 확장이 필요해지면 append-only 이벤트 로그가 맞는 방향이다 |
| `maxChars` 를 계약에 둔다 | 절단 기준이 모델 예산이라 소비자 값이다. server 가 들면 모델이 바뀔 때마다 server 를 고친다 |
| `meeting_ended_at` 을 응답에 싣는다 | 창 판정은 server 내부 구현이고 소비자는 순서만 쓴다. 안 쓸 필드를 계약에 두면 다음 사람이 쓴다 |
| `speakerLabel` 을 응답에서 뺀다 | 실시간에는 늘 `null` 이지만, 빼면 회의 후 재분류가 같은 엔드포인트를 못 쓴다 |
| 화면용 전사 조회를 재사용한다 | 그쪽은 `started_at_ms, sequence` 정렬이다. 재연결 drain 때문에 `sequence` 와 어긋날 수 있어 순서 기준이 다르다 |
| `meeting_status` 만으로 진행 중을 판별한다 | 만료된 READY 세션을 둔 노트가 `IN_PROGRESS` 로 무기한 남아 전사가 한 줄도 없는데 목록에 계속 뜬다 |
| `PAUSED` 를 진행 중에 넣는다 | `pauseMeeting()` 호출부 여섯이 전부 세션을 터미널로 만든 직후라, `PAUSED` 는 "지금 안 쌓인다" 가 확정된 상태다 |
| `Note.isMeetingActive()` 를 재사용한다 | 공유 챗봇 게이트의 단일 출처다. 세션 조건을 끼우면 그 의미가 바뀐다 |
| `meeting_ended_at` 을 백필한다 | 세션의 마지막 `ended_at` 으로 추정하면 휴리스틱이라 백필한 값과 원래 값을 구분할 수 없게 된다 |
| 원시 행을 긁어 Kotlin 에서 접는 기존 패턴을 쓴다 | 노트당 발화가 수천 행이라 전송량이 그만큼 커진다. 이 자리에서만 Querydsl 집계를 연다 |

## 범위 밖

- **분류 입력 표면** — [APP-453](https://linear.app/minswon/issue/APP-453) 의 snapshot. 이 spec 은 원본 조회까지만 맡는다
- **후보 분류와 수정 판정** — [APP-452](https://linear.app/minswon/issue/APP-452)
- **버퍼 · 배치 마감 판정 · 워터마크 · 워치독 · 회의별 직렬화** — heymoa-ai 소유
- **알림 push 발행** — 위 근거 넷째와 다섯째
- **발화 길이 상한** — `{"type":"finalize"}` 를 보내는 곳은 세션 종료 drain 한 곳뿐이다.
  [APP-465](https://linear.app/minswon/issue/APP-465) 는 Canceled 라 2,045자 단일 발화가 지금도 재현된다
- **`meeting_ended_at` 인덱스** — 창 질의가 이 컬럼으로 훑게 되면 그때 "누가 이 순서로
  훑는다" 는 주석과 함께 붙인다

## 어떻게 실패하나

| 실패 | 감지 | 되돌리는 비용 |
|---|---|---|
| 만료 READY 노트가 discovery 에 계속 뜬다 | 진행 중 판별에 세션 조건을 넣어 구조적으로 막는다. Service IT 가 이 케이스를 본다 | 조회 조건만 고치면 된다 |
| 소비자가 종료 경계를 영영 못 받는다 | 두 엔드포인트 모두에 `meetingEnded` 와 `boundarySequence` 를 실어, 창에서 사라진 회의도 note 단위 조회로 회수된다 | 회수 경로가 이미 있어 유실이 아니라 지연이다 |
| 401 을 재시도로 소모한다 | **초 단위 폴링에서 가장 나쁜 실패다.** 프로세스는 살아 있고 로그도 조용한데 결과만 안 나온다. 계약에 재시도 불가로 명시한다 | 설정 문제라 즉시 복구된다 |
| 긴 단일 발화 동안 워터마크가 멈춘다 | 그 회의의 미처리 구간이 커진다. 유실이 아니라 지연이고 화면의 partial 은 계속 갱신되므로 사용자에게는 안 보인다 | 상한을 넣으려면 `finalize` 전송이 필요하다. 이번 범위 밖이다 |
| 창보다 긴 정지 중 시작하고 끝난 회의를 못 본다 | 진행 상태 행이 없어 현재 자동 감지하지 못한다 | 미완 회수 목록이나 종료 분석 후보 producer가 필요하다. 현재는 미해결 위험이다 |
| Querydsl 집계가 발화 0건 노트를 누락한다 | 호출부의 `?: 0L` 이 접는다. Service IT 가 0 을 단언한다 | 조회 조립만 고친다 |
| `finalizedAt` 이 조용히 삽입 시각으로 갈린다 | 감지 수단이 없다. 그래서 불변식 ② 로 선언하고, 배치 삽입이나 백필을 넣는 사람이 이 필드를 함께 보게 한다 | 갈린 뒤에는 소비자의 배치 타이밍이 이미 틀려 있다 |
| `V30` 컬럼 추가가 기존 행을 깬다 | nullable 이고 백필이 없어 기존 행을 건드리지 않는다 | `ALTER TABLE notes DROP COLUMN meeting_ended_at;` 하나다 |

CI 가 멈춰 있어 로컬 `./gradlew spotlessCheck build` 가 유일한 감지기다. `deploy/` 아래와
`application-prod.yml`, `logback-spring.xml` 은 어떤 도구도 검사하지 않는다.

## 열린 질문

- [ ] 폴링 간격과 배치 임계는 소비자 값이고 실측이 없다. 시작값은 폴링 1초이며, 숫자가 나온 뒤
      push 필요성을 다시 본다
- [ ] 과거 `FlacEncoderIT` 실패가 현재 활성 PR head에서도 재현되는지는 이번 조사에서 빌드를
      실행하지 않아 미확인이다. PRO-33과 무관한 환경 실패인지 별도로 확인한다.

## 다 됐다고 판단하는 기준

- [ ] 회의가 끝난 시점에 그 노트의 모든 확정 전사가 정확히 한 번 소비자 입력에 실린다. 실린
      `sequence` 집합이 `1..S` 의 빠짐없는 연속 구간이고, 같은 `sequence` 가 둘 이상의 입력에
      나타나지 않으며, 재전송과 재시작에도 그 집합이 변하지 않는다. **입력의 개수는 단언하지
      않는다** — `count == S` 이고 `distinct == count` 이며 `min == 1` 이고 `max == S` 이면 참이다
- [ ] 중간 전사는 저장되지 않으므로 조회에도 안 나온다
- [ ] 조회 결과 하나에서 원본 회의와 전사 조각, 회의 내 순서를 찾을 수 있다
- [ ] 세션을 만들고 WebSocket 을 안 붙인 채 `ready-timeout` 이 지난 노트는 discovery 에 안 뜬다
- [ ] `PAUSED` 노트와 다른 노트의 전사가 결과에 섞이지 않는다
- [ ] 확정 발화가 하나도 없는 노트의 `maxSequence` 가 `0` 이다
- [ ] `meetingEnded` 가 참이면 `boundarySequence` 가 항상 non-null 이다
- [ ] discovery 에서 사라진 회의도 note 단위 조회로 `boundarySequence` 를 회수할 수 있다
- [ ] 회의 종료 뒤에는 `maxSequence` 가 더 이상 늘지 않는다
- [ ] heymoa-ai 를 중단한 상태에서도 전사가 저장되고 화면에 표시되며 회의가 정상 종료된다
- [ ] `./gradlew clean openapi3` 의 결과에서 `/internal/v1` 경로가 **3 개에서 5 개**가 되고, 두
      경로 모두 `internalToken` security 와 공통 401 을 갖는다
