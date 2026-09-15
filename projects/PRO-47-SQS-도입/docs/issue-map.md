# PRO-47 이슈 지도

> 이 표가 **이슈 사이 순서의 정본이다.** 상태·담당·일정·우선순위는 Linear 에서만 관리한다.

초안 문서(`PRO-47-Ixx`) 단계를 거치지 않고 Linear 에 바로 발행했다. 그래서 초안 ID 대신 APP 번호가 행의 키다.

## 범위 — 두 갈래만 남았다

2026-09-15 에 줄였다. **초대 메일과 에이전트 채팅 둘**이다.

| 나간 것 | 어디로 | 왜 |
|---|---|---|
| 화자 분리 조립 (APP-591) | **미정** — 프로젝트에서 뺐다 | 그 자리가 제대로 구현돼 있는지 확신이 없다. 큐로 옮기기 전에 먼저 볼 것이 있다 |
| 회의 분석 · 개념 요약 · 재점검 요청과 결과 | [PRO-49](https://linear.app/minswon/project/pro-49-회의-분석-요청과-결과를-큐로-9ba81dc6fac7) | ai 를 부르는 배선 다섯 갈래에 계약 변경까지 딸려 이 프로젝트와 크기가 안 맞는다 |

`heymoa-media` 큐는 **없애지 않는다.** APP-589 가 만들어 계정에 이미 서 있고(2026-09-14 실측),
`Destination.MEDIA` 상수도 코드에 있다. 다만 **PRO-47 안에 소비자가 없다** — 화자 분리를 다시
집는 프로젝트가 열 때까지 비어 있다. SQS 는 요청당 과금이라 서 있는 것만으로 드는 비용은 없다.

## 구현 순서

Mermaid 는 아래 표를 읽기 쉽게 그린 것이다. 표가 바뀌면 같이 고친다.

```mermaid
flowchart LR
    A587["APP-587 · 초대 메일을 아웃박스로<br/>server"] --> A590["APP-590 · 초대 메일을 SQS 로<br/>server"]
    A596["APP-596 · SQS 발행·수신 배선<br/>server"] --> A590
    A588["APP-588 · 스케줄러 스레드 풀 분리<br/>server"]
    A589["APP-589 · 접음 ✖"] -.->|큐·IAM 은 실물로 남는다| A596
    A596 --> A628["APP-628 · 에이전트 채팅 턴 결과를 큐로<br/>server · ai"]
    A629["APP-629 · 커서 읽기를 XREAD 로<br/>server · 혼자 선다"]
```

**APP-587 · APP-588 · APP-596 은 서로 안 막는다** — 코드 · 설정 · 배선으로 갈려 셋을 같이 시작할 수 있다. **APP-590 부터 일렬이다.**

**APP-589 는 접었다.** 큐 넷과 IAM 은 그 이슈가 **실제로 만들었고 계정에 서 있다** — [infra.md](../spec/APP-589/infra.md) 가 그 기록이고 2026-09-14 실측으로 값이 일치한다. 접은 것은 손으로 든 폴링 루프 243줄이다. `src/main` 에 소비자도 발행 호출도 0건이라 **프로덕션에서 한 줄도 안 도는 코드**였고, 쓰는 사람(APP-590·591)이 생기기 전이라 지금 바꾸는 값이 가장 쌌다. → [APP-596](../spec/APP-596/spec.md)

## 이슈

| 이슈 | 제품 결과 | 대상 레포 | 선행 | 구현 지시 |
|---|---|---|---|---|
| [APP-587](https://linear.app/minswon/issue/APP-587) | 재배포·SES 실패에도 초대 메일이 결국 나간다 | heymoa-server | 없음 | [spec](../spec/APP-587/spec.md) |
| [APP-588](https://linear.app/minswon/issue/APP-588) | 조립이 남의 회의 녹음을 안 끊는다 | heymoa-server | 없음 | [spec](../spec/APP-588/spec.md) |
| ~~[APP-589](https://linear.app/minswon/issue/APP-589)~~ | **접음** — 큐·DLQ·IAM 은 실물로 남는다 | — | — | [spec](../spec/APP-589/spec.md) · **[infra](../spec/APP-589/infra.md) 는 유효** |
| [APP-596](https://linear.app/minswon/issue/APP-596) | 큐로 옮길 일들이 올라탈 바닥이 선다 | heymoa-server | 없음 | [spec](../spec/APP-596/spec.md) |
| [APP-590](https://linear.app/minswon/issue/APP-590) | 발송 경로가 큐가 된다 (동작 변화 없음) | heymoa-server | APP-587, APP-596 | [spec](../spec/APP-590/spec.md) |
| [APP-628](https://linear.app/minswon/issue/APP-628) | 탭을 닫아도, 아무도 안 봐도 대화가 남는다 | heymoa-server · heymoa-ai | APP-596 | [spec](../spec/APP-628/spec.md) |
| [APP-629](https://linear.app/minswon/issue/APP-629) | **제품 결과 없음** — 커서 읽기의 배타가 명령의 의미가 된다 | heymoa-server | 없음 | [spec](../spec/APP-629/spec.md) |

## 보류 — `heymoa-ai` 가 걸리는 셋

**이슈를 만들지 않고 보류한다.** 배포 순서가 두 저장소에 얽히는 것에 더해, **다른 프로젝트가 같은 자리를 건드리고 있어 충돌 가능성이 있다.** 그쪽이 정리된 뒤에 다시 본다.

그래서 이 프로젝트의 완료 기준에서도 이 셋에 달린 항목은 빠진다 — 아래 PRD 의 기준 중 `callbackUrl` 이 0 이 되는 것과 답이 DB 에 남는 것이 그렇다.

| 무엇 | 대상 레포 | 왜 미뤘나 |
|---|---|---|
| ~~에이전트 채팅 턴 결과를 큐로 받는다~~ | — | **[APP-628](https://linear.app/minswon/issue/APP-628) 로 꺼냈다.** 흐름을 전수로 읽어 「무엇이 큐로 가고 무엇이 Valkey 에 남나」가 갈렸다 — 아래 |
| ~~회의 분석 요청을 큐로 옮긴다~~ | — | **[PRO-49](https://linear.app/minswon/project/pro-49-회의-분석-요청과-결과를-큐로-9ba81dc6fac7) 로 나갔다.** `callbackUrl` 경계가 사라지는 본체이고 계약 변경이 따라온다 |
| ~~개념 요약·승인 재개·재점검을 같은 큐에 얹는다~~ | — | **PRO-49 로 나갔다.** 위가 배선을 증명한 뒤에 나머지 `kind` 를 얹는다 |

## 착수 조건

| 이슈 | 먼저 닫아야 할 결정 | |
|---|---|---|
| ~~APP-596~~ | BOM import 순서 | **닫음** — starter 핀(2.31.78)에 맞췄다. 둘이 다르면 Gradle 이 높은 쪽을 골라 눈에 안 보이게 올라간다 |
| ~~APP-596~~ | [통합 테스트 방식](통합-테스트.md) | **닫음** — MiniStack. 결정타는 `GetQueueUrl` 이 ElasticMQ 에서 내부 포트를 돌려줘 `@SqsListener` 이름 해석이 깨지는 것이었다 |
| **APP-628** | 5초 즉시성을 어떻게 메우나 | 열림 — ai 가 안 받을 때 지금은 그 자리에서 실패로 굳혀 스피너를 푼다 |
| **APP-628** | 한 건이 256KB 를 넘나 | 열림 · **미측정.** 넘으면 S3 오프로드가 붙는다 |

APP-591 의 열린 결정 둘(가시성 연장 · lease 와 삭제 순서)은 그 이슈와 함께 이 프로젝트를 떠났다.

## 하면서 나온 것

이 프로젝트가 만든 이슈는 아니고, 하다가 **기존 코드에서 발견한 것**들이다. PRO-47 을 끝내는 데 필요하지 않다.

| 이슈 | 무엇 | 상태 |
|---|---|---|
| ~~[APP-597](https://linear.app/minswon/issue/APP-597)~~ | 재시도로 밀린 아웃박스 행이 신규 행에 계속 추월당한다. `nextAttemptAt` 초기값이 `EPOCH` 라 신규가 항상 앞에 선다 | **끝남** — heymoa-server#217 (`pro-47`). 만들 때 시각을 넣는다. 마이그레이션 없음 — 표가 아직 어느 DB 에도 안 올라갔다 |
| ~~[APP-598](https://linear.app/minswon/issue/APP-598)~~ | keepalive 격리 검사가 전용 풀 빈만 보고 `@Scheduled` 배선을 안 본다. `scheduler = ...` 를 지워도 초록이다 | **끝남** — heymoa-server#220 (`pro-47`). 그 풀에서 끝난 작업 수를 본다 |
| ~~[APP-621](https://linear.app/minswon/issue/APP-621)~~ | `dev` 와 `pro-34` 가 같은 날 각자 `V46` 을 집었다 | **끝남** — heymoa-server#221 (`pro-34`) · #222 (`pro-47`). 아래 |
| ~~[APP-622](https://linear.app/minswon/issue/APP-622)~~ | 발행 kick 을 기다리는 벽시계가 CI 에서 간헐로 터진다 | **끝남** — heymoa-server#219 (`dev`). 30초로 늘린 #215 로도 안 잡혀 **기다림 자체를 없앴다** |
| ~~[APP-627](https://linear.app/minswon/issue/APP-627)~~ | 승인 대기 중 새로고침하면 생각·도구 줄이 화면에서 사라진다 | **끝남** — heymoa-web `dev`·`main` (`ca31c4e` · `60ad034`). SQS 와 무관해 `pro-47` 을 안 거쳤다. 전수조사로 **같은 병 셋을 더 찾아 같이 고쳤다** — TTL 만료 승인 대기 · 토큰 없는 중지 · 재연결 포기. spec 이 지목한 커서가 틀렸던 것도 [고쳤다](../spec/APP-627/spec.md) |
| ~~[APP-630](https://linear.app/minswon/issue/APP-630)~~ | 시계와 큐가 부르는 것들이 `infra` 에 있다 | **끝남** — heymoa-server#224 (`pro-47`). 스케줄러 여섯과 `SqsMessageListener` 가 `presentation/{scheduler,consumer}` 로 갔다. 앱 전체 `taskScheduler` 풀도 WebSocket 설정에서 `SchedulingConfig` 로 옮겼다. 구조 검사가 하나도 없어 흘러간 것이라 `PackageLayoutTest` 를 남겼다. [spec](../spec/APP-630/spec.md) |

APP-597·598 은 실제로 아프지는 않았지만 `pro-47` 을 건드리는 김에 같이 닫았다. 셋 다 **일부러 깨서**
검사가 무는지 확인했다 — 고치기 전 코드로 되돌리면 빨개지고, APP-598 은 옛 검사가 배선을 지워도
초록이라는 것까지 돌려서 봤다.

### APP-622 는 진단이 한 번 틀렸다

처음에 「kick 이 공용 `taskScheduler` 에 얹혀 스레드를 못 잡는다」로 보고 바운드를 5→30초로 늘렸다
(#215). **또 터졌다.** 늦은 게 아니라 **기다릴 이유가 없는 것을 기다리고 있었다** — 그 검사는 스위퍼를
직접 불러 결과를 보는데, kick 이 먼저 발행해 버려서 그것이 끝나기를 기다렸다가 되돌리고 시작해야 했다.

운영은 안 걸린다. `transcript-analysis.publish.interval` 이 **5초**라 kick 이 밀려도 tick 이 줍는다.
테스트 프로파일만 그 주기를 한 시간으로 눌러 그물을 걷어냈고, 그래서 **테스트에서만** kick 이 유일한
경로였다. 전용 풀은 안 팠다 — 공용 풀이 원인이라는 측정이 없고, `tick()` 도 같은 풀이라 반쪽이다.

**남는 카나리아**: `TranscriptAnalysisPublishSchedulerIT` 는 여전히 kick 을 30초 기다린다. 거기서
터지면 그때는 「검사가 엉뚱한 걸 기다린다」가 아니라 **「kick 이 진짜로 안 돈다」**는 신호다.

## 에이전트 채팅 — 무엇이 큐로 가고 무엇이 Valkey 에 남나

「보류 셋」의 첫째를 꺼내면서 흐름을 전수로 읽었다. 두 레포가 주고받는 자리는 **다섯**이고, 큐로 바꿀 수 있는 것은 **둘**이다.

| | 자리 | 지금 | 판정 |
|---|---|---|---|
| ⓐ | 턴 시작 · 승인 재개 | HTTP `202` · 5초 타임아웃 | **큐로** — [APP-628](https://linear.app/minswon/issue/APP-628) 2단계 |
| ⓑ | 라이브 프레임 | ai → Valkey `XADD` | **남는다** — 큐는 소비자 하나가 집으면 끝이라 여러 탭으로 못 흘린다 |
| ⓒ | 정산 원본 | Valkey 스트림 되읽기 | **큐로** — [APP-628](https://linear.app/minswon/issue/APP-628) 1단계. **여기가 제일 크다** |
| ⓓ | 취소 키 | server → Valkey `SET` | **남는다** — ai 가 매 스텝 읽는 즉시성이 필요하고 방향도 반대다 |
| ⓔ | 승인 경계의 중간 정산 | 스트림 되읽기 + 구간 계산 | **큐로** — ⓒ 와 **한 메시지**로 묶는다 |

ⓔ 가 갈림길이었다. 「턴이 완료되면 전체 메시지를 보낸다」로는 못 덮는다 — 승인 카드가 서는 순간 턴은 안 끝났는데 도구·승인 행이 **이미 저장돼야** 한다. 그래서 메시지를 턴 단위가 아니라 **구간 단위**(`turn.segment`)로 둔다. 안 그러면 저장 경로가 둘로 갈려 영구히 공존한다.

### 검토하고 버린 것

외부 설계안을 받아 코드와 맞춰 봤다. **진단은 맞았고 처방의 절반은 이미 heymoa 에 있었다.**

| 제안 | 실물 |
|---|---|
| 승인 대기에 워커를 붙들지 마라 | **이미 그렇다** — LangGraph `AsyncPostgresSaver` + `interrupt()` + `Command(resume=)` |
| delta 를 모아 최종 메시지를 만들지 마라 | **이미 그렇다** — `message_end.content` 가 전문을 싣는다 |
| 중지가 인스턴스 경계를 넘어야 한다 | **이미 그렇다** — Valkey 취소 키를 매 이벤트마다 본다. 제안의 「DB 500ms 폴링」은 **후퇴다** |
| FIFO 큐 둘 | 안 산다 — [큐 규격](큐-규격.md)의 근거 그대로. `threadId` 그룹이면 같은 대화의 다음 명령이 앞 실행 뒤에 선다 |
| `generation` · `seq` | 안 쓴다 — 체크포인트 재실행으로 같은 메시지를 다시 만들 때만 필요한데 그 경로가 없다 |
| ai 쪽 outbox · inbox · 소유권 lease | 안 만든다 — Fargate 2태스크에 과하다 |

**남은 열린 결정 둘**은 [APP-628 spec](../spec/APP-628/spec.md) 7절에 있다 — 5초 즉시성을 어떻게 메우나, 한 건 256KB 를 넘나(미측정).

## 마이그레이션 번호가 시각으로 바뀌었다

[APP-623](https://linear.app/minswon/issue/APP-623) 이 순번(`origin/dev 최댓값 + 1`)을 **만든 시각**(`V{yyyyMMdd}_{HHmm}__{slug}.sql`)으로 바꾸고 `flyway.out-of-order: true` 를 켰다. 이 프로젝트의 마이그레이션 둘도 따라 옮겼다.

```
V47__outbox_events.sql             →  V20260914_1710__outbox_events.sql
V48__invitation_email_sent_at.sql  →  V20260914_2206__invitation_email_sent_at.sql
```

순번을 쓰던 시절 `dev` 와 `pro-34` 가 같은 날 각자 `V46` 을 집은 것이 계기였다(APP-621). 파일 이름이 달라 git 은 조용하고, Flyway 가 **DB 에 붙기 전 리졸버 단계**에서 `DUPLICATE_VERSIONED_MIGRATION` 으로 기동을 거부한다.

### 남은 `V46` 도 옮겼다 — 이 프로젝트가 막혀 있었다

`pro-47` 은 `pro-34` 에서 갈라져 나오며 그 파일을 **물려받았다**(`e345775a`, heymoa-server#201).
그래서 `dev` 를 `pro-47` 로 가져오는 순간 `V46` 이 둘이 되어 기동이 깨질 자리였다. git 은 파일
이름이 달라 충돌을 안 내고, 잡아 주는 것은 APP-623 이 CI 에 넣은 중복 버전 검사뿐이었다.

`pro-34` 에서 이름을 바꾸고(heymoa-server#221) 그 커밋을 `pro-47` 로 **cherry-pick** 했다(#222).
merge 가 아니라 cherry-pick 이라 pro-34 의 다른 커밋 둘은 안 따라왔다. **두 브랜치가 같은 이름을
갖는 것이 핵심이다** — 각자 다른 이름으로 바꾸면 `dev` 에 원본과 개명본이 둘 다 들어와 같은 표를
두 번 만든다.

```
V46__pro_34_meeting_results_and_project_knowledge.sql
  → V20260910_0207__pro_34_meeting_results_and_project_knowledge.sql   ← 7e55db76 (2026-09-10 02:07)
```

이제 네 브랜치에 **중복 버전이 0** 이고 `V46` 은 `dev` 에만 있다.

```
dev      45  46(session_heal_window)                       ← 손 안 댐
pro-34   45  20260910.0207
pro-45   45
pro-47   45  20260910.0207  20260914.1710  20260914.2206
```

**`dev` 쪽 `V46` 은 못 옮긴다.** 운영 `flyway_schema_history` 에 46 이 박혀 있어서, 이름을 바꾸면
그 이전 이미지가 전부 기동에 실패한다 — Deploy 가 sha 를 직접 받는 방식이라 **롤백이 죽는다.**

순번(`V47`)도 지금은 비어 있어 동작하지만 안 썼다. `pro-45` 가 살아 있어 같은 사고가 세 번째로
날 자리다.

프로젝트 마감은 Linear 의 [PRO-47](https://linear.app/minswon/project/pro-47-sqs-도입-ce2de45bc45a) 이 정본이다.
