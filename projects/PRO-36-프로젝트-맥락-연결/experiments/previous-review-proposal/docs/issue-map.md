# PRO-33 이슈 지도

> 이 문서는 검토된 초안 ID와 Linear APP 번호의 대응을 관리한다. 상태·담당·일정은 Linear에서만 관리한다.

## 구현 순서

아래 표가 관계의 정본이다.

```mermaid
flowchart LR
    I01["I01 후보 정본·계약"] --> I02["I02 AI 맥락 조립"]
    I02 --> I12["I12 AI StateGraph"]
    I12 --> I13["I13 AI 후보 전달"]
    I12 --> I14["I14 AI 평가·회귀"]
    I01 --> I03["I03 후보 수신·발행"]
    I13 --> I03
    I03 --> I04["I04 실시간 Viewer"]
    I01 --> I05["I05 검토·확정"]
    I03 --> I05
    I05 --> I06["I06 회의 후 검토 UI"]
    I05 --> I07["I07 프로젝트 현재 기억 UI"]
    I05 --> I11["I11 기존 확정 결과 이관"]
```

## 초안

| 초안 | 제품 결과 | 대상 레포 | 선행 초안 | Linear |
|---|---|---|---|---|
| [`PRO-33-I01`](issues/PRO-33-I01-candidate-memory-contract.md) | 후보·수정·확정본을 구분하는 정본과 계약 | `heymoa-server` | 없음 | 미발행 |
| [`PRO-33-I02`](issues/PRO-33-I02-final-transcript-workflow.md) | final 전사를 후보 생성용 맥락으로 조립 | `heymoa-ai` | I01 | 미발행 |
| [`PRO-33-I12`](issues/PRO-33-I12-candidate-stategraph.md) | 근거 있는 후보 차이를 StateGraph로 생성 | `heymoa-ai` | I02 | 미발행 |
| [`PRO-33-I13`](issues/PRO-33-I13-candidate-delivery.md) | 후보 차이를 계약에 맞게 재시도 전달 | `heymoa-ai` | I01, I12 | 미발행 |
| [`PRO-33-I14`](issues/PRO-33-I14-ai-evaluation-gate.md) | 실제 회의 품질·시간·토큰 회귀 판정 | `heymoa-ai` | I12 | 미발행 |
| [`PRO-33-I03`](issues/PRO-33-I03-candidate-ingestion-publish.md) | 후보를 멱등 저장하고 Viewer에 유실 없이 발행 | `heymoa-server` | I01, I13 | 미발행 |
| [`PRO-33-I04`](issues/PRO-33-I04-live-candidate-viewer.md) | 회의 중 후보·근거·처리 상태를 공동 Viewer에서 확인 | `heymoa-web` | I03 | 미발행 |
| [`PRO-33-I05`](issues/PRO-33-I05-review-approval-memory.md) | 회의 결과 묶음을 원자적으로 확정해 현재 기억을 갱신 | `heymoa-server` | I01, I03 | 미발행 |
| [`PRO-33-I06`](issues/PRO-33-I06-post-meeting-review-ui.md) | 회의 후 후보를 수정·기각·확정 | `heymoa-web` | I05 | 미발행 |
| [`PRO-33-I07`](issues/PRO-33-I07-project-current-memory-ui.md) | 프로젝트 홈에서 확정된 현재 상태와 근거를 확인 | `heymoa-web` | I05 | 미발행 |
| [`PRO-33-I11`](issues/PRO-33-I11-confirmed-results-migration.md) | 사람이 확인한 기존 회의 결과만 새 기억으로 이관 | `heymoa-server` | I05 | 미발행 |

## 분리한 초안

| 기존 초안 | 이동 대상 | 이유 |
|---|---|---|
| PRO-33-I08 | PRO-34-I01 | 첨부 저장·수명주기를 독립 프로젝트로 분리 |
| PRO-33-I09 | PRO-34-I03 | 첨부 구간·근거 연결을 독립 프로젝트로 분리 |
| PRO-33-I10 | PRO-34-I02·I04 | 파일 추가와 근거 열람을 다른 화면·되돌림 단위로 분리 |

## 착수 조건

| 초안 | 먼저 닫아야 할 결정·실측 |
|---|---|
| I01 | 상태·ERD·계약 프로젝트 문서 검토 |
| I11 | 기존 데이터에서 `사람 확인`을 판별할 수 있는 정보 확인 |
