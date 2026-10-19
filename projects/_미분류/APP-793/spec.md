# server 테스트 스위트 정리와 남은 개선 후보

> 2026-10-01 정적 조사로 중복 케이스·고정 대기·거대 파일·이름 어긋남을 찾아 테스트 코드만 정리했다. 속도 이득은 확인하지 못했다. 운영 코드를 바꿔야 단위로 내릴 수 있는 곳은 따로 남겼다.

- 이슈: [APP-793](https://linear.app/minswon/issue/APP-793)
- PR: [heymoa-server#314](https://github.com/team-minswon/heymoa-server/pull/314)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-server (테스트 코드만)
- 계약 변경: 없음
- 읽은 문서: server `dev @ 2b18278b`

## 문제

server 테스트는 391개 파일, 약 2,340 케이스, 합산 약 2분이다. 눈에 띄게 느린 곳은 없었지만 다음이 쌓여 있었다.

- 상위 테스트(ApiTest·IT)가 DB로 이미 덮는 규칙을 단위 테스트가 목으로 한 번 더 확인한다.
- `TranscriptionStreamHandlerTest` 한 파일이 3,871줄(케이스 145개)이다.
- DB 단언이 하나도 없는 IT 둘이 Postgres·Valkey 컨텍스트를 끌고 간다.
- 접미어·패키지가 규약과 어긋난 파일이 있고, 규약 표에는 `DocsTest`와 MVC 슬라이스가 빠져 있다.

## 확인한 구조

| 항목 | 사실 |
|---|---|
| 컨텍스트 | 캐시 키는 3벌 — `AbstractIntegrationTest` 계열(약 130 클래스), `PublishTranscriptAnalysisRunServiceIT`(`kick=false`) 하나, `AbstractWebTest` 슬라이스(34). `@DirtiesContext`·클래스 직접 `@MockkBean`은 0건 |
| 컨테이너 | Postgres 18.4·Valkey 9.1은 JVM당 한 번, MiniStack은 두 파일이 처음 쓸 때 지연 기동 |
| 격리 | 매 테스트 전 전 테이블 `TRUNCATE … CASCADE`(1회 약 22ms) + Valkey `flushDb`. 병렬 설정 없음 |
| CI | `CI_TESTS=true`일 때만 테스트. 한동안 끄기로 한 결정이라 건드리지 않았다 |

## 한 것

- 상위 테스트가 덮는 것을 열어 확인한 중복 11건 삭제, `SqsRoundTripIT` 고정 대기 3초 → 2초
- IT → 단위: `AgentChatExecutorConfigTest`, `ProjectAnalysisLifecycleLogTest`, `WorkspaceMemberChangeHandlerTest` 신설. `TranscriptionSessionLifecycleHandlerIT` 중복 7건은 단위 쪽 검증을 보강한 뒤 삭제
- `TranscriptionStreamHandlerTest` → 6개 + Support, `EndMeetingServiceIT` → 3개 + Support. 케이스 이름 집합 전후 동일(145건·27건)
- Postgres·Valkey 병렬 기동, Postgres `fsync=off` 등과 tmpfs(`/var/lib/postgresql` — `PGDATA`는 `/var/lib/postgresql/18/docker`)
- 접미어·패키지 6건 정리, `testing.md`에 슬라이스 접미어 행과 `~한다` 체 추가

## 하지 않은 것과 이유

| 항목 | 이유 |
|---|---|
| `kick=false`를 `application-test.yml`로 올려 컨텍스트 한 벌 줄이기 | 스케줄러 IT·인수 테스트(`ProposalSteps`)·`MeetingAnalysisSourceQueryDaoIT`가 kick이 켜진 것을 전제한다. 반대로 나머지를 `kick=false`로 맞추는 건 범위 밖 |
| `ReadMeetingAnalysisFlowHandlerIT`·`ToolApprovalsIT` 단위 전환 | 앞의 것은 `hasUnsealedMeetingEndedSession` 쿼리를 이 IT만 단언한다. 뒤의 것은 파서가 아니라 `register`·null 처리를 본다 |
| 변경된 테이블만 `TRUNCATE`, 템플릿 DB, `postgres:alpine` | 이득이 측정되지 않았고 격리 위험(FK·CASCADE 누락)·locale 차이가 더 크다 |
| `ApplicationYamlTest`의 값 단언 3건 삭제 | codex 리뷰가 지적해 되살렸다. Redis `2s`는 대기 중 DB 커넥션 점유를, Actuator 포트·노출은 정보 노출 방어를 지킨다 — 설정 복사처럼 보여도 값이 바뀌면 잡는 검사다 |

## 속도 — 확인하지 못했다

커밋별로 같은 머신에서 `cleanTest test` 를 2회씩 잰 값이다(벽시계 초, 같은 코드의 반복 편차가 약 10초, 측정 중 다른 세션의 테스트가 같이 돌았다).

| 상태 | 한 일 | 케이스 | 벽시계 2회 → 평균 | 케이스 합산 | base 대비 |
|---|---|---|---|---|---|
| base | 처음 (`2b18278b`) | 2,358 | 134, 144 → 139 | 127.9 | — |
| del | 중복 11건 삭제, 대기 단축 | 2,345 | 145, 135 → 140 | 127.6 | +1 |
| split | IT→단위, 파일 분리, 컨테이너 튜닝 | 2,341 | 130, 129 → 129.5 | 117.0 | −9.5 |
| fixed | 리뷰 반영(IT 되살림) = #314 | 2,345 | 134, 135 → 134.5 | 121.8 | −4.5 |
| pure | APP-798 = #315 | 2,382 | 129, 129 → 129 | 117.2 | −10 |
| notuning | fixed 에서 컨테이너 튜닝만 뺌 | 2,345 | 132, 134 → 133 | 120.5 | −6 |

- 139초에서 129초로 약 10초(7%)지만 반복 편차와 같은 크기라 줄었다고 말할 근거가 못 된다.
- 컨테이너 튜닝은 −1.5초(노이즈)라 [APP-799](../APP-799/spec.md) 에서 되돌렸다. 중복 삭제와 대기 단축은 +1초로 변화가 없다.
- 이 작업의 이득은 속도가 아니라 단위 비중, 파일 크기, 약한 단언을 조인 것이다. **시간을 줄이려면 총 시간이 아니라 클래스별로 어디서 쓰이는지부터 재야 한다**(`TRUNCATE` 총량 — 1회 약 22ms × 케이스 수 —, 컨텍스트 기동, 가장 느린 클래스).

## 남은 후보 — 처리 결과

운영 코드의 판단 분리는 [APP-798](../APP-798/spec.md)(5곳)과 [APP-800](../APP-800/spec.md)(5곳)로 모두 끝냈다. 테스트 쪽 잔여는 [APP-799](../APP-799/spec.md) 로 처리했다(`OpenApi3Normalizer` 분리, 겹치는 종료 IT 두 건, 컨텍스트 합치기는 근거를 남기고 하지 않기로 확정).

아직 남은 것: 없다. 보류했던 `ReadMeetingAnalysisFlowHandlerIT`(상태 사다리)와 `ToolApprovalsIT`(승인 등록)는 판단만 빼고 쿼리 단언은 IT 에 남기는 방식으로 [APP-811](../APP-811/spec.md) 에서 풀었다. 속도는 [APP-809](../APP-809/spec.md) 에서 계측해 컨텍스트 기동이 25% 이고 줄일 안전한 대기가 없다고 확인했다.

## 되돌리는 신호

- 분리한 `TranscriptionStreamHandler*Test`에서 한 쪽만 플레이크가 나면 Support의 `eventually`·시계 공유를 의심한다.

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-793/server-테스트-스위트에-중복-케이스고정-대기분열-컨텍스트가-남아-있다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 무엇을 바꾸는가

2026-10-01 정적 조사(컨텍스트·느린 테스트·불필요한 테스트·방식 4갈래)에서 나온 것 중, **회귀를 덮는 다른 테스트가 확인되는 것만** 정리한다. 로컬 `build` 가 유일한 게이트라 CI 시간이 아니라 로컬 시간과 읽는 비용이 대상이다.

* 상위 테스트(ApiTest·IT)가 이미 같은 규칙을 DB 로 덮는 단위 케이스 삭제
* 고정 대기 단축(`SqsRoundTripIT` 3초 고정 대기, `TranscriptionStreamHandlerTest` sleep, `SonioxRealtimeTranscriptionClientIT` 5,000회 전송)
* 설정 값을 그대로 복사한 상수 단언 삭제(`ApplicationYamlTest` 3건), 컴파일러가 보장하는 가시성 단언 삭제
* `PublishTranscriptAnalysisRunServiceIT` 가 `@TestPropertySource` 하나로 만드는 Spring 컨텍스트 한 벌이 합쳐질 수 있는지 판정

## 하지 않는 것

* CI 의 `CI_TESTS` 는 건드리지 않는다(한동안 꺼 둔다는 결정).
* S3 Fake 통합, 병렬화, 격리 방식 교체, 거울 테스트 합치기는 이득 대비 위험이 커서 이 이슈 밖.

## 다 됐다고 판단하는 기준

- [ ] 삭제하는 케이스마다 같은 회귀를 덮는 테스트의 위치를 PR 에 적었다
- [ ] 줄인 대기는 실패 시 조건(폴링 상한)을 안 줄였다
- [ ] `./gradlew spotlessCheck build` 통과, 케이스 수·소요 전후 비교를 댓글로 남겼다
```

### Linear 댓글 원문

#### 댓글 4a4340b1-2364-4f0d-aec0-76bb1569fbb6

```json
{
  "id": "4a4340b1-2364-4f0d-aec0-76bb1569fbb6",
  "attachments": [],
  "createdAt": "2026-10-01T05:39:40.373Z",
  "updatedAt": "2026-10-01T05:39:40.336Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/314 (병합 c9a629b5) · docs: `projects/_미분류/APP-793/spec.md`

**된 것**
- 상위 테스트가 이미 덮는 중복 케이스 11건 삭제, `SqsRoundTripIT` 고정 대기 3→2초 (`spotlessCheck build` 통과, 2,345건 실패 0)
- IT → 단위: `AgentChatExecutorConfigTest`·`ProjectAnalysisLifecycleLogTest`·`WorkspaceMemberChangeHandlerTest` 신설, `TranscriptionSessionLifecycleHandlerIT` 중복 7건 삭제(단위 검증 보강 후)
- `TranscriptionStreamHandlerTest`(3,871줄) → 6개+Support, `EndMeetingServiceIT` → 3개+Support. 케이스 이름 집합 전후 동일(145·27건)
- Postgres·Valkey 병렬 기동, Postgres 튜닝(fsync=off, tmpfs), 접미어·패키지 6건 정리, `testing.md` 보강
- codex 적대적 리뷰 P2 3건(마지막 관리자 IT, Redis `2s`·Actuator 단언)은 맞는 지적이라 되살림

**안 된 것**
- **속도 이득은 확인하지 못했습니다.** 합산 119.6초/134.0초로 노이즈 안이고 컨테이너 튜닝도 차이 없음. 이득은 읽기·충돌·클래스 단위 재실행
- `PublishTranscriptAnalysisRunServiceIT` 컨텍스트 합치기 보류(`kick=false` 전역화가 스케줄러 IT·인수 테스트를 깨뜨림)
- CI 테스트(`CI_TESTS`)는 한동안 꺼 두기로 한 결정이라 건드리지 않음. PR의 CI 체크는 머지 시점에 대기 중이었음
- main 코드를 건드려야 단위로 내려가는 12곳은 spec 표에 정리만 함 — 이슈는 만들지 않았음

**설계와 달라진 것**
- 없습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-793",
  "uuid": "43755395-a74b-485d-b09d-6436b4d0d149",
  "title": "server 테스트 스위트에 중복 케이스·고정 대기·분열 컨텍스트가 남아 있다",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-793/server-테스트-스위트에-중복-케이스고정-대기분열-컨텍스트가-남아-있다",
  "gitBranchName": "feature/app-793-server-테스트-스위트에-중복-케이스고정-대기분열",
  "createdAt": "2026-10-01T05:01:46.740Z",
  "updatedAt": "2026-10-01T07:06:32.467Z",
  "archivedAt": null,
  "completedAt": "2026-10-01T05:39:29.249Z",
  "startedAt": "2026-10-01T05:01:52.315Z",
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
      "id": "d4ce0ed3-b4dd-42e1-955b-647e141bef89",
      "title": "[APP-793] server 테스트 스위트의 중복 케이스·고정 대기·거대 파일 정리",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/314"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-01T05:01:46.740Z",
      "endedAt": "2026-10-01T05:01:52.329Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-01T05:01:52.329Z",
      "endedAt": "2026-10-01T05:39:29.272Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-01T05:39:29.272Z",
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
        "id": "APP-799",
        "title": "server 테스트에 겹치는 IT 케이스와 큰 지원 코드가 남아 있다 (2차)"
      },
      {
        "id": "APP-798",
        "title": "서비스 다섯 곳의 순수 판단이 DB 호출과 한 클래스에 섞여 있어 단위로 검증하지 못한다"
      }
    ],
    "duplicateOf": null
  }
}
```
