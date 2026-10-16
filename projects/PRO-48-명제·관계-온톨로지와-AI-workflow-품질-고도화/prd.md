# [PRO-48] 명제·관계 온톨로지와 AI workflow 품질 고도화 — PRD 원문 보존

갱신: 2026-10-16

Linear 프로젝트의 설명을 보존한 문서다. 현재 구현·제품 결정의 유효성은 미확인이다. 이번 이관은 아래 100개 선정 이슈에 한정하며 프로젝트 전체 이슈를 이관했다는 뜻은 아니다.

## 프로젝트 요약 원문

```markdown
실시간 명제·회의 뒤 분석·프로젝트 분석·에이전트 채팅의 AI 품질을, 미리 정한 지표와 대조 실험으로 하나씩 고친다
```

## 프로젝트 설명 원문

```markdown
**무엇을 바꾸는가**: 회의 AI가 만든 명제·관계·요약·답을 믿기 어렵고, 좋아졌는지 잴 방법도 레인마다 달랐다 → 네 레인을 근거 있는 실험으로 고치고, 채택 여부를 미리 정한 지표로 판정한다.

* 닿는 곳: ai(대부분) · server · web
* 레인 = 마일스톤: ① 실시간 명제·관계 · ② 회의 뒤 분석 · ③ 프로젝트 분석 · ④ 에이전트 채팅 · 운영·성능 · server·web 반영
* 문서(정본): [PRD](<https://github.com/team-minswon/docs/blob/main/projects/PRO-48-%EB%AA%85%EC%A0%9C-%EA%B4%80%EA%B3%84-%EC%98%A8%ED%86%A8%EB%A1%9C%EC%A7%80-%EC%9E%AC%EC%A0%95%EB%A6%BD/prd.md>) · [이슈 지도](<https://github.com/team-minswon/docs/blob/main/projects/PRO-48-%EB%AA%85%EC%A0%9C-%EA%B4%80%EA%B3%84-%EC%98%A8%ED%86%A8%EB%A1%9C%EC%A7%80-%EC%9E%AC%EC%A0%95%EB%A6%BD/docs/issue-map.md>) · [실험 지표](<https://github.com/team-minswon/docs/blob/main/projects/PRO-48-%EB%AA%85%EC%A0%9C-%EA%B4%80%EA%B3%84-%EC%98%A8%ED%86%A8%EB%A1%9C%EC%A7%80-%EC%9E%AC%EC%A0%95%EB%A6%BD/docs/metrics.md>)
```

## 프로젝트 메타데이터

```json
{
  "id": "P-APP-56",
  "uuid": "82c5c7f2-da8f-4fed-8660-47aa81ce4244",
  "icon": "Project",
  "color": "#5e6ad2",
  "name": "[PRO-48] 명제·관계 온톨로지와 AI workflow 품질 고도화",
  "url": "https://linear.app/minswon/project/pro-48-명제관계-온톨로지와-ai-workflow-품질-고도화-c91ebaa34884",
  "resourceCount": 1,
  "createdAt": "2026-09-14T12:20:50.913Z",
  "updatedAt": "2026-10-03T01:02:28.634Z",
  "startedAt": "2026-10-03T01:02:28.579Z",
  "completedAt": null,
  "canceledAt": null,
  "startDate": "2026-10-03",
  "startDateResolution": null,
  "targetDate": null,
  "targetDateResolution": null,
  "priority": {
    "value": 2,
    "name": "High"
  },
  "labels": [],
  "initiatives": [],
  "lead": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "leadTeam": {
    "id": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
    "name": "App",
    "key": "APP"
  },
  "status": {
    "id": "893e9d99-5353-4d2c-9576-982be6153c84",
    "name": "In Progress",
    "type": "started"
  },
  "teams": [
    {
      "id": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
      "name": "App",
      "key": "APP"
    }
  ],
  "milestones": [
    {
      "id": "a757d3fa-32cd-4682-a9c0-fdebda747f94",
      "name": "① 실시간 명제·관계",
      "description": "회의 중 확정 전사에서 명제를 뽑고 관계를 잇는 흐름. 과잉 생성·지연·관계 중복·소급 판정을 고치고, 실시간 품질 평가기([APP-753](https://linear.app/minswon/issue/APP-753/실시간-lane-품질-평가기-간선-정확도놓친-관계명제종류-판정))로 관계 스위치를 판정한다.",
      "targetDate": null,
      "progress": "75%"
    },
    {
      "id": "923e5cea-ff43-4a1f-8874-d9337efae90f",
      "name": "② 회의 뒤 분석",
      "description": "회의가 끝난 뒤 관계·평가·요약 세 영역. LangGraph 그래프 전환, 항목 단위 실패, 안건 단위 요약, 관계 단일 어휘.",
      "targetDate": null,
      "progress": "100%"
    },
    {
      "id": "9bdf39eb-215c-4b36-8dfd-459e5035e72c",
      "name": "③ 프로젝트 분석",
      "description": "승인 지식 기준의 변경 판정·개념 요약·회의 사이 연결·할 일 정리.",
      "targetDate": null,
      "progress": "0%"
    },
    {
      "id": "314b7492-20d9-448c-94a7-d4f62447ffd9",
      "name": "④ 에이전트 채팅",
      "description": "얇은 오케스트레이터 + 탐색 agent 구조, 한국어 검색, 웹·Guardrail. 하위 이슈는 heymoa-ai 의 레인 부모 브랜치([APP-605](https://linear.app/minswon/issue/APP-605/에이전트-채팅-lane-고도화-탐색-구조-한국어-검색-웹과-guardrail) agent-lane)로 squash 병합한다.",
      "targetDate": null,
      "progress": "100%"
    },
    {
      "id": "f39a330a-0455-478f-a04e-0342ad3ecea5",
      "name": "운영·성능",
      "description": "여러 레인이 같이 쓰는 실행 기반과 관측: DB 연결 임대, 배치 지연·자동 확장, 트레이스 한도, 배포 안전, 코드 위생.",
      "targetDate": null,
      "progress": "60%"
    },
    {
      "id": "f4203e1e-f398-43f1-bdf1-8a958e5424ea",
      "name": "server·web 반영",
      "description": "AI 쪽 형태가 확정된 계약만 server가 저장·조회하고([APP-606](https://linear.app/minswon/issue/APP-606/ai-lane-고도화의-서버-반영-분석근거-scope-revision-event)), web이 보여 준다([APP-607](https://linear.app/minswon/issue/APP-607/ai-lane-고도화의-화면-반영-분석검토-진행-내부외부-근거)).",
      "targetDate": null,
      "progress": "50%"
    }
  ],
  "resources": [
    {
      "type": "link",
      "id": "80b519ff-46ae-40e8-9478-95f84564ee30",
      "label": "docs#151 PRO-48 프로젝트 문서 등록",
      "url": "https://github.com/team-minswon/docs/pull/151",
      "createdAt": "2026-10-03T01:16:55.875Z"
    }
  ]
}
```
