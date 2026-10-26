# 회의마다 주제와 배경을 저장하고 연결 맥락에 싣는다

- 이슈: [APP-1188](https://linear.app/minswon/issue/APP-1188)
- 프로젝트: [PRO-61 전사 인식 맥락과 용어 사전](../../prd.md)
- 영향받는 서비스: heymoa-server
- 계약 변경: 있음 — 노트 응답에 맥락 필드, 노트 맥락 교체

## 무엇이 문제인가

노트에는 제목 · 상태 · 시각 · 시작한 사람만 있고 설명 필드가 없다. 회의의 주제나 배경을 인식에 줄 수 없다.

## 이렇게 만든다

- 노트에 `contextTopic`(한 줄, 200자)과 `contextBackground`(여러 줄, 1,000자)를 더한다. 마이그레이션은 널 허용 열 둘이고 기존 행은 비어 있다.
- 교체는 `PUT /v1/notes/{noteId}/context`. 앞뒤 공백을 지우고(주제는 줄바꿈도 한 줄로 접고, 배경은 NUL 만 지운다) 빈 값은 비운다. **종료된 회의는 거절한다**(인식에 더 쓰일 일이 없어 바꿀 이유가 없다).
- 노트 응답에 두 필드를 싣는다. `PUT` 의 응답도 갱신된 노트 전체(`NoteResponse`)다. 요청 `{ topic?, background? }` 는 통째 교체라 생략하면 지워진다. 종료된 회의는 409 `MEETING_ALREADY_ENDED`.
- 연결 조립(APP-1186)에서 주제는 `general` 의 topic, 배경은 `text` 로 싣는다.
- 회의 중에 바꾸면 **다음 연결부터** 반영된다(재연결 · 재개). 이미 열린 연결의 맥락은 바꿀 수 없다.

## 시험

- 교체 · 비움 · 길이 초과 · 종료된 회의 거절 · 권한. 응답에 필드 포함. 조립이 주제와 배경을 올바른 자리에 싣는지.

## 완료 기준

- 저장한 주제와 배경이 다음 연결의 시작 메시지에 실린다.


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1188](https://linear.app/minswon/issue/APP-1188/회의마다-주제와-배경을-적어-전사-인식에-쓸-곳이-없습니다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 현상

노트에 설명 필드가 없어 회의의 주제나 배경을 전사 인식에 줄 수 없습니다.

## 할 일

* 노트에 `contextTopic`(한 줄, 200자)과 `contextBackground`(여러 줄, 1,000자)를 더합니다(마이그레이션, 노트 응답에 포함)
* `PUT /v1/notes/{noteId}/context` 로 바꿉니다. 종료된 회의는 거절합니다. 앞뒤 공백 제거, 빈 값은 비움
* 연결 조립에서 주제는 `general`(topic), 배경은 `text` 로 싣습니다
* 단위·문서화 시험, 계약 미러

## 하는 일 아닌 것

PDF·이미지 첨부, 이전 회의 불러오기
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1188",
  "uuid": "365cdc38-e29e-42fe-9029-ada7d9a5e751",
  "title": "회의마다 주제와 배경을 적어 전사 인식에 쓸 곳이 없습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1188/회의마다-주제와-배경을-적어-전사-인식에-쓸-곳이-없습니다",
  "gitBranchName": "feature/app-1188-회의마다-주제와-배경을-적어-전사-인식에-쓸-곳이",
  "createdAt": "2026-10-18T07:40:08.093Z",
  "updatedAt": "2026-10-18T08:42:43.534Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T08:41:33.424Z",
  "startedAt": "2026-10-18T07:40:08.173Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-server",
    "Feature"
  ],
  "attachments": [
    {
      "id": "ded939a5-5b5a-4b38-8ffb-b333a8aec35c",
      "title": "[APP-1188] 회의 주제·배경을 저장하고 전사 연결 맥락에 싣는다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/475"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-18T07:40:08.093Z",
      "endedAt": "2026-10-18T08:41:33.443Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T08:41:33.443Z",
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
        "id": "APP-1187",
        "title": "워크스페이스와 프로젝트에 전사 용어 사전을 둘 곳이 없습니다"
      },
      {
        "id": "APP-1190",
        "title": "회의 정보 탭에서 주제와 배경을 입력할 수 없습니다"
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



#### ad24f0c3-c9b6-4de6-83eb-be316f9b4b02


```json
{
  "id": "ad24f0c3-c9b6-4de6-83eb-be316f9b4b02",
  "attachments": [],
  "createdAt": "2026-10-18T08:42:43.583Z",
  "updatedAt": "2026-10-18T08:42:43.534Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/475 — pro-61 브랜치(`pro-61/전사-인식-맥락과-용어-사전`)에 병합, dev 반영은 PRO 단위 병합 때 (squash e7bb55000)

**된 것**
- `notes.context_topic`(200)·`context_background`(1000) 널 허용 열(`V20261018_1725__note_context.sql`), `Note.updateContext`(주제는 한 줄로 접고 배경은 양끝 공백·NUL 제거, 빈 값은 비움)
- `PUT /v1/notes/{noteId}/context` 통째 교체(응답은 갱신된 노트 전체). 노트 잠금 후 종료된 회의는 409 `MEETING_ALREADY_ENDED`, 길이 초과는 400. 노트 응답에 `contextTopic`·`contextBackground`
- 연결 조립: 주제 → `general.topic`, 배경 → `text`. 플래그가 꺼져 있으면 여전히 EMPTY. 회의 중 변경은 다음 연결(재연결·재개)부터
- 검증: `spotlessCheck build` 통과(NoteTest·서비스 단위·UpdateNoteContextServiceIT·DocsTest), codex 적대적 리뷰 P2 2건 중 NUL 건 반영
- 계약 미러: pro-61 끝(e7bb55000)에서 `clean openapi3` 130경로 → docs 로컬 커밋 6e5b3182(미 push), 스펙 1187·1188 정정 포함

**안 된 것**
- 추정(미반영): `capped()` 는 terms 글자 합계만 제한 — 주제·배경·general 까지 합친 Soniox 8,000 토큰 초과 가능성은 토크나이저로 측정하지 않음(플래그 꺼짐, 효과 측정 때 조정)
- 내부 에이전트 응답(`InternalNoteResponse`)에는 필드를 더하지 않음

**설계와 달라진 것**
- `PUT` 요청 `{topic?, background?}`, 생략하면 지워짐. spec 에 응답 모양·NUL 처리를 적어 정정함
```


#### 7dfd0747-d05d-4ef7-8549-d952652c2267


```json
{
  "id": "7dfd0747-d05d-4ef7-8549-d952652c2267",
  "attachments": [],
  "createdAt": "2026-10-18T08:24:58.265Z",
  "updatedAt": "2026-10-18T08:24:58.192Z",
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
착수합니다. (plan 문서 없이 spec 만으로 갑니다.) 순서: ① 마이그레이션 `notes.context_topic`(200)·`context_background`(1000) 널 허용 ② `Note` 모델 `updateContext`(주제는 한 줄로 접고 배경은 trim, 빈 값은 비움)·엔티티 ③ `PUT /v1/notes/{noteId}/context`(노트 잠금, 종료된 회의 409 `MEETING_ALREADY_ENDED`) + 노트 응답에 필드 ④ `BuildTranscriptionContextHandler` 가 주제→`general.topic`, 배경→`text` 로 싣기 ⑤ 시험, 계약 미러. base 는 `pro-61/전사-인식-맥락과-용어-사전` 입니다.
```
