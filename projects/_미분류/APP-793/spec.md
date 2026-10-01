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

## 속도는 확인하지 못했다

전체 합산이 119.6초와 134.0초로 두 번 잰 값이 서로 달랐다(기준 126.2초). 단일 IT로 잰 컨테이너 튜닝도 차이가 없었다(12.1~12.5초 대 12.6~14.3초). 이 PR의 이득은 읽기·충돌·클래스 단위 재실행이지 실행 시간이 아니다. 시간을 줄이려면 먼저 전체 스위트에서 `TRUNCATE` 총량과 컨텍스트 기동을 실측해야 한다.

## 남은 후보 — 운영 코드를 건드려야 한다

판단(분기·정책·상태 전이)과 DB·외부 호출이 한 클래스에 섞여 IT로만 검증되는 곳이다. 판단만 순수 함수로 빼고 락·DML·flush·이벤트 발행 순서는 서비스에 그대로 둔다.

**S 등급 다섯 곳은 [APP-798](../APP-798/spec.md)에서 끝냈다**(`ReplaceNoteParticipantsService`, `CreateWorkspaceInvitationService`, `AssembleDiarizationJobService`, `SettleAgentChatTurnHandler`, `EndMeetingService`). 남은 것은 다음이다. **이슈는 아직 만들지 않았다.**

| 난이도 | 대상 | 뺄 것 | 지킬 순서 |
|---|---|---|---|
| M | `StartTranscriptionSessionService` | 열린 세션 인수 판정(재사용/끊김/이미 녹음 중) | 판정 → `interrupt` → `flush` → `startMeetingBy` → `save`, 노트 락 → 세션 락 |
| M | `FailStaleAgentChatTurnsService` | 정산·타임아웃·건너뜀 판정(시간 경계 행렬) | 맵 갱신이 판정 전, 읽기 실패 단락 처리 |
| M | `ToolApprovalResolutionHandler` | 404 → 403 → 멤버십 → 턴 사다리 | **404와 403의 선후가 바뀌면 보안 회귀** — 순서 테스트를 단위에 둔다 |
| M | `GetAgentChatMessagesService`, `PersistTranscriptSegmentHandler` | 라이브 상태 파생, 늦은 발화 판정 | 단일 스냅샷, 락 안에서 로그 |

`OpenApi3Normalizer.kt`(956줄)는 테스트가 아니라 main 지원 코드라 먼저 나눠야 하고, 그 뒤에야 `OpenApi3NormalizerTest`(731줄)를 쪼갠다.

## 되돌리는 신호

- 분리한 `TranscriptionStreamHandler*Test`에서 한 쪽만 플레이크가 나면 Support의 `eventually`·시계 공유를 의심한다.
- 병렬 기동 뒤 컨테이너 기동 실패가 간헐적으로 나면 `support/TestContainers.kt`를 직렬로 되돌린다.
