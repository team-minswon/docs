# APP-993 — realtime 소속 판정과 커널 목록

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-993/realtime-소속-판정과-커널-목록)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

전사 패키지의 스트림 런타임과 REST 서비스가 한 패키지에 섞여 있고 일부 런타임 클래스는 api 쪽(화자 분리 조립, 열린 세션 정리)에서도 쓰인다. 소속을 정하지 않고 옮기면 api→realtime 의존이 생기거나 realtime 소속이 공용 계층으로 들어간다. realtime 이 실제로 쓰는 공용 코드(커널)는 realtime 진입점(WebSocket 컨트롤러·인터셉터, 스케줄러, 음성 인식·ECS 클라이언트)의 import 폐포에서 realtime 소속을 뺀 것이라서, 소속 판정과 함께 목록으로 고정하면 <issue id="b10d0e88-f084-498c-bd5a-a4947dcaaeb4" href="https://linear.app/minswon/issue/APP-973/공용-계층-이동-0-realtime-이-쓰는-커널노트-전사-워크스페이스-멤버십-공통-타입">APP-973</issue> 이 그 목록만 공용 계층으로 먼저 옮기고 realtime 이동(<issue id="a18b9d02-2e70-4897-85d3-d5b46e497606" href="https://linear.app/minswon/issue/APP-995/노트-토픽의-realtime-모듈-이전">APP-995</issue>·<issue id="2f76b342-8acb-4804-ab2e-bc0c33fce984" href="https://linear.app/minswon/issue/APP-1001/전사-stomp스케줄러soniox-클라이언트의-realtime-모듈-이전">APP-1001</issue>)이 도메인 전체의 이동(<issue id="077f66c4-1f78-43c0-822d-2e2fafc2da0c" href="https://linear.app/minswon/issue/APP-951/공용-계층-이동-1-workspace-user-outbox-notification-auth-integration">APP-951</issue>\~<issue id="e047f677-7e03-4f14-8d78-a7b45906750b" href="https://linear.app/minswon/issue/APP-963/공용-계층-이동-3-analysis-project-agentchat-agentcontext-agentdelegation">APP-963</issue>)을 기다리지 않는다. 모듈 이동 단계라 패키지 이름은 바꾸지 않는다(로거 이름 보호). 소속은 파일 위치(모듈)로만 갈린다.

## 하는 것

- [ ] realtime 진입점(전사 STOMP 컨트롤러·설정, 노트 토픽 인터셉터·리스너·릴레이, 리스·드레인 스케줄러와 음성 저장소 워밍업, 음성 인식·ECS 클라이언트)에서 출발해 import 폐포 전체(같은 패키지의 이름 참조 포함)를 realtime 소속 후보로 잡는다. 후보가 아닌 파일(REST 서비스·컨트롤러·그 밖의 스케줄러 등)이 후보를 import 하거나 이름으로 참조하면 그 후보는 공용으로 내리고, 내린 파일이 쓰는 후보도 따라 내린다. 더 내릴 것이 없을 때까지 되풀이한다. 남은 후보가 realtime 소속이다. realtime 에서만 쓰는 스트림 내부 클래스(영속 쓰기 핸들러·누적기·시계 같은 것)도 여기 든다. 소속 판정 근거(`docs/architecture.md` 의 소속 표와 파일별 참조자)는 이슈 계획 폴더에 남긴다
- [ ] realtime 소속 파일의 import 폐포에서 realtime 소속을 뺀 공용 파일(커널)을 규칙 테스트가 계산해 출력하게 한다. <issue id="b10d0e88-f084-498c-bd5a-a4947dcaaeb4" href="https://linear.app/minswon/issue/APP-973/공용-계층-이동-0-realtime-이-쓰는-커널노트-전사-워크스페이스-멤버십-공통-타입">APP-973</issue> 이 옮기는 대상이다. 같은 패키지의 참조는 import 줄에 나타나지 않으므로 폐포는 이름 참조까지 읽어 구한다. 1단계 이슈가 타입을 공용 위치로 옮기면 그 타입도 커널이 되므로 <issue id="b10d0e88-f084-498c-bd5a-a4947dcaaeb4" href="https://linear.app/minswon/issue/APP-973/공용-계층-이동-0-realtime-이-쓰는-커널노트-전사-워크스페이스-멤버십-공통-타입">APP-973</issue> 이 착수할 때 폐포를 다시 구해 맞춘다
- [ ] 판정을 내려도 풀리지 않는 곳(한 파일에 소속이 다른 선언이 섞인 경우)은 파일을 가르거나 값(타입·상수)을 옮겨 끊는다. 패키지 이름은 바꾸지 않는다
- [ ] 소속이 갈리는 클래스 사이에 걸친 `internal` 선언을 공개로 연다. 대상은 `TranscriptionWaits.kt` 의 `millisSince`·`drainBudget`·`drainSpreadMs` 셋이다(realtime 소속 클래스와 공용 소속 `OpenTranscriptionSessionCleanupHandler` 가 함께 쓴다). 이동 전 테스트만 쓰는 `internal` 은 <issue id="4d53b952-449d-4696-b450-92ad38279a96" href="https://linear.app/minswon/issue/APP-1000/빈-모듈-선언-의존-방향-설정-querydslksp-수직-절편">APP-1000</issue> 의 방침을 따르고, 공개로 연 선언은 <issue id="4d53b952-449d-4696-b450-92ad38279a96" href="https://linear.app/minswon/issue/APP-1000/빈-모듈-선언-의존-방향-설정-querydslksp-수직-절편">APP-1000</issue> 가 정한 되돌릴 목록에 적는다
- [ ] realtime 소속 판정 목록과 그것을 읽는 규칙 테스트를 둔다. 기계가 읽는 목록은 테스트 리소스에 두고(이슈 계획 폴더에 두지 않는다) realtime 소속 파일의 단순 이름만 담는다. 커널은 위 규칙 테스트가 realtime 소속 파일의 import 폐포로 계산한다(전수 목록을 손으로 유지하면 <issue id="ba779cfd-10b1-4e08-a701-bc60ae950e6d" href="https://linear.app/minswon/issue/APP-981/공용-타입의-소속-정리-예외-열거형-값-객체-설정-타입">APP-981</issue>·<issue id="2a9eeacc-ece4-4f01-a22d-28716661f282" href="https://linear.app/minswon/issue/APP-984/이벤트-타입의-공용-위치-이동">APP-984</issue>·<issue id="5e63624d-1223-45ff-98b6-f64e453499d8" href="https://linear.app/minswon/issue/APP-988/common-해체-1-순수-타입-이동">APP-988</issue>·<issue id="6e53ff26-4c0c-42ee-b1ea-1551f58c836f" href="https://linear.app/minswon/issue/APP-966/드레인-신호-타입의-공용-위치-api-sse-realtime-노트-구독이-공유하는-신호">APP-966</issue>·<issue id="ae6da9a2-d803-4e18-8346-754e5f0a4550" href="https://linear.app/minswon/issue/APP-970/노트-토픽-메시지의-api-응답-dto-의존-제거-신구-버전-메시지-호환-유지">APP-970</issue>·<issue id="70ad4c94-aa39-4ca2-a9f7-d49d429ba07e" href="https://linear.app/minswon/issue/APP-974/application-의-설정-타입-직접-의존-끊기-properties-실행기-이름-상수">APP-974</issue>·<issue id="8e93db0f-83dd-40e8-b322-5327c3c55d02" href="https://linear.app/minswon/issue/APP-986/common-해체-2-api-공용-설정의-소속-정리">APP-986</issue>·<issue id="ce7b4f58-cc3b-4764-ae94-c7cf8b4ef426" href="https://linear.app/minswon/issue/APP-972/application-의-지표수명주기-로그-보조-직접-의존-끊기">APP-972</issue> 이 병합될 때마다 어긋난다). 목록의 키는 파일의 단순 이름이라 패키지 이동이 있어도 같은 목록이 나온다. 규칙: 목록에 없는 파일이 목록의 파일을 import 하거나 이름으로 참조하지 않는다. realtime 소속 파일과 커널 파일의 import 가 분석·프로젝트·제안·화자 분리·인증·연동·에이전트 패키지나 api 소속 파일(REST 컨트롤러·응답 DTO)을 가리키는 것을 막는다. 현재 있는 위반은 <issue id="5bd3b775-41d3-4852-969e-a7e8efe9a79c" href="https://linear.app/minswon/issue/APP-964/경계-규칙-테스트-도메인-후방-import-순환-임시-규칙">APP-964</issue> 의 허용 목록 방식으로 파일·import 단위로 담고 항목마다 끊는 이슈(<issue id="ba779cfd-10b1-4e08-a701-bc60ae950e6d" href="https://linear.app/minswon/issue/APP-981/공용-타입의-소속-정리-예외-열거형-값-객체-설정-타입">APP-981</issue>·<issue id="2a9eeacc-ece4-4f01-a22d-28716661f282" href="https://linear.app/minswon/issue/APP-984/이벤트-타입의-공용-위치-이동">APP-984</issue>·<issue id="b1a2afe7-639d-44ce-a8fa-335fe41042a4" href="https://linear.app/minswon/issue/APP-994/노트-접근-확인의-프로젝트-의존-끊기-프로젝트-조회-포트">APP-994</issue>·<issue id="d4dc7a19-8fd7-44ae-9c5a-e10052c6aa9e" href="https://linear.app/minswon/issue/APP-943/노트전사의-후방-의존-해소-삭제-기여자-오디오-저장소-트래픽-분류">APP-943</issue>·<issue id="ae6da9a2-d803-4e18-8346-754e5f0a4550" href="https://linear.app/minswon/issue/APP-970/노트-토픽-메시지의-api-응답-dto-의존-제거-신구-버전-메시지-호환-유지">APP-970</issue>)를 적는다. 이 목록과 규칙 테스트는 <issue id="2f76b342-8acb-4804-ab2e-bc0c33fce984" href="https://linear.app/minswon/issue/APP-1001/전사-stomp스케줄러soniox-클라이언트의-realtime-모듈-이전">APP-1001</issue> 이 realtime 소속 파일을 모듈로 옮길 때 철거한다
- [ ] 이 초안이 바꾸는 규칙 문서를 같은 PR 에서 고친다

## 안 하는 것

* 모듈 이동
* 패키지 이름 변경
* 로거를 선언한 클래스의 패키지 이동
* 허용 목록 항목의 해소(<issue id="ba779cfd-10b1-4e08-a701-bc60ae950e6d" href="https://linear.app/minswon/issue/APP-981/공용-타입의-소속-정리-예외-열거형-값-객체-설정-타입">APP-981</issue>·<issue id="2a9eeacc-ece4-4f01-a22d-28716661f282" href="https://linear.app/minswon/issue/APP-984/이벤트-타입의-공용-위치-이동">APP-984</issue>·<issue id="b1a2afe7-639d-44ce-a8fa-335fe41042a4" href="https://linear.app/minswon/issue/APP-994/노트-접근-확인의-프로젝트-의존-끊기-프로젝트-조회-포트">APP-994</issue>·<issue id="d4dc7a19-8fd7-44ae-9c5a-e10052c6aa9e" href="https://linear.app/minswon/issue/APP-943/노트전사의-후방-의존-해소-삭제-기여자-오디오-저장소-트래픽-분류">APP-943</issue>·<issue id="ae6da9a2-d803-4e18-8346-754e5f0a4550" href="https://linear.app/minswon/issue/APP-970/노트-토픽-메시지의-api-응답-dto-의존-제거-신구-버전-메시지-호환-유지">APP-970</issue> 이 맡는다)

## 완료 기준

- [ ] 판정 목록의 모든 항목이 실제 파일이고, 목록에 없는 파일이 목록의 파일을 import 하거나 이름으로 참조하면 규칙 테스트가 파일 이름과 규칙 이름을 출력하며 실패한다(클래스 이름 대조 기록이 이슈 계획 폴더에 있다)
- [ ] realtime 소속 판정 근거가 이슈 계획 폴더에 있고, realtime 에서만 쓰는 스트림 내부 클래스가 realtime 소속으로 표시돼 있다(공용으로 내려간 것은 api 쪽 참조자가 있는 파일뿐이다). 커널 목록을 규칙 테스트가 출력한다
- [ ] realtime 소속 파일과 커널 파일의 import 가 금지 패키지(분석·프로젝트·제안·화자 분리·인증·연동·에이전트)와 api 소속 파일을 가리키는 현재 항목이 모두 허용 목록에 있고 항목마다 끊는 이슈가 적혀 있다. 새 항목을 일부러 더하면 규칙 테스트가 파일 이름과 규칙 이름을 출력하며 실패한다
- [ ] `internal` 선언 목록과 사용 파일을 판정 목록과 대조해, 선언과 사용 파일의 소속이 다른 곳이 없음(또는 공개로 열었고 되돌릴 목록에 적었음)을 기록한다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

---

* 선행: <issue id="5bd3b775-41d3-4852-969e-a7e8efe9a79c" href="https://linear.app/minswon/issue/APP-964/경계-규칙-테스트-도메인-후방-import-순환-임시-규칙">APP-964</issue>
* 후속: <issue id="8e93db0f-83dd-40e8-b322-5327c3c55d02" href="https://linear.app/minswon/issue/APP-986/common-해체-2-api-공용-설정의-소속-정리">APP-986</issue>, <issue id="0d272b51-c88c-4a3c-81d8-3cf5f66b2559" href="https://linear.app/minswon/issue/APP-958/공용-계층-이동-2-note-proposal-diarization-transcriptionrealtime-소속-제외">APP-958</issue>, <issue id="a56f7bb8-cea2-4762-bc5f-be719ee6a157" href="https://linear.app/minswon/issue/APP-990/외부-어댑터의-모듈-이전">APP-990</issue>, <issue id="a18b9d02-2e70-4897-85d3-d5b46e497606" href="https://linear.app/minswon/issue/APP-995/노트-토픽의-realtime-모듈-이전">APP-995</issue>, <issue id="b10d0e88-f084-498c-bd5a-a4947dcaaeb4" href="https://linear.app/minswon/issue/APP-973/공용-계층-이동-0-realtime-이-쓰는-커널노트-전사-워크스페이스-멤버십-공통-타입">APP-973</issue>
* PRD: docs `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`

Source: PRO-57-I29 · docs `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/docs/issues/PRO-57-I29-realtime-ownership-split.md` @ `cf3a2a9`
```

### Linear 댓글 원문

#### 댓글 829c6f11-bde4-4155-9478-42f0339f51c4

```json
{
  "id": "829c6f11-bde4-4155-9478-42f0339f51c4",
  "attachments": [],
  "createdAt": "2026-10-07T13:59:38.452Z",
  "updatedAt": "2026-10-07T13:59:38.389Z",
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
커밋: 프로젝트 브랜치 `bb032f73`

**된 것**
- `RealtimeOwnershipRuleTest`(Spring 컨텍스트 없이 소스 텍스트만 읽음)를 추가했습니다. 규칙 셋: `realtime 소속 목록`(항목이 모두 실제 파일·단순 이름 중복 없음), `realtime 소속 침범`(목록 밖 파일이 목록의 파일을 import·이름으로 참조하면 실패), `realtime 금지 의존`(소속·커널 파일이 분석·프로젝트·제안·화자 분리·인증·연동·에이전트 패키지나 api 소속 파일을 import 하는데 허용 목록에 없으면 실패, 목록에 있는데 소스에 없는 줄도 실패). 실패 출력에 파일 이름과 규칙 이름이 나옵니다
- 소속 판정: 진입점 참조 폐포 123개에서 후보 밖 파일이 쓰는 후보를 공용으로 내리는 일을 69·5·5개 순으로 되풀이해 **realtime 소속 44개**가 남았습니다(`realtime-owned.txt`, 단순 이름). 진입점은 하나도 내려가지 않았고 realtime 에서만 쓰는 스트림 내부 클래스(`ChunkRouter`·`HandoverSender/Receiver`·`TranscriptionStreamHandler`·`UtteranceWriter/Accumulator`·`StreamClock` 등)는 전부 소속입니다
- 커널 목록 79개는 테스트가 계산해 표준 출력과 `build/boundary/realtime-kernel.txt` 에 남깁니다(손으로 유지하는 목록 없음). 스크래치 파이썬 도구와 Kotlin 테스트가 같은 44·79를 냈습니다
- `TranscriptionWaits` 의 `drainBudget`·`drainSpreadMs`·`millisSince` 를 `internal` → public. `internal` 30개 이름을 전수 대조해 갈리는 곳은 이 셋과 `formatContextTimestamp` 뿐이었고 후자는 I17 이 옮기며 엽니다
- 새 위반을 일부러 더하면(목록 밖 `ZzIntruder.kt` 이름 참조, `SonioxBranch.kt` 에 `AnalysisJobStatus` import) 규칙이 각각 실패함을 확인하고 되돌렸습니다
- `architecture.md` 에 이 테스트 단락 추가, 판정 근거·공용으로 내려간 파일과 참조자 표·`internal` 대조는 `docs/issues/APP-993-realtime-ownership-and-kernel-list/plan.md`
- 프로젝트 브랜치 head(`12a4f3dd`) 위 rebase 후 `./gradlew spotlessCheck build` 전체 통과(3분 43초). 계약 해시·리스너 처리 시점 동일, 테스트 목록 감소 0

**안 된 것**
- 기존 `BoundaryRuleTest` 허용 목록은 건드리지 않았습니다. `realtime-violations.txt` 는 7줄(`NoteTopicEventListener`·`NoteTopicMessage` → 분석·제안 REST 응답 DTO, 끊는 이슈 I17)입니다
- I22(APP-1000)의 「되돌릴 목록」에 `TranscriptionWaits` 세 선언을 적는 일이 남았습니다(그 문서가 이 브랜치에 없음)

**설계와 달라진 것**
- 이름 참조에서 주석(KDoc)은 뺐습니다(컴파일 의존이 아님). 금지 의존은 import 줄만 봅니다
- `common/presentation` 을 api 소속(금지 대상)에 포함했습니다. 이슈 문장보다 넓지만 `architecture.md` 소속 표와 같고 현재 걸리는 줄은 없습니다
- `TranscriptionWatchdogScheduler`·`SettleTimedOutMeetingAudioScheduler` 는 진입점에서 뺐습니다(이슈가 realtime 스케줄러로 적은 것은 리스·드레인·워밍업)
- rebase 때 APP-943 이 `TranscriptionMetrics → ProjectRepository` 를 해소해 허용 목록의 그 줄(8번째)을 지웠습니다(테스트가 낡은 항목을 잡았습니다)

**남은 위험**
- 이름 참조는 최상위 선언 기준이라 멤버나 타입 추론으로만 생기는 의존은 못 봅니다
- 형제 이슈가 새 참조를 더하면 침범 규칙이 빨개질 수 있습니다. 충돌 가능 파일: `architecture.md`, `TranscriptionWaits.kt`
- 인벤토리 차이 `projectReaderImpl` 은 APP-994 가 만든 빈입니다(이 이슈 몫이 아님)
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-993",
  "uuid": "80111786-ade6-40e4-a146-76c0ad187934",
  "title": "realtime 소속 판정과 커널 목록",
  "projectMilestone": {
    "id": "fd0c75e1-b1b8-405d-bc39-cf85ae22c4a7",
    "name": "2단계 · 모듈 컷과 이전"
  },
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-993/realtime-소속-판정과-커널-목록",
  "gitBranchName": "feature/app-993-realtime-소속-판정과-커널-목록",
  "createdAt": "2026-10-07T11:07:03.585Z",
  "updatedAt": "2026-10-07T15:52:24.532Z",
  "archivedAt": null,
  "completedAt": "2026-10-07T13:59:39.914Z",
  "startedAt": "2026-10-07T13:27:45.419Z",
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
      "id": "4a74f994-43f9-4d4f-a541-e0017e79f83b",
      "title": "[APP-993] realtime 소속 판정과 커널 목록",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/373"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-07T11:07:03.585Z",
      "endedAt": "2026-10-07T11:30:46.868Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-07T11:30:46.868Z",
      "endedAt": "2026-10-07T13:27:45.434Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-07T13:27:45.434Z",
      "endedAt": "2026-10-07T13:59:39.936Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-07T13:59:39.936Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-57] 하나의 boot 안에서 ws와 api 경계 분리",
  "projectId": "290c4b47-a059-48b5-8dfa-151068bf8133",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "696183c3-d16d-46db-be01-647f95ad40f6",
  "relations": {
    "blocks": [
      {
        "id": "APP-995",
        "title": "노트 토픽의 realtime 이전"
      },
      {
        "id": "APP-990",
        "title": "외부 어댑터의 infra 모듈 이전"
      },
      {
        "id": "APP-973",
        "title": "core 이동 0 — realtime 이 쓰는 커널"
      },
      {
        "id": "APP-958",
        "title": "core 이동 2 — note · proposal · diarization · transcription"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-964",
        "title": "경계 규칙 테스트 — 후방 import · 순환 · 새 엔티티 금지"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-1001",
        "title": "전사 STOMP·스케줄러·Soniox 의 realtime 이전 (M1)"
      },
      {
        "id": "APP-951",
        "title": "core 이동 1 — workspace · user · outbox · notification · auth · integration"
      },
      {
        "id": "APP-963",
        "title": "core 이동 3 — analysis · project · agent 도메인"
      }
    ],
    "duplicateOf": null
  }
}
```
