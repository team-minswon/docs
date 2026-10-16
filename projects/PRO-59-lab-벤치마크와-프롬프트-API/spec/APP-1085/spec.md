# APP-1085 — 배치 실행 채점과 단계별 보고서

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1085/배치-실행-채점과-단계별-보고서)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Backlog`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

````markdown
## 배경

벤치마크 실행 기록(케이스별 산출, 판정, 이유)은 로컬 JSONL에만 남습니다. 발행 보고서에는 재배포할 수 있는 데이터셋의 예시 몇 개만 실리고, 판정에 쓴 루브릭 원문은 결과 옆에서 볼 수 없습니다.

이 이슈가 끝나면 lab은 `benchmarks` 명령 하나로 후보 등록, 배치 실행, 채점을 마치고 보고서 한 장을 lab S3에 남깁니다.

```mermaid
flowchart LR
    CMD["lab 명령 하나"] --> REG["후보 등록"] --> RUN["회의 N개 배치 실행"] --> GRADE["루브릭 채점"] --> HTML["보고서 한 장<br/>lab S3"]
    GRADE -->|"루브릭 해시가 다른 결과와 비교"| DENY["비교 거절 · 해시 차이 표시"]
```

## 하는 것

- [ ] `benchmarks`에 배치 실행 경로를 부르는 실행 대상을 더합니다. 후보 등록부터 데이터셋 회의 N개 실행, 채점까지 명령 하나로 이어집니다
- [ ] 단계별 산출을 기존 루브릭(`benchmarks/grading/rubrics/`)으로 채점합니다
- [ ] 실행마다 정적 HTML 보고서 한 장을 만들어 lab S3(SSO 전용)에 둡니다. 케이스별 입력, 단계별 산출, 정답, 판정 등급과 이유, 루브릭 원문과 해시가 들어갑니다
- [ ] 루브릭 해시가 다른 결과끼리는 비교를 거절하고, 해시가 어떻게 다른지 보여 줍니다
- [ ] 중간 단계가 실패한 회의는 멈춘 단계와 사유를 보고서에 싣고, 채점에서 따로 셉니다

## 안 하는 것

* lab에서 루브릭 고치기: 루브릭은 PR로만 바꿉니다(PRD에서 뺐습니다)
* lab 상시 뷰어: PRD에서 뺐습니다
* lab 저장소 환경 구성: <issue id="13d66885-fb1a-4d9a-ade0-d1e7af306aa4" href="https://linear.app/minswon/issue/APP-1087/heymoa-lab-github-private-저장소-등록">APP-1087</issue>이 합니다

## 완료 기준

- [ ] lab에서 명령 하나로 후보 등록부터 보고서 생성까지 끝나고, 보고서가 lab S3에 올라갑니다
- [ ] 보고서 한 장에서 케이스 하나의 단계별 산출, 판정과 이유, 루브릭 원문과 해시를 읽을 수 있습니다
- [ ] 루브릭 해시가 다른 두 실행을 비교하면 거절됩니다(테스트)
- [ ] 검사 넷과 `benchmark and not eval` 단위 테스트를 통과합니다

---

* 선행: <issue id="439ed0ad-ebb5-419b-b83b-692d5a060688" href="https://linear.app/minswon/issue/APP-1084/실시간-lane부터-프로젝트-분석까지-순차-배치-실행">APP-1084</issue> · 후속: <issue id="4320fa57-9a7c-4172-ac56-20ebf1e62701" href="https://linear.app/minswon/issue/APP-1086/운영-회의-정제-데이터셋과-기록-경계-재생">APP-1086</issue>
* 우선순위: 판단할 근거가 없어 3 Medium으로 두었습니다
* PRD: docs `projects/PRO-59-lab-벤치마크와-프롬프트-API/prd.md`
* 이슈 지도: docs `projects/PRO-59-lab-벤치마크와-프롬프트-API/docs/issue-map.md`

Source: PRO-59-I04 · docs `projects/PRO-59-lab-벤치마크와-프롬프트-API/docs/issues/PRO-59-I04-batch-report.md` @ `ed90e5f`
````

## 댓글 원문

조회된 댓글 없음.

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1085",
  "uuid": "234c036a-c26d-4d09-830e-30bc9d483481",
  "title": "배치 실행 채점과 단계별 보고서",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1085/배치-실행-채점과-단계별-보고서",
  "gitBranchName": "feature/app-1085-배치-실행-채점과-단계별-보고서",
  "createdAt": "2026-10-13T05:10:57.915Z",
  "updatedAt": "2026-10-13T05:12:28.954Z",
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
      "startedAt": "2026-10-13T05:10:57.915Z",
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
    "blocks": [
      {
        "id": "APP-1086",
        "title": "운영 회의 정제 데이터셋과 기록 경계 재생"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-1084",
        "title": "실시간 lane부터 프로젝트 분석까지 순차 배치 실행"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-1087",
        "title": "heymoa-lab GitHub private 저장소 등록"
      }
    ],
    "duplicateOf": null
  }
}
```
