# APP-1502 — 화자 수를 참여자 수 상한(maxSpeakers)으로 두는 설정이 맞는지 근거가 없음

갱신: 2026-11-11

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1502/화자-수를-참여자-수-상한maxspeakers으로-두는-설정이-맞는지-근거가-없음)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
pyannote 에 회의 참여자 수를 화자 수 **상한**(`maxSpeakers`)으로 넘깁니다(<issue id="cfc17a42-a388-425a-bc97-c6af1c22fee0" label="APP-1104" href="https://linear.app/minswon/issue/APP-1104/참여자-한-명으로-종료한-회의의-화자-분리가-화자-수-힌트-없이-돕니다-server" />). 화자가 실제보다 적게 나뉘는 회의가 있어서, 정확한 수(`numSpeakers`)로 바꾸는 편이 나은지 정답이 있는 음원으로 비교했습니다.

**결론: 상한을 유지합니다. 코드는 고치지 않습니다.**

* 목소리가 구분되는 회의(3개)는 두 설정의 결과가 같습니다(95.9%·100%·99.8%).
* 말하지 않은 참여자가 있으면 정확한 수 설정은 실제 화자를 쪼갭니다. 3명이 말한 회의에 6명을 지정하면 95.9%가 74.6%로 떨어집니다. 상한 설정은 그대로입니다.
* 한 명이 6초만 말한 회의에서는 두 설정 모두 그 사람을 찾지 못합니다. 정확한 수 설정은 다른 사람을 쪼개 95.2%가 88.0%로 떨어집니다.
* 정확한 수 설정이 나은 경우는 같은 TTS 목소리를 음높이만 바꾼 극단 조건뿐이고, 그마저 61\~71%입니다.
* 오류는 Soniox 발화 나누기가 아니라 pyannote 가 닮은 목소리를 한 화자로 합치는 데서 납니다. 정답 화자를 발화에 바로 붙이면 98.8\~100%가 맞습니다.
* pyannote 신뢰도 점수로 틀린 발화를 표시하는 안도 봤습니다. 틀린 구간을 가려내지 못해(합친 화자는 높은 점수로 틀림) 만들지 않습니다.

**측정하지 못한 것**

* 실제 회의 37건 중 7건은 참여자 수보다 적은 화자가 검출됐습니다. 말하지 않은 참여자 때문인지 목소리가 합쳐진 것인지는 가를 수 없습니다. 녹음이 화자 분리 뒤 지워져 다시 돌려 볼 수 없습니다.

근거: [https://claude.ai/artifact/NLBT63YzsW71qGKvsZGn4D](<https://claude.ai/artifact/NLBT63YzsW71qGKvsZGn4D>)

>>> Agent notes

* 시험 도구·음원: 로컬 `시연파일/화자분리-시험/` (`build.py`, `pyannote-direct.py`, `score_direct.py`, 결과 `direct/summary.json` 34건). 운영과 같은 precision-3·exclusive·turnLevelConfidence, webhook 없이 jobs 조회.
* 운영 녹음 시험: 워크스페이스 `0RSQB39CHT4ZV` 노트 `0S4GHSVDF0GZH`(basic: pyannote 97.4%, 화면 97.7%, Soniox 실시간 화자 54.7%), `0S4GKRYCGP55S`(hard: 60.0%, 4명 중 2명 검출).
* 관련: <issue id="c7a7ad41-ce2c-41d3-a147-c9e576d88390" label="APP-1499" href="https://linear.app/minswon/issue/APP-1499/저장된-전사-토큰에-회의-시각과-스트림-구분이-없어-화자-분리-비교가-어긋남" />(토큰 회의 시각·스트림), <issue id="7bd06e52-8daf-467e-a4c2-c39f1a28fe59" label="APP-1500" href="https://linear.app/minswon/issue/APP-1500/운영-soniox-실시간-화자-분리가-꺼져-있어-pyannote-화자-결과를-비교검증할-수-없음" />(Soniox 화자 켬), <issue id="48bfc45f-4517-4082-8f05-c52ecc8ad92a" label="APP-1498" href="https://linear.app/minswon/issue/APP-1498/soniox-무응답으로-끊기면-실시간-전사가-15초-넘게-빠짐" />(Soniox 무응답 공백, Backlog).

>>>
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1502",
  "uuid": "1b7f3279-112c-4f1f-8e4f-8837127fa7af",
  "title": "화자 수를 참여자 수 상한(maxSpeakers)으로 두는 설정이 맞는지 근거가 없음",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1502/화자-수를-참여자-수-상한maxspeakers으로-두는-설정이-맞는지-근거가-없음",
  "gitBranchName": "feature/app-1502-화자-수를-참여자-수-상한maxspeakers으로",
  "createdAt": "2026-11-04T13:45:41.013Z",
  "updatedAt": "2026-11-04T13:46:34.830Z",
  "archivedAt": null,
  "completedAt": "2026-11-04T13:46:34.785Z",
  "startedAt": "2026-11-04T13:45:41.210Z",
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
      "id": "deed5244-8b1e-4c51-b3af-0a6f251f5695",
      "title": "[APP-1502] 화자 수 설정(상한 vs 정확한 수) 평가 기록",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/318"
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
      "startedAt": "2026-11-04T13:45:41.013Z",
      "endedAt": "2026-11-04T13:46:34.812Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-04T13:46:34.812Z",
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
        "id": "APP-1500",
        "title": "운영 Soniox 실시간 화자 분리가 꺼져 있어 pyannote 화자 결과를 비교·검증할 수 없음"
      },
      {
        "id": "APP-1499",
        "title": "저장된 전사 토큰에 회의 시각과 스트림 구분이 없어 화자 분리 비교가 어긋남"
      }
    ],
    "duplicateOf": null
  }
}
```
