# APP-1146 — 개인정보 열람·정정·삭제·동의 철회 요청을 처리할 절차와 화면을 점검한다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1146/개인정보-열람정정삭제동의-철회-요청을-처리할-절차와-화면을-점검한다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Backlog`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 현상

개인정보 처리방침은 이용자의 열람·정정·삭제·처리 정지·동의 철회 권리를 말하지만, 제품 안에 **계정 삭제, 내 데이터 내려받기, 동의 철회** 화면이 있는지, 비가입 참석자가 자기 음성 삭제를 요청할 창구가 있는지 확인된 바가 없습니다. 지금 「이용 통계 보내기」 끄기 하나만 설정에 있는 것으로 보입니다.

## 하는 일 (초안)

* 현재 제공되는 것과 없는 것을 표로 정리합니다(계정 삭제, 워크스페이스 나가기·삭제, 노트 삭제, 데이터 내보내기, 동의 철회, 비가입 참석자 요청 창구)
* 부족한 것은 우선순위를 정해 하위 구현 이슈로 나눕니다. 계정 삭제 때 음성·노트·연동 토큰·외부 에이전트 연결이 함께 지워지는지 서버에서 확인합니다
* 처방의 문의처와 처리 기한 문구를 실제 운영 절차와 맞춥니다

## 먼저 정할 것

* 요청 창구(이메일 vs 제품 안 화면)와 처리 기한

## 하지 않는 것

실제 삭제 구현(점검 결과로 나눈 이슈에서)
```

## 댓글 원문

조회된 댓글 없음.

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1146",
  "uuid": "e89bfcb4-ad27-410b-ae0d-c9816fd7b80d",
  "title": "개인정보 열람·정정·삭제·동의 철회 요청을 처리할 절차와 화면을 점검한다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1146/개인정보-열람정정삭제동의-철회-요청을-처리할-절차와-화면을-점검한다",
  "gitBranchName": "feature/app-1146-개인정보-열람정정삭제동의-철회-요청을-처리할",
  "createdAt": "2026-10-16T14:16:04.262Z",
  "updatedAt": "2026-10-16T14:16:04.262Z",
  "archivedAt": null,
  "completedAt": null,
  "startedAt": null,
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Backlog",
  "statusType": "backlog",
  "labels": [
    "heymoa-server",
    "heymoa-web"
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
      "startedAt": "2026-10-16T14:16:04.262Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "parentId": "APP-1140",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
