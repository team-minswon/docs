# 회의 분석 흐름 상태 사다리와 승인 등록의 단위 검증

> APP-793 에서 「지금 구조로는 단위로 못 내린다」고 보류한 둘을 다시 보니 풀렸다. 상태 사다리는 입력을 지연 호출로 받는 순수 함수로 빼고, 승인 등록은 운영 코드를 바꾸지 않고 MockK 단위로 검증했다.

- 이슈: [APP-811](https://linear.app/minswon/issue/APP-811) (보류했던 후보: [APP-793](../APP-793/spec.md))
- PR: [heymoa-server#322](https://github.com/team-minswon/heymoa-server/pull/322)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음
- 읽은 문서: server `dev @ ec7cf50c`

## 왜 보류가 풀렸나

APP-793 에서 두 후보를 못 내린다고 한 이유는 「쿼리·파서 연결을 이 IT 만 지킨다」였다. 그 이유는 맞지만 IT 전체를 단위로 옮긴다는 전제에서의 판단이었다. **판단만 빼고 쿼리 단언은 IT 에 남기는** APP-798·800 의 방식으로 보면 풀린다.

## 설계

| 대상 | 방법 |
|---|---|
| `ReadMeetingAnalysisFlowHandler.invoke` (7단계 사다리) | `analysis/application/FlowLadder.decide` 로 판단을 뺐다. 입력은 값이 아니라 **람다(지연 호출)** 라 「앞에서 정해지면 뒤를 조회하지 않는다」가 그대로다 |
| 화자 분리 잡 상태 | `DiarizationProgress`(ABSENT / RUNNING / SUCCEEDED / FAILED). 잡이 있는데 `outcome == null`(진행 중)을 「잡 없음」과 구분해야 한다 — `DiarizationOutcome?` 로는 진행 중 잡이 있는 노트가 `NOT_REQUESTED` 로 바뀐다 |
| `ToolApprovals.register`·`resolve` | 운영 코드 변경 없이 `ToolApprovalsTest`(MockK) 를 더했다 |

**조회 순서·횟수:** legacy → reviews → requests(있을 때만 `statusOf`) → sessions → diarizations → notes. 6단계에 도달하면 `notes.findById` 를 항상 한 번 부른다(`noteEnded()` 가 `&&` 의 왼쪽). 화자 분리가 `FAILED` 이면 노트 조회 전에 끝난다. `statusOf` 는 `GetMeetingAnalysisRequestBodyService` 도 쓰므로 그대로 뒀다.

`DiarizationOutcome` 에 값이 더해지면 `diarizationProgress` 의 `when` 에 `else` 가 없어 컴파일에서 드러난다.

## 검증

- 새 단위 29건: `FlowLadderTest` 18(각 단계가 이기는 경우, 앞 단계 우선 쌍, 앞에서 정해지면 뒤 람다가 불리지 않음을 호출 기록으로 고정), `ToolApprovalsTest` 11(`register` 7, `resolve` 4).
- `FlowLadder` 없이 컴파일 실패(빨강) 확인. `ToolApprovals` 는 운영 코드가 그대로라 곧바로 초록이어서, 누락 검사를 일부러 꺼 누락 케이스 둘이 실패하는 것을 확인한 뒤 원복했다.
- `./gradlew spotlessCheck build` 2,516건 실패 0. codex 적대적 리뷰는 상태값·조회 순서 차이를 찾지 못했고 P3 둘을 반영했다: `SUCCEEDED`·`RUNNING` 경로도 조회 목록을 단언, 승인 대기 시간 테스트가 `createdAt = EPOCH` 를 쓰고 있어 리플렉션으로 30초 전을 넣었다.

## 하지 않은 것

- **IT 는 줄이지 않았다.** `ReadMeetingAnalysisFlowHandlerIT` 4건은 `hasUnsealedMeetingEndedSession` 같은 쿼리를 실제 행으로 읽는 유일한 단언이다.
- `ToolApprovalsIT` 의 `파싱 실패·필수 필드 누락은 warn 후 no-op이다` 는 단위가 필수 필드 누락 한 줄만 덮는다. `json 아님` 파서 연결과 `TurnRows` 의 decision·status 누락은 IT 만 지키므로 그대로 둔다.

## 남은 후보

없다. [APP-793](../APP-793/spec.md) 에서 보류한 후보를 모두 처리했다(상태 사다리와 승인 등록은 이 PR, 나머지는 [APP-798](../APP-798/spec.md)·[APP-800](../APP-800/spec.md)·[APP-799](../APP-799/spec.md)).

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

- 병합: heymoa-server#322 → dev `b02b44eb`. 병합 시점(2026-10-01)에 CI 체크는 아직 대기 중이었다.
- 배포: 병합 시점에는 하지 않았다. 운영 코드를 건드렸으므로 다음 배포 전에 `운영SHA..배포SHA` 범위를 확인해야 한다(이 변경이 함께 나간다).
- 설계와 달라진 것: 이슈 초안은 `DiarizationOutcome?`를 사다리의 입력으로 가정했으나 진행 중 잡을 구분하려고 `DiarizationProgress`를 도입했다(위 설계 표). 그 밖에는 없다.
