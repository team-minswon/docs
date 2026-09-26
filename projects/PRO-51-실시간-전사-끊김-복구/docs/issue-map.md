# 이슈 지도

> 이 문서는 검토된 초안 ID와 Linear APP 번호의 대응을 관리합니다. 상태·담당·일정은 Linear에서만 관리합니다.

## 구현 순서

아래 표가 관계의 정본입니다. Mermaid는 표를 읽기 쉽게 그린 것입니다.

```mermaid
flowchart LR
    I01["I01 · server 세션·부착"] --> I02["I02 · 리스 기준 종료"]
    I01 --> I03["I03 · 60초 · 같은 탭 시작"]
    I01 --> I04["I04 · 끊겨도 문장 마무리"]
    I01 --> I05["I05 · Soniox 갈래"]
    I01 --> I08["I08 · 끊긴 시간 축"]
    I04 --> I06["I06 · 전사 공백 기록"]
    I05 --> I06
    I02 --> I07["I07 · server 로그"]
    I04 --> I07
    I05 --> I07
    I01 --> I09["I09 · web 재부착"]
    I09 --> I10["I10 · 끊김 화면 · 30초"]
    I09 --> I11["I11 · 가장 새 3초"]
    I09 --> I12["I12 · 디스크 끄기"]
    I03 --> I12
    I09 --> I13["I13 · 멈춤 알림 · 공백 줄"]
    I06 --> I13
    I10 --> I14["I14 · web 로그"]
    I07 --> I14
```

## 초안

| 초안 | 제품 결과 | 대상 레포 | 선행 초안 | Linear |
|---|---|---|---|---|
| [`PRO-51-I01`](issues/PRO-51-I01-server-redesign-base.md) | 끊겨도 세션이 끝나지 않고 같은 녹음에 다시 붙는다 | heymoa-server | 없음 | [APP-696](https://linear.app/minswon/issue/APP-696) |
| [`PRO-51-I02`](issues/PRO-51-I02-lease-based-meeting-end.md) | 끊긴 녹음이 회의 종료를 막지 않고 종료 뒤 발화가 ai 경계를 깨지 않는다 | heymoa-server | I01 | [APP-697](https://linear.app/minswon/issue/APP-697) |
| [`PRO-51-I03`](issues/PRO-51-I03-abandon-and-same-tab-start.md) | 끊긴 세션을 60초에 닫고 같은 탭의 새 녹음은 409 가 없다 | heymoa-server | I01 | [APP-698](https://linear.app/minswon/issue/APP-698) |
| [`PRO-51-I04`](issues/PRO-51-I04-provider-finish-on-detach.md) | 끊김·배포에서 걸친 문장을 잃지 않는다 | heymoa-server | I01 | [APP-699](https://linear.app/minswon/issue/APP-699) |
| [`PRO-51-I05`](issues/PRO-51-I05-soniox-branch-tuning.md) | 업체 멈춤을 제때 알리고 재연결이 몰리지 않는다 | heymoa-server | I01 | [APP-700](https://linear.app/minswon/issue/APP-700) |
| [`PRO-51-I06`](issues/PRO-51-I06-transcript-gaps.md) | 전사가 빈 구간을 조회할 수 있다 | heymoa-server | I04, I05 | [APP-701](https://linear.app/minswon/issue/APP-701) |
| [`PRO-51-I07`](issues/PRO-51-I07-server-recording-logs.md) | 한 녹음의 끊김과 유실 위험을 로그로 되짚는다 | heymoa-server | I02, I04, I05 | [APP-702](https://linear.app/minswon/issue/APP-702) |
| [`PRO-51-I08`](issues/PRO-51-I08-new-session-origin.md) | 끊겨 멈춘 시간이 회의 축에 남는다 | heymoa-server | I01 | [APP-703](https://linear.app/minswon/issue/APP-703) |
| [`PRO-51-I09`](issues/PRO-51-I09-web-redesign-base.md) | 브라우저가 같은 세션에 다시 붙어 이어 보낸다 | heymoa-web | I01 | [APP-704](https://linear.app/minswon/issue/APP-704) |
| [`PRO-51-I10`](issues/PRO-51-I10-disconnect-notice-and-window.md) | 끊김을 5초에 알리고 30초에 멈춘다 | heymoa-web | I09 | [APP-705](https://linear.app/minswon/issue/APP-705) |
| [`PRO-51-I11`](issues/PRO-51-I11-newest-three-seconds.md) | 다시 붙은 직후 문장이 전사된다 | heymoa-web | I09 | [APP-706](https://linear.app/minswon/issue/APP-706) |
| [`PRO-51-I12`](issues/PRO-51-I12-drop-disk-store.md) | 기기에 음성이 남지 않고 새로고침 뒤 곧바로 녹음된다 | heymoa-web | I09, I03 | [APP-707](https://linear.app/minswon/issue/APP-707) |
| [`PRO-51-I13`](issues/PRO-51-I13-provider-notice-and-gap-rows.md) | 받아쓰기 멈춤과 빈 구간이 사실대로 보인다 | heymoa-web | I09, I06 | [APP-708](https://linear.app/minswon/issue/APP-708) |
| [`PRO-51-I14`](issues/PRO-51-I14-web-recording-logs.md) | 브라우저 쪽 끊김 흐름이 server 로그와 콘솔에 남는다 | heymoa-web | I10, I07 | [APP-709](https://linear.app/minswon/issue/APP-709) |

## 착수 조건

| 초안 | 먼저 닫아야 할 결정·실측 |
|---|---|
| 프로젝트 마감 | Soniox 동시 한도 상향 요청([D-19](결정.md#d-19)). 운영 배포는 따로 승인 |
