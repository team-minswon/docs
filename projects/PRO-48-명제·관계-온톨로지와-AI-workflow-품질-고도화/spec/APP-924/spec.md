# APP-924 — 실시간 안건·관계 연결을 회의당 thread 둘로 — 4묶음마다 확정 · 도착마다 판정 삭제 (ai)

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-924/실시간-안건관계-연결을-회의당-thread-둘로-4묶음마다-확정-도착마다-판정-삭제-ai)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

````markdown
## 배경

회의 중 실시간 lane 은 세 흐름이 따로 돕니다. 명제 추출은 분류 바퀴마다, 관계 판정은 서버에 반영된 도착 명제마다 한 번씩(지난 7일 운영: 도착 약 1,370건 · 판정 질문 약 1만 5천 건), 안건은 8묶음마다 따로 도는 확정 일꾼(<issue id="6f0f9819-4274-4a7f-9a78-d967f51f7969" href="https://linear.app/minswon/issue/APP-1054/실시간-안건-주기-확정과-회의-뒤-소속-기반-확정-ai">APP-1054</issue>)이 정합니다. 관계는 안건을 모르고 안건은 관계를 몰라, 같은 회의의 판단이 서로 맞물리지 않습니다.

10-13 사용자 결정으로 관계 간선과 안건 연산(생성·붙이기·이름 수정·완료·철회)을 **한 프롬프트 한 호출**로 내고, 그 호출을 **4묶음마다** 부릅니다. 안건 쪽은 실시간 안건 실험에서 이긴 주기 확정 방식(소속 일치 89\~94%, 요약을 하나씩 붙이는 연결 노드는 30\~46%)을 그대로 두고, 관계를 그 호출에 얹습니다. 관계 표시가 최대 4묶음 늦게 뜨는 것은 받아들였습니다.

```mermaid
flowchart LR
    subgraph before["지금"]
        A["도착 명제마다"] --> J["관계 판정 호출"]
        S["8묶음마다"] --> T["안건 확정 호출"]
    end
    subgraph after["바뀐 뒤"]
        B["4묶음마다"] --> K["확정 호출 하나<br/>안건 연산 + 관계 간선"] --> L["안건 행 PUT · 관계 원장 한 요청"]
    end
```

## 하는 것

- [ ] 주기 확정 지시문·출력 구조에 관계 간선(출발·종류·도착, 종류 정의는 `relations.yml`)을 더함. 안건 연산 칸은 그대로
- [ ] 확정 주기를 8묶음에서 4묶음으로(정책 값)
- [ ] 도착마다 부르던 관계 판정 흐름(`live-relations` 그래프·판정자·Jev 판정)을 지우고, 확정 호출이 낸 간선을 서버 관계 원장에 한 요청으로 씀
- [ ] heymoa-ai DB 의 쓰지 않는 `relation_events` 표 삭제 마이그레이션
- [ ] 바꾸기 전 확인: 실시간 안건 실험의 13회의로 확정 호출 안 관계 간선 품질과 안건 소속 일치가 떨어지지 않는지 재고, 그 결과로 spec 을 씀

## 안 하는 것

* 명제 추출·정밀 판정을 이 호출에 합치기: 측정해 둔 추출 지시문을 다시 재야 해서 뺌
* 회의 뒤 확정과 회의 간 연결(<issue id="7c0a9c4c-ee8b-49c5-b74b-ae82f6b15e1c" href="https://linear.app/minswon/issue/APP-827/회의-간-연결-후보검증-2단계-닫음바꿈이어짐-안건-이어짐-ai">APP-827</issue>): 확정 결과(안건 행)를 그대로 읽으므로 바꾸지 않음
* 실시간 관계 품질 평가기 자체: <issue id="a13bb4d5-2cb9-4cb1-be81-6faf734c2da5" href="https://linear.app/minswon/issue/APP-753/실시간-lane-품질-평가기-간선-정확도놓친-관계명제종류-판정">APP-753</issue>

## 완료 기준

- [ ] 운영에서 실시간 관계 판정 호출이 확정 호출 수와 같고, 도착마다 부르는 호출이 없음
- [ ] 13회의 재생에서 안건 소속 일치가 바꾸기 전(주기 확정 단독)보다 나쁘지 않음
- [ ] 같은 재생에서 관계 간선 판독 품질이 바꾸기 전(도착마다 판정)보다 나쁘지 않음
- [ ] `relation_events` 표가 운영 DB 에 없고 검사 넷·짝 검사가 통과함

---

* 선행: 없음(<issue id="775fa386-bd7e-4dba-9a89-bc677a91608a" href="https://linear.app/minswon/issue/APP-922/회의-뒤-분석을-요약-먼저-화자-분리-뒤-담당으로-나눠-실행-ai">APP-922</issue>·<issue id="6f0f9819-4274-4a7f-9a78-d967f51f7969" href="https://linear.app/minswon/issue/APP-1054/실시간-안건-주기-확정과-회의-뒤-소속-기반-확정-ai">APP-1054</issue> 운영 배포 완료)
* 관련: <issue id="a13bb4d5-2cb9-4cb1-be81-6faf734c2da5" href="https://linear.app/minswon/issue/APP-753/실시간-lane-품질-평가기-간선-정확도놓친-관계명제종류-판정">APP-753</issue>, <issue id="b9d5ac9e-0b86-49e7-a2a1-8f3961fc0b5b" href="https://linear.app/minswon/issue/APP-775/실시간-관계-판정의-분류-바퀴-분리-별도-langgraph-흐름-heymoa-ai-db-작업-원장">APP-775</issue>, <issue id="6f0f9819-4274-4a7f-9a78-d967f51f7969" href="https://linear.app/minswon/issue/APP-1054/실시간-안건-주기-확정과-회의-뒤-소속-기반-확정-ai">APP-1054</issue>
* 근거: 보드 `70-실시간-안건/08-최종-리포트`(안건 실험), 운영 지표 `heymoa_live_context_relation_*`
````

## 댓글 원문

### 댓글 99274595-e669-4159-aa7e-6232e63e41b6

```json
{
  "id": "99274595-e669-4159-aa7e-6232e63e41b6",
  "attachments": [],
  "createdAt": "2026-10-16T05:06:17.153Z",
  "updatedAt": "2026-10-16T05:06:17.095Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
반영: dev `20101267` (heymoa-ai#270, PRO-48 브랜치 `a2f75416` 를 rebase) · docs `docs/pro-48/specs` `67e46d3` · 짝 server APP-1116 dev `b737f308`

**된 것**
- 도착 명제마다 부르던 관계 판정 흐름을 지우고, 회의마다 thread 둘(안건 ∥ 관계)이 4묶음마다 따로 돕니다. 실패한 실행만 밀린 채 남아 같은 결과로 이어 돕니다 (통합 테스트 · 짝 검사 85 passed, server `13958664` 이미지)
- 관계는 관계 트랙 최종안(relate_v7d): 결정보다 먼저 나온 사실만 후보, 결정마다 한 줄, 장점·대안 단점만 간선. 13회의 두 회차 관대 정밀 81·82%, 재현 14·15/35 (실시간과 같은 화자 없는 입력)
- 회의 끝 안건은 전사 전체로 한 번 새로 확정합니다. 21회의 두 회차 천장 대비 87·89% (회의 중 마지막 확정 85~86%)
- 회의 뒤 확정은 끝 마무리가 회의 끝까지 반영되면 호출 없이 그 행을 씁니다(최대 45초, 회의 중 확정이 없던 회의는 기다리지 않음)
- 검사 넷 4562 passed, Codex 교차 리뷰 17회차 수렴(기록 `docs/issues/APP-924-live-link/review.md`)

**안 된 것**
- 두 품질 수치 모두 배포선 90% 아래입니다. 관계 재현·반박은 APP-1107, 안건은 출력 칸을 늘리지 않는 원칙에 따라 구간 칸 없이 둡니다
- 긴 회의(전사 1,200줄 안팎)의 회의 끝 안건 호출이 운영 경로 60초 안에 드는지 아직 재지 않았습니다(유료 측정 승인 대기). 넘으면 회의 뒤 확정이 회의 중 마지막 확정으로 물러섭니다
- 배포 때 새 지시문 `live/agenda_close`·`live/relate` 등록, 다음 배포에서 옛 칸(`relation_events` 표·관계 lease·표시 칸) 삭제 마이그레이션
- 회의 끝에 띠 안건이 정리된 안건으로 바뀔 때의 화면 표시는 web·server 몫으로 정하지 않았습니다

**설계와 달라진 것**
- 처음 설계(관계 간선과 안건 연산을 한 호출로)는 운영 조건에서 추론 출력이 시한을 넘겨 버렸고, 안건 ∥ 관계 두 호출로 바꿨습니다(10-15 사용자 결정, spec 개정)
- 끝난 노트의 회의 중 안건 쓰기를 server 가 받게 했고(APP-1116), 늦게 온 쓰기는 회의 뒤 분석 callback 이 덮습니다(사용자 결정 ①)
- 이슈 본문의 「한 호출」·「relation_events 표 삭제」 항목은 위 결정과 다음 배포로 바뀌었습니다
```

### 댓글 e37b4631-1e36-4230-b9bc-adfca40ca878

```json
{
  "id": "e37b4631-1e36-4230-b9bc-adfca40ca878",
  "attachments": [],
  "createdAt": "2026-10-15T15:38:54.560Z",
  "updatedAt": "2026-10-15T15:38:54.541Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
① 착수 — 구조 먼저, 실험 최적안은 다음

- 브랜치: `feat/app-924/live-link` ← `pro-48/명제-관계-온톨로지-재정립`(dev에서 새로 만듦)
- plan: `docs/issues/APP-924-live-link/plan.md` @ `e8cadc64` (spec `docs/app-924/live-link` @ `4daed42`)
- 이번 범위는 상태 흐름의 구조 맞춤입니다. 명제 생성 → 색인 → 임베딩 → 연결 워커 → 안건 thread ∥ 관계 thread 순서이고, 커서는 DB에, checkpoint에는 구간 끝·적용 전 결과·`cycleKey`만 둡니다.
- 지시문 문장·장치 조합·주기 기본값은 실험 트랙이 끝나면 프롬프트 버전과 정책 값으로 꽂습니다. 그 전까지 안건은 지금 `agenda/settle` 문장, 관계는 실험 기준선 판을 씁니다.
- 순서: 관계 커서·연결 큐 → 정책 → 안건 thread → 관계 thread → 워커 교체 → 옛 흐름 삭제 → 짝 검사
```

### 댓글 9a6ece10-5023-408b-826e-50db52ad4093

```json
{
  "id": "9a6ece10-5023-408b-826e-50db52ad4093",
  "attachments": [],
  "createdAt": "2026-10-15T15:31:42.113Z",
  "updatedAt": "2026-10-15T15:31:42.044Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
② 설계 개정 — 한 호출에서 안건 ∥ 관계 병렬 thread 둘로

**바꾼 것**
- 안건 연산과 관계 간선을 한 호출로 내던 구조를 버렸습니다. 운영 경로(OpenRouter·strict·호출 시한)에서 출력의 절반 이상이 추론이라 시한을 넘겼고, 관계 때문에 안건까지 멈췄습니다.
- 회의당 LangGraph thread를 둘(`<noteId>:agenda`·`<noteId>:relation`) 둡니다. 각자 주기(정책 값)·커서·checkpoint를 갖고 서로 기다리지 않습니다. 두 호출 모두 추론 없이 부릅니다.
- 관계는 직전에 확정된 안건(서버 행)을 읽고, 의미 축 임베딩은 색인 단계가 미리 넣은 것을 읽기만 합니다. checkpoint에는 커서·구간 끝·적용 전 결과·`cycleKey`만 두고 임베딩·후보·본문은 두지 않습니다.
- 지시문 문장과 장치 조합은 spec이 정하지 않습니다. 실험 트랙이 고른 판을 프롬프트 버전 교체로 넣습니다. 이번 개정은 기반 구조만 맞춥니다(사용자 결정).

**그대로인 것**
담당(lease)·멱등(`cycleKey`)·끝점 변화 반응·지우는 것·배포 순서·근거 세그먼트를 자르지 않는 것.

**spec**
- docs `docs/app-924/live-link` @ `c10210a`
- 경로: `projects/PRO-48-명제-관계-온톨로지-재정립/spec/APP-924/spec.md`
```

### 댓글 53968652-0817-4775-933d-c16aeb65a5e1

```json
{
  "id": "53968652-0817-4775-933d-c16aeb65a5e1",
  "attachments": [],
  "createdAt": "2026-10-15T12:03:24.640Z",
  "updatedAt": "2026-10-15T12:03:24.556Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
② 설계 확정

**정한 것**
- 추출 cycle은 그대로 두고, 회의당 연결 thread(LangGraph, `noteId:link`)를 4묶음마다(새 명제가 있을 때) 띄웁니다. 추출은 연결을 기다리지 않습니다.
- 연결 호출 하나가 안건 연산과 「결정의 이유」 관계를 같이 냅니다. 관계 종류는 계약의 `SUPPORTS`이고, 도착은 결정만입니다. 지시문은 새 이름 `live/link`입니다.
- 실험 성적을 낸 관계 장치 일곱 가지를 그대로 옮깁니다. 후보 고르기, 인용 정합 거름, 인용 발화 통째, 판단 칸, 코드 판정, 빈 답 재시도, 증분 확정입니다.
- checkpoint는 채팅과 같은 DB 저장기에 둡니다. 트리거는 밀린 실행을 먼저 이어 돌린 뒤에만 새 구간을 엽니다(LangGraph 1.2.9에서 직접 확인). 같은 `cycleKey`로 적용을 다시 해도 관계가 중복되지 않습니다.
- 근거 세그먼트를 자르지 않습니다.
- 도착마다 하던 관계 판정과 안건 주기 tick을 지웁니다. 옛 표·칸 삭제는 다음 배포로 미룹니다.

**일부러 안 한 것**
- 반박 관계와 정답 재현 개선: APP-1107로 넘깁니다.
- 추출을 같은 호출에 합치는 것.
- 끝난 회의의 남은 구간 연결.

**spec**
- docs `docs/app-924/live-link` @ `540587d`
- 경로: `projects/PRO-48-명제-관계-온톨로지-재정립/spec/APP-924/spec.md`

**근거 실험**
- heymoa-ai `exp/live-link`의 `docs/reports/live-agenda/20261015T013000Z-live-link/report.md`
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-924",
  "uuid": "b6db0ee0-92c6-4c91-a03d-8a50cf6c3494",
  "title": "실시간 안건·관계 연결을 회의당 thread 둘로 — 4묶음마다 확정 · 도착마다 판정 삭제 (ai)",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-924/실시간-안건관계-연결을-회의당-thread-둘로-4묶음마다-확정-도착마다-판정-삭제-ai",
  "gitBranchName": "feature/app-924-실시간-안건관계-연결을-회의당-thread-둘로",
  "createdAt": "2026-10-06T07:14:05.167Z",
  "updatedAt": "2026-10-16T06:16:07.102Z",
  "archivedAt": null,
  "completedAt": "2026-10-16T05:06:18.020Z",
  "startedAt": "2026-10-15T15:37:23.921Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-ai",
    "Improvement"
  ],
  "attachments": [
    {
      "id": "33f6703b-b093-470e-8676-d625dda167da",
      "title": "heymoa-ai#270 PRO-48 → dev",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/270"
    },
    {
      "id": "19c52c8e-7b92-495e-8b30-68fa4376762a",
      "title": "아티팩트 파일 (dev)",
      "subtitle": "",
      "url": "https://github.com/team-minswon/heymoa-ai/blob/dev/docs/issues/APP-924-live-link/artifact.html"
    },
    {
      "id": "bf012bfb-8ae1-436b-bbf7-1fd3baf8f890",
      "title": "APP-924 아티팩트 — 실시간 연결 두 갈래",
      "subtitle": "Try out Artifacts created by Claude users",
      "url": "https://claude.ai/artifact/DTrPyGc1nkxN3Df6MLB6Hx"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-06T07:14:05.167Z",
      "endedAt": "2026-10-13T04:52:02.697Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-13T04:52:02.697Z",
      "endedAt": "2026-10-15T15:37:23.938Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-15T15:37:23.938Z",
      "endedAt": "2026-10-16T05:06:18.052Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-16T05:06:18.052Z",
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
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [
      {
        "id": "APP-1107",
        "title": "실시간 핵심 관계 — 결정의 이유·반박 판정 구조와 정밀 개선 (ai)"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-827",
        "title": "회의 간 연결 — 후보·검증 2단계 · 닫음/바꿈/이어짐 · 안건 이어짐 (ai)"
      },
      {
        "id": "APP-1054",
        "title": "실시간 안건 주기 확정과 회의 뒤 소속 기반 확정 (ai)"
      },
      {
        "id": "APP-753",
        "title": "실시간 lane 품질 평가기 — 간선 정확도·놓친 관계·명제·종류 판정"
      },
      {
        "id": "APP-775",
        "title": "실시간 관계 판정의 분류 바퀴 분리 — 별도 LangGraph 흐름 · heymoa-ai DB 작업 원장"
      },
      {
        "id": "APP-1121",
        "title": "이어 쓰는 안건에 agendaId 와 ref 를 함께 실은 회의 뒤 분석 결과가 400 으로 거절됩니다 (server)"
      },
      {
        "id": "APP-1116",
        "title": "끝난 노트의 회의 중 안건 쓰기 허용 — 회의 뒤 안건 callback 전까지 (server)"
      }
    ],
    "duplicateOf": null
  }
}
```
