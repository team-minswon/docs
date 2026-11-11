# APP-1521 — 1시간 이상인 길이를 시간·분으로 표시

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1521/1시간-이상인-길이를-시간분으로-표시)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

노트 목록과 헤더 등 일부 화면이 78분을 78 min으로만 표시합니다. 한국어·영어 모두 1시간 이상은 시간과 남은 분을 읽을 수 있어야 합니다.

## 하는 것

- [ ] 기록 길이·발언 시간·분석 소요 시간에서 60분 이상을 시간과 남은 분으로 표시합니다.
- [ ] 데스크톱의 경과·타임라인 시계가 한 시간 이상이면 h:mm:ss를 표시합니다.
- [ ] 기존 회의록 문서와 요약 길이도 같은 단위 기준을 확인합니다.

## 안 하는 것

* 저장된 시간값·회의 축·녹음 제어와 사용자가 쓴 내용은 바꾸지 않습니다.

## 완료 기준

- [ ] 78분이 영어 1h 18min, 한국어 1시간 18분으로 보입니다.
- [ ] 60분은 시간만, 1시간 미만은 기존 분·초 기준으로 보입니다.
- [ ] 웹·데스크톱의 한 시간 경계와 긴 시간, 양 언어를 검증합니다.

표시 개선이며 시간 데이터나 녹음 제어를 바꾸지 않으므로 우선순위는 Medium입니다.

## 완료 · 2026-11-09

web dev/main fd4d7701 반영 및 네이티브 소스 2a6e8373로 Desktop 0.1.3 공개 배포. 78분 → 영어 1h 18min / 한국어 1시간 18분; 녹음 시계는 1:18:00. 웹 전체 3547개, 네이티브 147개, E2E 304개 통과(1 skip), lint/typecheck/build 통과. Claude·Codex 적대 리뷰에서 발견한 호출 누락과 긴 시계 폭 보정 완료.
[https://github.com/team-minswon/homebrew-tap/releases/tag/desktop-v0.1.3](<https://github.com/team-minswon/homebrew-tap/releases/tag/desktop-v0.1.3>)
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1521",
  "uuid": "52cbcbf9-bedf-4f1b-ab52-a1507aaaa968",
  "title": "1시간 이상인 길이를 시간·분으로 표시",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1521/1시간-이상인-길이를-시간분으로-표시",
  "gitBranchName": "feature/app-1521-1시간-이상인-길이를-시간분으로-표시",
  "createdAt": "2026-11-09T06:22:21.013Z",
  "updatedAt": "2026-11-09T07:31:19.071Z",
  "archivedAt": null,
  "completedAt": "2026-11-09T07:31:19.061Z",
  "startedAt": "2026-11-09T06:22:21.095Z",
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
      "startedAt": "2026-11-09T06:22:21.013Z",
      "endedAt": "2026-11-09T07:31:19.071Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-09T07:31:19.071Z",
      "endedAt": null
    }
  ],
  "createdBy": "minswon",
  "createdById": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "assignee": "minswon",
  "assigneeId": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "project": "[PRO-66] 웹 국제화(한국어·영어)",
  "projectId": "94d17c06-84c4-46a3-bd66-4574ae54d52a",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "a0895d69-f625-433c-ac35-3d79516c0bb5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
