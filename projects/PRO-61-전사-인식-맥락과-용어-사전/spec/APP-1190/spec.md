# 정보 탭의 회의 맥락 입력

- 이슈: [APP-1190](https://linear.app/minswon/issue/APP-1190)
- 프로젝트: [PRO-61 전사 인식 맥락과 용어 사전](../../prd.md)
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음(server 의 노트 맥락 계약을 소비)
- 선행: APP-1188

## 무엇이 문제인가

회의 정보 탭에 맥락을 적을 곳이 없다.

## 이렇게 만든다

- **정보 탭 구역**: 참석자 아래, 회의 정보 위에 「회의 맥락」. 주제(한 줄 200자)와 배경(여러 줄 1,000자)을 입력한다. 별도 탭이나 팝오버는 만들지 않는다. 입력 항목이 둘뿐이고 저장된 값이 항상 보여야 한다.
- **설명은 제목 옆 ? 툴팁에 둔다**(규칙은 APP-1189 의 「도움말 ? 규칙」). 문구는 「회의가 무엇에 관한 것인지 알려 주면 받아 적을 때 참고해요. 프로젝트 이름·회의 제목·참석자 이름은 적지 않아도 자동으로 들어가요.」다.
- **녹음 중일 때만 본문에 안내를 보인다**: 「녹음 중이에요. 고친 내용은 녹음을 다시 이어 갈 때부터 반영돼요.」 이 안내는 꼭 알아야 하는 상태 정보라 ? 안에 넣지 않는다.
- **안내 문구와 예시는 우리 말로 쓴다.** 다른 제품의 문구는 가져오지 않는다. 예시는 우리 회의에 맞는 것으로 한다(예: 주제 「주간 제품 회의 · 결제 오류 대응과 다음 주 출시 일정」). 「성능이 크게 높아진다」 같은 과장은 빼고 무엇이 달라지는지만 쓴다.
- 종료된 회의는 읽기 전용으로 값만 보인다.
- **저장과 재조회**: 입력을 멈추고 잠시 뒤(또는 포커스가 빠질 때) 저장한다. 화면의 값은 사용자가 쓰는 **내 입력 상태가 원본**이다. 저장 응답이나 노트 재조회가 와도 사용자가 그 사이 더 쓴 글자를 덮어쓰지 않는다(저장 응답은 캐시의 노트에만 쓰고 입력란에는 쓰지 않는다). 저장 요청은 한 줄로 세워 순서가 뒤바뀌지 않게 하고, 마지막 값만 보낸다. 노트를 다시 받아야 하는 곳(진행 중 폴링)이 입력 중인 칸을 덮지 않게 입력란은 편집 중에는 서버 값으로 되돌리지 않는다. 저장 실패는 토스트와 입력란 아래의 다시 시도로 알리고 입력 내용은 지키지 않고 버리지도 않는다.
- 계약 미러 · orval · MSW 목을 맞춘다.

## 하지 않는 것

- **녹음 도크의 「맥락 추가」 링크**: 사용자 판단으로 뺐다. 입력 자리는 정보 탭 하나다.

## 시험

- 입력 · 저장 · 길이 · 종료된 회의의 읽기 전용, 툴팁이 키보드 포커스로도 열리는지.

## 완료 기준

- 정보 탭에서 주제와 배경을 저장할 수 있다.


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1190](https://linear.app/minswon/issue/APP-1190/회의-정보-탭에서-주제와-배경을-입력할-수-없습니다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 할 일

* 정보 탭에 「회의 맥락」 섹션: 주제(한 줄)·배경(여러 줄). 안내 문구와 예시는 우리 말로 쓴다(다른 제품의 문구를 가져오지 않는다)
* 설명(받아쓰기 인식에 쓰인다, 회의 중에 바꾸면 다음 연결부터 반영된다 등)은 본문에 풀어 쓰지 않고 제목 옆 ? 툴팁(hover·포커스·터치)에 둔다
* 종료된 회의는 읽기 전용
* 계약 미러·orval·목, 시험

## 하지 않는 것

녹음 도크의 「맥락 추가」 링크(사용자 판단으로 뺐다)

선행: server 회의 맥락 이슈(<issue id="365cdc38-e29e-42fe-9029-ada7d9a5e751" href="https://linear.app/minswon/issue/APP-1188/회의마다-주제와-배경을-적어-전사-인식에-쓸-곳이-없습니다">APP-1188</issue>) · 설계: docs `projects/PRO-61-전사-인식-맥락과-용어-사전/spec/APP-1190/spec.md`
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1190",
  "uuid": "d741775f-6517-4bae-8c64-b0433cd06f31",
  "title": "회의 정보 탭에서 주제와 배경을 입력할 수 없습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1190/회의-정보-탭에서-주제와-배경을-입력할-수-없습니다",
  "gitBranchName": "feature/app-1190-회의-정보-탭에서-주제와-배경을-입력할-수-없습니다",
  "createdAt": "2026-10-18T07:40:14.460Z",
  "updatedAt": "2026-10-18T10:42:12.542Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T09:39:59.343Z",
  "startedAt": "2026-10-18T09:05:38.060Z",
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
      "startedAt": "2026-10-18T07:40:14.460Z",
      "endedAt": "2026-10-18T09:05:38.078Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-18T09:05:38.078Z",
      "endedAt": "2026-10-18T09:39:59.364Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T09:39:59.364Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-61] 전사 인식 맥락과 용어 사전",
  "projectId": "eac85311-3cd6-43df-8342-117cf425c9ae",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1189",
        "title": "용어 사전을 설정과 프로젝트 정보에서 볼 화면이 없습니다"
      },
      {
        "id": "APP-1188",
        "title": "회의마다 주제와 배경을 적어 전사 인식에 쓸 곳이 없습니다"
      }
    ],
    "duplicateOf": null
  },
  "projectSnapshot": {
    "id": "P-APP-69",
    "uuid": "eac85311-3cd6-43df-8342-117cf425c9ae",
    "name": "[PRO-61] 전사 인식 맥락과 용어 사전",
    "status": {
      "id": "cc05a1f2-ffbc-4963-ab6d-6ed84107ae61",
      "name": "Completed",
      "type": "completed"
    },
    "completedAt": "2026-10-23T09:50:04.977Z",
    "url": "https://linear.app/minswon/project/pro-61-전사-인식-맥락과-용어-사전-2c37c46d4c87"
  }
}
```


### 댓글



#### c2e7bab1-b87a-4e7d-8fa9-3fb84baded3e


```json
{
  "id": "c2e7bab1-b87a-4e7d-8fa9-3fb84baded3e",
  "attachments": [],
  "createdAt": "2026-10-18T10:42:12.570Z",
  "updatedAt": "2026-10-18T10:42:12.542Z",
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
dev·main 반영 (커밋 984afcc7, APP-1189 위에 쌓음). server 배포 후 올림. 회의 맥락 저장은 `PUT /v1/notes/{noteId}/context` 입니다.
```


#### 1ef6c98d-5b39-44bb-a8a2-2e134a6e5376


```json
{
  "id": "1ef6c98d-5b39-44bb-a8a2-2e134a6e5376",
  "attachments": [],
  "createdAt": "2026-10-18T09:39:54.984Z",
  "updatedAt": "2026-10-18T09:39:54.951Z",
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
로컬 `pro-61/전사-인식-맥락과-용어-사전` 브랜치에 squash 커밋 `e4125195`으로 쌓았습니다. **dev 반영은 server 배포 뒤**입니다(원격 push 없음).

**된 것**
- 정보 탭 참석자 아래·회의 정보 위 「회의 맥락」: 주제(Input, 200자)·배경(Textarea, 1,000자), 글자 수는 라벨 줄 오른쪽(값이 있을 때만), 제목 옆 HelpTip
- 저장은 자동: 입력을 멈추고 0.8초 또는 포커스가 빠질 때. 상태(저장하는 중… / 저장했어요 / 저장하지 못했어요 · 다시 시도)는 머리글 오른쪽이라 줄이 생기지 않습니다. 실패는 토스트(전역)도 뜹니다
- 내 입력이 원본: 저장 응답은 노트 캐시에만 쓰고, 고친 입력은 저장이 끝나 서버와 같아질 때까지 폴링·남의 변경으로 되돌리지 않습니다. 진행 중이면 마지막 값 하나만 이어서 보냅니다. 탭을 옮기면 기다리던 저장을 바로 보냅니다
- 녹음 중에만 본문 안내 「녹음 중이에요. 고친 내용은 녹음을 다시 이어 갈 때부터 반영돼요.」 종료된 회의는 값만 읽기로. 저장 중 회의가 끝나면(409) 쓴 글을 복사할 수 있게 남깁니다
- 제목 폼 재마운트 키를 `updatedAt` → 제목·저장 횟수로 바꿔 맥락 자동 저장이 쓰던 제목을 날리지 않게 했습니다
- 검증: vitest 전체·lint·typecheck·build 통과, e2e `skeleton-geometry`·`smoke`(기존 실패 1건 「assigns a workspace member…」은 dev 에서도 같은 실패) 통과, 캡처 1440·1024·390, codex 3회 반영

**안 된 것**
- 운영 server 와는 맞춰 보지 않았습니다
- 스켈레톤은 회의 상태를 모르는 때라 종료·맥락 없음(한 줄) 모양에 맞췄습니다. 진행 중 회의를 캐시 없이 처음 열면 맥락 칸만큼 아래가 밀립니다(보통은 녹음 화면이 노트를 이미 받아 둬서 스켈레톤이 안 뜹니다)

**설계와 달라진 것**
- 저장 실패의 「다시 시도」를 입력란 아래가 아니라 구역 머리글 오른쪽에 뒀습니다. 입력란 아래에 두면 상태 줄 하나를 늘 비워 두거나 나타날 때 회의 정보가 밀려서입니다
```


#### fcb9e979-5051-4f48-a823-08b3c23b8109


```json
{
  "id": "fcb9e979-5051-4f48-a823-08b3c23b8109",
  "attachments": [],
  "createdAt": "2026-10-18T09:05:45.472Z",
  "updatedAt": "2026-10-18T09:05:45.444Z",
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
착수합니다. APP-1189 를 쌓은 로컬 `pro-61/전사-인식-맥락과-용어-사전` 위에서 `.worktrees/app-1190` 으로 작업하고 pro-61 에 squash 로 쌓습니다. **dev 반영은 server 배포 뒤**입니다.

순서: 정보 탭의 참석자 아래·회의 정보 위에 「회의 맥락」 섹션(주제·배경, 글자 수, `HelpTip`) → 자동 저장(입력을 멈춘 뒤·포커스가 빠질 때, 내 입력이 원본, 마지막 값만) → 녹음 중 안내·종료 회의 읽기 전용 → 목·시험·캡처.
```
