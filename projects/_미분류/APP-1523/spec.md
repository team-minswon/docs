# APP-1523 — 노트 삭제 성공 이벤트 PostHog 계측

갱신: 2026-11-11

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1523/노트-삭제-성공-이벤트-posthog-계측)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

노트 삭제 성공이 PostHog 이벤트로 남지 않아 사용자 행동 분석에서 삭제를 확인할 수 없습니다. 현재 웹 track.ts 허용 목록과 성공 mutation 계측에 note_deleted가 없습니다.

## 하는 것

* 웹·데스크톱이 사용하는 공통 노트 삭제 성공 경로에서 note_deleted를 한 번 보냅니다.
* 기존 분석 동의·속성 제한과 공통 성공 계측을 따릅니다.
* 삭제 취소·실패·재시도와 여러 삭제 진입점을 검증합니다.

## 안 하는 것

* 기존 노트의 실제 삭제나 이전 삭제 이벤트 역생성
* 시스템 삭제·탈퇴·워크스페이스 삭제를 사용자 노트 삭제로 계측
* 노트 제목·본문·참여자 정보 전송

## 완료 기준

* 성공한 사용자 노트 삭제는 note_deleted 1건으로 기록됩니다.
* 실패·취소에는 기록되지 않고 모든 사용자 삭제 진입점이 공통 경로를 사용합니다.
* 분석 거부 시 전송하지 않으며 관련 회귀 테스트·web 검증과 dev/main 배포를 완료합니다.

기능을 막지 않는 행동 분석 보완이므로 우선순위 Medium입니다.

## 검증·반영

web dev/main 8be97e7d local squash push 및 Vercel 배포 성공. 공통 deleteNote 성공 mutation에서 workspace_id만 가진 note_deleted 1회 계측, 목록·노트패널 모두 같은 다이얼로그. 취소·실패 제외, 기존 동의·테스트 워크스페이스 필터 유지. 전체 단위3550개·lint/typecheck/build 통과. 전체 E2E 300pass/1skip/1실패 후 해당 download.spec 전체를 단독5pass로 재확인(dev서버 JSON파싱 실패). Claude·Codex 검토 차단결함 없음.
PostHog659761에 이벤트 정의 등록 및 재조회: [https://us.posthog.com/project/659761/data-management/events/01a1bf42-c1be-0000-1d50-278808895ea2](<https://us.posthog.com/project/659761/data-management/events/01a1bf42-c1be-0000-1d50-278808895ea2>) . 운영 노트 삭제나 인위 이벤트 전송은 하지 않았으며 실제 수신 검증 전 verified=false를 유지합니다.
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1523",
  "uuid": "7d06a767-27cc-42cc-98cf-1c6c2e953fd2",
  "title": "노트 삭제 성공 이벤트 PostHog 계측",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1523/노트-삭제-성공-이벤트-posthog-계측",
  "gitBranchName": "feature/app-1523-노트-삭제-성공-이벤트-posthog-계측",
  "createdAt": "2026-11-09T07:41:53.417Z",
  "updatedAt": "2026-11-09T07:54:14.502Z",
  "archivedAt": null,
  "completedAt": "2026-11-09T07:54:14.490Z",
  "startedAt": "2026-11-09T07:41:53.477Z",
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
      "startedAt": "2026-11-09T07:41:53.417Z",
      "endedAt": "2026-11-09T07:54:14.502Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-09T07:54:14.502Z",
      "endedAt": null
    }
  ],
  "createdBy": "minswon",
  "createdById": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "assignee": "minswon",
  "assigneeId": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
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
