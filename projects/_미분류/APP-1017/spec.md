# APP-1017 — 쉬지 않고 말하면 한 발화가 수 분까지 길어진다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1017/쉬지-않고-말하면-한-발화가-수-분까지-길어진다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 현상 (2026-10-09, 제품 API로 노트 56개·구간 55,169개 집계. 글 내용은 보지 않고 시간·글자 수만 사용)

* 서버는 Soniox `&lt;end&gt;`가 올 때만 발화를 닫습니다(`UtteranceAccumulator`). 쉬지 않고 말하면 끊을 이유를 못 찾아 `&lt;end&gt;`가 안 오고, 확정 토큰이 메모리에 계속 쌓여 한 발화가 길어집니다.
* 최장 579초·5,302자(10-08, 163분 회의), 235초(10-03), 30초 넘는 구간이 한 회의에 40\~82개.
* 08-19에도 같은 문제(131초·2,045자)를 확인했고 `finalize`는 일단 안 넣기로 했습니다(커밋 53d157a2a). `max-delay` 는 「말이 멈춘 뒤」 상한이라 길이를 못 막습니다. 10-09 재생 실험에서 1000ms 로 낮춰도 쉬지 않고 말하는 회의에 70초 발화가 남았습니다.
* 영향: 요약 근거·화자 매핑·인용 단위가 너무 커지고, 화면의 발화 한 덩어리가 수 분에 이릅니다. 서버가 죽으면 `&lt;end&gt;` 전까지 쌓인 확정 토큰이 메모리에만 있어 그만큼 DB에 없습니다.

## 해결 방향 (2026-10-09 확정)

* 서버 쪽 길이 상한 **25초, 기본 켬**. `&lt;end&gt;` 없이도 확정 토큰이 25초를 넘으면 `UtteranceAccumulator` 가 발화를 쪼개 새 행으로 `INSERT` 합니다(기존 `persist` 경로). Soniox 설정·정확도는 그대로입니다.
* 값은 `Properties` 로 받고 `0` 이면 끕니다. 환경변수로 조정합니다.
* 25초인 이유: max delay 1000ms 에서 평범한 구간의 발화 p99 가 약 21초라 정상 발화는 안 건드리고 쉬지 않고 말하는 구간만 자릅니다. 표본이 회의 3개뿐이라 조정 가능하게 둡니다.
* 자르는 자리: 문장부호 뒤 우선, 없으면 단어 사이 쉼이 가장 긴 자리. 항상 어절 경계입니다.
* `&lt;end&gt;` 를 만나 `take()` 하기 직전에도 길이를 확인합니다. 배포 때 쥐고 있던 토큰을 풀 때·재연결 뒤 한꺼번에 오는 토큰에 긴 발화가 통째로 나가는 것을 막습니다.
* 상한으로 쪼갠 행은 final 지연 지표에서 뺍니다(끝난 시각이 현재보다 앞이라 지표가 오염됩니다).

## 하지 않는 것

* Soniox `finalize` 전송, 끝점 설정 변경(별도 이슈), web 변경, 계약·마이그레이션 변경.

## 확인할 것

* 배포 이음매(`HandoverSplice`, `HandoverSender`/`Receiver`): 이음매 탐색은 스트림 토큰과 낸 글자의 끝을 기준으로 하므로 호환될 것으로 읽었습니다. 쪼갠 조각이 `cutMs`·`tail` 과 어긋나지 않는지 단위 테스트로 못박고, lab 에서 롤링 재시작으로 글자가 빠지거나 겹치지 않는지 봅니다. 운영에서는 하지 않습니다.
* 쪼갠 조각의 글자를 이으면 쪼개지 않은 결과와 같다(유실·중복 없음, 시각 단조 증가).
* heymoa-ai 실시간 분석이 줄 단위로 읽는 방식과의 상호작용(줄 길이 상한은 못 찾았음).
* 한국어 확정 토큰에 문장부호가 실제로 얼마나 붙는지(개수만 세어 확인).

## 완료 기준

* 확정 토큰이 길어진 입력에서 발화가 25초 안에서 쪼개지고, 단어 시각·`outside` 중복 제거·핸드오버 경계 테스트가 통과한다.
```

## 댓글 원문

### 댓글 9ac680ac-fa8f-4e60-a244-793797f528f1

```json
{
  "id": "9ac680ac-fa8f-4e60-a244-793797f528f1",
  "attachments": [],
  "createdAt": "2026-10-09T04:25:53.319Z",
  "updatedAt": "2026-10-09T04:25:53.204Z",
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
PR: team-minswon/heymoa-server#435 (병합, 운영 배포 2026-10-09 03:02Z)

**된 것**
- 쉬지 않고 이어지는 발화를 25초 상한(`transcription.utterance.max-length`, 0이면 끔, 5초 미만은 거절)에서 확정 토큰 단위로 쪼개 저장합니다. 문장 부호, 가장 긴 쉼, 단어 시작 순으로 자를 자리를 고릅니다.
- 상한으로 끊은 행의 마지막 토큰에 `cutByLength` 표시를 남겨, 배포 이음매 폴백이 그 행을 「발화 끝」으로 오인해 이어지는 말을 지우지 않게 했습니다.
- lab에서 문장 부호 없는 63초 연속 발화를 흘려 DB와 화면을 확인했습니다. 8개 행이 모두 25초 안(6.8~23.8초)이고 표시가 붙었으며 화면에서도 시각별로 이어 읽힙니다.
- 운영에서도 녹음 중 배포로 전사 이음이 정상(cause=endpoint)이고 ERROR가 0건이었습니다.

**안 된 것**
- 운영 시험 음원은 문장마다 끊겨 상한이 작동하지 않았습니다. 상한 동작은 lab과 단위 시험(44개)으로만 확인했습니다.
- 옛 서버가 이음매를 못 남긴 폴백의 기존 약점 4가지는 APP-1022로 분리했습니다.

**설계와 달라진 것**
- 없습니다.
```

### 댓글 b5cb9f9b-b3b2-4eaa-a3c7-0196532c1dc8

```json
{
  "id": "b5cb9f9b-b3b2-4eaa-a3c7-0196532c1dc8",
  "attachments": [],
  "createdAt": "2026-10-09T01:51:13.083Z",
  "updatedAt": "2026-10-09T01:51:13.053Z",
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
착수합니다 (①, ② 설계 확정).

- 값은 25초, 기본 켬(환경변수로 조정·끔)으로 정했습니다. 근거는 이슈 본문에 있습니다. 평범한 구간의 발화 p99 가 약 21초(max delay 1000ms)라 정상 발화는 안 건드립니다.
- 순서: `UtteranceAccumulator` 단위 시험 → 설정 배선 → 핸들러 기존 시험 통과 확인 → codex 리뷰 → PR. 이후 lab 에서 롤링 재시작으로 이음매 전후 글자 유실·중복을 봅니다(운영 아님).
- plan 문서는 이 이슈 본문의 설계로 갈음하고 따로 쓰지 않습니다.
- max delay 1000ms 변경은 별도 이슈 APP-1018 로 나눠 효과를 따로 봅니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1017",
  "uuid": "f45324aa-f89e-4eb4-99e4-211e1c84d64c",
  "title": "쉬지 않고 말하면 한 발화가 수 분까지 길어진다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1017/쉬지-않고-말하면-한-발화가-수-분까지-길어진다",
  "gitBranchName": "feature/app-1017-쉬지-않고-말하면-한-발화가-수-분까지-길어진다",
  "createdAt": "2026-10-09T01:01:34.613Z",
  "updatedAt": "2026-10-09T05:49:22.742Z",
  "archivedAt": null,
  "completedAt": "2026-10-09T02:43:18.741Z",
  "startedAt": "2026-10-09T01:01:34.729Z",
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
      "id": "7d9ec567-ffcb-480e-9e91-daafa39681ff",
      "title": "[APP-1017] 쉬지 않고 말하는 발화를 25초 상한에서 쪼개 저장합니다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/435"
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
      "startedAt": "2026-10-09T01:01:34.613Z",
      "endedAt": "2026-10-09T02:43:18.763Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-09T02:43:18.763Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "696183c3-d16d-46db-be01-647f95ad40f6",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1022",
        "title": "배포 중 전사 폴백이 발화를 지우거나 겹쳐 기록한다"
      },
      {
        "id": "APP-1018",
        "title": "쉬지 않고 말할 때 Soniox 끝점 지연이 길어 발화 확정이 늦다"
      }
    ],
    "duplicateOf": null
  }
}
```
