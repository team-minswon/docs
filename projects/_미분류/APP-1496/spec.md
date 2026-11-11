# APP-1496 — 안건 확정 빈 답 로그에 사유가 없어 원인을 가를 수 없음

갱신: 2026-11-11

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1496/안건-확정-빈-답-로그에-사유가-없어-원인을-가를-수-없음)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
운영에서 `안건 확정 빈 답: run_key=… attempt=N` WARN 이 30일 97번 났습니다(1차 67·2차 20·3차 10). 11-04 두 건(17:09 `0S4E94KAHMX0M`, 18:54 `0S4EQH6XVS4ZV`)은 OpenRouter 생성 기록상 OpenAI 가 `finish_reason=stop` 으로 정상 종료했습니다. 모델은 답을 냈는데 우리가 못 읽은 것입니다. 17:09 건은 출력 2,426토큰(평소 약 550의 4배)이었습니다.

`settler.py` 의 `_read_answer` 는 파싱 실패·소속 0개·전부 없는 명제 번호·`answer_reader` 의 ValueError 를 모두 `None` 으로 돌려, 로그로는 넷 중 무엇인지 알 수 없습니다. 응답 본문은 어디에도 남지 않습니다(Langfuse 미사용).

**할 일**

* 빈 답 WARN 에 `reason=`(parse_failed·no_members·unknown_proposals·reader_rejected)과 출력 길이를 싣습니다. 본문은 남기지 않습니다.
* 재시도 횟수·동작은 바꾸지 않습니다.

조사 기록: [https://claude.ai/artifact/MX7Bcm5ffixmBZG3yBbyuU](<https://claude.ai/artifact/MX7Bcm5ffixmBZG3yBbyuU>)
```

### Linear 댓글 원문

#### 댓글 013cf4da-3078-46b2-bb4d-65bb3d3fd4e8

```json
{
  "id": "013cf4da-3078-46b2-bb4d-65bb3d3fd4e8",
  "attachments": [],
  "createdAt": "2026-11-04T12:11:51.575Z",
  "updatedAt": "2026-11-04T12:11:51.537Z",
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
PR: https://github.com/team-minswon/heymoa-ai/pull/301 (dev `4dc2b97c`) 병합했습니다. 운영 배포는 아직이고, 다음 ai 배포에 함께 나갑니다. 배포 뒤 Loki 에서 `|= "안건 확정 빈 답" | regexp "reason=(?P<reason>\w+)"` 로 사유 분포를 봅니다.
```

#### 댓글 84e165c7-27fb-4bd8-8bce-b4ae51d30fca

```json
{
  "id": "84e165c7-27fb-4bd8-8bce-b4ae51d30fca",
  "attachments": [],
  "createdAt": "2026-11-04T11:16:58.315Z",
  "updatedAt": "2026-11-04T11:16:58.293Z",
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
워크트리 `heymoa-ai/.worktrees/app-1496`(브랜치 `feat/app-1496/settle-empty-reason`)에 구현했습니다. 로그 한 줄 변경이라 plan 없이 진행했습니다. push·PR·배포는 아직 하지 않았습니다.

**된 것**
- 빈 답 WARN 끝에 `reason=parse_failed|no_members|unknown_proposals|reader_rejected` 와 `output_tokens=` 를 붙였습니다. 앞부분 `안건 확정 빈 답: run_key=… attempt=…` 은 그대로입니다.
- 재시도·반환값·지표 outcome 은 그대로입니다. 응답 본문은 남기지 않습니다.
- 검사 넷과 단위 테스트 5,199개가 통과했습니다. 사유 4종과 출력 토큰 수 전달은 테스트로 고정했습니다.
- Codex 적대적 리뷰 결과 P1·P2 는 0건이었습니다. P3(출력 토큰 검증 부족)은 테스트를 더해 반영했습니다.

**안 된 것**
- 배포 전이라 운영에서 사유 분포는 아직 보지 못했습니다.
- `record_usage` 가 형식이 깨진 usage 를 받으면 예외가 나는 문제는 이번 변경 전부터 있던 것이라 손대지 않았습니다(Codex 지적).
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1496",
  "uuid": "885e655b-711e-4ca7-8c31-bde28c143532",
  "title": "안건 확정 빈 답 로그에 사유가 없어 원인을 가를 수 없음",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1496/안건-확정-빈-답-로그에-사유가-없어-원인을-가를-수-없음",
  "gitBranchName": "feature/app-1496-안건-확정-빈-답-로그에-사유가-없어",
  "createdAt": "2026-11-04T11:02:59.924Z",
  "updatedAt": "2026-11-04T12:11:41.962Z",
  "archivedAt": null,
  "completedAt": "2026-11-04T12:11:41.924Z",
  "startedAt": "2026-11-04T11:03:00.126Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-ai",
    "Improvement"
  ],
  "attachments": [
    {
      "id": "f398d097-e577-42d7-ad2a-3d572c313440",
      "title": "[APP-1496] 안건 확정 빈 답 로그의 사유·출력 토큰 수 기록",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/301"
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
      "startedAt": "2026-11-04T11:02:59.924Z",
      "endedAt": "2026-11-04T12:11:41.949Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-04T12:11:41.949Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "29983a57-4c58-47fe-89c7-1dca0fe11742",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
