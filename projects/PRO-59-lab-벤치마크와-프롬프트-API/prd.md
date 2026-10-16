# [PRO-59] lab 벤치마크와 프롬프트 API — PRD 원문 보존

갱신: 2026-10-16

Linear 프로젝트의 설명을 보존한 문서다. 현재 구현·제품 결정의 유효성은 미확인이다. 이번 이관은 아래 100개 선정 이슈에 한정하며 프로젝트 전체 이슈를 이관했다는 뜻은 아니다.

## 프로젝트 요약 원문

```markdown
lab에서 프롬프트 후보를 등록하고 실시간부터 프로젝트 분석까지 순차 배치로 돌려 보고서 한 장으로 읽는다. 운영 정본은 prompts.yml, Langfuse 제거
```

## 프로젝트 설명 원문

````markdown
> **무엇을 바꾸는가**: 프롬프트를 고치면 배포하거나 Langfuse UI를 거쳐야 하고, 고친 프롬프트로 운영 흐름을 다시 돌려 보려면 회의 길이만큼 기다려야 합니다 → lab에서 프롬프트 후보를 API로 등록하고, 그 버전으로 회의 한 벌을 실시간 lane부터 프로젝트 분석까지 기다림 없이 돌린 뒤, 단계별 산출과 루브릭 판정을 보고서 한 장으로 읽습니다

## 왜 지금

Langfuse 무료 사용량을 넘기면서 10-08 저녁 trace 내보내기 403이 1,092건 울렸고, 운영 Langfuse를 꺼서 지금은 프롬프트 추적이 없습니다. 프롬프트 정본도 `prompts.yml`과 Langfuse 둘로 나뉘어 있습니다(ADR-0014가 남긴 문제). 고친 프롬프트를 운영 흐름으로 다시 돌리는 방법은 회의 길이만큼 기다리거나 실시간 lane에서 끊깁니다. 결과와 루브릭을 함께 읽을 자리도 없습니다.

## 사용자 결과

* 개발자는 lab에서 프롬프트 후보를 등록하고, 명령 하나로 회의 N개 실행부터 채점 보고서까지 얻습니다
* 보고서 한 장에서 케이스별 입력, 단계별 산출, 정답, 판정과 이유, 루브릭 원문과 해시를 함께 읽습니다
* 중간 단계가 실패하면 멈춘 단계와 사유가 남고 뒤 단계는 건너뜁니다. 루브릭이 다른 결과끼리는 비교하지 않습니다
* 운영 프롬프트의 정본은 `prompts.yml` 하나이고, 운영 활성 버전은 배포만 바꿉니다

## 범위와 경계

**하는 것**

* ai DB 프롬프트 버전과 내부 등록·활성화·조회 경로, 배포 등록 단계 교체
* 실시간 lane → 안건 확정 → 회의 뒤 분석 → 프로젝트 분석을 운영 서비스 그대로, 가상 시계로 순차 실행
* 실행별 정적 HTML 보고서(lab S3)
* 동의된 내부 운영 회의의 정제 데이터셋과 기록 경계 재생
* Langfuse 제거와 Grafana 프롬프트 버전 관측
* heymoa-lab을 GitHub `team-minswon/heymoa-lab` private 저장소로 등록(등록 뒤 일상 손질은 이슈 없이 합니다)

**하지 않는 것**

* 운영 ai 프롬프트를 API로 직접 수정, Grafana로 본문 전송, lab에서 루브릭 수정, 채점 코드의 lab 이관
* heymoa-server·heymoa-web 변경, 관리자 화면, lab 상시 뷰어, 새 대시보드, 실제 지연·재시도 대기 재현

## 주요 결정

* 운영 정본은 `prompts.yml`입니다. 배포가 yml이 바뀐 이름만 등록·활성화하고, 그 단계를 서비스 교체 **앞으로** 옮깁니다
* 배치 경계는 운영 `select_batch`가 정하고, 가상 시계는 다음 사건 시각으로 건너뜁니다. 모델 소요는 고정값이라 같은 입력이면 같은 묶음이 나옵니다
* 운영 회의는 화자 가명화와 식별 패턴 제거 뒤 `redistributable: false`로 S3에만 둡니다. 판정은 계열이 다른 판정자 둘로 하고, 엇갈리면 "불확실"로 분리합니다

## 완료 기준

- [ ] lab에서 명령 하나로 후보 등록, 회의 N개 배치 실행, 채점 보고서 생성까지 이어집니다
- [ ] replay 모드에서 회의 하나가 실시간 lane부터 프로젝트 분석까지 1분 안에 끝납니다(목표, 첫 실측으로 고칩니다)
- [ ] 같은 입력과 같은 프롬프트 버전이면 실시간 배치 경계가 같습니다
- [ ] 운영 ai에 Langfuse 의존이 남지 않고, 운영 활성 버전이 배포 커밋의 `prompts.yml`과 같습니다
- [ ] 배치 실행이 중간에 실패하면 멈춘 단계와 사유를 확인할 수 있습니다
- [ ] heymoa-lab의 환경 구성과 실행 지휘가 private 저장소에 있고 비밀값은 빠져 있습니다

## 구현 순서

```mermaid
flowchart LR
    A1082["APP-1082<br/>프롬프트 버전과 배포 등록"] --> A1083["APP-1083<br/>Langfuse 제거 · Grafana 관측"]
    A1082 --> A1084["APP-1084<br/>순차 배치 실행"]
    A1084 --> A1085["APP-1085<br/>채점과 보고서"]
    A1084 --> A1086["APP-1086<br/>운영 회의 데이터셋"]
    A1085 --> A1086
    A1087["APP-1087<br/>heymoa-lab 저장소 등록"]
```

| 이슈 | 제품 결과 | 선행 |
| -- | -- | -- |
| <issue id="a46a5067-b489-4be1-a0b9-1cdce6913cef" href="https://linear.app/minswon/issue/APP-1082/ai-db-프롬프트-버전과-배포-등록-경로">APP-1082</issue> | ai가 DB에서 프롬프트 버전을 읽고, lab은 후보를 올리고, 운영 활성 버전은 배포만 바꿉니다 | 없음 |
| <issue id="bba3b21a-12a6-4c86-bf2a-0da5286b5638" href="https://linear.app/minswon/issue/APP-1083/langfuse-제거와-grafana-프롬프트-버전-관측">APP-1083</issue> | Langfuse 의존이 사라지고 Grafana에서 버전별 호출·토큰을 봅니다 | <issue id="a46a5067-b489-4be1-a0b9-1cdce6913cef" href="https://linear.app/minswon/issue/APP-1082/ai-db-프롬프트-버전과-배포-등록-경로">APP-1082</issue> |
| <issue id="439ed0ad-ebb5-419b-b83b-692d5a060688" href="https://linear.app/minswon/issue/APP-1084/실시간-lane부터-프로젝트-분석까지-순차-배치-실행">APP-1084</issue> | 회의 한 벌을 운영 서비스 그대로 실시간 lane부터 프로젝트 분석까지 기다림 없이 돌립니다 | <issue id="a46a5067-b489-4be1-a0b9-1cdce6913cef" href="https://linear.app/minswon/issue/APP-1082/ai-db-프롬프트-버전과-배포-등록-경로">APP-1082</issue> |
| <issue id="234c036a-c26d-4d09-830e-30bc9d483481" href="https://linear.app/minswon/issue/APP-1085/배치-실행-채점과-단계별-보고서">APP-1085</issue> | lab 명령 하나로 실행·채점·보고서까지 나옵니다 | <issue id="439ed0ad-ebb5-419b-b83b-692d5a060688" href="https://linear.app/minswon/issue/APP-1084/실시간-lane부터-프로젝트-분석까지-순차-배치-실행">APP-1084</issue> |
| <issue id="4320fa57-9a7c-4172-ac56-20ebf1e62701" href="https://linear.app/minswon/issue/APP-1086/운영-회의-정제-데이터셋과-기록-경계-재생">APP-1086</issue> | 동의된 내부 운영 회의를 정제해 기록 경계와 규칙 경계로 재생합니다 | <issue id="439ed0ad-ebb5-419b-b83b-692d5a060688" href="https://linear.app/minswon/issue/APP-1084/실시간-lane부터-프로젝트-분석까지-순차-배치-실행">APP-1084</issue>, <issue id="234c036a-c26d-4d09-830e-30bc9d483481" href="https://linear.app/minswon/issue/APP-1085/배치-실행-채점과-단계별-보고서">APP-1085</issue> |
| <issue id="13d66885-fb1a-4d9a-ade0-d1e7af306aa4" href="https://linear.app/minswon/issue/APP-1087/heymoa-lab-github-private-저장소-등록">APP-1087</issue> | lab의 환경 구성과 실행 지휘가 private 저장소에 남습니다 | 없음 |

바로 시작할 수 있는 것은 <issue id="a46a5067-b489-4be1-a0b9-1cdce6913cef" href="https://linear.app/minswon/issue/APP-1082/ai-db-프롬프트-버전과-배포-등록-경로">APP-1082</issue>와 <issue id="13d66885-fb1a-4d9a-ade0-d1e7af306aa4" href="https://linear.app/minswon/issue/APP-1087/heymoa-lab-github-private-저장소-등록">APP-1087</issue>이고, <issue id="bba3b21a-12a6-4c86-bf2a-0da5286b5638" href="https://linear.app/minswon/issue/APP-1083/langfuse-제거와-grafana-프롬프트-버전-관측">APP-1083</issue>과 <issue id="439ed0ad-ebb5-419b-b83b-692d5a060688" href="https://linear.app/minswon/issue/APP-1084/실시간-lane부터-프로젝트-분석까지-순차-배치-실행">APP-1084</issue>는 <issue id="a46a5067-b489-4be1-a0b9-1cdce6913cef" href="https://linear.app/minswon/issue/APP-1082/ai-db-프롬프트-버전과-배포-등록-경로">APP-1082</issue> 뒤에 나란히 할 수 있습니다.

## 관련 문서

* PRD: docs `projects/PRO-59-lab-벤치마크와-프롬프트-API/prd.md`
* 프로젝트 문서: docs `projects/PRO-59-lab-벤치마크와-프롬프트-API/docs/README.md`
* 이슈 지도: docs `projects/PRO-59-lab-벤치마크와-프롬프트-API/docs/issue-map.md`
* Source: PRO-59 @ `ed90e5f`
````

## 프로젝트 메타데이터

```json
{
  "id": "P-APP-68",
  "uuid": "15763a54-6e06-42b0-92e8-c7d7d5bf77f7",
  "icon": null,
  "color": "#5e6ad2",
  "name": "[PRO-59] lab 벤치마크와 프롬프트 API",
  "url": "https://linear.app/minswon/project/pro-59-lab-벤치마크와-프롬프트-api-8f18542724c7",
  "resourceCount": 0,
  "createdAt": "2026-10-13T05:09:41.186Z",
  "updatedAt": "2026-10-13T11:14:59.596Z",
  "startedAt": null,
  "completedAt": null,
  "canceledAt": null,
  "startDate": null,
  "startDateResolution": null,
  "targetDate": null,
  "targetDateResolution": null,
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "labels": [],
  "initiatives": [],
  "lead": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "leadTeam": {
    "id": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
    "name": "App",
    "key": "APP"
  },
  "status": {
    "id": "ec53fb0d-6101-4681-a6dc-d6b80eb59fba",
    "name": "Backlog",
    "type": "backlog"
  },
  "teams": [
    {
      "id": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
      "name": "App",
      "key": "APP"
    }
  ],
  "milestones": []
}
```
