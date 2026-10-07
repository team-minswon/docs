# server 테스트 시간 계측 — 느린 클래스의 정체와 줄일 수 있는 것

> 클래스별 실측으로 "가장 느린 클래스"를 찾았더니 대부분 느린 게 아니라 Spring 컨텍스트를 처음 띄운 클래스였다. 케이스 안의 실제 대기는 줄여도 안전한 것이 없었다. 코드는 바꾸지 않았다.

- 이슈: [APP-809](https://linear.app/minswon/issue/APP-809) (앞선 작업: [APP-793](../APP-793/spec.md))
- PR: 없음 (코드 변경 없음)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-server (테스트)
- 읽은 문서: server `dev @ 9f9ca27f`

## 계층별 현황

전체 테스트 1회 실행. 벽시계 2분 32초, 케이스 합산 127.5초(합산에 안 잡힌 약 24초는 JVM·컨테이너·컨텍스트 기동).

| 계층 | 파일 | 줄 수 | 케이스 | 시간(초) | 비중 | 케이스당 |
|---|---|---|---|---|---|---|
| 단위 (`*Test`) | 167 | 21,578 | 1,234 (50%) | 27.7 | 22% | 22ms |
| Docs 슬라이스 | 35 | 13,803 | 274 | 13.3 | 10% | 49ms |
| 통합 (`*IT`) | 120 | 19,289 | 747 | 48.7 | 38% | 65ms |
| API | 26 | 4,317 | 162 | 16.2 | 13% | 100ms |
| 인수 | 11 | 962 | 25 | 21.6 | 17% | 864ms |
| 접미어 없음 | – | – | 16 | 0.0 | – | – |

- 케이스 수로는 단위가 절반인데 시간은 22%다. 인수 25건(케이스의 1%)이 시간의 17%를 쓴다.
- 줄 수와 시간은 비례하지 않는다. Docs 슬라이스는 13,800줄이지만 시간은 10%뿐이다(필드 디스크립터가 길고 실행은 가볍다).

## 정정 — "가장 느린 클래스"는 컨텍스트 기동이었다

클래스 시간(suite)에서 케이스 시간 합을 뺀 **클래스 수준 비용이 31.3초(합산의 25%)** 다. 케이스 합은 96.2초다.

| 클래스 | suite | 케이스 합 | 클래스 비용 | 정체 |
|---|---|---|---|---|
| `AgentChatAcceptanceTest` | 15.1 | 2.5 | **12.5** | 공유 통합 컨텍스트를 처음 띄우는 클래스 |
| `AgentChatControllerDocsTest` | 7.6 | 0.6 | **7.0** | 웹 슬라이스 컨텍스트를 처음 띄우는 클래스 |
| `OutboxCommitKickIT` | 4.0 | 1.8 | 2.1 | APP-797 의 별도 컨텍스트 |
| `PublishTranscriptAnalysisRunServiceIT` | 2.0 | 0.2 | 1.8 | `kick=false` 컨텍스트 |
| `SqsRoundTripIT` | 6.4 | 5.1 | 1.3 | MiniStack 컨테이너 기동 |

상위 두 개가 "느려 보인" 것은 실행 순서상 먼저 컨텍스트를 만든 클래스가 그 비용을 떠안아서다. **`AgentChatAcceptanceTest` 의 하트비트 대기가 원인일 것이라던 앞선 추정은 틀렸다.** 순서가 바뀌면 다른 클래스가 이 비용을 진다. 컨텍스트 기동은 컨텍스트 종류(통합·웹 슬라이스·`kick=false`·`OutboxCommitKickIT`) 수만큼 피할 수 없다.

## 줄일 수 있는 것을 확인했고, 없었다

| 후보 | 결과 |
|---|---|
| `TranscriptionStreamHandler*` 단위의 고정 대기 | `Thread.sleep` 25곳(합 4.5초)이 전부 "아무 일도 안 일어남"을 보는 음성 관찰이다. 모두 100ms까지 줄여도 약 1.3초(클래스당 0.1~0.5초)고, 줄이면 관찰이 약해진다(APP-793 에서 500→300ms 축소가 리뷰에서 지적돼 되돌린 전례). 줄인 합계 0초 |
| 같은 클래스의 나머지 시간 | 시한 설정 값이다(예: `drainEndpoint` 600ms 는 "시한을 안 세면 넘기기 전에 돌아온다"를 검증하려고 합보다 길게 잡은 입력). 줄이면 검증이 약해진다 |
| `OutboxCommitKickIT` 컨텍스트 합치기(약 2.1초) | 불가. `outbox.kick.enabled=true` 가 필요한데 `application-test.yml` 이 일부러 꺼 둔 값이다. 켜면 `OutboxDrain` 을 쓰는 IT 4개(`OutboxEventRepositoryIT`, `CreateWorkspaceInvitationServiceIT`, `AcceptWorkspaceInvitationByTokenServiceIT`, `InvitationEmailAcceptanceTest`)가 비동기 경쟁에 노출돼 단언 의미가 바뀐다. 켠 채 일부만 끄려면 `src/main` 변경이나 새 컨텍스트 키가 필요하다 |
| `AgentChatTurnEventsControllerApiTest` 폴링 | 하트비트 0.2초·poll 0.05초가 이미 테스트 설정에서 줄어 있다. 더 줄여도 수십 ms |
| `SqsRoundTripIT` 잔여 대기 | `AFTER_VISIBILITY` 2초는 visibility 1초 + 여유 1초. 더 줄이면 재배달 판정이 흔들린다. 나머지는 컨테이너 왕복 |

## 가상 시간으로 처리할 수 있나 — 지금 구조로는 안 된다

- 프로젝트에 kotlinx-coroutines 가 없어 `runTest` 같은 가상 시간 도구를 쓸 수 없다.
- 대기는 전부 JDK 원시 수단이다: `CountDownLatch.await(timeout)`(`SonioxBranch`, `TranscriptionAttachment`, `HandoverSender`, `DurableAudioWriter`, `ChunkRouter`, `TranscriptionStreamHandler`), `Thread.sleep`(`SonioxBranch`, `HandoverSender`, `HandoverReceiver`, `ChunkRouter`, `TranscriptionSocketRegistry`), 기한은 `System.nanoTime()`.
- `TranscriptionStreamHandler` 는 `Clock` 을 주입받지만 벽시계(`clock.instant()`)에만 쓰고, 기다리는 쪽은 이 시계를 보지 않는다. 그래서 테스트의 `MutableClock` 을 앞당겨도 실제 대기는 줄지 않는다.
- 진짜 가상 시간은 운영 코드에 `Waiter`/`Sleeper` 주입이 필요하다(대기 지점 약 15곳). 이득은 약 10초(합산의 10%)인데 `HandoverSender`·`ChunkRouter` 처럼 장애 이력이 있는 동시성 코드의 대기 의미를 바꾼다. 비용과 위험이 이득보다 커서 하지 않는다.
- 시한 값을 줄이는 쪽(`drainEndpoint`, `finalDrainTimeout`, `originChunkWait`, `waits.poll`)은 가능하지만 "시한을 안 세면 넘기기 전에 돌아온다" 같은 검증이 일부러 잡은 비율이라, 케이스마다 읽고 비율을 지키며 줄여야 한다. 폭은 클래스당 0.1~0.5초.
- 새 코드에서 대기를 만들 때는 처음부터 주입 지점을 두는 편이 낫다. 시범을 한다면 위험이 가장 낮은 `HandoverReceiver`·`HandoverSender` 한 쌍.

## 결론

- 속도 목적으로 더 줄일 안전한 곳이 없다. 총 시간의 25%는 컨텍스트 기동이고 나머지 케이스 시간에 안전하게 줄일 고정 대기가 없다.
- 실제 시간을 줄이려면 설계 결정이 필요하다: (1) 음성 관찰을 "상태 전이가 일어났다"는 긍정 신호로 바꾸는 서비스 쪽 훅, (2) 시한 입력 값의 축소, (3) 컨텍스트 종류를 줄이는 `OutboxCommitKickIT` 의 `kick` 설정 방식 변경(`src/main` 포함). 셋 다 이번 범위 밖이다.

## 측정 한계

1회 전체 측정이다. 반복 편차는 약 10초(같은 코드 134/144초)라 작은 클래스 사이 순위는 믿을 수 없다. 클래스 비용(suite − 케이스 합)은 같은 값을 3회 재측정했을 때 `OutboxCommitKickIT` 4.01/4.24/4.04초로 안정적이었다.

## 되돌리는 신호

- 컨텍스트 종류가 늘어 클래스 비용 합이 눈에 띄게 커지면(현재 약 25초) `testing.md` 의 "컨텍스트를 가르지 않는다" 규칙을 다시 점검한다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

- 후속 이슈는 만들지 않았다. 위 결론의 설계 결정 셋(긍정 신호 훅, 시한 입력 값 축소, `kick` 설정 방식 변경)은 이번 범위 밖으로 남겼고 이 문서가 그 근거의 기록이다.
- 이슈 본문의 제약(실패 시 폴링 상한과 「아무 일도 안 일어남」을 보는 음성 관찰의 최소 시간은 줄이지 않는다, `src/main`은 건드리지 않는다, 효과가 노이즈(약 10초) 안이면 하지 않고 이유를 남긴다)을 그대로 지켰다.
