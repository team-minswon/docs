# PRO-34 이슈 지도

갱신: 2026-09-11

> 이 문서는 검토된 초안 ID와 Linear APP 번호의 대응을 관리한다. 상태·담당·일정은 Linear에서만 관리한다.

회의 뒤 분석 흐름으로 범위를 넓히면서 새 초안을 만들지 않았다. 확장 범위는 이미 Linear 에 있는 APP-563(server)·APP-569(ai)의
본문으로 옮겼고, web 은 PRO-34-I05(APP-464)를 고쳤다. APP-563·APP-569 는 초안 파일이 없으며 Linear 본문이 정본이다.
**이 보강으로 새로 발행할 이슈는 없다.**

## 구현 순서

아래 표가 관계의 정본이다. Mermaid는 표를 읽기 쉽게 그린 것이다.

```mermaid
flowchart LR
    I01["PRO-34-I01 · 프로젝트 레벨 연결 제안<br/>ai"] --> I03["PRO-34-I03 · 검토 조회·수정<br/>server"]
    I02["PRO-34-I02 · 회의 안 연결 제안<br/>ai"] --> I03
    I03 --> I04["PRO-34-I04 · 회의 단위 확정<br/>server"]
    I04 --> S563["APP-563 · 흐름 계기와 이력<br/>server"]
    S563 --> A569["APP-569 · 회의 뒤 분석의 AI 판정<br/>ai"]
    S563 --> I05["PRO-34-I05 · 회의 뒤 분석 검토 화면<br/>web"]
    A569 --> I05
```

## 초안

| 초안 | 제품 결과 | 대상 레포 | 선행 | Linear |
|---|---|---|---|---|
| [`PRO-34-I01`](issues/PRO-34-I01-project-level-links.md) | 이전 확정 명제 대비 프로젝트 레벨 연결 제안 | heymoa-ai | 없음 | [APP-461](https://linear.app/minswon/issue/APP-461) |
| [`PRO-34-I02`](issues/PRO-34-I02-in-meeting-links.md) | 회의 안 명제 연결 제안 | heymoa-ai | 없음 | [APP-463](https://linear.app/minswon/issue/APP-463) |
| [`PRO-34-I03`](issues/PRO-34-I03-proposal-store-review.md) | 검토 조회와 수정 | heymoa-server | I01, I02 | [APP-460](https://linear.app/minswon/issue/APP-460) |
| [`PRO-34-I04`](issues/PRO-34-I04-meeting-commit.md) | 회의 단위 원자적 확정과 프로젝트 기억 반영 | heymoa-server | I03 | [APP-462](https://linear.app/minswon/issue/APP-462) |
| 초안 없음 — Linear 본문이 정본 | 화자 분리 완료부터 회의 간 관계 연결까지의 흐름 계기, 사람 수정·관계 revision, 구형 분석 생성 경로 제거 | heymoa-server | I04 | [APP-563](https://linear.app/minswon/issue/APP-563) |
| 초안 없음 — Linear 본문이 정본 | 담당·기한 매핑, 충돌 리트리버, 재점검과 회의 간 관계 연결, 커뮤니티 | heymoa-ai | APP-563 | [APP-569](https://linear.app/minswon/issue/APP-569) |
| [`PRO-34-I05`](issues/PRO-34-I05-review-and-commit-ui.md) | 최종 revision 명제·요약 검토와 확정, 흐름 상태·충돌·담당·기한 표시 | heymoa-web | APP-563, APP-569 | [APP-464](https://linear.app/minswon/issue/APP-464) |

## 착수 조건

| 초안 | 먼저 닫아야 할 결정·실측 |
|---|---|
| APP-563 | 흐름 상태를 칼럼으로 둘지 보관 결과에서 파생할지, 반영 신호의 형태, 확정 뒤 재점검 범위 — 서버 흐름 spec |
| APP-569 | 확정 뒤 재점검 범위(APP-563 과 같은 결정). 충돌 후보 수와 커뮤니티를 켜는 조건은 실측 회차로 정한다 |
| PRO-34-I05 | 확정 경로(`meeting-approval` ↔ `approval`)를 어느 쪽으로 맞출지, 공개 개념 요약 경로를 계약에 넣을지, 두 작업 브랜치를 어느 구조로 합칠지 |
| 전체 | 결정 원장·제품 모델의 "사람이 관계를 검토·확정한다"를 "사람은 최종 revision 된 명제를 검토·확정하고 관계는 검토하지 않는다"로 고치는 일 — docs PR 병합 전 |
| 전체 | 세 레포의 `pro-34` 를 dev 에 들이기 전, 세 서비스를 함께 띄우는 통합 테스트 공간에서 [`qa.md`](qa.md) Q1 통과 — 공간 자체는 PRO-34 밖의 작업 |

## Linear 본문과 맞출 것

APP-563·APP-569·APP-464 본문은 결정 세션 도중에 고쳐, 그 뒤에 정한 네 가지가 빠져 있다. docs PR 이 병합된 뒤 본문을 이 문서들에 맞춘다.

- 사용자는 최종 revision 된 명제와 요약만 검토하고 관계는 검토하지 않는다(APP-464 의 "회의 간 관계를 다시 수락·기각하나" 열린 질문은 닫혔다)
- 확정 뒤 바뀐 내용을 기준으로 관계·충돌을 재점검한 뒤 그래프에 편입한다
- 구형 분석 결과는 지우지 않고 지난 노트에서 읽기 전용으로 남긴다(구형 전체 제거가 아니다)
- 짝 검사는 없애고 통합 테스트 공간에서 검증한다
