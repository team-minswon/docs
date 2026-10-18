# 채팅 실행의 생존 확인과 내용 진행 감시 분리

갱신: 2026-10-06

> 새 AI가 접수한 채팅 실행의 생존을 별도로 확인하고, 구 AI와 승인 대기는 기존 동작을 유지한다.

- 이슈: [APP-883](https://linear.app/minswon/issue/APP-883)
- 프로젝트: 미분류
- 영향받는 서비스: heymoa-server · heymoa-ai
- 계약 변경: 없음. APP-882의 메시지 시작·승인 재개 선택 접수 응답을 소비한다.
- 근거 계약·ADR: [AI 접수 계약](../../../contracts/specs/openapi3-ai.yml) · [실행 생존과 스트림 전달 경계](../../../contracts/specs/asyncapi-server-ai.yml) · [APP-882 실행 임대](../APP-882/spec.md)
- 읽은 문서: docs `docs/app-882/chat-heartbeat-contract @ 3ffd10c` · 서버 구현 `feature/app-883-turn-heartbeat @ 2f27c7c`

## 문제

서버 감시는 스트림 마지막 내용과 DB 상태 변경 시각으로 채팅 실행의 정체를 판단한다. AI 프로세스가 사라진 경우와 도구를 오래 실행하는 경우를 이 신호만으로 구분할 수 없다. 이는 코드에서 확인한 구조이며 운영 장애 빈도나 처리 지연을 측정한 결과는 아니다.

서버 인스턴스가 여러 개이고 승인 대기와 재개가 같은 턴을 사용한다. 따라서 메모리의 지원 여부나 예전 실행의 접수 응답만으로 현재 실행을 판정하면 새 실행을 잘못 종료할 수 있다.

## 설계

시작과 승인 재개의 접수 응답은 `AgentChatAiClient`가 읽는다. 유효한 지원 정보가 있으면 실행 token을 턴의 nullable 컬럼에 기록한다. 지원 정보가 없거나 해석하지 못하면 기존 내용 진행 감시를 유지한다. 새 생존 판정의 전역 활성화와 유예 창은 `AgentChatTurnWatchdogProperties`가 소유하며 기본값은 비활성이다.

지원 기록은 dispatch 전에 읽은 DB 상태 변경 시각이 그대로이고 턴이 진행 중인 경우에만 저장한다. 승인 재개는 먼저 기존 token을 비운다. 이전 실행의 접수 응답이 늦게 도착해도 새 재개의 token을 덮어쓰지 않는다. AI가 이미 접수한 뒤 지원 기록에 실패하면 기존 감시로 남기며 접수된 실행을 허위 실패로 굳히지 않는다.

`FailStaleAgentChatTurnsService`는 종료 프레임을 먼저 정산하고 승인 대기에 생존 제한을 적용하지 않는다. 지원 실행과 전역 활성화가 함께 확인된 경우에만 계약이 정한 별도 생존 기록을 읽는다. 현재 실행과 일치하는 기록은 생존의 증거이며 내용 진행 시각을 갱신하지 않는다. 내용 진행 상한은 기존 `STALE_WINDOW`를 모든 실행에 유지한다.

생존 기록이 없거나 현재 실행과 다르면 접수·재개의 DB 시각을 기준으로 유예를 판정한다. AI 기록의 만료 뒤 별도의 유예를 다시 더하지 않는다. Valkey를 읽지 못하면 마지막 정상 생존 관측부터 유예하며, 새 서버 인스턴스에서는 첫 불확실한 관측부터 유예한다. 진행 시각과 이 관측 시각은 별도 캐시에 둔다.

실패 정산도 읽었던 상태 변경 시각과 실행 token이 그대로인 진행 중 턴에만 적용한다. 감시가 조회한 뒤 승인 대기로 바뀌거나 새 실행이 접수되면 오래된 정산은 성공하지 않는다. 인스턴스 간 중복 정산은 기존 조건부 DB 갱신으로 막는다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 모든 턴의 기존 침묵 창 축소 | 지원하지 않는 AI와 정상 장시간 도구 호출을 구분하지 못한다 |
| 생존 기록으로 내용 진행 시각 갱신 | 생존 신호만 내는 정체 실행이 내용 진행 상한을 계속 연장한다 |
| 지원 여부를 서버 메모리에만 저장 | 다른 서버 인스턴스와 재시작 후 감시가 같은 실행을 판정하지 못한다 |
| token 없이 지원 boolean만 저장 | 승인 재개 전 실행의 기록을 현재 실행의 생존으로 잘못 받아들인다 |
| Valkey 읽기 실패 즉시 종료 | 일시 장애와 신규 서버 인스턴스에서 정상 실행을 허위 실패로 처리한다 |

## 범위 밖

AI의 잠금 갱신·실행 소유권·영속 쓰기 차단은 APP-882가 소유한다. 웹 SSE 사건과 공개 REST 스키마, Redis Cluster 키 재배치, 운영 채팅 SLO 수치 복원은 변경하지 않는다. 운영 활성화는 AI 전량 교체 확인과 함께 별도 배포 단계에서 수행한다.

## 실패와 되돌리기

생존 부재는 기존 `TURN_TIMEOUT`으로 정산하며 감시 지표의 생존 부재 사유로 구분한다. 지원 기록 실패와 Valkey 읽기 실패는 식별자와 예외 종류만 기록한다. token과 채팅 본문은 로그에 남기지 않는다.

nullable migration은 기존 행의 상태나 시각을 바꾸지 않는다. 구 AI로 되돌리거나 생존 오탐이 확인되면 전역 생존 판정을 비활성화해 기존 내용 진행 감시로 돌아간다. 이미 실패로 정산한 턴은 자동으로 진행 중 상태로 되돌리지 않는다. 컬럼 제거는 새 코드의 사용을 중단한 뒤 별도 migration으로 검토한다.

## 열린 질문

- [x] APP-882의 실제 heartbeat 프로세스 강제 종료부터 자연 만료·서버 실패 정산까지의 경과와 구·신 실행 호환을 확인했다. 전체 HTTP·모델 실행 및 운영 스케줄러 주기는 별도 검증이다.
- [ ] 운영에서 AI 전량 교체와 생존 기록 유지 여부를 확인한 뒤 전역 활성화 시점을 정한다.

## 성공 기준

- [x] 선택 접수 응답이 없거나 지원 정보가 유효하지 않으면 기존 감시를 유지한다.
- [x] 전역 설정이 꺼져 있거나 승인 대기인 턴에서는 생존 기록을 조회하지 않는다.
- [x] 내용이 조용한 정상 실행은 생존으로 보호하되 기존 내용 진행 상한을 넘기면 실패한다.
- [x] 실제 PostgreSQL·Valkey에서 생존 기록 만료 정책, 실행 token 일치, 중복 감시 정산과 승인 재개 경합을 확인한다.
- [x] 지연된 이전 접수 응답과 오래된 감시 snapshot은 새 실행 및 승인 대기를 덮어쓰지 않는다.
- [x] 서버 전체 검사와 독립 리뷰를 통과한다. 검증 증거와 통합 상태는 Linear 댓글에서 관리한다.
- [x] 실제 AI heartbeat 프로세스 강제 종료와 서버 감시를 결합한 결과를 기록한다.

결합 검증: server `4bed23ec`, AI `ee0a0908`에서 실제 PostgreSQL·Valkey와 `Clock.systemUTC`를 사용했다. 기본 생존 기한 45초·갱신 15초인 AI 런타임의 첫 접수 기록 뒤 자식을 SIGKILL했다. 키를 삭제하거나 시계를 이동하지 않고 자연 만료를 기다렸으며, 접수 후 60,106ms에 실제 watchdog과 조건부 DB 정산으로 지원 턴은 `FAILED/TURN_TIMEOUT`, 동일 경과의 구형 무응답 턴은 `IN_PROGRESS`임을 확인했다. 검사 1개·실패/오류/skip 0이다. 이 검사는 유료 모델 호출·전체 HTTP 접수 경로·AI 체크포인트 쓰기·운영 스케줄러 주기를 포함하지 않는다. HTTP 접수와 쓰기 차단은 별도 검사로 검증했다.

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-883/ai-생존-신호로-멈춘-채팅을-감지하고-정산)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

server 의 채팅 워치독(`FailStaleAgentChatTurnsService`)은 마지막 프레임 이후 5분 조용하면 턴을 실패로 굳힙니다. ai 가 별도 키로 하트비트를 쓰기 시작하면(<issue id="daba4ac5-2242-4bc0-b1a7-8c9aae50482d" href="https://linear.app/minswon/issue/APP-882/ai-가-죽으면-채팅-턴이-약-5분-침묵하고-대화-락이-남습니다-락-갱신-락-상실-시-취소-쓰기-epoch-검사-하트비트-키">APP-882</issue>), server 는 생존 신호와 내용 진전 신호를 분리해 읽고 창을 줄일 수 있습니다. 이 이슈가 끝나면 ai 사망을 지금보다 짧은 창 안에 실패로 굳히면서, 하트비트를 못 내는 구 ai 에는 허위 실패를 만들지 않습니다.

## 하는 것

- [X] 접수 응답의 턴별 지원 플래그가 켜진 턴에 한해 하트비트 키를 읽어 생존을 판정합니다. 꺼진 턴은 지금의 5분 창을 그대로 씁니다.
- [X] 생존(하트비트)과 진전(내용 프레임) 시계를 따로 보고, 창 길이는 spec 에서 정합니다(검토 초안은 60초 고정 창).
- [X] 롤링 순서(ai 먼저 전량 교체를 확인한 뒤 server 창을 줄임)를 지킬 수 있도록 설정 값으로 둡니다.
- [X] 단위 시험을 추가합니다.

## 안 하는 것

* ai 쪽 락 갱신·펜싱·하트비트 쓰기는 <issue id="daba4ac5-2242-4bc0-b1a7-8c9aae50482d" href="https://linear.app/minswon/issue/APP-882/ai-가-죽으면-채팅-턴이-약-5분-침묵하고-대화-락이-남습니다-락-갱신-락-상실-시-취소-쓰기-epoch-검사-하트비트-키">APP-882</issue> 입니다.
* 워치독을 단독으로 줄이지 않습니다(락 hold 와 같은 시각에 풀려 재전송 시각이 그대로이고 오탐만 늘어남).
* 채팅 SLO 의 숫자 목표 복원은 이 이슈에서 하지 않습니다.

## 완료 기준

- [X] 지원 플래그가 켜진 턴에서 하트비트가 끊기면 정해진 창 안에 실패로 굳습니다.
- [X] 지원 플래그가 꺼진 턴은 기존 창을 유지하고 허위 `TURN_TIMEOUT` 이 없습니다.
- [X] `./gradlew spotlessCheck build`가 통과합니다.

---

* 선행: <issue id="daba4ac5-2242-4bc0-b1a7-8c9aae50482d" href="https://linear.app/minswon/issue/APP-882/ai-가-죽으면-채팅-턴이-약-5분-침묵하고-대화-락이-남습니다-락-갱신-락-상실-시-취소-쓰기-epoch-검사-하트비트-키">APP-882</issue>
* 후속: 없음
```

### Linear 댓글 원문

#### 댓글 b169160b-3d95-473b-a5ee-1518ad47b63b

```json
{
  "id": "b169160b-3d95-473b-a5ee-1518ad47b63b",
  "attachments": [],
  "createdAt": "2026-10-05T17:06:47.831Z",
  "updatedAt": "2026-10-05T17:06:47.781Z",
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
반영: [서버 PR351](https://github.com/team-minswon/heymoa-server/pull/351) → dev `65c251b39109f07ab47e2c1ddc23324053ca8d0e`, [docs PR171](https://github.com/team-minswon/docs/pull/171) → main `14d8966495bcff5b05c86a3f4487d3de5b425529`.

된 것: 지원 token이 있는 실행만 생존60초/기존 내용 진행300초 감시를 분리하며, 구형 응답·OFF·승인 대기는 기존 동작을 유지합니다. 지연된 접수 응답과 감시 snapshot은 새 실행을 덮어쓰지 않습니다. APP-881 반영 후 전체2,774개와 CI·독립 리뷰를 통과했습니다.

실제 AI heartbeat subprocess SIGKILL → Valkey 자연 만료 → Clock.systemUTC JVM watchdog → PostgreSQL 조건부 정산을 검증했습니다. 접수 후60,106ms에 지원 턴 FAILED/TURN_TIMEOUT, 구형 응답 턴 IN_PROGRESS였습니다. 저장소에 보존한 QA를 다시 실행해60,315ms 결과와 동일한 구형 호환도 확인했습니다. 두 실행 모두1test·실패/오류/skip0입니다. 재실행 방법은 `docs/testing/app-883-coupled/README.md`입니다.

안 된 것: 운영 설정 활성화·운영 스케줄러 지연 측정은 실행하지 않았습니다. 기본 `AGENT_CHAT_TURN_HEARTBEAT_ENABLED=false`이며, 실제 AI 전량 교체 확인 뒤 활성화해야 합니다. 결합 QA의 worker는 실제 heartbeat 런타임을 직접 호출하며 전체 HTTP/모델 호출은 별도 검사입니다.

설계와 달라진 것: 같은 실행의 관측 상태·시각·token이 일치할 때만 실패 정산하고, 지연된 이전 접수 응답도 조건부로 저장하는 경합 보호를 보강했습니다.
```

#### 댓글 1d071708-dc30-4e7c-a67a-f7705b8bbc55

```json
{
  "id": "1d071708-dc30-4e7c-a67a-f7705b8bbc55",
  "attachments": [],
  "createdAt": "2026-10-05T17:00:06.813Z",
  "updatedAt": "2026-10-05T17:00:06.543Z",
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
실제 AI heartbeat 런타임의 프로세스 강제 종료와 서버 정산을 결합해 확인했습니다. 기본 AI 정책으로 실제 Valkey에 생존 기록을 만든 Python 자식을 SIGKILL하고, 키를 직접 삭제하거나 시계를 변경하지 않은 채 자연 만료를 기다렸습니다. 실제 PostgreSQL과 서버 watchdog이 지원 턴을 FAILED/TURN_TIMEOUT으로 정산했고 같은 경과 시간의 구 AI 접수 정보가 없는 턴은 IN_PROGRESS를 유지했습니다.

첫 표본은 접수 후 60,106ms·강제 종료 후 59,951ms에 정산됐습니다. 저장소 경로의 재실행도 통과했으며 접수 후 60,315ms·강제 종료 후 60,229ms였습니다. 각각 QA 1개, 실패/오류/스킵 0개입니다.

재실행 가능한 README·init.gradle·Kotlin QA source를 서버 docs/testing/app-883-coupled에 로컬 commit e6f74658로 보존했습니다. APP883_AI_WT와 APP883_QA_DIR로 경로를 지정하며 일반 전체 테스트에는 포함되지 않습니다. 독립 리뷰에서도 수정이 필요한 결함은 없었습니다.

범위는 실제 heartbeat 런타임과 직접 호출한 watchdog의 DB 정산입니다. 유료 모델, 전체 HTTP 시작 경로, AI 체크포인트 쓰기, 운영 scheduler 주기·배포는 포함하지 않습니다. HTTP 선택 접수 응답과 AI 쓰기 차단은 별도 테스트 증거로 관리합니다. 원격 공개 및 운영 설정 변경은 하지 않았습니다.
```

#### 댓글 b545a6f4-3175-4b73-bb22-379b0ac2379e

```json
{
  "id": "b545a6f4-3175-4b73-bb22-379b0ac2379e",
  "attachments": [],
  "createdAt": "2026-10-05T16:53:27.645Z",
  "updatedAt": "2026-10-05T16:53:27.572Z",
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
APP-881 dev 병합 후 APP-883을 재베이스했습니다. 후보 `4bed23ec8e84f830a7514bc630c239923291dfaa`에서 전체 2,774개 테스트(실패·오류·skip 0)와 독립 통합 리뷰를 통과했습니다. 실제 AI SIGKILL → heartbeat 자연 만료 → 서버 watchdog 조건부 정산 결합 검증은 별도로 진행 중이며, 기존 Valkey·DB 검증과 구분합니다. 해당 근거가 확인되기 전에는 Done으로 바꾸지 않습니다.
```

#### 댓글 68688a49-079d-44db-9343-c8ae038bac13

```json
{
  "id": "68688a49-079d-44db-9343-c8ae038bac13",
  "attachments": [],
  "createdAt": "2026-10-05T16:51:25.930Z",
  "updatedAt": "2026-10-05T16:51:25.854Z",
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
APP-881이 병합된 dev 위로 충돌 없이 rebase하고 통합 검증을 마쳤습니다. 서버 로컬 후보는 4bed23ec8e84f830a7514bc630c239923291dfaa입니다.

spotlessCheck build 통과: 2,774개 테스트, 실패/오류/스킵 0개. 갱신된 dev를 기준으로 독립 리뷰에서도 추가 결함을 찾지 못했습니다. 설계 checkpoint는 docs/app-883/turn-heartbeat의 af15df94, projects/_미분류/APP-883/spec.md입니다.

서버의 실제 PostgreSQL·Valkey 계약 검증과 AI 프로세스 강제 종료 결합 검증은 구분합니다. 강제 종료 후 자연 만료와 실제 서버 정산을 확인하는 결합 검증은 APP-882 측 독립 검증과 조율 중입니다. 생존 판정 설정은 기본 OFF이며 원격 공개 및 운영 활성화는 아직 하지 않았습니다.
```

#### 댓글 c52f68fb-b07d-4cb2-b9fb-a18923ee8ef3

```json
{
  "id": "c52f68fb-b07d-4cb2-b9fb-a18923ee8ef3",
  "attachments": [],
  "createdAt": "2026-10-05T16:44:36.506Z",
  "updatedAt": "2026-10-05T16:44:36.477Z",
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
서버 로컬 구현과 검증을 마쳤습니다. AI APP-882의 optional heartbeatSupported/token 접수를 읽고 실행별 nullable token을 저장합니다. 기본 설정은 OFF이며, 지원 턴에만 추가 생존 확인을 적용해 기존 300초 내용 진행 제한과 분리했습니다. 승인 대기·종료 프레임은 먼저 처리하고 이전 실행의 지연된 접수 응답 및 watchdog snapshot이 새 재개를 덮어쓰지 않도록 조건부 DB 갱신을 추가했습니다.

검증: spotlessApply spotlessCheck build 통과, 2,769개 테스트 실패/오류/스킵 0개. 실제 PostgreSQL/Valkey에서 TTL, 실행 token 일치, 다중 watchdog, 승인 대기와 재개 경합을 확인했습니다. 독립 리뷰 1차 지적 1건을 수정했고 2차 리뷰에서 추가 결함은 없었습니다.

아직 원격 PR/배포/운영 설정 변경은 하지 않았습니다. APP-882 접수·heartbeat 계약 공개와 함께 통합하고 생존 확인 설정은 별도로 활성화해야 하므로 In Progress를 유지합니다.
```

#### 댓글 407d8da3-16d4-4679-981a-b748818433c3

```json
{
  "id": "407d8da3-16d4-4679-981a-b748818433c3",
  "attachments": [],
  "createdAt": "2026-10-05T16:30:36.628Z",
  "updatedAt": "2026-10-05T16:30:36.441Z",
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
착수합니다. 현재 서버 watchdog의 tail/updated_at 300초 판정과 승인 재개·AI202 응답 경로를 확인했습니다. APP-882와 202의 optional heartbeatSupported/heartbeatToken, 실행별 token·Valkey TTL45초/15초 갱신을 조율했습니다.

서버는 nullable 실행 token을 DB에 보존하고 전역 설정 기본 OFF 및 legacy 300초를 유지합니다. 지원 턴만 추가 60초 liveness를 확인하며 내용 progress 300초와 분리합니다. WAITING_APPROVAL 무기한·종료 프레임 우선·재개 token 재협상을 보존합니다. 실제 Valkey·DB/클라이언트 호환 테스트와 전체 spotlessCheck build, 독립 리뷰까지 전용 로컬 worktree에서 진행합니다. 구현 순서가 중요한 작업이므로 계획을 서버 plans 경로에 기록합니다. 원격 push/PR은 부모 작업에서 별도 처리합니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-883",
  "uuid": "dec6467a-34cf-4edd-844e-78737b55c38b",
  "title": "AI 생존 신호로 멈춘 채팅을 감지하고 정산",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-883/ai-생존-신호로-멈춘-채팅을-감지하고-정산",
  "gitBranchName": "feature/app-883-ai-생존-신호로-멈춘-채팅을-감지하고-정산",
  "createdAt": "2026-10-05T05:52:06.806Z",
  "updatedAt": "2026-10-05T17:06:46.493Z",
  "archivedAt": null,
  "completedAt": "2026-10-05T17:05:46.853Z",
  "startedAt": "2026-10-05T07:16:12.472Z",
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
      "id": "271d355c-280e-49a6-a21d-3055a4ffb207",
      "title": "[APP-883] AI 생존 신호로 멈춘 채팅 감지와 정산",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/351"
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
      "startedAt": "2026-10-05T05:52:06.806Z",
      "endedAt": "2026-10-05T07:16:12.481Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-05T07:16:12.481Z",
      "endedAt": "2026-10-05T17:05:46.875Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-05T17:05:46.875Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "696183c3-d16d-46db-be01-647f95ad40f6",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-881",
        "title": "FAILED 아웃박스 행과 DEGRADED 회의 수 게이지"
      }
    ],
    "duplicateOf": null
  }
}
```
