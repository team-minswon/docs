# APP-1086 — 운영 회의 정제 데이터셋과 기록 경계 재생

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1086/운영-회의-정제-데이터셋과-기록-경계-재생)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Backlog`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

````markdown
## 배경

벤치마크는 공개 데이터셋과 합성 데이터셋으로만 돕니다. 그래서 우리 회의의 실제 말투와 맥락, 운영에서 실제로 묶인 배치 위에서 프롬프트가 어떻게 동작하는지는 볼 수 없습니다.

이 이슈가 끝나면 동의받은 내부 운영 회의를 정제해 데이터셋으로 만들고 재생합니다. 배치 경계는 운영에서 기록된 실제 경계와 규칙으로 다시 계산한 경계, 두 가지로 잽니다.

```mermaid
flowchart LR
    OP["운영자가 직접 반출<br/>동의된 내부 회의만"] --> CLEAN["화자 가명화<br/>식별 패턴 제거"] --> CHECK{"남은 식별 패턴?"}
    CHECK -->|"0건"| STORE["S3 적재<br/>redistributable: false"]
    CHECK -->|"있음"| DROP["적재 거부"]
    STORE --> REPLAY["재생: 기록 경계 · 규칙 경계"]
```

## 하는 것

- [ ] 운영자가 직접 실행하는 반출 명령을 둡니다. 동의된 내부 회의만 뽑고, 운영 시도 기록의 배치 범위를 함께 꺼냅니다
- [ ] 정제 단계를 둡니다. 화자를 가명으로 바꾸고 이메일·전화번호·URL 같은 식별 패턴을 지운 뒤 다시 검사해서, 남은 것이 있으면 적재를 거부합니다
- [ ] 데이터셋 카드를 `redistributable: false`로 두고 S3에만 보관합니다. 발행 보고서에는 본문 예시를 싣지 않습니다
- [ ] 데이터셋 로더가 기록된 배치 범위를 읽어 <issue id="439ed0ad-ebb5-419b-b83b-692d5a060688" href="https://linear.app/minswon/issue/APP-1084/실시간-lane부터-프로젝트-분석까지-순차-배치-실행">APP-1084</issue>의 기록 경계 방식으로 넘깁니다
- [ ] 정답 없이 계열이 다른 판정자 둘로 루브릭 판정만 하고, 판정이 엇갈리면 "불확실"로 따로 둡니다
- [ ] 동의가 철회되거나 원본이 삭제되면 데이터셋에서 그 회의를 지우고, 그 회의가 담긴 보고서도 찾아 지우는 절차를 둡니다

## 안 하는 것

* 사람이 정답 만들기: 정답과 대조해야 하는 지표는 정답이 있는 데이터셋에서 잽니다
* 회사 밖 고유명사 가리기: 회의 의미가 흐려져서 하지 않습니다

## 완료 기준

- [ ] 정제된 운영 회의 데이터셋 하나가 S3에 있고, 카드가 `redistributable: false`이며, 남은 식별 패턴 검사 결과가 0건입니다
- [ ] 같은 회의를 기록 경계와 규칙 경계로 각각 돌린 보고서가 나오고, 두 방식의 배치 수 차이를 기록합니다
- [ ] 판정자 둘의 일치 건수와 불확실 건수가 보고서에 나옵니다
- [ ] git에 운영 회의 본문이 들어가지 않습니다(`datasets/store`가 추적에서 빠졌는지 확인)
- [ ] 검사 넷과 `benchmark and not eval` 단위 테스트를 통과합니다

## 위험과 열린 질문

* 어떤 회의를 내부 회의로 볼지 기준이 아직 없습니다. 반출 전에 운영자가 목록을 확인합니다
* 운영 회의에서 온 데이터셋에 따로 보존 기간이 필요한지 반출 전에 정합니다
* 자동화된 세션에서는 반출 명령이 막혀 왔습니다. 운영자가 `!`로 직접 실행합니다

---

* 선행: <issue id="439ed0ad-ebb5-419b-b83b-692d5a060688" href="https://linear.app/minswon/issue/APP-1084/실시간-lane부터-프로젝트-분석까지-순차-배치-실행">APP-1084</issue>, <issue id="234c036a-c26d-4d09-830e-30bc9d483481" href="https://linear.app/minswon/issue/APP-1085/배치-실행-채점과-단계별-보고서">APP-1085</issue> · 후속: 없음
* 우선순위: 판단할 근거가 없어 3 Medium으로 두었습니다
* PRD: docs `projects/PRO-59-lab-벤치마크와-프롬프트-API/prd.md`
* 이슈 지도: docs `projects/PRO-59-lab-벤치마크와-프롬프트-API/docs/issue-map.md`

Source: PRO-59-I05 · docs `projects/PRO-59-lab-벤치마크와-프롬프트-API/docs/issues/PRO-59-I05-ops-meeting-dataset.md` @ `ed90e5f`
````

## 댓글 원문

조회된 댓글 없음.

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1086",
  "uuid": "4320fa57-9a7c-4172-ac56-20ebf1e62701",
  "title": "운영 회의 정제 데이터셋과 기록 경계 재생",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1086/운영-회의-정제-데이터셋과-기록-경계-재생",
  "gitBranchName": "feature/app-1086-운영-회의-정제-데이터셋과-기록-경계-재생",
  "createdAt": "2026-10-13T05:10:59.455Z",
  "updatedAt": "2026-10-13T05:12:30.277Z",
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
    "heymoa-ai",
    "Feature"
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
      "startedAt": "2026-10-13T05:10:59.455Z",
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
  "relations": {
    "blocks": [],
    "blockedBy": [
      {
        "id": "APP-1085",
        "title": "배치 실행 채점과 단계별 보고서"
      },
      {
        "id": "APP-1084",
        "title": "실시간 lane부터 프로젝트 분석까지 순차 배치 실행"
      }
    ],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
