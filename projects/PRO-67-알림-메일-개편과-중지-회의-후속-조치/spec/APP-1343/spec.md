# APP-1343 — 노트 목록 · 채팅 · 알림 · 멤버십 힌트 원천과 구독 재계산

갱신: 2026-11-14

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1343/노트-목록-채팅-알림-멤버십-힌트-원천과-구독-재계산)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

채팅 목록과 노트 목록을 힌트로 갱신하려면 그 목록이 바뀌는 모든 자리에서 힌트가 나가야 한다. 지금은 노트 생성·수정·이동·삭제·참석자 교체, 채팅 생성·턴 시작·종결·취소·승인 상태 변화, 멤버 추가·역할 변경에 이벤트가 없다(멤버 이탈만 이벤트가 있고 워크스페이스 락을 쥔 트랜잭션 안에서 동기 리스너가 받는다). 원천이 빠진 채 web의 폴링을 줄이면 목록이 조용히 멈춘다. 트랙 C에 속한다. 이 이슈가 끝나면 이 세 목록과 알림 개수의 원천이 모두 커밋 뒤에 힌트를 내고, 멤버십이 바뀌면 열려 있는 스트림이 구독 워크스페이스를 다시 계산한다.

## 하는 것

- [ ] `notes.changed {workspaceId, projectId?}`의 원천을 채운다: 노트 생성, 제목·맥락 수정, 프로젝트 이동, 삭제, 참석자 교체. 회의 상태 변화(I01의 `meeting` 원천)도 목록 행의 상태·시계를 바꾸므로 같은 힌트를 낸다
- [ ] `chats.changed {workspaceId}`(그 사용자만)의 원천을 채운다: 채팅 생성, 도는 턴이 생김, 턴 종결(펌프·중지·워치독 세 호출자), 취소, 오래된 턴 정리, 도구 승인 상태 변화
- [ ] `membership.changed {workspaceId}`(그 사용자만)의 원천을 채운다: 멤버 추가(초대 수락), 역할 변경, 이탈·추방. 이탈 이벤트는 락을 쥔 트랜잭션 안이므로 커밋 뒤 리스너를 따로 단다
- [ ] `notifications.changed`(그 사용자만)의 원천을 채운다: 알림 생성(I07), 읽음·모두 읽음·초대 수락·거절·취소·만료(I06). 만료 전이는 예외를 던져도 커밋되므로 그 경로에서도 나가는지 확인한다
- [ ] 멤버십이 바뀌면 그 사용자의 열린 연결이 구독하는 워크스페이스 집합을 다시 계산하게 한다. 이는 반영을 앞당기는 힌트이고 정본은 I01의 주기적 재확인(S1)이다. 추방된 워크스페이스의 힌트는 그 뒤로 전달하지 않는다
- [ ] 리스너를 더하는 만큼 `EventListenerTimingBaselineTest` 기준을 같은 PR에서 고친다. 동기 리스너를 더하지 않는다

## 안 하는 것

* 스트림 뼈대, `note.changed` 원천: I01
* web 쿼리 전환: I04. 워크스페이스 멤버십 30초 폴링은 이번에 바꾸지 않는다(추방 404 감지가 그 경로에 기댄다)
* 로그아웃 때 열린 연결을 끊는 처리

## 완료 기준

- [ ] 위 원천 각각에 대해 서비스 테스트가 커밋 뒤에 힌트가 나가는 것과 롤백되면 나가지 않는 것을 확인한다. 원천이 하나라도 빠지면 실패하는 목록 테스트가 있다
- [ ] 노트를 만들거나 지우면 같은 워크스페이스의 연결된 멤버가 `notes.changed`를 받는다. `chats.changed`는 그 채팅의 주인에게만 간다(테스트)
- [ ] 알림 생성·읽음·초대 처리 각각이 `notifications.changed`를 내고 롤백되면 내지 않는다(테스트)
- [ ] 연결된 사용자를 추방하면 그 사용자의 연결이 해당 워크스페이스의 `note.changed`·`notes.changed`를 더는 받지 않고, 같은 사용자의 다른 워크스페이스 힌트는 계속 받는다(테스트)
- [ ] 초대 수락으로 멤버가 추가되면 연결이 새 워크스페이스를 구독한다(테스트)
- [ ] 새 리스너가 요청 스레드에서 Valkey를 기다리지 않는다(I01의 비동기 발행기를 쓴다)
- [ ] `./gradlew spotlessCheck build`가 통과한다

---

* 선행: <issue id="a98b0e30-c7d5-4572-8a4c-ea7e3dddf3dd" label="APP-1331" href="https://linear.app/minswon/issue/APP-1331/%EC%82%AC%EC%9A%A9%EC%9E%90-%EB%8B%A8%EC%9C%84-%EC%9D%B4%EB%B2%A4%ED%8A%B8-%EC%8A%A4%ED%8A%B8%EB%A6%BC-get-v1events-%EA%B6%8C%ED%95%9C-%EC%9E%AC%ED%99%95%EC%9D%B8-%EC%97%B0%EA%B2%B0-%EC%88%98%EB%AA%85-%EB%B6%84%EC%84%9D%ED%9A%8C%EC%9D%98-%EC%83%81%ED%83%9C-%ED%9E%8C%ED%8A%B8-%EC%9B%90%EC%B2%9C" /> (PRO-67-I01), <issue id="f96dd992-39bb-4e88-9969-b8de6ccf6005" label="APP-1337" href="https://linear.app/minswon/issue/APP-1337/%EC%95%8C%EB%A6%BC-%EC%9D%BD%EA%B8%B0-%EB%AA%A8%EB%8D%B8-%EC%A0%84%ED%99%98-%EC%9B%90%EB%B3%B8-%EC%A1%B0%EC%9D%B8-%EC%A0%9C%EA%B1%B0-%EC%84%9C%EB%B2%84-%ED%95%84%ED%84%B0-%EA%B8%B0%EC%A4%80-%EC%8B%9C%EA%B0%81-%EB%AA%A8%EB%91%90-%EC%9D%BD%EC%9D%8C-%EA%B0%9C%EC%88%98-%EC%A1%B0%ED%9A%8C" /> (PRO-67-I06), <issue id="4d3f04b0-7b06-4962-a10d-7af35938a96e" label="APP-1338" href="https://linear.app/minswon/issue/APP-1338/%EC%95%8C%EB%A6%BC-%EB%94%94%EC%8A%A4%ED%8C%A8%EC%B2%98-%EC%A0%95%EC%B1%85-%ED%91%9C-%EA%B8%B0%EB%B0%98-%EC%9B%B9-%EC%95%8C%EB%A6%BC%EB%A9%94%EC%9D%BC-%EC%A0%91%EC%88%98%EC%99%80-%EC%B4%88%EB%8C%80-%EC%95%8C%EB%A6%BC-%EC%9D%B4%EC%A0%84" /> (PRO-67-I07)
* 후속: <issue id="a5920b2f-8c9d-4485-b813-c31743a04b45" label="APP-1344" href="https://linear.app/minswon/issue/APP-1344/채팅-목록-노트-목록-알림-개수의-힌트-갱신-전환" /> (PRO-67-I04)
* 트랙(마일스톤): C · 이벤트 스트림
* PRD: docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
* 프로젝트 문서: `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/architecture.md`(A), `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/contract.md`(힌트 표), `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/security.md`(스트림)

Source: PRO-67-I29 · docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/issues/PRO-67-I29-server-hint-sources-lists.md` @ `1b02d393`
```

### Linear 댓글 원문

#### 댓글 f4b89b85-714a-4d5d-8cd4-c1e4dbf18ae1

```json
{
  "id": "f4b89b85-714a-4d5d-8cd4-c1e4dbf18ae1",
  "attachments": [],
  "createdAt": "2026-10-22T01:35:23.531Z",
  "updatedAt": "2026-10-22T01:35:23.511Z",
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
머지: https://github.com/team-minswon/heymoa-server/commit/ba57dcc6 (dev, PR #508), 계약 미러 docs#263. `user-event-stream.enabled` 기본 false 라 배포만으로는 동작 변화 없음. 화자 지정에 따른 참여자 자동 합류 경로는 범위 밖으로 판단(확인 필요).
```

#### 댓글 b15b113a-ce08-4eb2-9610-ab583fa297d5

```json
{
  "id": "b15b113a-ce08-4eb2-9610-ab583fa297d5",
  "attachments": [],
  "createdAt": "2026-10-22T01:31:37.340Z",
  "updatedAt": "2026-10-22T01:31:37.056Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/508 (병합·배포 전), 계약 미러: https://github.com/team-minswon/docs/pull/263

**된 것**
- `notes.changed`·`chats.changed`·`membership.changed`·`notifications.changed` 원천이 모두 커밋 뒤에만 힌트를 냅니다(`UserEventHints`, 롤백이면 안 냄, 비동기 발행기 사용, 꺼져 있으면 등록도 안 함)
- 이탈·추방은 커밋 뒤 리스너를 따로 달았고, `membership.changed` 를 받은 연결은 곧바로 허용 워크스페이스를 다시 계산합니다
- 원천 목록 시험·커밋/롤백 통합 시험·추방/수락 구독 시험, 기준선 갱신. `./gradlew spotlessCheck build` 통과

**안 된 것**
- 프로젝트 이동: server 에 이동 경로가 아직 없어 원천을 걸 곳이 없습니다
- 화자 지정으로 인한 참여자 자동 합류는 넣지 않았습니다(범위 판단, PR Notes 참고)
- asyncapi-web-server.yml SSE 구간·server-web.md 는 사람이 별도로 갱신합니다

**설계와 달라진 것**
- 없습니다
```

#### 댓글 05566b67-6154-4e07-a97e-03fdff9f70b8

```json
{
  "id": "05566b67-6154-4e07-a97e-03fdff9f70b8",
  "attachments": [],
  "createdAt": "2026-10-22T01:04:42.825Z",
  "updatedAt": "2026-10-22T01:04:42.772Z",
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
착수합니다. 선행 APP-1331·APP-1337·APP-1338 Done 확인. origin/dev `b2758673` 에서 `feature/app-1343-hint-sources-lists` 로 작업합니다(병합·배포는 별도).
```

#### 댓글 3a29a265-ab24-4b6c-a89b-44b788ceaf18

```json
{
  "id": "3a29a265-ab24-4b6c-a89b-44b788ceaf18",
  "attachments": [],
  "createdAt": "2026-10-22T00:46:47.715Z",
  "updatedAt": "2026-10-22T00:46:47.534Z",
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
이번 트랙 C server PR(heymoa-server#505, APP-1331)에 넣지 않았습니다. 선행 APP-1337·1338 은 트랙 B PR(#506)에 있고 아직 병합 전이라, 트랙 독립 출시 원칙상 C PR 안에서 풀리지 않습니다. #505·#506 이 병합된 뒤 착수합니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1343",
  "uuid": "b5fa57b8-96e2-49c2-bb18-67eb3c495876",
  "title": "노트 목록 · 채팅 · 알림 · 멤버십 힌트 원천과 구독 재계산",
  "projectMilestone": {
    "id": "2eb9a569-e14e-4a9b-9349-637e3bb3709d",
    "name": "C · 이벤트 스트림"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1343/노트-목록-채팅-알림-멤버십-힌트-원천과-구독-재계산",
  "gitBranchName": "feature/app-1343-노트-목록-채팅-알림-멤버십-힌트",
  "createdAt": "2026-10-21T23:39:30.899Z",
  "updatedAt": "2026-10-22T03:51:08.094Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T01:35:15.388Z",
  "startedAt": "2026-10-22T01:04:40.885Z",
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
      "id": "2ce2a50f-dfd0-4521-be1a-609738528180",
      "title": "[APP-1343] 노트 목록·채팅·알림·멤버십 힌트 원천과 구독 재계산",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/508"
    },
    {
      "id": "b8de8077-637c-4698-82fe-3732b45aff32",
      "title": "[APP-1343] 계약 미러: 이벤트 스트림 힌트 notes·chats·membership",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/263"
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
      "startedAt": "2026-10-21T23:39:30.899Z",
      "endedAt": "2026-10-22T01:04:40.902Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-22T01:04:40.902Z",
      "endedAt": "2026-10-22T01:35:15.413Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T01:35:15.413Z",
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
    "blockedBy": [
      {
        "id": "APP-1331",
        "title": "사용자 단위 이벤트 스트림 `GET /v1/events` — 권한 재확인 · 연결 수명 · 분석·회의 상태 힌트 원천"
      },
      {
        "id": "APP-1338",
        "title": "알림 디스패처 — 정책 표 기반 웹 알림·메일 접수와 초대 알림 이전"
      },
      {
        "id": "APP-1337",
        "title": "알림 읽기 모델 전환 — 원본 조인 제거 · 서버 필터 · 기준 시각 모두 읽음 · 개수 조회"
      }
    ],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1343",
  "uuid": "b5fa57b8-96e2-49c2-bb18-67eb3c495876",
  "title": "노트 목록 · 채팅 · 알림 · 멤버십 힌트 원천과 구독 재계산",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
  "projectId": "e674d366-83d9-404f-84d9-c9182df53b11",
  "parentId": null,
  "createdAt": "2026-10-21T23:39:30.899Z",
  "updatedAt": "2026-10-22T03:51:08.094Z",
  "url": "https://linear.app/minswon/issue/APP-1343/노트-목록-채팅-알림-멤버십-힌트-원천과-구독-재계산"
}
```
