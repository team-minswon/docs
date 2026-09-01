# PRO-33 이슈 지도

갱신: 2026-09-01

> 이 표가 초안 의존 관계의 정본이다. 상태·담당·일정은 Linear에서 관리한다.

## 구현 순서

```mermaid
flowchart LR
    I01["I01 · final 입력 계약"] --> I02["I02 · 실시간 분류·판정"]
    I01 --> I03["I03 · 후보 저장·event"]
    I02 --> I03
    I02 --> I04["I04 · 회의 후 재분류"]
    I03 --> I04
    I03 --> I06["I06 · 후보 조회·전달"]
    I04 --> I06
    I06 --> I05["I05 · 후보·차이 표시"]
```

## 초안

| 초안 | 제품 결과 | 대상 레포 | 선행 초안 | Linear |
|---|---|---|---|---|
| [PRO-33-I01](issues/PRO-33-I01-live-input-boundary.md) | final 전사 입력의 순서·멱등 경계 | heymoa-server | 없음 | [APP-429](https://linear.app/minswon/issue/APP-429) |
| [PRO-33-I02](issues/PRO-33-I02-realtime-context-workflow.md) | 실시간 맥락 분류·판정 workflow | heymoa-ai | I01 | [APP-430](https://linear.app/minswon/issue/APP-430) |
| [PRO-33-I03](issues/PRO-33-I03-candidate-store-publish.md) | 후보·근거·revision 저장과 event 발행 | heymoa-server | I01, I02 | [APP-431](https://linear.app/minswon/issue/APP-431) |
| [PRO-33-I04](issues/PRO-33-I04-postprocessing-lane.md) | 전체 전사 재분류와 차이 산출 | heymoa-ai | I02, I03 | [APP-433](https://linear.app/minswon/issue/APP-433) |
| [PRO-33-I05](issues/PRO-33-I05-candidate-diff-ui.md) | 회의 중 후보와 후처리 차이 확인 | heymoa-web | I06 | [APP-445](https://linear.app/minswon/issue/APP-445) |
| [PRO-33-I06](issues/PRO-33-I06-candidate-delivery.md) | 후보 revision 조회와 실시간 전달 | heymoa-server | I03, I04 | [APP-447](https://linear.app/minswon/issue/APP-447) |

## QA 초안

2026-09-01 배포 덤프에서 회의 셋(전사 2,929 세그먼트 · 후보 211건 · revision 271건)을
대조해 나온 것이다. **지금 고칠 수 있는 계약·처리 방식만** 넣었다. 화면 범위는
`PRO-33-I05`가, 조사 과제는 후속 이슈가 받는다. 셋 다 선행 관계가 없다.

| 초안 | 제품 결과 | 대상 레포 | 선행 초안 | Linear |
|---|---|---|---|---|
| [PRO-33-I07](issues/PRO-33-I07-correction-evidence-direction.md) | 정정 근거가 무엇을 뒤집었는지 가리킨다 | heymoa-ai | 없음 | 미발행 |
| [PRO-33-I08](issues/PRO-33-I08-retraction-operation.md) | 취소된 결정이 철회로 닫힌다 | heymoa-ai | 없음 | 미발행 |
| [PRO-33-I09](issues/PRO-33-I09-revision-history-query.md) | 후보의 수정 이력을 조회한다 | heymoa-server | 없음 | 미발행 |

## 후속으로 미룬 것

초안으로 만들지 않는다. 결정과 조사가 끝난 뒤 별도 이슈로 연다.

| 미룬 것 | 왜 |
|---|---|
| 회의 후 재분류 lane 되살리기 | 접힌 `PRO-33-I04`(APP-433)의 재개다. 접었던 판단의 근거를 확인하고 되살릴지 정하는 것이 먼저다 |
| 후보 선별 회수율 | 선별이 정정 대상을 놓치는지 재는 계측이 먼저다. 재분류 lane이 서면 필요가 줄어든다 |
| 전사 조각 검색을 모델 입력에 싣기 | 색인이 이미 있으나 조각 본문을 모델에게 주지 않는다. 조사 뒤에 범위를 정한다 |
