# APP-1018 — 쉬지 않고 말할 때 Soniox 끝점 지연이 길어 발화 확정이 늦다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1018/쉬지-않고-말할-때-soniox-끝점-지연이-길어-발화-확정이-늦다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 현상 (2026-10-09 실측)

운영 기본값 `max-delay` 는 1500ms (<issue id="b2b6690a-a547-4ef2-963b-1ec3ddc3c084" href="https://linear.app/minswon/issue/APP-1012/soniox-끝점-최대-지연-15초와-실시간-화자-분리-끄기">APP-1012</issue> 에서 1000ms → 1500ms). 같은 실제 회의 오디오(8분 구간 3개)를 Soniox 실시간에 1배속으로 재생해 1000 / 1200 / 1500 을 비교했습니다. 고정 설정은 서버와 같습니다: `stt-rt-v5`, 끝점 level 2 · sensitivity 0.3, 화자 분리 꺼짐, 언어 힌트 ko·en. 글 내용은 저장하지 않고 시간·글자 수만 쟀습니다.

|  | 1000 | 1200 | 1500 |
| -- | -- | -- | -- |
| 쉬지 않고 말하는 회의 A 최장 발화 | 23초 | 30초 | 45초 |
| 같은 회의 B 최장 발화 | 70초 | 74초 | 102초 |
| A 확정 지연 p50 | 3.3초 | 3.6초 | 4.2초 |
| 평범한 회의 C | 차이 없음 | 차이 없음 | 차이 없음 |

* 1500 을 두 번 돌린 결과가 서로 거의 같아 위 차이는 측정 잡음이 아닙니다.
* 말이 멈춘 뒤 `&lt;end&gt;` 가 오기까지는 어느 설정이든 0.6\~0.8초라 평소 경로에는 영향이 없습니다. 이 값은 쉬지 않는 구간의 상한에서만 효과를 냅니다.
* 5글자 이하 조각 비율은 1500 끼리도 크게 흔들려(A 4.9% / 9.2%) 설정 간 비교가 불가능했습니다.

## 하는 일

* `application.yml` 의 `max-delay` 기본값을 1500ms → 1000ms 로 바꿉니다. 환경변수 `SONIOX_MAX_ENDPOINT_DELAY` 로 되돌릴 수 있습니다.

## 하지 않는 것 / 위험

* 09-27\~10-08 에 1000ms 를 쓸 때 5글자 이하 조각이 44% 였습니다(화자 분리 켠 상태). 이번 재생은 화자 분리를 끈 조건이라 그 원인이 화자 분리였다고 추정하지만 확정은 못 합니다. 배포 뒤 조각 비율을 보고 늘면 환경변수로 되돌립니다.
* 긴 발화 자체는 이 값으로 못 막습니다(1000 에서도 B 에 70초가 남음). 서버 길이 상한은 <issue id="f45324aa-f89e-4eb4-99e4-211e1c84d64c" href="https://linear.app/minswon/issue/APP-1017/쉬지-않고-말하면-soniox-발화-끝andltendandgt이-안-와서-한-발화가-수-분까지-길어진다">APP-1017</issue> 입니다.

## 완료 기준

* 기본값이 1000ms 이고 `ApplicationYamlTest` 가 통과한다.
* 배포 뒤 24시간 안에 분당 발화 수와 5글자 이하 조각 비율을 확인해 기록한다.
```

## 댓글 원문

### 댓글 5c06ee2d-fd60-4ad6-832d-0c7e1733c382

```json
{
  "id": "5c06ee2d-fd60-4ad6-832d-0c7e1733c382",
  "attachments": [],
  "createdAt": "2026-10-09T04:25:49.219Z",
  "updatedAt": "2026-10-09T04:25:49.186Z",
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
PR: team-minswon/heymoa-server#434 (병합, 운영 배포 2026-10-09 03:02Z)

**된 것**
- Soniox 끝점 최대 지연을 1500ms에서 1000ms로 낮췄습니다(`SONIOX_MAX_ENDPOINT_DELAY`, 기본값 1000ms). 스냅샷 시험도 맞췄습니다.
- 운영 녹음 시험(배포 도중, 쉼 0.25초 이하 원고)에서 발화가 문장 단위로 정상 확정되고 ERROR 로그가 0건이었습니다.

**안 된 것**
- 효과 수치(5자 이하 조각 비율, 분당 발화 수)는 아직 운영 트래픽으로 못 쟀습니다. 나빠지면 환경 변수 `SONIOX_MAX_ENDPOINT_DELAY=1500ms`로 되돌립니다.

**설계와 달라진 것**
- 없습니다.
```

### 댓글 c3e2da6c-cd51-43b2-9de4-f795e4b56ecb

```json
{
  "id": "c3e2da6c-cd51-43b2-9de4-f795e4b56ecb",
  "attachments": [],
  "createdAt": "2026-10-09T01:51:10.827Z",
  "updatedAt": "2026-10-09T01:51:10.791Z",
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
착수합니다 (①).

- 재생 비교 결과(이슈 본문 표)에 따라 `max-delay` 기본값만 1500ms → 1000ms 로 바꿉니다. 코드 변경은 `application.yml` 한 줄과 기본 시작 메시지 스냅샷 시험 한 줄입니다.
- plan 문서는 쓰지 않습니다. 파일 둘에서 끝나는 작업입니다.
- PR: https://github.com/team-minswon/heymoa-server/pull/434 (병합·배포 전)
- 배포 뒤 24시간 안에 분당 발화 수와 5글자 이하 조각 비율을 확인합니다. 늘면 `SONIOX_MAX_ENDPOINT_DELAY=1500ms` 로 되돌립니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1018",
  "uuid": "04206102-1cc2-47a9-b38f-d6cb10ac5b58",
  "title": "쉬지 않고 말할 때 Soniox 끝점 지연이 길어 발화 확정이 늦다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1018/쉬지-않고-말할-때-soniox-끝점-지연이-길어-발화-확정이-늦다",
  "gitBranchName": "feature/app-1018-쉬지-않고-말할-때-soniox-끝점-지연이-길어-발화",
  "createdAt": "2026-10-09T01:48:47.731Z",
  "updatedAt": "2026-10-09T05:49:25.371Z",
  "archivedAt": null,
  "completedAt": "2026-10-09T02:43:11.854Z",
  "startedAt": "2026-10-09T01:48:47.819Z",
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
      "id": "0ddd167b-2817-4de9-9730-0f337fb8a762",
      "title": "[APP-1018] Soniox 끝점 최대 지연을 1000ms로 내립니다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/434"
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
      "startedAt": "2026-10-09T01:48:47.731Z",
      "endedAt": "2026-10-09T02:43:11.867Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-09T02:43:11.867Z",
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
        "id": "APP-1017",
        "title": "쉬지 않고 말하면 한 발화가 수 분까지 길어진다"
      },
      {
        "id": "APP-1012",
        "title": "Soniox 끝점 최대 지연 1.5초와 실시간 화자 분리 끄기"
      }
    ],
    "duplicateOf": null
  }
}
```
