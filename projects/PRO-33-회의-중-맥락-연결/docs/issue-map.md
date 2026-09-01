# PRO-33 이슈 지도

갱신: 2026-08-31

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

## 발행된 이슈

| 초안 | 제품 결과 | 대상 레포 | 선행 초안 | Linear |
|---|---|---|---|---|
| [PRO-33-I01](issues/PRO-33-I01-live-input-boundary.md) | final 전사 입력의 순서·멱등 경계 | heymoa-server | 없음 | [APP-451](https://linear.app/minswon/issue/APP-451) |
| [PRO-33-I02](issues/PRO-33-I02-realtime-context-workflow.md) | 실시간 맥락 분류·판정 workflow | heymoa-ai | I01 | [APP-452](https://linear.app/minswon/issue/APP-452) |
| [PRO-33-I03](issues/PRO-33-I03-candidate-store-publish.md) | 후보·근거·revision 저장과 event 발행 | heymoa-server | I01, I02 | [APP-453](https://linear.app/minswon/issue/APP-453) |
| [PRO-33-I04](issues/PRO-33-I04-postprocessing-lane.md) | 전체 전사 재분류와 차이 산출 | heymoa-ai | I02, I03 | [APP-458](https://linear.app/minswon/issue/APP-458) |
| [PRO-33-I05](issues/PRO-33-I05-candidate-diff-ui.md) | 회의 중 후보와 후처리 차이 확인 | heymoa-web | I06 | [APP-454](https://linear.app/minswon/issue/APP-454) |
| [PRO-33-I06](issues/PRO-33-I06-candidate-delivery.md) | 후보 revision 조회와 실시간 전달 | heymoa-server | I03, I04 | [APP-459](https://linear.app/minswon/issue/APP-459) |

## 후속 이슈

| Linear | 결과 | 대상 레포 |
|---|---|---|
| [APP-466](https://linear.app/minswon/issue/APP-466) | 실시간 분석 배치 조율과 진행 상태 관리 | heymoa-ai |
| [APP-497](https://linear.app/minswon/issue/APP-497) | 후보 operation 증분 조회 | heymoa-server |
| [APP-506](https://linear.app/minswon/issue/APP-506) | apply 거절 뒤 다음 배치 재개 | heymoa-ai |
| [APP-507](https://linear.app/minswon/issue/APP-507) | apply 거절 사유 보존 | heymoa-server |
| [APP-514](https://linear.app/minswon/issue/APP-514) | 3축 후보 선별과 전사 파생 단위 색인 | heymoa-ai |
| [APP-515](https://linear.app/minswon/issue/APP-515) | 계약 미러의 DocsTest description 안정화 | heymoa-server |
| [APP-522](https://linear.app/minswon/issue/APP-522) | 옛 전사 임베딩 테이블 폐기 | heymoa-ai |

## QA 초안

2026-09-01 배포 덤프에서 회의 셋(전사 2,929 세그먼트 · 후보 211건 · revision 271건)을
대조해 나온 것이다. 화면 범위는 `PRO-33-I05`가 받는다. 셋 다 선행 관계가 없다.

| 초안 | 제품 결과 | 대상 레포 | 선행 초안 | Linear |
|---|---|---|---|---|
| [PRO-33-I07](issues/PRO-33-I07-prior-utterance-materials.md) | 모델에게 후보의 원래 발화까지 보여준다 | heymoa-ai | 없음 | [APP-538](https://linear.app/minswon/issue/APP-538) |
| [PRO-33-I08](issues/PRO-33-I08-retraction-operation.md) | 취소한 결정이 철회로 닫힌다 | heymoa-ai | 없음 | [APP-539](https://linear.app/minswon/issue/APP-539) |
| [PRO-33-I09](issues/PRO-33-I09-shortlist-ledger.md) | 모델에게 보인 후보 목록이 원장에 남는다 | heymoa-server | 없음 | [APP-540](https://linear.app/minswon/issue/APP-540) |

`PRO-33-I09`는 선별 방식을 바꾸지 않는다. 바꾸려는 쪽이 무엇을 재야 하는지 정해 두는
초안이고, 선별 회수율을 다루는 후속은 이것이 선 뒤에 연다. 선별 목록은 apply payload로
이미 server까지 오므로 저장 자리를 여는 것이 범위이고, 그래서 대상 레포가 heymoa-server다.

## 착수 순서

셋 다 선행 관계가 없지만 실제로 손대는 순서는 있다.

```
I09(APP-540) 선별 원장 → I07(APP-538) 재료 → I08(APP-539) 철회 판정
                    ↓
      배치 밖 발화를 가리키는 후속 작업

관측 전송 복구(이 프로젝트 밖)는 I07·I08의 선행이다
```

`I09`를 앞에 두는 이유는 나머지가 개선인지 재려면 선별이 원장에 남아 있어야 하기
때문이다. `I09`는 DB에 남기므로 관측 전송과 무관하게 읽히지만, `I08`의 기준선과 `I07`의
지연 영향은 지표로 재야 해서 관측 복구가 그 둘의 선행이다.

`I07`은 배치 밖 발화를 **가리키게** 만드는 후속 작업의 배관을 미리 까는 것이다. 그
후속은 모델 문법과 계약 자리(`contextAnchors`)를 함께 열어야 하고, 저장 테이블과 이벤트
payload는 이미 서 있으나 값이 한 건도 없다. 화면이 그 값을 그리는 것은 `PRO-33-I05`가
받는다.

## 초안으로 만들지 않은 것

실측을 대조하면서 후보로 올렸다가 근거가 서지 않아 뺀 것이다.

| 항목 | 왜 |
|---|---|
| 정정 근거의 `SUPPORTS` 복제 걷어내기 | 결함이 아니다. 옛 결정을 뒤집는 그 발화가 새 결정의 근거이므로 한 줄이 두 역할을 갖는 것이 맞다. 같은 문장을 두 줄로 그리는 것은 화면 문제라 `PRO-33-I05` 범위다 |
| 정정 근거가 대체 대상을 가리키게 하기 | 관계는 `(candidate_id, revision_no)`로 원장에 이미 완전하다(`CORRECT` 35/35). 조회 경로도 `APP-459`가 냈다. 남은 것은 렌더뿐이라 `PRO-33-I05` 범위다 |
| 회의 후 재분류 lane | 원장 안 유사 후보가 211건 중 1쌍이고, 실시간이 451 순번 뒤까지 정정에 성공했다. `APP-458`이 Backlog로 서 있으므로 필요가 생기면 그것을 연다 |
| 후보 선별 회수율 개선 | 무엇이 밀리는지는 보이지만 왜 밀리는지는 `PRO-33-I09`가 서야 갈린다 |
| 색인이 낡아 제외된 후보 수를 원장에 남기기 | heymoa-ai가 이미 로그와 지표로 내보낸다. apply payload에는 안 실려 오므로 원장에 담으려면 계약을 열어야 하고, 회의 단위로 되짚을 필요가 실제로 설 때까지 미룬다 |
| `RETRACTS` 근거 역할 손대기 | 지난번 `CLOSE` 남발이 그 역할을 지웠을 때 났다. `PRO-33-I08`은 문턱만 옮기고 역할 집합은 그대로 둔다 |
