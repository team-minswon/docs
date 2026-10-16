# APP-926 — 회의 간 연결 표시 — 마인드맵 두 층 · 충돌 검토 (web)

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-926/회의-간-연결-표시-마인드맵-두-층-충돌-검토-web)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Backlog`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 배경

PRO-36의 web 몫을 이 이슈 하나로 받습니다(<issue id="fe2e9f4c-4e40-42d5-8b7c-1cf5b83fb487" href="https://linear.app/minswon/issue/APP-1055/타임라인-실시간-안건-띠-web">APP-1055</issue>를 합침). 회의 중에는 실시간 안건이 타임라인 띠로 보이고, 회의 뒤에는 확정 안건이 회의 간 연결의 마디가 됩니다. 회의 간 연결은 사용자가 화면에서 따라갈 수 있어야 쓸모가 있습니다. 마인드맵은 두 층으로 그립니다. 회의 사이는 시간 순으로 「이어짐」을 잇고, 회의 안은 안건에서 항목으로 내려갑니다. 지난 결정이 바뀐 곳(충돌)과 지난 할 일이 끝난 곳은 근거와 함께 보여 줍니다.

## 하는 것

- [ ] 타임라인 안건 띠(<issue id="fe2e9f4c-4e40-42d5-8b7c-1cf5b83fb487" href="https://linear.app/minswon/issue/APP-1055/%ED%83%80%EC%9E%84%EB%9D%BC%EC%9D%B8-%EC%8B%A4%EC%8B%9C%EA%B0%84-%EC%95%88%EA%B1%B4-%EB%9D%A0-web">APP-1055</issue>에서 옮김)
  * `GET /v1/notes/{noteId}/agendas`로 명제를 안건별로 묶어 띠로 보이고, 안건 밖 명제(`unassigned`)는 따로 묶습니다. 완료(`completed`)도 함께 보입니다
  * 노트 토픽 메시지 `NOTE_AGENDAS_CHANGED`를 받으면 다시 읽습니다. 소속이 옮겨지는 일은 13회의 실측에서 1% 안팎이었습니다
  * 회의 뒤에는 같은 조회가 최종 결과(요약 sections)를 같은 모양으로 내므로 따로 바꿔 끼울 일이 없습니다
- [ ] 프로젝트 마인드맵
  * 회의 사이: 시간 순 안건 이어짐
  * 회의 안: 안건 → 항목
- [ ] 항목에 강한 관계(닫음·바꿈)와 승계·보강을 표시합니다. 의존은 안건 단위로만 표시하고, 재언급은 보이지 않습니다
- [ ] 회의 간 연결은 `GET /v1/projects/{projectId}/meeting-links`로 읽습니다. 바꿈(충돌)과 닫음은 근거 발화와 함께 보입니다. 강한 관계 오류율이 약 12%라 근거를 함께 보여 사용자가 판단하게 합니다

## 안 하는 것

* 대주제 보기
* 화면에서 연결 되돌리기: 연결은 재분석으로만 교체합니다(10-12 최소안 결정)

## 완료 기준

- [ ] 실험 셋 한 프로젝트를 띄웠을 때 회의 사이 이어짐과 회의 안 안건 → 항목이 접히는 나무로 읽힙니다
- [ ] 회의 중 띠가 회의 뒤 확정 안건으로 바뀝니다

## 위험과 열린 질문

* **결정 대기**: 화면에서 쓸 말이 「안건」인지 「주제」인지
* **결정 대기**: 회의 중 띠를 「잠정」으로 표시할지

---

* 선행: <issue id="abdb1811-7284-46c0-86ab-f26822d5289c" href="https://linear.app/minswon/issue/APP-925/회의-간-연결-받기표시-api-server">APP-925</issue>, <issue id="6f0f9819-4274-4a7f-9a78-d967f51f7969" href="https://linear.app/minswon/issue/APP-1054/실시간-안건-주기-확정과-회의-뒤-소속-기반-확정-ai">APP-1054</issue>, <issue id="7c0a9c4c-ee8b-49c5-b74b-ae82f6b15e1c" href="https://linear.app/minswon/issue/APP-827/회의-간-연결-후보검증-2단계-닫음바꿈이어짐-안건-이어짐-ai">APP-827</issue>
```

## 댓글 원문

조회된 댓글 없음.

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-926",
  "uuid": "57a5ead0-d136-40e6-9f1a-93cec207496b",
  "title": "회의 간 연결 표시 — 마인드맵 두 층 · 충돌 검토 (web)",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-926/회의-간-연결-표시-마인드맵-두-층-충돌-검토-web",
  "gitBranchName": "feature/app-926-회의-간-연결-표시-마인드맵-두-층-충돌-검토-web",
  "createdAt": "2026-10-06T10:31:41.268Z",
  "updatedAt": "2026-10-12T08:12:18.433Z",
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
    "heymoa-web",
    "Feature"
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
      "startedAt": "2026-10-06T10:31:41.268Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "project": "[PRO-36] 회의 간 연결",
  "projectId": "0cd72f77-95d1-4e57-bbdf-e08d7eba6ef4",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "relations": {
    "blocks": [],
    "blockedBy": [
      {
        "id": "APP-1054",
        "title": "실시간 안건 주기 확정과 회의 뒤 소속 기반 확정 (ai)"
      },
      {
        "id": "APP-827",
        "title": "회의 간 연결 — 후보·검증 2단계 · 닫음/바꿈/이어짐 · 안건 이어짐 (ai)"
      },
      {
        "id": "APP-925",
        "title": "안건 정본과 회의 간 연결을 서버가 받거나 보여 줄 자리가 없습니다 (server)"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-607",
        "title": "AI lane 고도화의 화면 반영 — 분석·검토 · 진행 · 내부·외부 근거"
      },
      {
        "id": "APP-1066",
        "title": "검토 제안 카드의 「유지」가 무엇을 남기는지 읽히지 않습니다"
      },
      {
        "id": "APP-1064",
        "title": "타임라인 줄 시각 요소 공용화 — 유형 글자색 · 제목 무게 · 줄 격자 · 「논의 중」 칩"
      },
      {
        "id": "APP-604",
        "title": "프로젝트 분석 고도화 — 관계·변경 판정 · 개념 요약"
      }
    ],
    "duplicateOf": null
  }
}
```
