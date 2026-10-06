# 이슈 지도

> 이 문서는 검토된 초안 ID와 Linear APP 번호의 대응을 관리합니다. 상태·담당·일정은
> Linear에서만 관리합니다.

이슈는 넷이다. 이슈 수는 일부러 최소로 잡았다. 계약 미러는 발행자인 server 초안에 묶었다. ai는 두 초안으로 나눴는데, 크기 때문이 아니라 시작 시점과 되돌리는 단위가 달라서다. 구조 개편(I02)은 server 없이 지금 시작할 수 있고, 잘못되면 첫 글자 지연과 답 품질이 나빠진다. heymoa 쓰기(I04)는 server 경로가 있어야 하고, 잘못되면 쓰기 스위치만 끄면 된다. 하나로 묶으면 구조 개편이 server를 기다리고, 구조만 되돌릴 때 쓰기 기능까지 함께 사라진다.

## 구현 순서

아래 표가 관계의 정본입니다. Mermaid는 표를 읽기 쉽게 그린 것이므로 표가 바뀌면 함께
갱신합니다.

```mermaid
flowchart LR
    I01["PRO-56-I01 · server<br/>내부 쓰기 경로 · 턴 노트 상태 · 계약"] --> I04["PRO-56-I04 · ai<br/>heymoa 쓰기 provider"]
    I02["PRO-56-I02 · ai<br/>상태별 컨텍스트 · 지시문 층"] --> I04
    I04 --> I03["PRO-56-I03 · web<br/>승인한 변경의 화면 반영"]
```

I01과 I02는 나란히 시작한다. 승인 카드를 여러 건 묶기로 정하면 web이 묶인 카드 모양을 먼저 받아야 하므로, 그때 I04와 I03의 순서를 다시 건다. 사이클은 없다.

## 초안

| 초안 | 제품 결과 | 대상 레포 | 선행 초안 | Linear |
|---|---|---|---|---|
| [`PRO-56-I01`](issues/PRO-56-I01-server-internal-writes-and-note-states.md) | ai가 승인받은 쓰기를 요청자 이름으로 server에 보내고, 턴에 노트 상태가 실린다 | heymoa-server | 없음 | [APP-927](https://linear.app/minswon/issue/APP-927) |
| [`PRO-56-I02`](issues/PRO-56-I02-ai-state-context-layers.md) | 에이전트가 노트 상태에 맞는 자료와 안내로 답하고, 도구 목록은 상태와 무관하게 같다 | heymoa-ai | 없음 | [APP-928](https://linear.app/minswon/issue/APP-928) |
| [`PRO-56-I04`](issues/PRO-56-I04-ai-heymoa-write-provider.md) | 에이전트가 대화에서 요청받은 변경을 승인 뒤 반영하고, 거절되면 이유를 알린다 | heymoa-ai | PRO-56-I01, PRO-56-I02 | [APP-929](https://linear.app/minswon/issue/APP-929) |
| [`PRO-56-I03`](issues/PRO-56-I03-web-refresh-after-approved-writes.md) | 승인한 변경이 열려 있는 화면에 새로고침 없이 보이고, 승인 카드가 무엇이 바뀌는지 보여 준다 | heymoa-web | PRO-56-I04 | [APP-930](https://linear.app/minswon/issue/APP-930) |

## 착수 조건

| 초안 | 먼저 닫아야 할 결정·실측 |
|---|---|
| PRO-56-I01 | 계약 §3 변경에 대한 server 담당의 동의(docs 검토 PR). 개인 문답 제품 정의 수정 문장(`product/` 담당) |
| PRO-56-I02 | 바꾸기 전 첫 글자 지연과 캐시 비율의 기준선 측정 |
| PRO-56-I04 | 승인 카드 묶기 여부와 성공을 web에 알리는 방식(spec, I03과 함께) |
| PRO-56-I03 | 위와 같은 두 결정 |
