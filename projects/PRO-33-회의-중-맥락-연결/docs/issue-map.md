# PRO-33 이슈 지도

갱신: 2026-09-01

> 이 표가 초안 의존 관계의 정본이다. 상태·담당·일정은 Linear에서 관리한다.

## 구현 순서

```mermaid
flowchart LR
    I01["I01 · final 입력 계약"] --> I02["I02 · 실시간 분류·판정"]
    I01 --> I03["I03 · 후보 저장·event"]
    I02 --> I03
    I02 --> I04["I04 · 회의 후 재분류"]
    I03 --> I04
    I03 --> I06["I06 · 후보 조회·전달"]
    I04 --> I06
    I06 --> I05["I05 · 후보·차이 표시"]
```

## 초안

| 초안 | 제품 결과 | 대상 레포 | 선행 초안 | Linear |
|---|---|---|---|---|
| [PRO-33-I01](issues/PRO-33-I01-live-input-boundary.md) | final 전사 입력의 순서·멱등 경계 | heymoa-server | 없음 | [APP-451](https://linear.app/minswon/issue/APP-451) |
| [PRO-33-I02](issues/PRO-33-I02-realtime-context-workflow.md) | 실시간 맥락 분류·판정 workflow | heymoa-ai | I01 | [APP-452](https://linear.app/minswon/issue/APP-452) |
| [PRO-33-I03](issues/PRO-33-I03-candidate-store-publish.md) | 후보·근거·revision 저장과 event 발행 | heymoa-server | I01, I02 | [APP-453](https://linear.app/minswon/issue/APP-453) |
| [PRO-33-I04](issues/PRO-33-I04-postprocessing-lane.md) | 전체 전사 재분류와 차이 산출 | heymoa-ai | I02, I03 | [APP-458](https://linear.app/minswon/issue/APP-458) |
| [PRO-33-I05](issues/PRO-33-I05-candidate-diff-ui.md) | 회의 중 후보와 후처리 차이 확인 | heymoa-web | I06 | [APP-454](https://linear.app/minswon/issue/APP-454) |
| [PRO-33-I06](issues/PRO-33-I06-candidate-delivery.md) | 후보 revision 조회와 실시간 전달 | heymoa-server | I03, I04 | [APP-459](https://linear.app/minswon/issue/APP-459) |

> 2026-09-01 정정 — 위 표의 Linear 번호를 고쳤다. 2026-08-19 발행분(APP-429·430·431·
> 433·445·447)은 전부 아카이브됐고, 08-20에 다시 발행된 것이 정본이다.

## QA 초안

2026-09-01 배포 덤프에서 회의 셋(전사 2,929 세그먼트 · 후보 211건 · revision 271건)을
대조해 나온 것이다. 화면 범위는 `PRO-33-I05`가 받는다. 셋 다 선행 관계가 없다.

| 초안 | 제품 결과 | 대상 레포 | 선행 초안 | Linear |
|---|---|---|---|---|
| [PRO-33-I07](issues/PRO-33-I07-candidate-evidence-in-prompt.md) | 후보의 근거 원문을 모델 입력에 싣는다 | heymoa-ai | 없음 | 미발행 |
| [PRO-33-I08](issues/PRO-33-I08-retraction-operation.md) | 취소된 결정이 철회로 닫힌다 | heymoa-ai | 없음 | 미발행 |
| [PRO-33-I09](issues/PRO-33-I09-shortlist-ledger.md) | 후보 선별 결과가 원장에 남는다 | heymoa-ai | 없음 | 미발행 |

`PRO-33-I09`는 선별 방식을 바꾸지 않는다. 바꾸려는 쪽이 무엇을 재야 하는지 정해 두는
초안이고, 선별 회수율을 다루는 후속은 이것이 선 뒤에 연다.

## 초안으로 만들지 않은 것

실측을 대조하면서 후보로 올렸다가 근거가 서지 않아 뺀 것이다.

| 항목 | 왜 |
|---|---|
| 앞 맥락에 줄 번호를 주어 근거로 쓰기 | 관측된 결함이 없다. 「무엇을 뒤집었는가」는 `(candidate_id, revision_no)`로 원장에 이미 완전하고(`CORRECT` 35/35), 옛 발화를 보여줄 필요는 `PRO-33-I07`이 최근성과 무관하게 푼다. 번호를 주면 모델이 배치 밖을 근거로 골라 출력이 버려진다 |
| 정정 근거의 `SUPPORTS` 복제 걷어내기 | 결함이 아니다. 옛 결정을 뒤집는 그 발화가 새 결정의 근거이므로 한 줄이 두 역할을 갖는 것이 맞다. 같은 문장을 두 줄로 그리는 것은 화면 문제라 `PRO-33-I05` 범위다 |
| 회의 후 재분류 lane | 원장 안 유사 후보가 211건 중 1쌍이고, 실시간이 451 순번 뒤까지 정정에 성공했다. `APP-458`이 Backlog로 서 있으므로 필요가 생기면 그것을 연다 |
| 후보 수정 이력 조회와 표시 | 관계는 원장에 완전하고 조회 경로도 `APP-459`가 냈다. 남은 것은 렌더뿐이라 `PRO-33-I05` 범위다 |
| 후보 선별 회수율 개선 | 무엇이 밀리는지는 보이지만 왜 밀리는지는 `PRO-33-I09`가 서야 갈린다 |
| 전사 조각 검색 강화 | 조각 검색은 이미 cycle 안에서 돌고 후보 순위에 반영된다. 다만 조각 임베딩이 cycle 밖에서 채워져 최근 구간에서 안 걸린다. 그 지연을 `PRO-33-I09`로 먼저 본다 |
