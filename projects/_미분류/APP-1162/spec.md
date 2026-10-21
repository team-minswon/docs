# APP-1162 — 녹음 독의 「권한 확인 중·녹음 시작 중·녹음 마무리 중」 글자를 평소에는 숨기고 오래 걸릴 때만 열린 툴팁으로 보여 줍니다

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1162/녹음-독의-권한-확인-중녹음-시작-중녹음-마무리-중-글자를-평소에는-숨기고-오래-걸릴-때만-열린-툴팁으로-보여-줍니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 현상

녹음을 시작하거나 끝낼 때 독(하단 중앙 녹음 컨트롤)이 스피너 옆에 「권한 확인 중」「녹음 시작 중」「녹음 마무리 중」 글자를 펼쳐 독이 잠깐 넓어졌다 줄어듭니다. 대부분은 1초 안에 끝나는 전환이라 글자를 읽기도 전에 사라지고, 독 너비가 흔들립니다.

## 할 일

* 평소에는 스피너만 보여 독 너비를 그대로 둡니다. 스크린리더용 상태 글자(`role=status`)는 시각적으로만 숨기고 남깁니다
* 전환이 일정 시간(약 1.5초) 넘게 걸리면 독 옆에 **열린 상태의 툴팁**으로 같은 글자를 보여 줍니다(예: 권한 팝업 응답 대기, 서버 연결 지연)
* 스피너는 그대로 유지합니다

## 안 하는 것

실패·차단 사유 표시(기존 토스트·안내 유지), 다른 컨트롤의 상태 글자.
```

### Linear 댓글 원문

#### 댓글 ab688be7-30b8-43ba-8c9d-fecbc1519ea1

```json
{
  "id": "ab688be7-30b8-43ba-8c9d-fecbc1519ea1",
  "attachments": [],
  "createdAt": "2026-10-17T00:43:27.959Z",
  "updatedAt": "2026-10-17T00:43:27.938Z",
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
머지: dev 로컬 squash (main은 아직 올리지 않았습니다)

**된 것**
- 녹음 독의 「권한 확인 중」「녹음 시작 중」「녹음 마무리 중」 글자를 평소에는 펼치지 않고 스피너만 보입니다. 상태 글자는 스크린리더용 `role=status`(sr-only)로 남겨 처음부터 읽힙니다
- 전환이 **1.5초를 넘게** 걸리면 독 오른쪽에 **열린 툴팁**으로 같은 글자를 보여 줍니다. 단계가 바뀌면 지연 시간을 처음부터 다시 셉니다. 스피너는 그대로입니다
- 실제 브라우저에서 마이크 허용을 4.5초 늦춰 확인했습니다: 0.6초 시점은 스피너만(독 너비 99 → 95px로 거의 그대로), 2.3초 시점은 「권한 확인 중」 툴팁이 열려 있습니다
- 검증: vitest 2505개(툴팁 지연 테스트 추가), lint·typecheck·build, 녹음 e2e, codex 리뷰 지적 없음

**안 된 것**
- 지연 시간(1.5초)은 실측이 아니라 감으로 정했습니다. 권한 팝업 응답은 사용자 속도에 달려 있고 서버 연결은 보통 1초 안이라는 점만 근거입니다

**설계와 달라진 것**
없습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1162",
  "uuid": "e062c430-1ac9-4403-92cf-24495e708348",
  "title": "녹음 독의 「권한 확인 중·녹음 시작 중·녹음 마무리 중」 글자를 평소에는 숨기고 오래 걸릴 때만 열린 툴팁으로 보여 줍니다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1162/녹음-독의-권한-확인-중녹음-시작-중녹음-마무리-중-글자를-평소에는-숨기고-오래-걸릴-때만-열린-툴팁으로-보여-줍니다",
  "gitBranchName": "feature/app-1162-녹음-독의-「권한-확인-중녹음-시작-중녹음-마무리",
  "createdAt": "2026-10-17T00:39:25.950Z",
  "updatedAt": "2026-10-17T00:43:29.572Z",
  "archivedAt": null,
  "completedAt": "2026-10-17T00:43:29.553Z",
  "startedAt": "2026-10-17T00:39:25.998Z",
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
      "startedAt": "2026-10-17T00:39:25.950Z",
      "endedAt": "2026-10-17T00:43:29.568Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-17T00:43:29.568Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
