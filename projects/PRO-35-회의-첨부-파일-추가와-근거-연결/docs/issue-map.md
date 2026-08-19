# PRO-35 이슈 지도

갱신: 2026-08-19

> 상태·담당·일정은 Linear에서 관리한다. 여기서는 검토할 초안 ID와 구현 순서만 다룬다.

```mermaid
flowchart LR
    I01["I01 server 업로드·수명주기"] --> I02["I02 web 추가·상태"]
    I01 --> I03["I03 ai 구간·근거"]
    I02 --> I04["I04 web 근거 열기"]
    I03 --> I04
    P33["PRO-33 후보·검토 계약"] -.-> I03
    P34["PRO-34 판정 검토"] -.-> I04
```

| 초안 | 제품 결과 | 대상 레포 | 선행 초안 | Linear |
|---|---|---|---|---|
| [`PRO-35-I01`](issues/PRO-35-I01-attachment-lifecycle.md) | 권한 있는 파일을 버전·상태·삭제 규칙으로 관리 | `heymoa-server` | 없음 | [APP-437](https://linear.app/minswon/issue/APP-437) |
| [`PRO-35-I02`](issues/PRO-35-I02-attachment-input-ui.md) | 회의 준비에서 파일을 추가·제거하고 처리 상태 확인 | `heymoa-web` | I01 | [APP-438](https://linear.app/minswon/issue/APP-438) |
| [`PRO-35-I03`](issues/PRO-35-I03-passage-evidence.md) | 권한 있는 버전을 구간화해 AI 근거로 연결 | `heymoa-ai` | I01, PRO-33-I03 | [APP-439](https://linear.app/minswon/issue/APP-439) |
| [`PRO-35-I04`](issues/PRO-35-I04-evidence-review-ui.md) | 검토 중 파일·버전·위치 근거 열기 | `heymoa-web` | I02, I03, PRO-34-I04 | [APP-440](https://linear.app/minswon/issue/APP-440) |

## 착수 조건

| 초안 | 먼저 닫아야 할 결정·검증 |
|---|---|
| I01 | 현재 파일 처리 경로와 저장·복구 소유권 확인 |
| I03 | 지원 파일 형식·크기와 PRO-33 근거 계약 확정 |

저장소 종류만을 위한 `infra` 이슈는 만들지 않는다. 현재 경로로 충족할 수 없는 운영 변경이 확인될 때만 분리한다.
