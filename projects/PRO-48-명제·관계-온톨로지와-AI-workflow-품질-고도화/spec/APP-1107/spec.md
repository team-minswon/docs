# APP-1107 — 실시간 핵심 관계 — 결정의 이유·반박 판정 구조와 정밀 개선 (ai)

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1107/실시간-핵심-관계-결정의-이유반박-판정-구조와-정밀-개선-ai)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Backlog`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

````markdown
## 배경

회의 중 「결정의 이유」 관계(사실 → 결정)는 <issue id="b6db0ee0-92c6-4c91-a03d-8a50cf6c3494" href="https://linear.app/minswon/issue/APP-924/실시간-관계-간선과-안건-연산을-한-호출로-4묶음마다-확정-도착마다-판정-삭제-ai">APP-924</issue> 에서 안건 호출과 나란히 도는 **관계 호출 하나**(추론 없음)로 만듭니다. 회의 뒤 분석은 회의 안 관계를 새로 만들지 않으므로(회의 끝 재판정은 있는 관계만 다시 봄), 실시간이 놓친 이유는 생기지 않습니다. 이 이슈는 그 관계 호출의 **재현을 올리는 일**입니다. 추론은 쓰지 않습니다(사용자 결정: 실시간 지연에 맞지 않음, 회의 뒤에도 쓰지 않음).

```mermaid
flowchart LR
    A[새 요약] --> B[후보<br/>같은 창 + 직전 안건 군 + 가중치 검색 2]
    B --> C[관계 호출 · 추론 없음<br/>새 요약당 후보 고르기]
    C -->|하자는 쪽| D[결정의 이유 SUPPORTS]
```

## 지금 위치(10-16, 판정 빠짐 0 으로 두 번 채점)

| 판 | 관대 정밀 | 정답 재현 |
| -- | -- | -- |
| <issue id="b6db0ee0-92c6-4c91-a03d-8a50cf6c3494" href="https://linear.app/minswon/issue/APP-924/실시간-관계-간선과-안건-연산을-한-호출로-4묶음마다-확정-도착마다-판정-삭제-ai">APP-924</issue> 에 들어가는 판(relate_cfg, 21회의 두 회차) | 84% · 91% | 30\~33% |
| 절차를 다시 쓴 판(relate_v3, 작은 표본) | 94% | 25% |
| 결정 쪽만 넷까지(relate_v3d, 작은 표본) | 75% | 39% |

* 정답 이유가 후보 안에 드는 비율은 93\~98% 입니다. 재현은 **모델이 고르는 단계**에서 잃습니다.
* 새 요약당 하나만 고르면 재현 상한이 72% 입니다(결정 하나에 이유가 여럿). 여럿을 고르게 하면 덧붙인 것이 대개 틀려 정밀이 75\~84% 로 내려갑니다.
* 추론 low 는 정밀·재현을 올리지 못하고 지연만 늘렸습니다.

## 하는 것

- [ ] 결정 쪽 여럿 고르기에서 틀린 덧붙임을 줄이는 판(지시문 절차·후보 순서·출력 칸)
- [ ] 지시문은 한국어 윤문 + 절차대로 따르면 누가 해도 같은 결과가 날 만큼 구체적으로. 생성·정답·채점이 같은 판정 기준 파일(`reason_criterion_v2.md`)을 씀
- [ ] 작은 표본에서 맞대고 이기면 21회의 두 회차로 넓힘(`benchmarks/live_agenda/v2/relation_sets.py`·`judged_gold.py`)
- [ ] 나은 판이 나오면 프롬프트 버전 교체로 운영에 넣음

## 안 하는 것

* 추론을 쓰는 보완 호출(실시간이든 회의 뒤든)
* 반박·원인 관계: 방향을 잘못 읽고 거의 나오지 않음
* 품질 평가기 자체: <issue id="a13bb4d5-2cb9-4cb1-be81-6faf734c2da5" href="https://linear.app/minswon/issue/APP-753">APP-753</issue>

## 완료 기준

- [ ] 21회의 두 회차 모두 관대 정밀(판정자 둘 다 틀렸다고 하지 않은 비율) ≥ 90%
- [ ] 같은 회차에서 정답 재현 ≥ 80%(채점과 같은 기준으로 만든 정답지)
- [ ] 판정 빠짐 0 으로 두 번 채점해 같은 값

---

* 선행: <issue id="b6db0ee0-92c6-4c91-a03d-8a50cf6c3494" href="https://linear.app/minswon/issue/APP-924">APP-924</issue>
* 근거: heymoa-ai `exp/live-link`, 보드 `18-병렬-트랙-개선`
````

## 댓글 원문

조회된 댓글 없음.

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1107",
  "uuid": "f4bc0041-72a5-427e-9626-efdd1574045f",
  "title": "실시간 핵심 관계 — 결정의 이유·반박 판정 구조와 정밀 개선 (ai)",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1107/실시간-핵심-관계-결정의-이유반박-판정-구조와-정밀-개선-ai",
  "gitBranchName": "feature/app-1107-실시간-핵심-관계-결정의-이유반박-판정-구조와",
  "createdAt": "2026-10-15T10:34:57.071Z",
  "updatedAt": "2026-10-15T17:44:13.459Z",
  "archivedAt": null,
  "completedAt": null,
  "startedAt": null,
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Backlog",
  "statusType": "backlog",
  "labels": [
    "heymoa-ai",
    "Improvement"
  ],
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-15T10:34:57.071Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "project": "[PRO-48] 명제·관계 온톨로지와 AI workflow 품질 고도화",
  "projectId": "82c5c7f2-da8f-4fed-8660-47aa81ce4244",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "relations": {
    "blocks": [],
    "blockedBy": [
      {
        "id": "APP-924",
        "title": "실시간 안건·관계 연결을 회의당 thread 둘로 — 4묶음마다 확정 · 도착마다 판정 삭제 (ai)"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-753",
        "title": "실시간 lane 품질 평가기 — 간선 정확도·놓친 관계·명제·종류 판정"
      }
    ],
    "duplicateOf": null
  }
}
```
