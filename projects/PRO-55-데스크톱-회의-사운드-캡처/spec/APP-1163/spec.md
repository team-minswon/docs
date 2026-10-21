# APP-1163 — 화자 패널에서 그 사람의 다음 발화로 차례로 이동해 누구인지 알아보고 지정하게 합니다

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1163/화자-패널에서-그-사람의-다음-발화로-차례로-이동해-누구인지-알아보고-지정하게-합니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 현상

화자 패널의 각 줄은 「첫 발화로」(미지정이면 「지정하러 가기」) 한 번만 누를 수 있고 항상 **그 사람의 첫 발화**로 갑니다. 첫 발화는 「네」「안녕하세요」처럼 짧아 누구인지 알아보기 어렵고, 한 번 이동한 뒤에는 같은 사람의 다른 발화로 갈 방법이 없어 화자를 지정하려면 전사를 스크롤하며 찾아야 합니다.

## 할 일

* 버튼을 누를 때마다 그 사람의 **다음 발화**로 이동합니다(마지막 다음에는 처음으로 돌아옵니다). 버튼에 「3 / 9」처럼 현재 몇 번째인지 보입니다
* 너무 짧은 발화(약 1.5초 미만의 맞장구)는 건너뜁니다. 그런 발화뿐인 사람은 전부 대상으로 둡니다
* 첫 클릭은 지금처럼 첫 발화로 가고 라벨(「지정하러 가기」·「첫 발화로」)도 유지합니다

## 하는 일 아닌 것

음성 재생, 화자 자동 추천, 패널 안 직접 지정(후속 제안으로 정리).
```

### Linear 댓글 원문

#### 댓글 986b6aef-99ee-4e8f-bdb9-52ad86adaa15

```json
{
  "id": "986b6aef-99ee-4e8f-bdb9-52ad86adaa15",
  "attachments": [],
  "createdAt": "2026-10-17T04:21:32.463Z",
  "updatedAt": "2026-10-17T04:21:32.301Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
머지: aefa9db5

**된 것**
- 화자 패널 「다음 발화로 n / m」: 누를 때마다 그 화자의 다음 발화로 이동(시간순, 1.5초 미만 맞장구는 건너뜀, 맞장구뿐인 화자는 전부 대상). 패널을 닫았다 열어도 위치 유지 (vitest + MSW 화면 확인)
- 띠 hover 시 「mm:ss 부근」 표시
- 화자 후보 기본 목록은 이 회의 참여자만. 비참여 멤버는 이름을 쳐야 보임
- 일치하는 사람이 없을 때 Enter 로 「＋ 추가」 확인 (화자 지정·참여자 추가 둘 다, 한글 조합 중 Enter·생성 중 재입력은 무시)

**안 된 것**
- 발화 인용 미리보기, 띠 위 이동 지점 표시·색 구분, 띠 클릭 이동은 후속 (사용자와 방향 확인 필요)
- codex 리뷰는 사용자 지시로 한 번 받은 뒤 이후 생략 (지적 2건은 반영)

**설계와 달라진 것**
- 없습니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1163",
  "uuid": "77b44ecb-81aa-4793-9b11-acf51bfe832c",
  "title": "화자 패널에서 그 사람의 다음 발화로 차례로 이동해 누구인지 알아보고 지정하게 합니다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1163/화자-패널에서-그-사람의-다음-발화로-차례로-이동해-누구인지-알아보고-지정하게-합니다",
  "gitBranchName": "feature/app-1163-화자-패널에서-그-사람의-다음-발화로-차례로-이동해",
  "createdAt": "2026-10-17T04:13:51.439Z",
  "updatedAt": "2026-10-18T11:54:36.498Z",
  "archivedAt": null,
  "completedAt": "2026-10-17T04:21:34.189Z",
  "startedAt": "2026-10-17T04:13:51.495Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-web",
    "Improvement"
  ],
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-17T04:13:51.439Z",
      "endedAt": "2026-10-17T04:21:34.206Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-17T04:21:34.206Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-55] 데스크톱 회의 사운드 캡처",
  "projectId": "2778ac3d-e4fa-477a-96c3-2212e9685eb7",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1230",
        "title": "smoke 시험 「참여자 아닌 멤버를 화자로 고른다」가 검색 없이 후보를 찾다 실패합니다"
      },
      {
        "id": "APP-1168",
        "title": "화자 도크: 스크롤 성능 개선, 도크 지정 메뉴의 범위 선택 제거, 참여자가 없을 때 멤버를 기본 후보로"
      },
      {
        "id": "APP-1164",
        "title": "화자 패널 띠에 그 화자의 발화 지점을 표시하고 눌러서 그 시각으로 이동합니다"
      }
    ],
    "duplicateOf": null
  }
}
```
