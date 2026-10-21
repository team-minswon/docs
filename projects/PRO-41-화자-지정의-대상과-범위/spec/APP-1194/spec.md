# 설정의 임시 참여자 목록에서 이름을 고친다

> 갱신: 2026-10-18

- 이슈: [APP-1194](https://linear.app/minswon/issue/APP-1194) · 선행 server [APP-1193](https://linear.app/minswon/issue/APP-1193)
- 프로젝트: [PRO-41 화자 지정의 대상과 범위](../../prd.md)
- 영향받는 서비스: **heymoa-web**
- 계약 변경: 없음 (APP-1193 계약을 미러로 받는다)

## 무엇을 바꾸나

설정 › 임시 참여자 행에서 ADMIN 이 이름을 고친다. 「이름 변경」 → 행 안에서 입력으로 바뀌고
Enter 저장 · Esc 취소 · 빈 값은 저장 불가. 멤버에게는 보이지 않는다.

- **낙관적 갱신** — 저장하면 이름을 바로 바꿔 보이고, 응답 값을 목록 캐시에 `setQueryData` 로 직접 쓴다.
  실패하면 되돌리고 토스트. `invalidateQueries` 로 재조회하지 않는다
- 같은 임시 참여자에 대한 연속 요청은 mutation `scope` 로 한 줄씩 순서대로 보낸다
- 이 이름을 쓰는 다른 캐시(참석자 필드·화자 지정 후보·전사의 화자 이름)도 응답 값으로 고친다. 전체 invalidate 없음

## 하지 않는 것

옛 요약 본문의 이름 정정.

---

## Linear 원문 보존 (2026-10-22)

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1194/설정의-임시-참여자-목록에서-이름을-고칠-수-없습니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 할 일

* 설정 › 임시 참여자 목록의 행에서 ADMIN 이 이름을 고칩니다(「이름 변경」 → 행 안에서 입력으로 바뀌고 Enter 저장 · Esc 취소). 멤버에게는 보이지 않습니다
* **낙관적 갱신**: 저장하면 이름을 바로 바꿔 보이고, 응답 값을 목록 캐시에 직접 씁니다. 실패하면 되돌리고 토스트. 재조회로 덮지 않습니다. 연달아 고치는 요청은 한 줄로 순서대로 보냅니다
* 이 이름을 쓰는 다른 화면(참석자 필드·화자 지정 후보·전사의 화자 이름)의 캐시도 응답으로 고칩니다. 목록 전체 invalidate 로 다시 받지 않습니다
* 계약 미러·orval·목, 시험

## 하는 일 아닌 것

옛 요약 본문의 이름 정정

선행: server 임시 참여자 이름 변경 이슈
```

### Linear 댓글 원문

#### 댓글 2f4574ef-07ac-4c75-bd1a-cf61297d3434

```json
{
  "id": "2f4574ef-07ac-4c75-bd1a-cf61297d3434",
  "attachments": [],
  "createdAt": "2026-10-18T08:25:54.911Z",
  "updatedAt": "2026-10-18T08:25:54.884Z",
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
web dev·main `ad4b642c` (원격 PR 없음, 로컬 squash)

**된 것**
- 설정 › 임시 참여자 행에서 ADMIN 이 「이름 변경」 → 입력, Enter 저장 · Esc 취소 · 빈 값 저장 불가 · 한글 조합 중 Enter 무시. 멤버에게는 안 보임
- 낙관적 갱신: 저장 즉시 이름이 바뀌고 응답 값을 `setQueryData` 로 직접 씀(받아 온 시각 유지, invalidate 없음). 실패 시 서버가 확인한 이름으로 롤백 + 전역 토스트. 같은 사람 연속 요청은 mutation `scope` 로 한 줄, 요청 상태는 컴포넌트 밖에 둬 재마운트에도 유지, 쓰기 전에 진행 중 조회를 취소
- 같은 이름 사본도 응답으로 고침: 임시 참여자 목록(쪽 키 전부), 회의 상세·참여자·노트 목록의 참여자, 할 일·검토 항목의 담당, 전사의 화자 이름
- 계약 미러(`scripts/sync-openapi.mjs`)·orval·MSW 목(`renameWorkspaceGuest`)·vitest·e2e 추가. test:run 2553, lint, typecheck, build 통과, codex review P2 셋 반영

**안 된 것**
- e2e `assigns a workspace member who is not yet a participant...` 1건이 dev 기준선에서도 실패(이 변경과 무관, 별도 확인 필요). 나머지 e2e 111건 통과
- 목록은 이름 순서를 다시 정렬하지 않음(다음 조회 때 정렬). 옛 요약 본문의 이름은 범위 밖
- openapi3.yml 은 sync 스크립트가 기존 문의 구간의 따옴표 서식까지 정규화해 서식 diff 가 섞임(값은 동일)

**설계와 달라진 것**
- 없습니다 (서버 배포 전에는 실제 서버에서 404/405 가 날 수 있음)
```

#### 댓글 86ba2886-5e3f-4302-9a76-1c04a297a54d

```json
{
  "id": "86ba2886-5e3f-4302-9a76-1c04a297a54d",
  "attachments": [],
  "createdAt": "2026-10-18T08:03:06.982Z",
  "updatedAt": "2026-10-18T08:03:06.960Z",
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
착수 대기: 선행 APP-1193(server) 계약이 미러에 반영된 뒤 이어서 진행합니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1194",
  "uuid": "53bfd247-1f87-4da4-8f26-616931970b95",
  "title": "설정의 임시 참여자 목록에서 이름을 고칠 수 없습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1194/설정의-임시-참여자-목록에서-이름을-고칠-수-없습니다",
  "gitBranchName": "feature/app-1194-설정의-임시-참여자-목록에서-이름을-고칠-수",
  "createdAt": "2026-10-18T07:59:55.844Z",
  "updatedAt": "2026-10-18T08:39:05.951Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T08:25:56.485Z",
  "startedAt": "2026-10-18T08:13:20.192Z",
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
      "startedAt": "2026-10-18T07:59:55.844Z",
      "endedAt": "2026-10-18T08:13:20.207Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-18T08:13:20.207Z",
      "endedAt": "2026-10-18T08:25:56.513Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T08:25:56.513Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-41] 화자 지정의 대상과 범위",
  "projectId": "16be3760-7c07-45f3-8dbf-a46f6445f8ad",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1193",
        "title": "임시 참여자의 이름을 고치는 API가 없어 오타가 나면 지우고 다시 만들어야 합니다"
      },
      {
        "id": "APP-1206",
        "title": "설정 멤버 목록에서 멤버 이름을 바꿀 수 없습니다"
      }
    ],
    "duplicateOf": null
  }
}
```
