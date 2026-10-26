# APP-1354 — 운영 태스크 정의에 사용자 이벤트 스트림이 꺼져 있어 web 이 폴링만 쓴다

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1354](https://linear.app/minswon/issue/APP-1354/운영-태스크-정의에-사용자-이벤트-스트림이-꺼져-있어-web-이-폴링만-쓴다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 배경

`user-event-stream.enabled` 기본값이 거짓(`application.yml`)이고 운영 `deploy/ecs/taskdef.json` 에 값이 없어 `GET /v1/events` 가 404 다. web(<issue id="4def5b6b-0a7e-46bd-a681-9e427637ee94" href="https://linear.app/minswon/issue/APP-1335/web-이벤트-스트림-provider-힌트별-쿼리-무효화-숨은-탭-모으기-폴링-복귀">APP-1335</issue>·1339·1344, main `12f82310`)은 404 를 읽고 지금 간격의 폴링을 유지한다. 서버 스트림·힌트 원천(<issue id="a98b0e30-c7d5-4572-8a4c-ea7e3dddf3dd" href="https://linear.app/minswon/issue/APP-1331/사용자-단위-이벤트-스트림-get-v1events-권한-재확인-연결-수명-분석회의-상태-힌트-원천">APP-1331</issue>·1343)은 운영 td:126(`351807a8`)에 이미 실려 있다. 사용자 결정(2026-10-22): 트랙 C 를 운영에서 켠다.

## 하는 것

- [ ] `deploy/ecs/taskdef.json` environment 에 `USER_EVENT_STREAM_ENABLED=true` 를 더한다(relaxed binding 으로 `user-event-stream.enabled`)

## 안전성

* 끄기 수단은 이 환경 변수를 빼고 다시 배포하는 것이다(롤링 약 6분). 서버가 404 를 주면 web 은 폴링으로 돌아간다(rollout.md 트랙 C)
* 연결 상한(사용자 10·인스턴스 1000)·수명 25분·하트비트 15초는 부하 시험 전 제안값이다(미확인)

## 완료 기준

- [ ] 운영 롤아웃 COMPLETED·ERROR 0
- [ ] `/v1/events` 무인증 401(404 아님)
- [ ] 연결 수·힌트 발행·배달·버림 지표와 로그 관찰
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1354",
  "uuid": "b79fb4b5-3547-43f1-aa08-6dcbb73266f7",
  "title": "운영 태스크 정의에 사용자 이벤트 스트림이 꺼져 있어 web 이 폴링만 쓴다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1354/운영-태스크-정의에-사용자-이벤트-스트림이-꺼져-있어-web-이-폴링만-쓴다",
  "gitBranchName": "feature/app-1354-운영-태스크-정의에-사용자-이벤트-스트림이-꺼져-있어",
  "createdAt": "2026-10-22T03:51:07.488Z",
  "updatedAt": "2026-10-22T04:18:50.633Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T03:58:01.601Z",
  "startedAt": "2026-10-22T03:51:07.572Z",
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
      "id": "945a24d9-b913-4749-b535-5093a0abdc04",
      "title": "[APP-1354] 운영 태스크 정의에 사용자 이벤트 스트림이 꺼져 있어 web 이 폴링만 쓴다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/511"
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
      "startedAt": "2026-10-22T03:51:07.488Z",
      "endedAt": "2026-10-22T03:58:01.625Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T03:58:01.625Z",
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
        "id": "APP-1343",
        "title": "노트 목록 · 채팅 · 알림 · 멤버십 힌트 원천과 구독 재계산"
      },
      {
        "id": "APP-1335",
        "title": "web 이벤트 스트림 provider — 힌트별 쿼리 무효화 · 숨은 탭 모으기 · 폴링 복귀"
      },
      {
        "id": "APP-1331",
        "title": "사용자 단위 이벤트 스트림 `GET /v1/events` — 권한 재확인 · 연결 수명 · 분석·회의 상태 힌트 원천"
      }
    ],
    "duplicateOf": null
  },
  "projectSnapshot": {
    "id": "P-APP-75",
    "uuid": "e674d366-83d9-404f-84d9-c9182df53b11",
    "name": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
    "status": {
      "id": "ec53fb0d-6101-4681-a6dc-d6b80eb59fba",
      "name": "Backlog",
      "type": "backlog"
    },
    "completedAt": null,
    "url": "https://linear.app/minswon/project/pro-67-알림메일-개편과-중지-회의-후속-조치-1a88112faf34"
  }
}
```


### 댓글



#### ea30842c-ad67-4877-95e3-92c054304de8


```json
{
  "id": "ea30842c-ad67-4877-95e3-92c054304de8",
  "attachments": [],
  "createdAt": "2026-10-22T04:18:50.746Z",
  "updatedAt": "2026-10-22T04:18:50.633Z",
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
관찰(켠 뒤 약 7분, 13:11~13:18 KST): `events_stream_active` 최대 1, 닫힘 `client_gone` 약 2·`degraded`/`drain`/`max_age`/`token_expired` 0, 거절 0, resync 0, 힌트 발행·배달 0(그 사이 바뀐 일 없음), 발행 실패 0·버림 0. server WARN/ERROR 로그 0. 이상 없어 켠 채 둔다.
```


#### b88f47d9-c6b4-407d-b39f-9841b2ba2cf9


```json
{
  "id": "b88f47d9-c6b4-407d-b39f-9841b2ba2cf9",
  "attachments": [],
  "createdAt": "2026-10-22T04:13:16.990Z",
  "updatedAt": "2026-10-22T04:13:16.959Z",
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
PR #511 squash 병합(`545431f9`, CI gorae 통과) → 운영 배포 td:127, 2/2 COMPLETED·failedTasks 0, **2026-10-22 13:11:46 KST 롤아웃 완료 = 트랙 C 켠 시각**. td:127 에 `USER_EVENT_STREAM_ENABLED=true` 확인, `GET https://api.heymoa.app/v1/events` 무인증 401(404 아님).

ALB 확인(읽기 전용, 안 바꿈): `heymoa-alb` idle 120초(하트비트 15초보다 충분히 김), HTTP/2 켜짐(클라이언트 쪽, 타겟그룹은 HTTP1 → 브라우저 6연결 제한 없음), 타겟그룹 deregistration 60초·라운드로빈·stickiness 꺼짐. 

**끄는 방법**: `deploy/ecs/taskdef.json` 에서 `USER_EVENT_STREAM_ENABLED` 를 빼는 PR → dev 이미지 → `gh workflow run deploy.yml --ref dev -f sha=<40자>`(롤링 약 6분). 급하면 직전 SHA `351807a8f20c056e4e83d2848be56726a3809e35`(td:126 과 같은 판, 스트림 꺼짐)로 같은 워크플로를 돌린다. 꺼지면 web 은 404 를 받고 폴링으로 돌아간다.
```
