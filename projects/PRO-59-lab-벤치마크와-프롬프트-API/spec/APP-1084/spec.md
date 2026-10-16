# APP-1084 — 실시간 lane부터 프로젝트 분석까지 순차 배치 실행

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1084/실시간-lane부터-프로젝트-분석까지-순차-배치-실행)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Todo`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

````markdown
## 배경

운영 흐름을 다시 돌려 보는 방법이 둘 있지만 둘 다 모자랍니다. 컨테이너 짝 검사는 실제 시계로 1초마다 폴링해서 회의 길이만큼 걸립니다. `tests/replay/`는 실시간 lane에서 멈추고, 시계에 실측 모델 시간을 더해 회차마다 배치 묶음이 달라질 수 있습니다.

이 이슈가 끝나면 lab이 회의 한 벌과 프롬프트 버전을 넘기고, ai는 운영 서비스를 그대로 써서 실시간 lane부터 프로젝트 분석까지 기다림 없이 차례로 돌립니다.

```mermaid
flowchart LR
    LAB["lab 실행 요청"] --> RUN["배치 실행 지휘<br/>가상 시계"]
    RUN --> LIVE["실시간 lane"] --> AGENDA["안건 확정"] --> MEETING["회의 뒤 분석 A·B"] --> PROJECT["프로젝트 분석"]
    RUN -->|"중간 단계 실패"| STOP["뒤 단계 건너뜀<br/>멈춘 단계와 사유 기록"]
```

## 하는 것

- [ ] 배치 실행 지휘 유스케이스를 둡니다. 운영 서비스는 고치지 않고 시계, 서버 자리, 방아쇠만 바꿉니다
- [ ] 가상 시계는 1초씩 흐르지 않고 다음 사건 시각으로 건너뜁니다. 다음 발화 확정 시각, `WaitingTail.ready_at`, 앞 cycle 시작에 고정 모델 소요를 더한 시각 가운데 가장 이른 때입니다. 배치를 자르는 것은 운영 `select_batch`입니다
- [ ] 배치 경계를 두 방식으로 받습니다: 규칙으로 다시 계산하거나, 요청에 실린 기록된 발화 범위를 그대로 씁니다
- [ ] 메모리 서버 어댑터를 둡니다. 전사 제공, apply, 회의 뒤 분석의 되묻기와 callback을 받습니다. `tests/replay/`의 서버 대역을 여기로 옮깁니다
- [ ] 회의 뒤 분석의 준비 판정은 그대로 거칩니다. 중간 단계가 실패하면 뒤 단계를 건너뛰고 멈춘 단계와 사유를 남깁니다
- [ ] 내부 경로 둘을 엽니다: 실행 요청(202와 실행 ID), 실행 조회(상태와 단계별 산출). <issue id="a46a5067-b489-4be1-a0b9-1cdce6913cef" href="https://linear.app/minswon/issue/APP-1082/ai-db-프롬프트-버전과-배포-등록-경로">APP-1082</issue>의 버전 지정을 받고, 운영 ai에서는 꺼 둡니다

## 안 하는 것

* 채점과 보고서: <issue id="234c036a-c26d-4d09-830e-30bc9d483481" href="https://linear.app/minswon/issue/APP-1085/배치-실행-채점과-단계별-보고서">APP-1085</issue>가 합니다
* 운영 회의 데이터셋: <issue id="4320fa57-9a7c-4172-ac56-20ebf1e62701" href="https://linear.app/minswon/issue/APP-1086/운영-회의-정제-데이터셋과-기록-경계-재생">APP-1086</issue>이 합니다. 이 이슈는 기록된 경계를 받는 입력까지만 엽니다
* 실제 지연과 재시도 대기 재현: PRD에서 뺐습니다. 운영 Grafana 지표로 봅니다

## 완료 기준

- [ ] 같은 회의, 같은 고정 소요, 같은 프롬프트 버전으로 두 번 돌리면 실시간 배치 경계가 같습니다(테스트)
- [ ] replay 모드에서 데이터셋 회의 하나가 실시간 lane부터 프로젝트 분석까지 끝나고, 걸린 시간을 PRD 목표(1분)와 비교해 기록합니다
- [ ] 같은 회의를 `pair` 짝 검사와 배치 실행으로 돌려 실시간 lane 산출을 대조하고 차이를 기록합니다
- [ ] 중간 단계를 일부러 실패시키면, 실행 조회가 일부 실패 상태와 멈춘 단계, 사유, 앞 단계 산출을 돌려줍니다(테스트)
- [ ] 배치 실행이 운영 lane 테이블(워터마크, 임대, 시도 기록)에 쓰지 않습니다(테스트)
- [ ] 검사 넷과 `pair` 짝 검사를 통과합니다

## 위험과 열린 질문

* 배치에서 프로젝트 분석의 문맥(앞선 회의, 승인 지식)을 무엇으로 채울지 아직 정하지 않았습니다. 착수 전에 spec에서 정합니다
* 고정 모델 소요의 기본값을 정책 값으로 둘지 Grafana에서 읽을지는 spec에서 정합니다
* 실행 결과 보관 기간과 동시 실행 상한은 정책 값으로 두고 spec에서 정합니다
* 한 PR로 너무 크면 `/moa:split`으로 실시간 lane 배치와 단계 연결을 나눕니다

---

* 선행: <issue id="a46a5067-b489-4be1-a0b9-1cdce6913cef" href="https://linear.app/minswon/issue/APP-1082/ai-db-프롬프트-버전과-배포-등록-경로">APP-1082</issue> · 후속: <issue id="234c036a-c26d-4d09-830e-30bc9d483481" href="https://linear.app/minswon/issue/APP-1085/배치-실행-채점과-단계별-보고서">APP-1085</issue>, <issue id="4320fa57-9a7c-4172-ac56-20ebf1e62701" href="https://linear.app/minswon/issue/APP-1086/운영-회의-정제-데이터셋과-기록-경계-재생">APP-1086</issue>
* 우선순위: 판단할 근거가 없어 3 Medium으로 두었습니다
* PRD: docs `projects/PRO-59-lab-벤치마크와-프롬프트-API/prd.md`
* 이슈 지도: docs `projects/PRO-59-lab-벤치마크와-프롬프트-API/docs/issue-map.md`

Source: PRO-59-I03 · docs `projects/PRO-59-lab-벤치마크와-프롬프트-API/docs/issues/PRO-59-I03-sequential-batch-run.md` @ `ed90e5f`
````

## 댓글 원문

조회된 댓글 없음.

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1084",
  "uuid": "439ed0ad-ebb5-419b-b83b-692d5a060688",
  "title": "실시간 lane부터 프로젝트 분석까지 순차 배치 실행",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1084/실시간-lane부터-프로젝트-분석까지-순차-배치-실행",
  "gitBranchName": "feature/app-1084-실시간-lane부터-프로젝트-분석까지-순차-배치-실행",
  "createdAt": "2026-10-13T05:10:56.353Z",
  "updatedAt": "2026-10-15T10:33:18.946Z",
  "archivedAt": null,
  "completedAt": null,
  "startedAt": null,
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Todo",
  "statusType": "unstarted",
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
      "startedAt": "2026-10-13T05:10:56.353Z",
      "endedAt": "2026-10-15T10:33:18.935Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-15T10:33:18.935Z",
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
    "blocks": [
      {
        "id": "APP-1086",
        "title": "운영 회의 정제 데이터셋과 기록 경계 재생"
      },
      {
        "id": "APP-1085",
        "title": "배치 실행 채점과 단계별 보고서"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-1082",
        "title": "ai DB 프롬프트 버전과 배포 등록 경로"
      }
    ],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
