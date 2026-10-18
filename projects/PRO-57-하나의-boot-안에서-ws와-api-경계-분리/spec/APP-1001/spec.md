# APP-1001 — 전사 STOMP·스케줄러·Soniox 의 realtime 이전 (M1)

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1001/전사-stomp스케줄러soniox-의-realtime-이전-m1)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

전사 STOMP 컨트롤러, 스트림 계층, 리스·드레인 스케줄러, Soniox 클라이언트가 조립 모듈에 있다.

## 하는 것

- [ ] PRD 가 정한 realtime 소속(WebSocket·전사 런타임·연결을 쥔 스케줄러)을 <issue id="80111786-ade6-40e4-a146-76c0ad187934" href="https://linear.app/minswon/issue/APP-993/realtime-소속-판정과-공용-커널-목록">APP-993</issue> 의 판정 목록대로 realtime 모듈로 옮긴다: 전사 STOMP 설정·컨트롤러, 스트림 런타임 클래스(조립 모듈에 남아 있던 `transcription/application` 의 realtime 소속), 리스·드레인 스케줄러(리스 전용 풀 설정 `TranscriptionLeaseSchedulerConfig` 가 realtime 에서 보이게 한다), Soniox 클라이언트, ECS 메타데이터 클라이언트(`transcription/infra/ecs`. 전사 스트림 계층과 드레인 스케줄러만 쓴다)
- [ ] `internal` 선언을 쓰는 테스트(`ChunkRouterTest`·`HandoverSenderTest`·`HandoverReceiverTest`·`UtteranceWriterTest`·`TranscriptionWaitsTest` 등)에 <issue id="4d53b952-449d-4696-b450-92ad38279a96" href="https://linear.app/minswon/issue/APP-1000/빈-모듈-선언-의존-방향-설정-querydslksp-수직-절편">APP-1000</issue> 의 방침을 적용한다
- [ ] 조립 모듈의 realtime 의존을 컴파일 의존에서 `runtimeOnly` 로 바꾸고, 조립 모듈 test 소스가 쓰는 realtime 클래스(STOMP 시험 클라이언트 등)는 `testImplementation` 으로만 본다. 조립 모듈 main 소스가 realtime 을 import 하지 못하게 하는 것이 api↔realtime 컴파일 차단의 1차 기준이다. api 모듈이 생긴 뒤의 최종 기준은 <issue id="26187e37-3933-42c5-b635-b3de905ac5aa" href="https://linear.app/minswon/issue/APP-1003/api-모듈-이전-2-sse-나머지-컨트롤러-조립-모듈-정리">APP-1003</issue> 이 확인한다
- [ ] <issue id="80111786-ade6-40e4-a146-76c0ad187934" href="https://linear.app/minswon/issue/APP-993/realtime-소속-판정과-공용-커널-목록">APP-993</issue> 의 realtime 소속 목록과 목록 기반 규칙 테스트를 철거한다(이제 realtime 모듈 소스가 목록을 대신하고, 공용 소속 파일이 realtime 을 import 할 수 없다는 것은 컴파일이 막는다). 금지 패키지 규칙(realtime 소스가 분석·프로젝트·제안·화자 분리·인증·연동·에이전트와 api 소속을 import 하지 않는다)은 <issue id="ca60956c-1716-4bf8-b73a-128ce7741a03" href="https://linear.app/minswon/issue/APP-945/모듈-경계-규칙-테스트-같은-모듈-안-허용되지-않는-import">APP-945</issue> 이 만든 모듈 경계 규칙 테스트로 옮겨 남긴다
- [ ] 이 초안이 바꾸는 규칙 문서를 같은 PR 에서 고친다

## 안 하는 것

* realtime 을 별도 프로세스로 띄우는 일
* api 모듈 분리와 최종 차단 기준(<issue id="26187e37-3933-42c5-b635-b3de905ac5aa" href="https://linear.app/minswon/issue/APP-1003/api-모듈-이전-2-sse-나머지-컨트롤러-조립-모듈-정리">APP-1003</issue>)

## 완료 기준

- [ ] 1차 차단: 조립 모듈 main 소스에 realtime 모듈 클래스를 일부러 import 하면 `./gradlew build` 가 컴파일 오류로 실패하고, realtime 소스에 조립 모듈 클래스를 일부러 import 해도 컴파일 오류로 실패한다(양방향. 되돌린 뒤 통과)
- [ ] 조립 모듈(루트 프로젝트)의 `./gradlew dependencies --configuration compileClasspath` 에 realtime 이 없고 `runtimeClasspath` 에는 있다. `bootJar` 안에 realtime 모듈 jar 가 들어 있고 단일 jar 기동과 WebSocket 접속이 통과한다
- [ ] `TranscriptionAcceptanceTest` 와 WebSocket 계약 테스트가 기준선과 같은 통과·실패 목록이다
- [ ] `./gradlew :realtime:dependencies` 에 api 모듈이 없고 realtime 소스에 api 소속 패키지 import 가 없다
- [ ] `./gradlew :realtime:build` 가 공용 계층만으로 통과한다
- [ ] <issue id="80111786-ade6-40e4-a146-76c0ad187934" href="https://linear.app/minswon/issue/APP-993/realtime-소속-판정과-공용-커널-목록">APP-993</issue> 의 realtime 소속 목록과 목록 기반 규칙 테스트가 철거됐고 금지 패키지 규칙이 모듈 경계 규칙 테스트(<issue id="ca60956c-1716-4bf8-b73a-128ce7741a03" href="https://linear.app/minswon/issue/APP-945/모듈-경계-규칙-테스트-같은-모듈-안-허용되지-않는-import">APP-945</issue>)에 있다. 일부러 realtime 소스에 분석 패키지 import 를 넣으면 그 규칙 테스트가 실패한다
- [ ] <issue id="1d0273cd-045c-4414-acc9-eeb6ad774f73" href="https://linear.app/minswon/issue/APP-944/시작-시점-기준선-테스트-결과-계약-산출물-이벤트-처리-시점">APP-944</issue> 의 컨텍스트 인벤토리 비교(`@Scheduled` 작업·이벤트 리스너·빈 이름 목록)가 기준선과 같고, <issue id="ae6da9a2-d803-4e18-8346-754e5f0a4550" href="https://linear.app/minswon/issue/APP-970/노트-토픽-메시지의-api-응답-dto-의존-제거-신구-버전-메시지-호환-유지">APP-970</issue> 의 구현체 전수 시험이 통과하며, realtime 의 `@Transactional`·`@Configuration` 클래스가 프록시로 떠 단일 jar 기동이 통과한다
- [ ] STOMP 핸드셰이크 인증(인증 성공·거절)을 검증하는 전체 컨텍스트 시험이 조립 모듈에 남아 이동 전후 같은 결과를 낸다
- [ ] `./gradlew koverXmlReport` 의 `build/reports/kover/report.xml` 에 realtime 클래스가 들어 있다(모듈로 가며 커버리지 집계에서 조용히 빠지지 않는다)
- [ ] 이전·이후 이미지를 번갈아 기동해 같은 점검(헬스체크, WebSocket 접속, 로그 키)이 통과한 기록이 이슈 계획 폴더에 있다
- [ ] 옮긴 파일의 내용이 바뀌지 않는다(`git diff -M --stat` 에서 이름 변경만 보이고, 내용이 바뀐 줄은 가시성·빌드 설정·규칙 문서뿐이며 이유가 적혀 있다)
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다
- [ ] ACK 불변식(ACK 는 S3 저장 뒤에만 나간다)을 확인하는 기존 인수 테스트가 이동 전과 같은 결과로 통과한다(`docs/qa.md` Q13)

## 위험과 열린 질문

조립 모듈의 realtime 의존을 컴파일에서 `runtimeOnly` 로 바꾸면 조립 모듈 main 소스의 realtime import 가 막히지만, 컴파일이 못 막는 결합이 남는다. STOMP 핸드셰이크 인증은 api 소유 보안 체인(경로를 가리지 않는 마지막 체인)이 만든 `Principal` 에 기대고 realtime 은 인증 코드를 갖지 않으므로, 체인 순서나 매처가 바뀌면 소켓 인증이 풀리거나 막힌다. 드레인 신호는 realtime 이 발행하고 api 의 채팅 SSE 가 소비하므로 realtime 이 컨텍스트에 없으면 선제 종료가 오류 없이 사라진다. 그래서 소켓 인증 시험은 realtime 으로 옮기지 않고 조립 모듈의 전체 컨텍스트 시험으로 남기며(<issue id="3d3d1108-0447-4aa7-a980-ee0c22dbb9a5" href="https://linear.app/minswon/issue/APP-968/테스트-이동-3-realtime-모듈">APP-968</issue> 도 같다) 드레인 신호는 <issue id="6e53ff26-4c0c-42ee-b1ea-1551f58c836f" href="https://linear.app/minswon/issue/APP-966/드레인-신호-타입의-공용-위치-api-sse-realtime-노트-구독이-공유하는-신호">APP-966</issue> 의 통합 시험이 지킨다. realtime 은 포트 구현이 영속·외부 어댑터 쪽에 있어 단독 컨텍스트로 뜨지 않는다. 병행 중인 내부 REST 작업과 같은 파일을 건드릴 수 있어 착수 조건(병행 브랜치와의 충돌 범위 확인)을 닫은 뒤 병합한다. 프로젝트 브랜치를 `origin/dev` 에 다시 맞추고, 병행 브랜치와 겹치는 파일을 다시 세고, 먼저 병합될 순서를 확인하고, 충돌을 푼 뒤 전체 `./gradlew spotlessCheck build` 를 통과시킨다. 병합 판정과 겹침 계산은 <issue id="b10d0e88-f084-498c-bd5a-a4947dcaaeb4" href="https://linear.app/minswon/issue/APP-973/공용-계층-이동-0-realtime-이-쓰는-커널노트-전사-워크스페이스-멤버십-공통-타입">APP-973</issue> 과 같은 squash 를 아는 점검으로 하고, realtime 소속 파일을 건드리는 로컬 보류 브랜치는 이 이슈 전에 병합하거나 폐기를 확정한다. 이전 이미지 교차 기동은 <issue id="3594a0f5-54a4-4fe0-a5e5-c6f0926f107c" href="https://linear.app/minswon/issue/APP-996/모듈-뼈대-루트-프로젝트를-조립-모듈로-고정-docker-빌드의-소스-복사-일반화-롤백-리허설">APP-996</issue> 에서 마련한 lab 또는 로컬 compose 에서 한다. 후속 이슈가 병합된 뒤에는 이 이슈를 단독으로 되돌리지 않고 병합의 역순으로 되돌린다.

---

* 선행: <issue id="a18b9d02-2e70-4897-85d3-d5b46e497606" href="https://linear.app/minswon/issue/APP-995/노트-토픽의-realtime-모듈-이전">APP-995</issue>
* 후속: <issue id="34a8f2ea-6311-462a-94f8-3aa0240d8b07" href="https://linear.app/minswon/issue/APP-955/테스트-지원-코드-분리-문서-응답-빌더-엔티티-저장-준비-컨테이너-초기화-stomp-목-서버">APP-955</issue>, <issue id="3d3d1108-0447-4aa7-a980-ee0c22dbb9a5" href="https://linear.app/minswon/issue/APP-968/테스트-이동-3-realtime-모듈">APP-968</issue>, <issue id="c8ba8596-2332-4cfd-afe9-97206bab7c5d" href="https://linear.app/minswon/issue/APP-998/api-모듈-이전-큐-소비자-스케줄러realtime-소속-제외">APP-998</issue>
* PRD: docs `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`

Source: PRO-57-I31 · docs `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/docs/issues/PRO-57-I31-transcription-runtime-to-realtime.md` @ `cf3a2a9`
```

### Linear 댓글 원문

#### 댓글 61dfd84e-a090-41f0-a614-726adab99d57

```json
{
  "id": "61dfd84e-a090-41f0-a614-726adab99d57",
  "attachments": [],
  "createdAt": "2026-10-07T18:02:30.614Z",
  "updatedAt": "2026-10-07T18:02:30.476Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/396 (프로젝트 브랜치에 squash 병합 `d6a3c9e8`) — **M1: api↔realtime 1차 컴파일 차단 성립**

**된 것**
- realtime 소속 파일 34개를 `git mv` 로 `realtime/src/main/kotlin/<같은 패키지 경로>` 에 옮겼습니다(rename): 전사 STOMP 설정·컨트롤러, 스트림 런타임(`TranscriptionStreamHandler`·`ChunkRouter`·`HandoverSender`·`HandoverReceiver`·`UtteranceWriter` 등), 리스·드레인 스케줄러·`TranscriptionLeaseSchedulerConfig`·`AudioStoreWarmup`, Soniox 클라이언트, `EcsTaskMetadataClient`
- **포트 구조 문제 없음**: realtime 은 AWS SDK 의존(BOM·`ecs`·`elasticloadbalancingv2` — 루트가 이미 선언)만 더해 `core` 만으로 컴파일됩니다. 영속·외부 어댑터를 core 포트로 우회하지 않았습니다
- **조립 모듈의 realtime 의존을 `runtimeOnly(project(":realtime"))` + `testImplementation(project(":realtime"))` 로** 바꿨습니다
- 가시성: 이동 파일 다섯의 `internal` 선언을 열었습니다 — APP-1000 표의 항목에 컴파일러가 강제로 열게 한 연쇄 넷(`TranscriptionAttachment`·`AttachmentContext`·`ChunkRouter`·`HandoverSender`)을 더한 것. plan 에 목록이 있고 테스트가 realtime 으로 옮겨질 때(I35·I37) 되돌립니다
- **규칙 테스트**: `RealtimeOwnershipRuleTest`·`realtime-owned.txt`(48줄)·`realtime-violations.txt`(3줄)를 철거했고(APP-1001 범위), 금지 패키지 규칙은 `ModuleBoundaryRuleTest` 의 `realtime 금지 의존` 으로 옮겼습니다. 「같은-모듈-내」 검사는 이제 파일이 있는 모듈로 판정하고, `CommonOwnershipRuleTest` 의 목록 기반 케이스는 대체할 것이 없어 뺐습니다
- `docs/issues/APP-1001-transcription-runtime-to-realtime-module/` 에 `plan.md`·`compile-block.sh`·`rehearse.sh`. `architecture.md`·`AGENTS.md` 갱신
- **완료 기준 증거**:
  - **양방향 컴파일 차단**: 조립 main 이 realtime 클래스를 import 하면 컴파일 오류, realtime 이 조립 클래스를 import 하면 컴파일 오류, 되돌린 뒤 통과(`compile-block.sh`)
  - 루트 `compileClasspath` 에 realtime 없음, `runtimeClasspath`·`testCompileClasspath` 에는 있음. `:realtime:dependencies` 에는 `core` 뿐. `bootJar` 에 `realtime.jar`
  - 일부러 realtime 소스에 `import com.heymoa.analysis…` 를 넣으면 `ModuleBoundaryRuleTest` 의 `realtime 금지 의존` 이 실패함을 확인하고 되돌림
  - `TranscriptionAcceptanceTest`·ACK 불변식(Q13)·STOMP 핸드셰이크 인증 시험(조립 모듈에 남김) 이동 전후 같은 결과, kover 에 realtime 클래스 포함, `docker build` 이전·이후 이미지 통과
  - 계약 해시 동일(`contract.sh`)
- 프로젝트 브랜치 head(`afa68c87`, APP-963 병합 후) 위로 rebase(`AGENTS.md`·`architecture.md` 충돌 둘을 양쪽 문장을 합쳐 해소)한 뒤 `clean spotlessCheck build` 전체 통과(4분 13초)
- **테스트 목록**: 3021건(실패 0). 기준 3028 에서 줄어든 것은 철거한 `RealtimeOwnershipRuleTest` 케이스이고 그 밖의 감소·개명은 없습니다(기준선 파일과 직접 맞댄 19건은 APP-972 의 `*MetricsTest` 이동). 리스너·인벤토리 차이는 모두 형제 이슈 몫이고 이동한 클래스와 무관합니다

**안 된 것**
- **교차 기동(rehearse.sh) 증거가 불완전합니다**: 이전·이후·이전·이후 4회 모두 `ws-check` 가 rc 0(쿠키 없이 401, 쿠키 있으면 101, STOMP `CONNECTED`)이고 오류 줄 0이었지만 헬스 줄과 기동 시간은 기록하지 못했습니다(`ws-check` 가 헬스를 먼저 확인하므로 rc 0 으로 갈음). 이어서 돌린 두 번째 실행은 183초 동안 헬스 응답이 없었고 원인은 모르며 이미지는 이미 지운 뒤였습니다. 모듈 컷 마무리(I47·I59)의 최종 점검에서 같은 절차를 다시 돌려 확인합니다
- lab·ECS 기동, 로그 키 점검은 못 했습니다(APP-996 과 같은 한계)

**설계와 달라진 것**
- 새 realtime 규칙은 import 줄만 봅니다. 컴파일이 이미 실제 경우를 막으므로 이중망입니다
- `test` 태스크는 소스만 고친 경우 up-to-date 로 건너뛸 수 있어 규칙 테스트를 단독 실행할 때는 `cleanTest` 가 필요합니다(이전부터 그랬음)

**남은 위험**
- 충돌 가능 파일: `architecture.md` 모듈 절, `AGENTS.md` 경로 표, 루트 `build.gradle.kts`(realtime 줄), `realtime/build.gradle.kts`. 이동한 34개 파일을 수정하는 브랜치는 새 경로에서 작업해야 합니다
- api 모듈이 생긴 뒤 최종 차단 기준은 APP-1003(I33)이 확인합니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1001",
  "uuid": "2f76b342-8acb-4804-ab2e-bc0c33fce984",
  "title": "전사 STOMP·스케줄러·Soniox 의 realtime 이전 (M1)",
  "projectMilestone": {
    "id": "fd0c75e1-b1b8-405d-bc39-cf85ae22c4a7",
    "name": "2단계 · 모듈 컷과 이전"
  },
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1001/전사-stomp스케줄러soniox-의-realtime-이전-m1",
  "gitBranchName": "feature/app-1001-전사-stomp스케줄러soniox-의-realtime-이전-m1",
  "createdAt": "2026-10-07T11:07:25.233Z",
  "updatedAt": "2026-10-07T18:18:47.473Z",
  "archivedAt": null,
  "completedAt": "2026-10-07T18:01:15.588Z",
  "startedAt": "2026-10-07T17:06:31.926Z",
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
      "id": "14b22fdd-ab44-46dc-afb4-7ef1bfcca6f9",
      "title": "[APP-1001] 전사 STOMP·스케줄러·Soniox 의 realtime 이전 (M1)",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/396"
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
      "startedAt": "2026-10-07T11:07:25.233Z",
      "endedAt": "2026-10-07T11:31:06.703Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-07T11:31:06.703Z",
      "endedAt": "2026-10-07T17:06:31.941Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-07T17:06:31.941Z",
      "endedAt": "2026-10-07T18:01:15.609Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-07T18:01:15.609Z",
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
    "blocks": [],
    "blockedBy": [
      {
        "id": "APP-995",
        "title": "노트 토픽의 realtime 이전"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-944",
        "title": "시작 시점 기준선 — 테스트 결과 · 계약 해시 · 리스너·빈 인벤토리"
      },
      {
        "id": "APP-1003",
        "title": "api 이전 2 — SSE · 나머지 컨트롤러 · 조립 모듈 정리"
      },
      {
        "id": "APP-945",
        "title": "모듈 경계 규칙 테스트"
      },
      {
        "id": "APP-996",
        "title": "루트 프로젝트를 조립 모듈로 고정 — Docker 복사 일반화 · 롤백 리허설"
      },
      {
        "id": "APP-989",
        "title": "영속 구현의 persistence 모듈 이전"
      },
      {
        "id": "APP-993",
        "title": "realtime 소속 판정과 커널 목록"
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
        "id": "APP-963",
        "title": "core 이동 3 — analysis · project · agent 도메인"
      },
      {
        "id": "APP-958",
        "title": "core 이동 2 — note · proposal · diarization · transcription"
      }
    ],
    "duplicateOf": null
  }
}
```
