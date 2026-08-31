# PRO-34 이슈 지도

갱신: 2026-08-19

> 초안 ID와 Linear APP 번호의 대응을 관리한다. 상태·담당·일정은 Linear에서만 관리한다.

## 구현 순서

~~~mermaid
flowchart LR
    I01["I01 server<br/>projection·checkpoint·outbox"] --> I02["I02 server<br/>Notifier·receipt"]
    I01 --> I05["I05 server<br/>권한·invalidation"]
    I02 --> I05
    I05 --> I03["I03 web<br/>Viewer 수렴"]
    I05 --> I04["I04 web<br/>Notifier UI"]
~~~

## 초안

| 초안 | 제품 결과 | 대상 레포 | 선행 초안 | Linear |
|---|---|---|---|---|
| [PRO-34-I01](issues/PRO-34-I01-projection-checkpoint-outbox.md) | ordered source를 재구축 가능한 Viewer와 durable outbound로 투영 | heymoa-server | 없음 | 미발행 |
| [PRO-34-I02](issues/PRO-34-I02-notifier-policy-delivery.md) | 공용 policy와 사용자별 알림·receipt를 중복 없이 관리 | heymoa-server | I01 | 미발행 |
| [PRO-34-I03](issues/PRO-34-I03-viewer-snapshot-recovery.md) | web이 delivery gap을 snapshot으로 복구 | heymoa-web | I01, I05 | 미발행 |
| [PRO-34-I04](issues/PRO-34-I04-notifier-ui-receipt.md) | 사용자가 Notifier 설정과 개인 알림을 다룸 | heymoa-web | I02, I05 | 미발행 |
| [PRO-34-I05](issues/PRO-34-I05-permission-invalidation.md) | 권한 상실·삭제·종료 뒤 새 전달과 rebuild를 차단 | heymoa-server | I01, I02 | 미발행 |

## 착수 조건

| 초안 | 먼저 닫아야 할 결정·실측 |
|---|---|
| PRO-34-I01 | PRO-33 CandidateChangePublished와 snapshot cutoff 계약 확정 |
| PRO-34-I02 | 실제 사용자 자료로 Notifier 허용 event type 확정. 없으면 policy·receipt까지만 구현 |
| PRO-34-I03 | 기존 meeting WebSocket의 구독·queue·fan-out 실측 |
| PRO-34-I04 | 공용 policy 변경 권한을 회의 시작자에게 둘지 확정 |
