# 사용자 표시를 사용자별 키로 옮기고 로그아웃 때 지운다

- 이슈: [APP-1182](https://linear.app/minswon/issue/APP-1182)
- 프로젝트: [PRO-63 브라우저 저장소 정리](../../prd.md)
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음

## 무엇이 문제인가

PRD 의 「왜 지금」과 같다.

## 이렇게 만들었다

- `lib/storage/user-flags.ts` 한 모듈. 세 표시의 이름을 `USER_FLAGS` 로 선언하고 `readUserFlag` · `writeUserFlag` · `clearUserFlags` 를 낸다. 읽기는 「없음(null)」과 「저장소를 못 읽음(undefined)」을 구분한다 — 소개 안내는 못 읽으면 닫힌 것으로 본다(못 읽는 브라우저에서 매번 뜨는 안내가 되지 않게).
- 옛 키 정리는 모듈을 처음 읽을 때 한 번(`purgeLegacyOnce`).
- 사용자를 모르는 상태(`useAuthUserId` 가 `undefined`)에서는 표시를 읽지도 쓰지도 않는다. `useAuthUserId` 는 공급자가 없어도 던지지 않는다.
- `leaveAuthenticatedApp` 이 `resetAnalytics()` 곁에서 `clearUserFlags()` 를 부른다. 로그아웃과 세션 만료가 모두 이 자리를 지난다.
- 모듈 머리 주석에 저장소 전체 키의 자리 기준과 지금 있는 키 목록을 둔다.
- 설계 이력: 정리안에서는 로그아웃 때 지우는 것을 별도 단계로 뒀으나, 「남은 값이 다른 사람 로그인에 문제가 될까 봐」라는 요청 의도에 맞춰 같은 이슈에서 함께 했다.

## 시험

- 사용자별 분리, 옛 키 정리 때 분석 거부 보존, 전체 삭제 때 기기 범위 키 보존, 소개 · 말풍선 · 답변 읽음 컴포넌트 시험.

## 알려진 한계

- `leaveAuthenticatedApp` 이 `clearUserFlags()` 를 부르는 연결을 직접 검증하는 시험은 없다.


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1182](https://linear.app/minswon/issue/APP-1182/브라우저-저장소의-사용자-표시가-전역-키에-남아-계정을-바꾸면-앞-사람의-값을-이어받습니다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 현상

소개 닫음(`agent-intro-dismissed`)·종료 말풍선 끔(`end-nudge-off`)·답변 읽음(`feedback-seen`)이 사용자 구분 없는 전역 키라 같은 브라우저에서 계정을 바꾸면 앞 사람의 값을 이어받고, 로그아웃해도 저장소가 그대로 남습니다. 읽는 코드가 사라진 `desktop-promo-dismissed` 도 남아 있습니다. 정리안: [https://claude.ai/artifact/LAt49BgK1HAe39ws8EpLZh](<https://claude.ai/artifact/LAt49BgK1HAe39ws8EpLZh>)

## 할 일

* 세 키를 `heymoa:u:{userId}:...` 로 옮기고 `lib/storage/user-flags` 한 곳에서 읽고 씁니다. 저장소 전체 키의 자리 기준을 그 파일 머리에 적습니다
* 옛 전역 키 셋과 죽은 키를 처음 읽을 때 한 번 지웁니다
* 로그아웃·세션 만료(`leaveAuthenticatedApp`) 때 사용자 표시를 지웁니다. 분석 거부 등 기기 범위 키는 남깁니다

## 하는 일 아닌 것

저장소 버전 일괄 초기화(분석 거부까지 지울 위험), 온보딩 체크리스트·마지막 워크스페이스 키 변경, IndexedDB 미전송 녹음 조각, 서버 사용자 설정(DB).
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1182",
  "uuid": "a4afe688-ac6b-4911-8b8a-ae4d7e623b27",
  "title": "브라우저 저장소의 사용자 표시가 전역 키에 남아 계정을 바꾸면 앞 사람의 값을 이어받습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1182/브라우저-저장소의-사용자-표시가-전역-키에-남아-계정을-바꾸면-앞-사람의-값을-이어받습니다",
  "gitBranchName": "feature/app-1182-브라우저-저장소의-사용자-표시가-전역-키에-남아-계정을",
  "createdAt": "2026-10-18T06:59:54.408Z",
  "updatedAt": "2026-10-18T07:42:36.665Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T07:01:43.749Z",
  "startedAt": "2026-10-18T06:59:54.485Z",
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
      "startedAt": "2026-10-18T06:59:54.408Z",
      "endedAt": "2026-10-18T07:01:43.769Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T07:01:43.769Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-63] 브라우저 저장소 정리",
  "projectId": "717ba134-5832-40f5-8599-a576d4c10442",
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
    "id": "P-APP-71",
    "uuid": "717ba134-5832-40f5-8599-a576d4c10442",
    "name": "[PRO-63] 브라우저 저장소 정리",
    "status": {
      "id": "cc05a1f2-ffbc-4963-ab6d-6ed84107ae61",
      "name": "Completed",
      "type": "completed"
    },
    "completedAt": "2026-10-23T09:49:17.602Z",
    "url": "https://linear.app/minswon/project/pro-63-브라우저-저장소-정리-f9cb4855de65"
  }
}
```


### 댓글



#### 4675df85-9225-4eb0-97ce-845a086f64e2


```json
{
  "id": "4675df85-9225-4eb0-97ce-845a086f64e2",
  "attachments": [],
  "createdAt": "2026-10-18T07:01:42.329Z",
  "updatedAt": "2026-10-18T07:01:42.304Z",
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
머지: dev 에 반영하고 main 을 ff 해 Vercel 배포를 시작했습니다.

**된 것**
- 소개 닫음·종료 말풍선 끔·답변 읽음을 `heymoa:u:{userId}:…` 키로 옮기고 `lib/storage/user-flags` 한 곳에서 읽고 씁니다(저장소 전체 키의 자리 기준을 파일 머리에 적음)
- 옛 전역 키 셋과 죽은 `desktop-promo-dismissed` 를 처음 읽을 때 한 번 지웁니다. 분석 거부 등 기기 범위 키는 건드리지 않습니다
- 로그아웃·세션 만료 때(`leaveAuthenticatedApp`) 사용자 표시를 지웁니다
- vitest 2540·lint·typecheck·build 통과. e2e 110 통과

**안 된 것**
- e2e `smoke.spec.ts` 「assigns a workspace member who is not yet a participant…」 1건은 dev 에서도 이미 실패(이 이슈와 무관)
- 로그아웃 때 지우는 동작을 단위로 검증하는 시험은 `clearUserFlags` 만 있고, `leaveAuthenticatedApp` 호출 연결 시험은 없습니다
- IndexedDB 미전송 녹음 조각이 다른 계정 로그인 때 어떻게 되는지는 확인하지 못했습니다(이 이슈 범위 밖)

**설계와 달라진 것**
- 정리안에서는 로그아웃 때 지우는 것을 별도 단계로 두었으나, 「남은 값이 다른 사람 로그인에 문제가 될까 봐」라는 요청 의도에 맞춰 같은 이슈에서 함께 했습니다. 같은 사람이 다시 로그인하면 소개·말풍선이 한 번 더 뜹니다
```
