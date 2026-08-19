# 이슈 지도

갱신: 2026-08-19

> 이 문서는 검토된 초안 ID와 Linear APP 번호의 대응을 관리한다. 상태·담당·일정은 Linear에서만 관리한다.

## 구현 순서

아래 표가 관계의 정본이다. Mermaid는 표를 읽기 쉽게 그린 것이다.

```mermaid
flowchart LR
    I06["PRO-33-I06<br/>기존 계약 실측"] --> I01["PRO-33-I01<br/>확정 브리핑 맥락"]
    I06 --> I02["PRO-33-I02<br/>잠정 사건·관계 제안"]
    I05["PRO-33-I05<br/>AI 골든셋·루브릭"] --> I02
    I01 --> I03["PRO-33-I03<br/>사건 이력·사람 정정"]
    I03 --> I04["PRO-33-I04<br/>복구·종료 인계"]
    I03 --> I08["PRO-33-I08<br/>Viewer 정정"]
    I02 --> I07["PRO-33-I07<br/>회의 후 전체 분석"]
    I04 --> I07
    I01 --> I09["PRO-33-I09<br/>권한·삭제 전파"]
    I04 --> I09
```

## 초안

| 초안 | 제품 결과 | 대상 레포 | 선행 초안 | Linear |
|---|---|---|---|---|
| [`PRO-33-I01`](issues/PRO-33-I01-meeting-context-snapshot.md) | 확정 브리핑의 편집·순서·선택 설정을 회의 시작 맥락으로 고정 | heymoa-server | PRO-33-I06 | 미발행 |
| [`PRO-33-I02`](issues/PRO-33-I02-provisional-event-proposals.md) | 다중 발화의 기여와 기존 지식 관계 후보 제안 | heymoa-ai | PRO-33-I05, PRO-33-I06 | 미발행 |
| [`PRO-33-I03`](issues/PRO-33-I03-event-history-human-corrections.md) | 중복·역순·재분석 후에도 사람 정정 보호 | heymoa-server | PRO-33-I01 | 미발행 |
| [`PRO-33-I04`](issues/PRO-33-I04-close-handoff-recovery.md) | 부분 실패 복구와 revision 기반 종료 인계 | heymoa-server | PRO-33-I03 | 미발행 |
| [`PRO-33-I05`](issues/PRO-33-I05-ai-evaluation-rubric.md) | holdout·prefix replay·재실행 변동 검증 | heymoa-ai | 없음 | 미발행 |
| [`PRO-33-I06`](issues/PRO-33-I06-contract-compatibility-regression.md) | APP-392~395·409의 기존 계약과 확장 경계 실측 | heymoa-server | 없음 | 미발행 |
| [`PRO-33-I07`](issues/PRO-33-I07-post-analysis-handoff-consumer.md) | 종료 인계와 전체 분석의 차이를 최종 검토로 전달 | heymoa-ai | PRO-33-I02, PRO-33-I04 | 미발행 |
| [`PRO-33-I08`](issues/PRO-33-I08-viewer-corrections.md) | 공동 Viewer에서 역할별 사건·안건 정정 | heymoa-web | PRO-33-I03 | 미발행 |
| [`PRO-33-I09`](issues/PRO-33-I09-permission-deletion-propagation.md) | 현재 권한 재검사와 소유·참조 삭제 전파 | heymoa-server | PRO-33-I01, PRO-33-I04 | 미발행 |

## 착수 조건

| 초안 | 먼저 닫아야 할 결정·실측 |
|---|---|
| PRO-33-I01 | 첨부파일 프로젝트의 버전 참조·출처·읽기 상태 계약이 없으면 첨부 소비는 비활성으로 둠 |
| PRO-33-I02 | APP-398 다중 세션 순서 문제를 해결하거나 다중 세션 경로를 차단하고, 사건 누적 종료 조건은 정답 자료로 정함 |
| PRO-33-I03 | 사람 정정에서 고정할 필드를 수정·재분석 사례로 결정 |
| PRO-33-I06 | APP-392~395·409의 현재 코드·계약·배포 상태를 실측하고 확장·변환·대체를 선택 |
