# APP-1500 — 운영 Soniox 실시간 화자 분리가 꺼져 있어 pyannote 화자 결과를 비교·검증할 수 없음

갱신: 2026-11-11

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1500/운영-soniox-실시간-화자-분리가-꺼져-있어-pyannote-화자-결과를-비교검증할-수-없음)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
10-01\~10-08 회의 8개에는 Soniox 실시간 화자와 pyannote 결과가 함께 있어 비교할 수 있었습니다. 일치율은 58.8%(스트림별 61.1%)였습니다. 그런데 <issue id="b2b6690a-a547-4ef2-963b-1ec3ddc3c084" label="APP-1012" href="https://linear.app/minswon/issue/APP-1012/soniox-끝점-최대-지연-15초와-실시간-화자-분리-끄기" />(10-08)에서 이유 기록 없이 Soniox 화자 분리를 꺼서, 이후 회의는 비교 데이터가 없습니다. 정답 없이 화자 매핑을 바꾸지 않기로 했기 때문에(<issue id="c7a7ad41-ce2c-41d3-a147-c9e576d88390" label="APP-1499" href="https://linear.app/minswon/issue/APP-1499/저장된-전사-토큰에-회의-시각과-스트림-구분이-없어-화자-분리-비교가-어긋남" />), 두 결과를 계속 쌓아 불일치를 관측할 수 있어야 합니다.

**할 일**

* 운영 태스크 정의(`deploy/ecs/taskdef.json`)에 `SONIOX_ENABLE_SPEAKER_DIARIZATION=true` 를 넣습니다. 기본값(`application.yml`)은 그대로 둡니다.
* 서버는 토큰의 `speaker` 를 읽지 않으므로 화면·매핑은 그대로입니다.

**확인할 것(배포 뒤)**

* 새 회의의 `tokens` 에 `speaker`·`stream`·`meetingStartMs` 가 남는지 봅니다.
* APP-720 실측대로 쉼 없는 발화의 확정이 빨라지는지(`<end>` 빈도), 발화가 더 잘게 끊기는지 봅니다.
* 전사 공백·끊김 지표가 나빠지지 않는지 봅니다.

**되돌리는 방법**: 이 환경 변수를 지우고 다시 배포합니다.

근거: [https://claude.ai/artifact/WagzcmxeNXwbwA2VwT33QS](<https://claude.ai/artifact/WagzcmxeNXwbwA2VwT33QS>)
```

### Linear 댓글 원문

#### 댓글 c2c0f81c-4e2e-4a42-98ab-d9ed008b1623

```json
{
  "id": "c2c0f81c-4e2e-4a42-98ab-d9ed008b1623",
  "attachments": [],
  "createdAt": "2026-11-04T12:07:19.883Z",
  "updatedAt": "2026-11-04T12:07:19.787Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/554 (dev `4a1b57f1`, APP-1499 과 함께)

**된 것**
- 운영에 배포했습니다(td:156, 롤아웃 COMPLETED). 태스크 정의에 `SONIOX_ENABLE_SPEAKER_DIARIZATION=true` 가 들어간 것을 확인했습니다.
- 배포 때 녹음 중이던 세션 1개는 새 태스크로 넘어갔습니다(`reason=server_reattach`, `disconnectedMs=2`). 넘어온 뒤 저장된 토큰 285개에는 모두 `speaker`·`stream`·`meetingStartMs` 가 남았습니다.

**안 된 것**
- 발화 길이 분포·확정 지연·전사 공백의 변화는 회의가 더 쌓여야 볼 수 있습니다.

**설계와 달라진 것**
- 없습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1500",
  "uuid": "7bd06e52-8daf-467e-a4c2-c39f1a28fe59",
  "title": "운영 Soniox 실시간 화자 분리가 꺼져 있어 pyannote 화자 결과를 비교·검증할 수 없음",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1500/운영-soniox-실시간-화자-분리가-꺼져-있어-pyannote-화자-결과를-비교검증할-수-없음",
  "gitBranchName": "feature/app-1500-운영-soniox-실시간-화자-분리가-꺼져",
  "createdAt": "2026-11-04T11:51:20.877Z",
  "updatedAt": "2026-11-04T13:45:41.436Z",
  "archivedAt": null,
  "completedAt": "2026-11-04T12:07:21.197Z",
  "startedAt": "2026-11-04T11:51:21.008Z",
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
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-04T11:51:20.877Z",
      "endedAt": "2026-11-04T12:07:21.220Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-04T12:07:21.220Z",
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
        "id": "APP-1499",
        "title": "저장된 전사 토큰에 회의 시각과 스트림 구분이 없어 화자 분리 비교가 어긋남"
      },
      {
        "id": "APP-1502",
        "title": "화자 수를 참여자 수 상한(maxSpeakers)으로 두는 설정이 맞는지 근거가 없음"
      }
    ],
    "duplicateOf": null
  }
}
```
