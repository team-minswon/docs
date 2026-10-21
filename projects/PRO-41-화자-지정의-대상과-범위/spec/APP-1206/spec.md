# 설정 멤버 목록에서 이름 바꾸기

> 갱신: 2026-10-18

- 이슈: [APP-1206](https://linear.app/minswon/issue/APP-1206) · 선행 server [APP-1204](../APP-1204/spec.md) · 같이 [APP-1210](../APP-1210/spec.md)
- 영향받는 서비스: **heymoa-web**
- 계약 변경: 없음(APP-1204 계약을 쓴다)

## 화면

- 멤버 행 끝 「⋯」 메뉴 → 「이름 변경」(본인 행, ADMIN 이면 모든 행) · 「내보내기」(ADMIN, 남의 행). 역할 선택은 행에 그대로
- 「이름 변경」 대화상자: 아바타+현재 이름+이메일, 입력(1~30자, 글자 수), placeholder 와 안내에 계정 이름(비우면 계정 이름으로 돌아감), 취소·저장(변화 없으면 비활성), Enter 저장·Esc 닫기, 저장 중 loading, 실패하면 닫지 않고 서버 문구
- 표시 이름이 있으면 보조 줄에 「계정 이름 ○○ · 이메일」
- 행에는 편집 상태가 없어 높이가 바뀌지 않는다

## 데이터

- 낙관적 갱신: 요청 전에 이름 사본(멤버 목록·참석자·화자·담당·회의 시작자)을 고치고, 응답을 그대로 쓴다. 재조회하지 않는다. 실패하면 서버가 확인한 이름으로 되돌린다
- 같은 사람이 다른 워크스페이스에서 다른 이름일 수 있어, 이 워크스페이스에 속한 것으로 확인된 조회만 고친다
- 서버가 `displayName`·`accountName` 을 안 줘도(배포 전) 계정 이름 = `name` 으로 그린다

---

## Linear 원문 보존 (2026-10-22)

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1206/설정-멤버-목록에서-멤버-이름을-바꿀-수-없습니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 현상

설정 › 멤버에는 역할 변경·내보내기만 있고 이름을 바꿀 자리가 없습니다. 구글 계정 이름이 부적절해도 워크스페이스 안에서 고칠 수 없습니다.

## 할 일 (web)

* 멤버 행에 이름 변경(본인 행, ADMIN 이면 모든 행). 임시 참여자 행과 같은 규칙으로 정리.
* 표시 이름과 계정 이름이 다르면 계정 이름 보조 표기. 비우면 계정 이름으로 되돌림.
* 낙관적 갱신(응답을 캐시에 직접, 재조회 없음) + 참석자·화자·담당 캐시도 함께 고침. 실패 시 롤백+토스트.
* 서버 응답에 `displayName` 이 없어도 깨지지 않게(계정 이름 대체).
```

### Linear 댓글 원문

#### 댓글 58517147-b9d5-4ffe-90ab-95775f0cc72c

```json
{
  "id": "58517147-b9d5-4ffe-90ab-95775f0cc72c",
  "attachments": [],
  "createdAt": "2026-10-18T09:47:11.734Z",
  "updatedAt": "2026-10-18T09:47:11.701Z",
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
머지: heymoa-web dev·main `2154963d`

**된 것**
- 멤버 행 끝 「⋯」 메뉴 → 이름 변경(본인 행, ADMIN 은 모든 행) · 내보내기(ADMIN, 남의 행). 이름 변경은 대화상자(아바타·현재 이름·이메일, 30자·글자 수, placeholder 와 안내에 계정 이름, 비우면 계정 이름, 변화 없으면 저장 잠금, Enter·Esc, 저장 중 loading, 실패 시 닫지 않고 서버 문구, 저장 중 닫으면 실패를 토스트로)
- 고친 이름이면 보조 줄 「계정 이름 ○○ · 이메일」, 행 높이 그대로(56px, 1440·1024·640·375 실측)
- 낙관적 갱신: 멤버 목록·참여자·회의 시작자·화자·담당 캐시를 응답으로 직접 고침(재조회 없음), 이 워크스페이스 것으로 확인된 조회만. 실패하면 지금 캐시 기준으로 되돌림. 서버가 `displayName`·`accountName` 을 안 줘도 계정 이름으로 대체
- 계정 설정 이름 칸을 「계정 이름」으로, 아래 한 줄 안내(스켈레톤 높이 128 로 맞춤)
- 검증: test:run 2578·lint·typecheck·build 통과, e2e `member-rename.spec.ts` 추가·통과(기존 실패 `assigns a workspace member…` 와 3100 고정 포트를 보는 download 1건 외 통과), codex 2회 P2 반영

**안 된 것**
- server 배포 전에는 이름 변경이 실패합니다(목록·화면은 깨지지 않음)

**설계와 달라진 것**
- 인라인 편집 대신 행 끝 메뉴 + 대화상자(사용자 지시)
```

#### 댓글 6d131eed-abe3-4c01-a301-531fe65b1ebc

```json
{
  "id": "6d131eed-abe3-4c01-a301-531fe65b1ebc",
  "attachments": [],
  "createdAt": "2026-10-18T08:39:05.845Z",
  "updatedAt": "2026-10-18T08:39:05.782Z",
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
착수합니다. 먼저 DESIGN.md·설정 창의 멤버 행·임시 참여자 행 패턴을 읽고 두 행이 같이 쓸 이름 변경 규칙을 정한 뒤, 계약 갱신(server APP-1204) → 낙관적 갱신 훅(APP-1194 `use-rename-guest` 일반화) → 화면 → MSW·vitest·e2e·화면 캡처 순으로 갑니다. 로컬 `pro-41/화자-지정의-대상과-범위` 에 쌓고 plan 은 따로 쓰지 않습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1206",
  "uuid": "89555c1e-f9f1-476d-82bc-0a67ed70bc9d",
  "title": "설정 멤버 목록에서 멤버 이름을 바꿀 수 없습니다",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1206/설정-멤버-목록에서-멤버-이름을-바꿀-수-없습니다",
  "gitBranchName": "feature/app-1206-설정-멤버-목록에서-멤버-이름을-바꿀-수-없습니다",
  "createdAt": "2026-10-18T08:38:49.760Z",
  "updatedAt": "2026-10-18T09:47:19.925Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T09:47:19.895Z",
  "startedAt": "2026-10-18T08:38:49.817Z",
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
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-18T08:38:49.760Z",
      "endedAt": "2026-10-18T09:47:19.918Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T09:47:19.918Z",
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
        "id": "APP-1204",
        "title": "워크스페이스 멤버 이름을 고칠 수 없어 구글 계정 이름이 그대로 보입니다"
      },
      {
        "id": "APP-1194",
        "title": "설정의 임시 참여자 목록에서 이름을 고칠 수 없습니다"
      },
      {
        "id": "APP-1210",
        "title": "임시 참여자 이름을 고치면 행이 찌그러지고 연동 후보에 얼굴이 없습니다"
      }
    ],
    "duplicateOf": null
  }
}
```
