# APP-1344 — 채팅 목록 · 노트 목록 · 알림 개수의 힌트 갱신 전환

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1344](https://linear.app/minswon/issue/APP-1344/채팅-목록-노트-목록-알림-개수의-힌트-갱신-전환). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 배경

채팅 목록은 채팅 패널을 한 번이라도 연 뒤부터 5초(`CHAT_LIST_POLL_MS`)마다 첫 쪽 50개를 다시 읽는다. 노트 목록은 목록 화면이 떠 있는 동안 항상 폴링한다(진행 중 회의가 있으면 10초, 없으면 30초). 같은 키를 목록 화면, 시작 안내 체크리스트, 데스크톱 앱의 활성 회의 보고가 각자 관찰한다. 목록이 바뀌는 일은 드문데 열려 있는 화면마다 요청이 계속 나간다. 트랙 C에 속한다. 이 이슈가 끝나면 두 목록은 `chats.changed`·`notes.changed` 힌트가 오면 다시 읽고, 스트림이 건강할 때만 폴링을 느슨하게 둔다. 알림 안 읽은 개수도 트랙 B(I09)가 60초 폴링으로 시작한 것을 `notifications.changed` 힌트로 가속한다.

## 하는 것

- [ ] 채팅 목록 쿼리(`useGetAgentChats`)의 `refetchInterval`을 I02의 공용 헬퍼로 바꾼다. `chats.changed`를 받으면 목록을 다시 읽는다. 열린 대화의 메시지 스트림은 건드리지 않는다
- [ ] 노트 목록의 목록 화면과 시작 안내 체크리스트 관찰자의 `refetchInterval`을 공용 헬퍼로 바꾼다. `notes.changed`를 받으면 워크스페이스 목록(그리고 `projectId`가 있으면 프로젝트 목록)을 다시 읽는다. 체크리스트가 닫혀 있으면 폴링이 없는 지금 동작을 유지한다
- [ ] 알림 안 읽은 개수 쿼리(I09)의 `refetchInterval`을 공용 헬퍼로 바꾸고 `notifications.changed`를 받으면 개수를 다시 읽는다. 모달이 닫혀 있을 때 목록을 다시 읽지 않는다
- [ ] 바꾼 쿼리의 요청 수를 같은 시나리오로 전환 전후에 재서 이슈 완료 댓글에 기록한다

## 안 하는 것

* **데스크톱 앱의 활성 회의 보고(30초)**: 같은 노트 목록 키의 세 번째 관찰자이고, 앱이 150초 안에 보고가 없으면 트레이 목록을 비우는 규칙과 짝이다. 간격을 바꾸지 않는다
* 워크스페이스 멤버십 30초 폴링: 추방(404) 감지가 그 경로에 기댄다
* 분석 흐름: I03
* 목록 필터·정렬 변경

## 완료 기준

- [ ] `chats.changed`를 받으면 채팅 목록이, `notes.changed`를 받으면 노트 목록이 다시 읽힌다. 스트림이 건강한 동안에는 느슨한 안전망 외에 요청이 나가지 않는다(테스트)
- [ ] 스트림을 끊으면 두 목록의 폴링이 지금 간격(채팅 5초, 노트 10/30초)으로 돌아온다(테스트)
- [ ] 데스크톱 활성 회의 보고의 30초 간격과 하트비트 규칙이 그대로임을 테스트로 확인한다
- [ ] I29의 원천(노트 생성·수정·삭제·참석자 교체·회의 상태, 채팅 생성·턴·정산·취소·승인)이 구현돼 있음을 확인한 뒤에만 이 폴링을 줄인다
- [ ] 전환 전후 요청 수가 기록돼 있다
- [ ] `pnpm test:run && pnpm verify`가 통과한다

---

* 선행: <issue id="4def5b6b-0a7e-46bd-a681-9e427637ee94" href="https://linear.app/minswon/issue/APP-1335/web-이벤트-스트림-provider-힌트별-쿼리-무효화-숨은-탭-모으기-폴링-복귀">APP-1335</issue> (PRO-67-I02), <issue id="b5fa57b8-96e2-49c2-bb18-67eb3c495876" href="https://linear.app/minswon/issue/APP-1343/노트-목록-채팅-알림-멤버십-힌트-원천과-구독-재계산">APP-1343</issue> (PRO-67-I29), <issue id="7fa61c61-8954-4a13-9629-21c62d391d0a" href="https://linear.app/minswon/issue/APP-1340/사이드바-알림-모달-초대-처리-서버-필터-60초-개수-폴링">APP-1340</issue> (PRO-67-I09)
* 후속: 없음
* 트랙(마일스톤): C · 이벤트 스트림
* PRD: docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
* 프로젝트 문서: `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/architecture.md`(A, 현재 폴링 표), `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/contract.md`(힌트 표)

Source: PRO-67-I04 · docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/issues/PRO-67-I04-web-chat-note-list-hints.md` @ `1b02d393`
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1344",
  "uuid": "a5920b2f-8c9d-4485-b813-c31743a04b45",
  "title": "채팅 목록 · 노트 목록 · 알림 개수의 힌트 갱신 전환",
  "projectMilestone": {
    "id": "2eb9a569-e14e-4a9b-9349-637e3bb3709d",
    "name": "C · 이벤트 스트림"
  },
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1344/채팅-목록-노트-목록-알림-개수의-힌트-갱신-전환",
  "gitBranchName": "feature/app-1344-채팅-목록-노트-목록-알림-개수의-힌트-갱신-전환",
  "createdAt": "2026-10-21T23:39:51.706Z",
  "updatedAt": "2026-10-22T03:49:26.182Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T03:49:26.156Z",
  "startedAt": "2026-10-22T03:31:13.242Z",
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
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-21T23:39:51.706Z",
      "endedAt": "2026-10-22T03:31:13.279Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-22T03:31:13.279Z",
      "endedAt": "2026-10-22T03:49:26.176Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T03:49:26.176Z",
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
        "id": "APP-1335",
        "title": "web 이벤트 스트림 provider — 힌트별 쿼리 무효화 · 숨은 탭 모으기 · 폴링 복귀"
      },
      {
        "id": "APP-1340",
        "title": "사이드바 알림 모달 — 초대 처리 · 서버 필터 · 60초 개수 폴링"
      },
      {
        "id": "APP-1343",
        "title": "노트 목록 · 채팅 · 알림 · 멤버십 힌트 원천과 구독 재계산"
      }
    ],
    "relatedTo": [],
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



#### bca22042-6727-4d7c-9db0-5e2bad38320d


```json
{
  "id": "bca22042-6727-4d7c-9db0-5e2bad38320d",
  "attachments": [],
  "createdAt": "2026-10-22T03:49:24.031Z",
  "updatedAt": "2026-10-22T03:49:23.988Z",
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
로컬 dev 병합: `643f9a99`(병합 커밋 `12f82310`). 아직 운영에 안 나갔습니다.

**된 것**
- 채팅 목록(`useGetAgentChats` 5초)·노트 목록 화면과 시작 안내 체크리스트 관찰자(10/30초)·알림 안 읽은 개수(60초)를 `hintedInterval` 로. 체크리스트가 닫혀 있으면 폴링 없음 그대로
- 힌트 → 쿼리(APP-1335 표): `chats.changed` → 채팅 목록, `notes.changed` → 워크스페이스·(projectId 있으면) 프로젝트 목록, `notifications.changed` → 안 읽은 개수 + 열린 모달 첫 쪽만(닫혀 있으면 목록 안 읽음)
- 데스크톱 활성 회의 보고 30초·창이 숨어도 보고는 그대로(테스트로 고정)
- server 원천(I29, server dev `ba57dcc6`) 확인: notes.changed — 노트 생성·수정·삭제·참석자 교체(사람·게스트)·맥락 변경·회의 상태 / chats.changed — 채팅 생성·턴 생성·정산(취소 포함)·승인
- 목 힌트 버스(`lib/mocks/user-events.ts`): 채팅 생성·턴 시작·승인 요청/처리·정산 때 `chats.changed`
- 테스트: 노트 목록 간격 건강 60초 / 끊김 10·30초, 데스크톱 보고 30초 고정, 힌트 표(APP-1335)
- 게이트: vitest 3043 · lint · typecheck · build 통과, e2e 226 통과 · `help-en.spec.ts:11` 단독 통과. `smoke.spec.ts:1150` 은 진짜 실패였습니다 — 힌트로 목록이 곧바로 갱신돼 대화 제목·목록 행에도 같은 글이 서서 단언을 대화 본문으로 좁혔습니다

**전환 전후 요청 수**(목 서버, 1440, 60초, 스트림 건강)

| 화면 | 쿼리 | 전 | 후 |
|---|---|---|---|
| 노트 전체 화면(에이전트 레일 열림) | 채팅 목록 | 13 | 2 |
| 노트 전체 화면 | 워크스페이스 노트 목록 | 7 | 2 |
| 노트 목록 화면 | 워크스페이스 노트 목록 | 8 | 3 |
| 노트 목록 화면 | 안 읽은 알림 개수 | 3 | 3 (60초 시작값이 이미 안전망과 같음, 목 스트림이 60초마다 힌트) |

**안 된 것**
- 운영은 스트림이 꺼져 있어(404) server 플래그를 켜기 전까지 지금 간격 그대로입니다
- 목은 노트 변경에 `notes.changed` 를 내지 않습니다(화면이 자기 변경 뒤 직접 무효화하므로 e2e 영향 없음, 다른 탭 변경은 목에 없음)

**설계와 달라진 것**
- 건강 컨텍스트를 `lib/events/health.ts` 로 옮겼습니다(lib 훅 `use-chat-turn` 이 components 를 가져오지 않게)
```


#### 3b486bf7-2d7b-48c4-834b-f3ac1109e3e3


```json
{
  "id": "3b486bf7-2d7b-48c4-834b-f3ac1109e3e3",
  "attachments": [],
  "createdAt": "2026-10-22T03:31:14.831Z",
  "updatedAt": "2026-10-22T03:31:14.605Z",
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
착수합니다(선행 APP-1343 server dev `ba57dcc6` Done, APP-1335·1340 dev 병합). 브랜치 `pro-67/notification-modal`.

1. 채팅 목록(5초)·노트 목록 화면과 시작 안내 체크리스트 관찰자(10/30초)·알림 안 읽은 개수(60초)를 `hintedInterval` 로. 데스크톱 활성 회의 보고 30초는 그대로
2. 힌트 표(APP-1335)가 이미 `chats.changed`·`notes.changed`·`notifications.changed` 를 해당 키에 잇는다 — 모달이 닫혀 있으면 목록은 안 읽음
3. 원천(I29) 확인, 전환 전후 요청 수 기록
```
