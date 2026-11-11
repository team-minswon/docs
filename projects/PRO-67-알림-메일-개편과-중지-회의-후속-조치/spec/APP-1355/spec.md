# APP-1355 — 알림 모달·사이드바 「알림」 디자인 다듬기 — 포커스 링·탭·행 위계·고정 크기

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1355/알림-모달사이드바-알림-디자인-다듬기-포커스-링탭행-위계고정-크기)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
<issue id="7fa61c61-8954-4a13-9629-21c62d391d0a" label="APP-1340" href="https://linear.app/minswon/issue/APP-1340/사이드바-알림-모달-초대-처리-서버-필터-60초-개수-폴링" /> 알림 모달과 사이드바 「알림」 항목이 운영(main `12f82310`)에서 어색해 보인다는 사용자 지적.

## 할 일

* 사이드바 「알림」: 모달을 닫은 뒤 두꺼운 포커스 링이 남지 않게. 다른 항목과 같은 hover/active, 키보드 포커스일 때만 얇은 링. 개수 정렬
* 모달 탭: 열자마자 「전체」에 두꺼운 포커스 링이 뜨지 않게. 기존 탭과 같은 모양
* 탭 줄의 「모두 읽음으로 표시」·「알림 설정」 스타일·간격 통일
* 목록 행: 안 읽음/읽음 대비, hover, 행 구분, 날짜 머리글, 오른쪽 결과 열 정렬·색, 메타 줄의 워크스페이스 이름 중복 정리
* 문구: 이름이 「워크스페이스」로 끝나면 접미어 생략(server <issue id="b504b04a-8538-4c35-8fe3-63dc85f68479" label="APP-1330" href="https://linear.app/minswon/issue/APP-1330/초대-메일-본문에서-이름이-워크스페이스로-끝나면-워크스페이스가-두-번-나온다" /> 과 같은 규칙)
* 머리글·닫기 버튼·스크롤 하단 여백 정렬
* 탭 전환 때 모달 폭·높이가 바뀌지 않게 고정(로딩·빈 상태 포함), e2e 로 고정

1440·1024 렌더와 getBoundingClientRect 수치로 확인한다.
```

### Linear 댓글 원문

#### 댓글 43f8c1de-d328-40c9-b81f-24635fddbc65

```json
{
  "id": "43f8c1de-d328-40c9-b81f-24635fddbc65",
  "attachments": [],
  "createdAt": "2026-10-22T04:44:01.681Z",
  "updatedAt": "2026-10-22T04:44:01.665Z",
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
머지: 로컬 `dev` `105f50a6` (아직 push 전, 운영 미반영)

**된 것**
- 모달 크기 고정: 1440·1024 모두 세 탭에서 540×600(전에는 653/299/157). 목록 칸만 스크롤, 빈 상태·오류는 칸 가운데. e2e `notification-modal.spec.ts` 에 두 폭 고정 검사를 더했습니다
- 포커스: 열 때 창 자체에 포커스(첫 탭 링 없음), 마우스로 닫으면 「알림」에 포커스를 돌려주지 않음. 키보드 포커스는 탭·사이드바 모두 1px 링
- 정렬(getBoundingClientRect): 제목·탭·날짜 머리글·행 글의 왼쪽 = 24px 하나(전에는 읽음 행만 17px 당겨져 두 선). 오른쪽 열 끝 = 닫기 아이콘·「알림 설정」 글 끝·행 오른쪽 칸 끝 모두 24px
- 탭은 노트 패널과 같은 밑줄 탭(밑줄이 hairline 위), 보조 동작 둘은 같은 ghost·같은 글자색
- 행: 안 읽음 점을 여백에 매달고 읽으면 흐려짐, 같은 날짜 묶음 안 hairline, 날짜 머리글 12px medium
- 문구: 이름이 「워크스페이스」로 끝나면 접미어 생략, 초대 행 메타 줄의 중복 이름 제거
- 게이트: test:run 3042·lint·typecheck·build 통과. e2e 전체 실행에서 9건 실패 → 파일별 `--workers=1` 재실행에서 모두 통과(meeting-review.spec.ts:147·364, minutes-pdf.spec.ts:49, noindex.spec.ts:28·35, smoke.spec.ts:1432·1485 — 병렬에서만 흔들림)

**안 된 것**
- 사이드바 「알림」은 모달이 열려 있는 동안 선택(active) 표시를 하지 않습니다. 모달 배경 막이 사이드바를 덮어 보이지 않아 넣지 않았습니다
- 운영 반영(push)은 하지 않았습니다

**설계와 달라진 것**
- 위 ③ 댓글(읽음 전환·고정 높이·밑줄 탭·메타 줄)
```

#### 댓글 94171885-1c08-4868-a516-21cda6d426f9

```json
{
  "id": "94171885-1c08-4868-a516-21cda6d426f9",
  "attachments": [],
  "createdAt": "2026-10-22T04:27:00.522Z",
  "updatedAt": "2026-10-22T04:27:00.503Z",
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
설계(PRO-67 시안 `mail-design.html` 알림 모달)와 다르게 간 것입니다.

- **읽음 전환**: 시안은 점 칸을 빼서 읽은 행의 글이 17px 왼쪽으로 당겨지는 FLIP 이었습니다. 그 결과 같은 목록 안에서 글의 왼쪽 기준선이 둘(485/468px)로 갈렸습니다. 점을 글 왼쪽 여백에 매달고(absolute) 읽으면 점만 흐려지게 바꿨습니다 — 모든 행의 글이 제목·탭·날짜 머리글과 같은 24px 선에서 시작합니다.
- **모달 크기**: 시안은 내용 높이를 따랐습니다(전체 653 · 안 읽음 299 · 처리 필요 157px). 사용자 지적으로 `min(600px, 100dvh-4rem)` 고정, 목록 칸만 스크롤, 빈 상태·오류는 칸 가운데로 바꿨습니다.
- **탭**: 시안의 알약 탭 대신 노트 패널과 같은 밑줄 탭(밑줄이 hairline 위)입니다.
- **초대 행 메타 줄**: 첫 줄에 워크스페이스 이름이 이미 있어 메타 줄에서는 뺐습니다(시각만).
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1355",
  "uuid": "151e9bb4-d251-40ba-8c1d-a34a398965d0",
  "title": "알림 모달·사이드바 「알림」 디자인 다듬기 — 포커스 링·탭·행 위계·고정 크기",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1355/알림-모달사이드바-알림-디자인-다듬기-포커스-링탭행-위계고정-크기",
  "gitBranchName": "feature/app-1355-알림-모달사이드바-「알림」-디자인",
  "createdAt": "2026-10-22T04:17:02.263Z",
  "updatedAt": "2026-10-24T16:54:55.128Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T04:44:02.913Z",
  "startedAt": "2026-10-22T04:17:02.395Z",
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
      "startedAt": "2026-10-22T04:17:02.263Z",
      "endedAt": "2026-10-22T04:44:02.939Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T04:44:02.939Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
  "projectId": "e674d366-83d9-404f-84d9-c9182df53b11",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1441",
        "title": "사이드바 「알림」 포커스 링과 알림 목록의 안 읽음 표시·읽음 처리 다듬기"
      }
    ],
    "duplicateOf": null
  }
}
```
