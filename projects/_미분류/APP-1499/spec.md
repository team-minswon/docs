# APP-1499 — 저장된 전사 토큰에 회의 시각과 스트림 구분이 없어 화자 분리 비교가 어긋남

갱신: 2026-11-11

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1499/저장된-전사-토큰에-회의-시각과-스트림-구분이-없어-화자-분리-비교가-어긋남)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
화자 매핑이 안 맞는다는 체감을 확인하려고, Soniox 실시간 화자(10-01\~10-08 회의 8개, 토큰 23만)와 pyannote 결과를 토큰 단위로 겹쳐 봤습니다. 일치율은 58.8%(스트림별 대응 61.1%)였습니다. 다만 정답 데이터가 없어서 어느 쪽이 맞는지는 판정하지 못했습니다(사람이 발화별로 고친 기록 4건).

비교를 정확하게 하려 해도 저장된 토큰이 두 가지를 잃고 있습니다.

1. `transcript_segments.tokens[].startMs` 는 스트림 시계(스트림마다 0부터, `TranscriptToken.kt:20`)입니다. 세션이 둘 이상인 회의는 1.7\~49분 밀립니다. 그래서 분석이 「발화 시작 + 첫 토큰과의 차이」로 다시 계산했는데, 발화 안에서 캡처 구멍을 건너면 틀립니다(Codex 지적, `StreamClock.kt:21`).
2. Soniox 화자 번호는 스트림이 다시 열릴 때마다 처음부터 매겨지는데, 토큰에 어느 스트림인지가 없습니다.

**할 일**

* 저장할 때 토큰마다 회의 축 시각을 같이 남깁니다(이미 메모리의 `spans` 에 있음). 기존 `startMs`·`endMs` 의 뜻은 바꾸지 않습니다.
* 토큰에 업체 스트림 구분값을 남깁니다.

**안 하는 것**: 화자를 붙이는 방식(토큰 단위 매핑·신뢰도 임계·exclusive 전환)은 바꾸지 않습니다. Codex 검토 결과, 정답 데이터 없이는 정당화되지 않아 보류합니다. Soniox 화자 분리를 다시 켜는 것은 설정·배포 결정이라 이 이슈 밖입니다.

분석 기록: [https://claude.ai/artifact/WagzcmxeNXwbwA2VwT33QS](<https://claude.ai/artifact/WagzcmxeNXwbwA2VwT33QS>)
```

### Linear 댓글 원문

#### 댓글 91f78ec7-736c-4ed7-b839-83111cbd9b88

```json
{
  "id": "91f78ec7-736c-4ed7-b839-83111cbd9b88",
  "attachments": [],
  "createdAt": "2026-11-04T11:47:55.072Z",
  "updatedAt": "2026-11-04T11:47:55.044Z",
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
워크트리 `heymoa-server/.worktrees/app-1499`(브랜치 `feature/app-1499-token-meeting-axis`)에 커밋했습니다. 파일 넷만 고치는 일이라 plan 없이 진행했습니다. push·배포는 아직 하지 않았습니다.

**된 것**
- 저장 토큰의 `extra` 에 `meetingStartMs`·`meetingEndMs` 를 남깁니다. 값은 누적기 `spans` 에서 가져오고, 표시 토큰에는 붙이지 않습니다. 기존 `startMs` 의 뜻(스트림 시계)은 그대로입니다.
- Soniox 토큰에 `stream`(연결마다 새 8자리 16진수)을 답니다. 핸드오버로 넘어가는 직렬화·`cutByLength` 판정에는 영향이 없습니다(Codex 확인).
- `:core`·`:realtime` 테스트와 루트 transcription·acceptance 테스트 1,519개가 실패 없이 통과했습니다. 새 테스트는 캡처 구멍, 다른 부착 구간 제거 뒤의 시각, 같은 연결의 여러 응답, 재연결을 확인합니다.
- Codex 적대적 리뷰 결과 P1·P2 는 0건이었습니다. P3 2건(테스트가 약함)은 테스트를 강화해 반영했습니다.

**안 된 것**
- 화자를 붙이는 방식은 바꾸지 않았습니다. 정답 데이터 없이는 정당화되지 않는다는 데 Codex 와 의견이 같았습니다.
- Soniox 화자 분리를 다시 켤지, 정답 라벨링을 할지는 사용자 결정으로 남겼습니다.
- tokens 열 크기가 늘어난 영향은 재지 않았습니다(토큰마다 키 셋, 대략 50바이트 추정).

**설계와 달라진 것**
- 없습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1499",
  "uuid": "c7a7ad41-ce2c-41d3-a147-c9e576d88390",
  "title": "저장된 전사 토큰에 회의 시각과 스트림 구분이 없어 화자 분리 비교가 어긋남",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1499/저장된-전사-토큰에-회의-시각과-스트림-구분이-없어-화자-분리-비교가-어긋남",
  "gitBranchName": "feature/app-1499-저장된-전사-토큰에-회의-시각과-스트림",
  "createdAt": "2026-11-04T11:41:12.249Z",
  "updatedAt": "2026-11-04T13:45:41.436Z",
  "archivedAt": null,
  "completedAt": "2026-11-04T11:52:13.293Z",
  "startedAt": "2026-11-04T11:41:12.352Z",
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
      "id": "20acba4a-ecd4-4789-88c7-be94209fd8e0",
      "title": "[APP-1499·1500] 저장 전사 토큰의 회의 시각·스트림 구분과 Soniox 실시간 화자 분리 켜기",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/554"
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
      "startedAt": "2026-11-04T11:41:12.249Z",
      "endedAt": "2026-11-04T11:52:13.313Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-04T11:52:13.313Z",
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
    "relatedTo": [
      {
        "id": "APP-1502",
        "title": "화자 수를 참여자 수 상한(maxSpeakers)으로 두는 설정이 맞는지 근거가 없음"
      },
      {
        "id": "APP-1500",
        "title": "운영 Soniox 실시간 화자 분리가 꺼져 있어 pyannote 화자 결과를 비교·검증할 수 없음"
      }
    ],
    "duplicateOf": null
  }
}
```
