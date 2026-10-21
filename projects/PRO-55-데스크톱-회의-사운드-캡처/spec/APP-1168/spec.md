# APP-1168 — 화자 도크: 스크롤 성능 개선, 도크 지정 메뉴의 범위 선택 제거, 참여자가 없을 때 멤버를 기본 후보로

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1168/화자-도크-스크롤-성능-개선-도크-지정-메뉴의-범위-선택-제거-참여자가-없을-때-멤버를-기본-후보로)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 현상

1. 스크롤을 빠르게 하면 도크의 「지금 위치」 갱신이 노트 아카이브 전체를 프레임마다 다시 그리게 하고(상태가 최상위에 있음), 줄마다 막대 48개가 매번 다시 그려집니다
2. 도크의 지정 메뉴에 「현재 발화에만 적용」이 떠 있지만 도크에는 현재 발화가 없습니다(첫 발화에 적용되는 어색한 동작)
3. <issue id="77b44ecb-81aa-4793-9b11-acf51bfe832c" href="https://linear.app/minswon/issue/APP-1163/화자-패널에서-그-사람의-다음-발화로-차례로-이동해-누구인지-알아보고-지정하게-합니다">APP-1163</issue> 에서 후보 기본 목록을 참여자만으로 줄인 뒤, **참여자가 한 명도 없는 회의**에서는 검색하기 전까지 목록이 비어 「일치하는 참석자가 없습니다」가 보입니다

## 할 일

* 지금 위치를 작은 외부 스토어(`useSyncExternalStore`)로 옮겨 도크만 구독하게 하고, 같은 초 안에서는 알리지 않습니다. 측정은 rAF 로 프레임당 한 번, 줄 순회 대신 `elementFromPoint` 로 합니다
* 파형 막대를 `memo` 로 분리해 지금 위치가 바뀌어도 다시 그리지 않게 합니다
* 도크 메뉴에서 범위 선택(라벨/발화)을 숨기고 라벨 단위로만 지정합니다
* 참여자가 없으면 멤버를 기본 후보로 보여줍니다

## 하는 일 아닌 것

도크 동작·디자인 변경.
```

### Linear 댓글 원문

#### 댓글 3309d155-d00b-433f-8d29-3d24296553f1

```json
{
  "id": "3309d155-d00b-433f-8d29-3d24296553f1",
  "attachments": [],
  "createdAt": "2026-10-17T04:55:09.679Z",
  "updatedAt": "2026-10-17T04:55:09.656Z",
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
머지: f5b577d2 (main 도 ff)

**된 것**
- 지금 위치를 외부 스토어로 옮겨 도크만 구독, `elementFromPoint` 한 점 측정, 파형 `memo`
- 도크 지정 메뉴에서 「현재 발화에만 적용」 숨김(라벨 단위만)
- 참여자가 한 명도 없으면 멤버를 기본 후보로
- 형광펜: 여러 줄을 한 획으로 첫 줄부터 차례로 칠함(`box-decoration-break: slice`), ease-out·긋기 상한 700ms·머무름 1초로 빠르게 (MSW 화면에서 프레임을 멈춰 순차 칠함 확인)
- 전체 테스트(2519개) 통과

**안 된 것**
- 스크롤 성능은 개선이 측정되지 않음: dev 모드 헤드리스에서 빠른 연속 스크롤 프레임 p50 25.6ms(이전) vs 26.8ms(이후)로 차이 없음. 병목이 도크가 아니라 전사 가상 스크롤·렌더 쪽으로 보임
- 형광펜 `.evidence-mark` 의 `clone → slice` 변경은 랜딩 `evidence.tsx` 는 건드리지 않음(랜딩은 별도 정적 표시)

**설계와 달라진 것**
- 실수로 들어간 스크린샷 파일을 같은 날 별도 커밋으로 제거
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1168",
  "uuid": "ae71fcac-0abf-4682-8d4d-c1b16526b49a",
  "title": "화자 도크: 스크롤 성능 개선, 도크 지정 메뉴의 범위 선택 제거, 참여자가 없을 때 멤버를 기본 후보로",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1168/화자-도크-스크롤-성능-개선-도크-지정-메뉴의-범위-선택-제거-참여자가-없을-때-멤버를-기본-후보로",
  "gitBranchName": "feature/app-1168-화자-도크-스크롤-성능-개선-도크-지정-메뉴의-범위",
  "createdAt": "2026-10-17T04:47:06.786Z",
  "updatedAt": "2026-10-17T04:55:11.078Z",
  "archivedAt": null,
  "completedAt": "2026-10-17T04:55:11.037Z",
  "startedAt": "2026-10-17T04:47:06.841Z",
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
      "startedAt": "2026-10-17T04:47:06.786Z",
      "endedAt": "2026-10-17T04:55:11.071Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-17T04:55:11.071Z",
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
        "id": "APP-1163",
        "title": "화자 패널에서 그 사람의 다음 발화로 차례로 이동해 누구인지 알아보고 지정하게 합니다"
      }
    ],
    "duplicateOf": null
  }
}
```
