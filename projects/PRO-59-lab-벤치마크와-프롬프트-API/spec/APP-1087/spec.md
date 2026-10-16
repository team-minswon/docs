# APP-1087 — heymoa-lab GitHub private 저장소 등록

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1087/heymoa-lab-github-private-저장소-등록)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

````markdown
## 배경

개발·실험 환경인 heymoa-lab은 EC2 인스턴스 안에만 있고 저장소가 없습니다. 환경 구성과 `./lab` 스크립트가 어떻게 바뀌어 왔는지 기록이 없어서, 지금 API와 lab이 쓰는 API가 어디서 어긋나는지도 확인할 수 없습니다.

이 이슈가 끝나면 lab의 환경 구성과 실행 지휘가 `team-minswon/heymoa-lab` private 저장소에 남고, 저장소만으로 인스턴스를 다시 세울 수 있습니다.

```mermaid
flowchart LR
    LIST["인스턴스 파일 목록<br/>사람이 SSM으로 뜸"] --> SPLIT{"넣을 것과 뺄 것"}
    SPLIT -->|"구성 · 스크립트 · 템플릿"| REPO["private 저장소<br/>첫 커밋"]
    SPLIT -->|"비밀값 · 데이터 · 결과"| KEEP["인스턴스와<br/>Secrets Manager에만"]
    REPO --> SWITCH["인스턴스를 체크아웃으로 전환"] --> DOCTOR["./lab doctor 통과"]
```

## 하는 것

- [ ] 인스턴스 안의 파일 목록을 떠서 저장소에 넣을 것(환경 구성, `./lab` 스크립트, compose·env 템플릿)과 뺄 것(비밀값, 데이터, 실행 결과)을 가릅니다
- [ ] `team-minswon/heymoa-lab` private 저장소를 만들고 첫 커밋을 올립니다. 비밀값은 `.gitignore`와 예시 파일로 분리하고, 실제 값은 인스턴스와 AWS Secrets Manager에만 둡니다
- [ ] 인스턴스의 작업 디렉터리를 저장소 체크아웃으로 바꾸고, `./lab doctor`가 그대로 통과하는지 확인합니다
- [ ] 하네스 레지스트리(`registry/repos.json`)에 `heymoa-lab`을 더합니다

## 안 하는 것

* 채점·루브릭·데이터셋 로더 이관: heymoa-ai `benchmarks/`에 그대로 둡니다
* lab이 배치 실행 경로를 부르는 명령: <issue id="234c036a-c26d-4d09-830e-30bc9d483481" href="https://linear.app/minswon/issue/APP-1085/배치-실행-채점과-단계별-보고서">APP-1085</issue>가 heymoa-ai `benchmarks`에 만듭니다
* 등록 뒤 lab 안의 일상적인 손질: 하네스처럼 이슈 없이 합니다

## 완료 기준

- [ ] `team-minswon/heymoa-lab`이 private으로 있고, 첫 커밋의 비밀값 검사 결과가 0건입니다
- [ ] 인스턴스가 저장소 체크아웃에서 돌고, `./lab doctor`와 `./lab safety`가 통과합니다
- [ ] 레지스트리에 `heymoa-lab`이 있습니다

## 위험과 열린 질문

* 인스턴스 안에 무엇이 있는지 아직 모릅니다. 자동화된 세션은 SSM 명령이 막혀 있어서 사람이 `!`로 접속해 목록을 떠야 합니다
* `heymoa-lab`에 해당하는 Linear 레포 라벨이 없어 성격 라벨만 달았습니다

---

* 선행: 없음 · 후속: 없음
* 우선순위: 판단할 근거가 없어 3 Medium으로 두었습니다
* PRD: docs `projects/PRO-59-lab-벤치마크와-프롬프트-API/prd.md`
* 이슈 지도: docs `projects/PRO-59-lab-벤치마크와-프롬프트-API/docs/issue-map.md`

Source: PRO-59-I06 · docs `projects/PRO-59-lab-벤치마크와-프롬프트-API/docs/issues/PRO-59-I06-lab-github-repo.md` @ `ed90e5f`
````

## 댓글 원문

### 댓글 d75798f0-3a3c-4f00-bd9c-685757fe91e5

```json
{
  "id": "d75798f0-3a3c-4f00-bd9c-685757fe91e5",
  "attachments": [],
  "createdAt": "2026-10-15T04:28:13.960Z",
  "updatedAt": "2026-10-15T04:28:13.859Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
마감합니다. 완료 기준 셋을 모두 확인했습니다.

| 완료 기준 | 결과 |
|---|---|
| private 저장소, 비밀값 0건 | `team-minswon/heymoa-lab` main 에 lab 이력 252커밋을 올렸습니다. gitleaks 25건은 전부 `run_key`(실행 식별자 TSID) 오탐입니다 |
| 저장소 체크아웃에서 `./lab doctor`·`./lab safety` 통과 | env 1(server ca0883bc · ai f10f380c, web 없음)로 둘 다 통과했고, 확인 뒤 내렸습니다 |
| 레지스트리에 `heymoa-lab` | heymoa-harness #3 (6ca69c27) |

인스턴스는 deploy key(쓰기 권한)로 push 합니다. 키는 인스턴스에만 있고 Secrets Manager 사본은 두지 않았습니다. 인스턴스는 확인 뒤 정지했습니다.

- 저장소: https://github.com/team-minswon/heymoa-lab
- 레지스트리 PR: https://github.com/team-minswon/heymoa-harness/pull/3
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1087",
  "uuid": "13d66885-fb1a-4d9a-ade0-d1e7af306aa4",
  "title": "heymoa-lab GitHub private 저장소 등록",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1087/heymoa-lab-github-private-저장소-등록",
  "gitBranchName": "feature/app-1087-heymoa-lab-github-private-저장소-등록",
  "createdAt": "2026-10-13T05:11:00.762Z",
  "updatedAt": "2026-10-15T04:28:14.889Z",
  "archivedAt": null,
  "completedAt": "2026-10-15T04:28:14.861Z",
  "startedAt": "2026-10-15T04:07:29.980Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "Feature"
  ],
  "attachments": [
    {
      "id": "1cbfa681-c5d6-45a0-b7f6-08e35601623d",
      "title": "team-minswon/heymoa-lab",
      "subtitle": "",
      "url": "https://github.com/team-minswon/heymoa-lab"
    },
    {
      "id": "afb2cc8e-ff56-45a3-9ecc-62bbbdbd3147",
      "title": "[APP-1087] 레지스트리 heymoa-lab 항목 추가",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-harness/pull/3"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-13T05:11:00.762Z",
      "endedAt": "2026-10-15T04:07:30.034Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-15T04:07:30.034Z",
      "endedAt": "2026-10-15T04:28:14.884Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-15T04:28:14.884Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "project": "[PRO-59] lab 벤치마크와 프롬프트 API",
  "projectId": "15763a54-6e06-42b0-92e8-c7d7d5bf77f7",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1085",
        "title": "배치 실행 채점과 단계별 보고서"
      }
    ],
    "duplicateOf": null
  }
}
```
