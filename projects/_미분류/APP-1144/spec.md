# APP-1144 — 외부 사업자(Soniox·pyannote.ai·OpenAI 등)의 음성 처리·국외 이전에 대한 동의와 안내를 확정한다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1144/외부-사업자sonioxpyannoteaiopenai-등의-음성-처리국외-이전에-대한-동의와-안내를-확정한다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Backlog`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 현상

개인정보 처리방침 7항은 음성 인식(Soniox), 화자 분리([pyannote.ai](<http://pyannote.ai>)), AI 분석(OpenAI), 호스팅·분석(Vercel·Google·PostHog)에 처리를 위탁하고 일부를 국외 이전한다고 적습니다. 그런데 방침에 **「이전받는 사업자의 소재 국가, 보유·이용 기간 및 이전 거부 방법은 현재 확인 중」** 이라는 문구가 남아 있습니다(PostHog만 구체적으로 적혀 있음). 국외 이전에 대해 이용자가 별도로 동의하거나 거부하는 수단도 없습니다.

## 하는 일 (초안)

* 사업자별로 소재 국가, 이전 항목, 보유 기간, 이전 목적, 거부 방법을 확인해 처방 표를 완성합니다(「확인 중」 문구를 없앱니다)
* 국외 이전에 별도 동의가 필요한지 법무 검토 후 필요하면 가입·첫 녹음 동의 흐름에 포함합니다
* 사업자 변경·추가 때 처방과 동의를 함께 고치는 점검 목록을 둡니다

## 먼저 정할 것

* 동의가 아니라 위탁 고지로 충분한 항목과 별도 동의가 필요한 항목의 구분(법무 검토)

## 하지 않는 것

사업자 교체
```

## 댓글 원문

조회된 댓글 없음.

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1144",
  "uuid": "281bedbc-69ed-4643-8985-bb3b5174d514",
  "title": "외부 사업자(Soniox·pyannote.ai·OpenAI 등)의 음성 처리·국외 이전에 대한 동의와 안내를 확정한다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1144/외부-사업자sonioxpyannoteaiopenai-등의-음성-처리국외-이전에-대한-동의와-안내를-확정한다",
  "gitBranchName": "feature/app-1144-외부-사업자sonioxpyannoteaiopenai-등의-음성-처리국외",
  "createdAt": "2026-10-16T14:15:53.809Z",
  "updatedAt": "2026-10-16T14:15:53.809Z",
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
      "startedAt": "2026-10-16T14:15:53.809Z",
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
