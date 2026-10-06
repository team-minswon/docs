# 이슈 지도

> 이 문서는 검토된 초안 ID와 Linear APP 번호의 대응을 관리합니다. 상태·담당·일정은
> Linear에서만 관리합니다.

이슈는 레포마다 하나, 모두 셋이다. 이슈 수를 일부러 최소로 잡았다. 계약 미러는 발행자인 server 초안에 묶고, 측정은 ai 초안에 넣었다. ai 초안이 크다는 것은 알고 있고, spec에서 PR 하나로 리뷰하기 어렵다고 판단될 때만 자식 이슈로 나눈다.

## 구현 순서

아래 표가 관계의 정본입니다. Mermaid는 표를 읽기 쉽게 그린 것이므로 표가 바뀌면 함께
갱신합니다.

```mermaid
flowchart LR
    I01["PRO-56-I01 · server<br/>내부 쓰기 경로 · 턴 노트 상태 · 계약"] --> I02["PRO-56-I02 · ai<br/>heymoa provider · 상태별 컨텍스트"]
    I02 --> I03["PRO-56-I03 · web<br/>승인한 변경의 화면 반영"]
```

승인 카드를 여러 건 묶기로 정하면 web이 묶인 카드 모양을 먼저 받아야 하므로, 그때 I02와 I03의 순서를 다시 건다. 사이클은 없다.

## 초안

| 초안 | 제품 결과 | 대상 레포 | 선행 초안 | Linear |
|---|---|---|---|---|
| [`PRO-56-I01`](issues/PRO-56-I01-server-internal-writes-and-note-states.md) | ai가 승인받은 쓰기를 요청자 이름으로 server에 보내고, 턴에 노트 상태가 실린다 | heymoa-server | 없음 | 미발행 |
| [`PRO-56-I02`](issues/PRO-56-I02-ai-heymoa-provider-and-context-layers.md) | 에이전트가 대화에서 요청받은 변경을 승인 뒤 반영하고, 노트 상태에 맞춰 답한다 | heymoa-ai | PRO-56-I01 | 미발행 |
| [`PRO-56-I03`](issues/PRO-56-I03-web-refresh-after-approved-writes.md) | 승인한 변경이 열려 있는 화면에 새로고침 없이 보인다 | heymoa-web | PRO-56-I02 | 미발행 |

## 착수 조건

| 초안 | 먼저 닫아야 할 결정·실측 |
|---|---|
| PRO-56-I01 | 계약 §3 변경에 대한 server 담당의 동의(docs 검토 PR). 개인 문답 제품 정의 수정 문장(`product/` 담당) |
| PRO-56-I02 | 승인 카드 묶기 여부와 성공을 web에 알리는 방식(spec, I03과 함께) |
| PRO-56-I03 | 위와 같은 두 결정 |
