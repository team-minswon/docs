# 전사 연결을 열 때마다 그 회의의 맥락을 조립해 Soniox 에 보낸다

- 이슈: [APP-1186](https://linear.app/minswon/issue/APP-1186)
- 프로젝트: [PRO-61 전사 인식 맥락과 용어 사전](../../prd.md)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음

## 무엇이 문제인가

`SonioxRealtimeMessageCodec.configure()` 는 전역 설정만 받아 `context.text` · `context.terms` 를 싣는다. 연결을 여는 `SonioxBranch` 는 회의 정보를 코덱에 넘길 길이 없고, `general` 영역은 코드에 없다.

## 이렇게 만든다

- **코덱**: `context.general`(key/value 배열)을 더한다. 키 순서와 기본값은 시작 메시지 스냅숏 시험이 고정한다.
- **조립 포트**: transcription 이 소유한 포트로 노트 id 를 주고 맥락(`general` · `terms` · `text`)을 받는다. 구현은 project 쪽에 둔다. 이유: 층 순서에서 transcription 이 project 보다 아래라, transcription 이 project 를 import 하면 도메인 후방 import 가 된다(`BoundaryRuleTest`).
- **자동으로 채우는 값**: `general` 에 프로젝트 이름 · 회의 제목 · 참석자 이름 · 사전 안건 제목, `terms` 에 참석자 이름. 전역 설정의 `context` 는 그대로 합친다(기본값 비어 있음).
- **호출 시점**: `SonioxBranch.openStream()` 이 연결을 열 때마다 조립한다. 재연결과 재개가 같은 경로를 지난다.
- **상한**: `terms` 글자 합계가 상한(기본 5,000자)을 넘으면 앞에 둔 것을 우선하고 뒤에서부터 자른다. 상한을 넘어 연결이 시작 실패하는 것보다 일부 용어가 빠지는 쪽이 안전하다.
- **실패 처리**: 조립이 실패하면(노트나 프로젝트를 읽지 못함) 전역 설정만으로 연결을 연다. 맥락 때문에 녹음이 시작되지 않아서는 안 된다.
- **로그**: 맥락 본문은 남기지 않는다. 개수와 글자 합계만(`termCount`, `termChars`). 참석자 이름이 사용자 글이므로 logging 규칙의 「안 남기는 것」에 따른다.

## 시험

- 코덱 스냅숏에 `general` 이 들어간 경우와 빈 경우.
- 조립: 항목마다 있는 경우 · 없는 경우, 상한 초과 시 뒤에서 자름, 조립 실패 시 전역값만.

## 완료 기준

- 회의의 제목 · 프로젝트 · 참석자가 시작 메시지의 `context` 에 실린다.
- 조립이 실패해도 연결은 열린다.


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1186](https://linear.app/minswon/issue/APP-1186/전사-연결이-회의-정보를-모른-채-열려-soniox-인식-맥락이-전역-설정-하나뿐입니다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 현상

Soniox 시작 메시지의 `context` 는 전역 환경변수(`SONIOX_CONTEXT_TEXT`·`TERMS`)뿐이고 운영에서는 비어 있습니다. 회의 제목·프로젝트·참석자 같은 이미 아는 정보가 인식에 쓰이지 않고, `general` 영역은 코드에 아예 없습니다. 계획 정리: 전사 맥락 1\~3단계(4단계 재개 발화는 하지 않음).

## 할 일

* 시작 메시지 코덱에 `context.general`(key/value)을 더합니다
* 연결을 열 때마다(첫 연결·재연결·재개) 그 회의의 맥락을 조립해 보냅니다. 자동 `general`: 프로젝트 이름·회의 제목·참석자 이름·사전 안건 제목, `terms`: 참석자 이름. 전역 설정 값은 그대로 합칩니다
* 조립은 transcription 이 소유한 포트로 받고 구현은 project 쪽에 둡니다(낮은 층이 높은 층을 import 하지 못함)
* 합칠 때 글자 합계 상한을 두고 넘으면 뒤에서부터 자릅니다(상한 초과는 연결 시작 실패라서)
* 시작 메시지 스냅숏·조립 단위 시험

## 하는 일 아닌 것

용어 사전(별도 이슈), 회의 맥락 입력(별도 이슈), 재개 때 직전 발화 전달, 효과 측정 배포 후 재생 비교
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1186",
  "uuid": "1c8864a3-d975-436b-9912-1bcb18a79205",
  "title": "전사 연결이 회의 정보를 모른 채 열려 Soniox 인식 맥락이 전역 설정 하나뿐입니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1186/전사-연결이-회의-정보를-모른-채-열려-soniox-인식-맥락이-전역-설정-하나뿐입니다",
  "gitBranchName": "feature/app-1186-전사-연결이-회의-정보를-모른-채-열려-soniox-인식",
  "createdAt": "2026-10-18T07:39:59.794Z",
  "updatedAt": "2026-10-18T08:02:22.079Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T08:02:22.048Z",
  "startedAt": "2026-10-18T07:39:59.849Z",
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
    "Improvement"
  ],
  "attachments": [
    {
      "id": "2cd6190a-33d8-46d5-85a3-79b7d7b4b1f9",
      "title": "[APP-1186] 전사 인식 맥락 자동 조립 (기본 꺼짐)",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/472"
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
      "startedAt": "2026-10-18T07:39:59.794Z",
      "endedAt": "2026-10-18T08:02:22.072Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T08:02:22.072Z",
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
    "relatedTo": [],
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



#### 0e1419d2-6ce1-4c46-8b73-d96fa20ab153


```json
{
  "id": "0e1419d2-6ce1-4c46-8b73-d96fa20ab153",
  "attachments": [],
  "createdAt": "2026-10-18T08:03:14.168Z",
  "updatedAt": "2026-10-18T08:03:14.135Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/472 (dev 037bef37)

**된 것**
- 회의의 프로젝트·제목·참석자·안건을 Soniox 시작 메시지의 `general`/`terms`로 조립합니다 (`BuildTranscriptionContextHandler`, `TranscriptionContextPort`). 전역 설정과 병합하고 용어 글자 합계는 5,000자로 자릅니다.
- 조립 실패 시 맥락 없이 연결합니다 (WARN). `:core:test :realtime:test`와 `spotlessCheck build` 통과.

**안 된 것**
- 설정 `soniox.context.meeting-enabled`(`SONIOX_CONTEXT_MEETING_ENABLED`)가 기본 false라 운영 동작은 아직 안 바뀝니다. 처리방침 7조의 전송 항목 정리 전에는 켜지 않습니다.

**설계와 달라진 것**
- 없습니다.
```
