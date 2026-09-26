# 이슈 지도

> 이 문서는 검토된 초안 ID와 Linear APP 번호의 대응을 관리합니다. 상태·담당·일정은 Linear에서만 관리합니다.
>
> **2026-09-26 이슈 14개를 6개로 합쳤다.** 같은 파일을 만지고 같은 시험으로 검증되는 초안끼리 묶었다. 초안 파일(`issues/`)은 검토 기록으로 그대로 두고, 이 표가 어느 APP 에 들어갔는지를 든다. 합쳐진 APP 번호는 Linear 에서 중복(Duplicate)으로 닫혔고 번호는 다시 쓰지 않는다.

## 구현 순서

```mermaid
flowchart LR
    subgraph SRV["heymoa-server — PR 은 PRO → dev 하나"]
        A696["APP-696<br/>세션·부착 이관"]
        A697["APP-697<br/>세션 수명 · 로그"]
        A699["APP-699<br/>전사 연속성"]
    end
    subgraph WEB["heymoa-web — 로컬 squash"]
        A704["APP-704<br/>재부착 이관"]
        A705["APP-705<br/>끊김 경험 · 로그"]
        A706["APP-706<br/>재부착 뒤 전사"]
    end
    A696 --> A697
    A696 --> A699
    A696 --> A704
    A704 --> A705
    A697 --> A705
    A704 --> A706
    A699 --> A706
```

## 이슈

| APP | 대상 | 제품 결과 | 들어간 초안 | 선행 |
|---|---|---|---|---|
| [APP-696](https://linear.app/minswon/issue/APP-696) | heymoa-server | 끊겨도 세션이 끝나지 않고 같은 녹음에 다시 붙는다 | I01 | 없음 |
| [APP-697](https://linear.app/minswon/issue/APP-697) | heymoa-server | 끊긴 녹음이 종료를 막지 않고, 60초에 정리되며, 끊김이 로그로 남는다 | I02 · I03 · I07 · I08 | APP-696 |
| [APP-699](https://linear.app/minswon/issue/APP-699) | heymoa-server | 끊김·배포 앞뒤 글자를 잃지 않고 빈 구간이 기록된다 | I04 · I05 · I06 | APP-696 |
| [APP-704](https://linear.app/minswon/issue/APP-704) | heymoa-web | 브라우저가 같은 세션에 다시 붙어 이어 보낸다 | I09 | APP-696 |
| [APP-705](https://linear.app/minswon/issue/APP-705) | heymoa-web | 끊김을 5초에 알리고 30초에 멈추며, 기기에 음성이 남지 않는다 | I10 · I12 · I14 | APP-704, APP-697 |
| [APP-706](https://linear.app/minswon/issue/APP-706) | heymoa-web | 다시 붙은 직후 문장이 전사되고 빈 구간이 보인다 | I11 · I13 | APP-704, APP-699 |

## 초안 → APP

| 초안 | 제목 | APP |
|---|---|---|
| [`PRO-51-I01`](issues/PRO-51-I01-server-redesign-base.md) | 세션·부착 구조 이관 | APP-696 |
| [`PRO-51-I02`](issues/PRO-51-I02-lease-based-meeting-end.md) | 리스 기준 종료 | APP-697 |
| [`PRO-51-I03`](issues/PRO-51-I03-abandon-and-same-tab-start.md) | 60초 정리 · 같은 탭 시작 | APP-697 (APP-698 닫힘) |
| [`PRO-51-I04`](issues/PRO-51-I04-provider-finish-on-detach.md) | 끊겨도 문장 마무리 | APP-699 |
| [`PRO-51-I05`](issues/PRO-51-I05-soniox-branch-tuning.md) | Soniox 갈래 | APP-699 (APP-700 닫힘) |
| [`PRO-51-I06`](issues/PRO-51-I06-transcript-gaps.md) | 전사 공백 기록 | APP-699 (APP-701 닫힘) |
| [`PRO-51-I07`](issues/PRO-51-I07-server-recording-logs.md) | server 로그 | APP-697 (APP-702 닫힘) |
| [`PRO-51-I08`](issues/PRO-51-I08-new-session-origin.md) | 끊긴 시간 LOST | APP-697 (APP-703 닫힘) |
| [`PRO-51-I09`](issues/PRO-51-I09-web-redesign-base.md) | web 재부착 이관 | APP-704 |
| [`PRO-51-I10`](issues/PRO-51-I10-disconnect-notice-and-window.md) | 끊김 알림 · 30초 | APP-705 |
| [`PRO-51-I11`](issues/PRO-51-I11-newest-three-seconds.md) | 가장 새 3초 | APP-706 |
| [`PRO-51-I12`](issues/PRO-51-I12-drop-disk-store.md) | 디스크 보관 제거 | APP-705 (APP-707 닫힘) |
| [`PRO-51-I13`](issues/PRO-51-I13-provider-notice-and-gap-rows.md) | 멈춤 알림 · 공백 줄 | APP-706 (APP-708 닫힘) |
| [`PRO-51-I14`](issues/PRO-51-I14-web-recording-logs.md) | web 로그 | APP-705 (APP-709 닫힘) |

## 착수 조건

| 대상 | 먼저 닫아야 할 것 |
|---|---|
| 운영 배포 | Soniox 동시 한도 상향 요청([D-19](결정.md#d-19)), 배포는 따로 승인 |
