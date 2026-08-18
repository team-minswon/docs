# PRO-33 이슈 지도

> 이 문서는 검토된 초안 ID와 Linear APP 번호의 대응을 관리한다. 상태·담당·일정은 Linear에서만 관리한다.

## 구현 순서

아래 표가 관계의 정본이다.

```mermaid
flowchart LR
    I01["I01 후보 정본·계약"] --> I02["I02 AI 후보 workflow"]
    I01 --> I03["I03 후보 수신·발행"]
    I02 --> I03
    I03 --> I04["I04 실시간 Viewer"]
    I01 --> I05["I05 검토·확정"]
    I03 --> I05
    I05 --> I06["I06 회의 후 검토 UI"]
    I05 --> I07["I07 프로젝트 현재 기억 UI"]
    I01 --> I08["I08 첨부 수명주기"]
    I02 --> I09["I09 첨부 구간·근거"]
    I08 --> I09
    I06 --> I10["I10 첨부 UI·근거 이동"]
    I08 --> I10
    I09 --> I10
    I05 --> I11["I11 기존 확정 결과 이관"]
```

## 초안

| 초안 | 제품 결과 | 대상 레포 | 선행 초안 | Linear |
|---|---|---|---|---|
| [`PRO-33-I01`](issues/PRO-33-I01-candidate-memory-contract.md) | 후보·수정·확정본을 구분하는 정본과 계약 | `heymoa-server` | 없음 | 미발행 |
| [`PRO-33-I02`](issues/PRO-33-I02-final-transcript-workflow.md) | final 전사를 근거 있는 후보 차이로 변환 | `heymoa-ai` | I01 | 미발행 |
| [`PRO-33-I03`](issues/PRO-33-I03-candidate-ingestion-publish.md) | 후보를 멱등 저장하고 Viewer에 유실 없이 발행 | `heymoa-server` | I01, I02 | 미발행 |
| [`PRO-33-I04`](issues/PRO-33-I04-live-candidate-viewer.md) | 회의 중 후보·근거·처리 상태를 공동 Viewer에서 확인 | `heymoa-web` | I03 | 미발행 |
| [`PRO-33-I05`](issues/PRO-33-I05-review-approval-memory.md) | 회의 결과 묶음을 원자적으로 확정해 현재 기억을 갱신 | `heymoa-server` | I01, I03 | 미발행 |
| [`PRO-33-I06`](issues/PRO-33-I06-post-meeting-review-ui.md) | 회의 후 후보를 수정·기각·확정 | `heymoa-web` | I05 | 미발행 |
| [`PRO-33-I07`](issues/PRO-33-I07-project-current-memory-ui.md) | 프로젝트 홈에서 확정된 현재 상태와 근거를 확인 | `heymoa-web` | I05 | 미발행 |
| [`PRO-33-I08`](issues/PRO-33-I08-attachment-lifecycle.md) | 선택 첨부를 권한·버전·삭제 경계 안에서 보관 | `heymoa-server` | I01 | 미발행 |
| [`PRO-33-I09`](issues/PRO-33-I09-attachment-passage-evidence.md) | 읽을 수 있는 첨부만 구간화해 후보 근거로 사용 | `heymoa-ai` | I02, I08 | 미발행 |
| [`PRO-33-I10`](issues/PRO-33-I10-attachment-review-ui.md) | 회의 준비·검토에서 첨부 상태와 근거 위치를 확인 | `heymoa-web` | I06, I08, I09 | 미발행 |
| [`PRO-33-I11`](issues/PRO-33-I11-confirmed-results-migration.md) | 사람이 확인한 기존 회의 결과만 새 기억으로 이관 | `heymoa-server` | I05 | 미발행 |

## 착수 조건

| 초안 | 먼저 닫아야 할 결정·실측 |
|---|---|
| I01 | 상태·ERD·계약 프로젝트 문서 검토 |
| I08 | 첨부 원본 저장 방식과 상태 정본 결정 |
| I09 | 첨부 구간 평가셋의 사람 기준선 확보 |
| I11 | 기존 데이터에서 `사람 확인`을 판별할 수 있는 정보 확인 |
