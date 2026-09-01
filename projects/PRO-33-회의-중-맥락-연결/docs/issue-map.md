# PRO-33 이슈 지도

갱신: 2026-08-31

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

## 발행된 이슈

| 초안 | 제품 결과 | 대상 레포 | 선행 초안 | Linear |
|---|---|---|---|---|
| [PRO-33-I01](issues/PRO-33-I01-live-input-boundary.md) | final 전사 입력의 순서·멱등 경계 | heymoa-server | 없음 | [APP-451](https://linear.app/minswon/issue/APP-451) |
| [PRO-33-I02](issues/PRO-33-I02-realtime-context-workflow.md) | 실시간 맥락 분류·판정 workflow | heymoa-ai | I01 | [APP-452](https://linear.app/minswon/issue/APP-452) |
| [PRO-33-I03](issues/PRO-33-I03-candidate-store-publish.md) | 후보·근거·revision 저장과 event 발행 | heymoa-server | I01, I02 | [APP-453](https://linear.app/minswon/issue/APP-453) |
| [PRO-33-I04](issues/PRO-33-I04-postprocessing-lane.md) | 전체 전사 재분류와 차이 산출 | heymoa-ai | I02, I03 | [APP-458](https://linear.app/minswon/issue/APP-458) |
| [PRO-33-I05](issues/PRO-33-I05-candidate-diff-ui.md) | 회의 중 후보와 후처리 차이 확인 | heymoa-web | I06 | [APP-454](https://linear.app/minswon/issue/APP-454) |
| [PRO-33-I06](issues/PRO-33-I06-candidate-delivery.md) | 후보 revision 조회와 실시간 전달 | heymoa-server | I03, I04 | [APP-459](https://linear.app/minswon/issue/APP-459) |

## 후속 이슈

| Linear | 결과 | 대상 레포 |
|---|---|---|
| [APP-466](https://linear.app/minswon/issue/APP-466) | 실시간 분석 배치 조율과 진행 상태 관리 | heymoa-ai |
| [APP-497](https://linear.app/minswon/issue/APP-497) | 후보 operation 증분 조회 | heymoa-server |
| [APP-506](https://linear.app/minswon/issue/APP-506) | apply 거절 뒤 다음 배치 재개 | heymoa-ai |
| [APP-507](https://linear.app/minswon/issue/APP-507) | apply 거절 사유 보존 | heymoa-server |
| [APP-514](https://linear.app/minswon/issue/APP-514) | 3축 후보 선별과 전사 파생 단위 색인 | heymoa-ai |
| [APP-515](https://linear.app/minswon/issue/APP-515) | 계약 미러의 DocsTest description 안정화 | heymoa-server |
| [APP-522](https://linear.app/minswon/issue/APP-522) | 옛 전사 임베딩 테이블 폐기 | heymoa-ai |
