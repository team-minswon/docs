# APP-1259 — Meta 첫 광고 실험 대상·소재·예산안

갱신: 2026-11-11

[PRD](../../linear-prd-2026-11-11.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1259/meta-첫-광고-실험-대상소재예산안)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 목적

집행 중인 Meta 광고의 대상·제품 소재·예산·추적과 평가 기준을 운영 상태로 확인합니다.

## 완료 기준과 결과

사용자 지시(2026-11-09)에 따라 이미 집행한 광고의 사전 계획·예측 재작성은 마감 조건에서 제외하고 실제 운영 검증으로 범위를 정리했습니다.

- [X] 계정 1027927600350082, 캠페인 HM_IG_Signup_7D_210000_202610과 광고 8개 활성 확인.
- [X] 대상 한국, 실제 연령 18\~65세·Advantage+ 제안 18\~44세를 구분. 세트 이름을 엄격한 연령 상한으로 해석하지 않음.
- [X] HM_08_product_demo_carousel_20261026의 제품 화면 5장, HM_07_carousel_decision_20261024의 출시일 변경·QA 답·안건 연결 슬라이드 미리보기 확인.
- [X] HM08 UTM instagram / paid_social / instagram_test_202610 / product_demo_carousel_20261026 확인. HM07 별도 UTM은 이번 점검 미확정.
- [X] 기존 승인 예산·종료 유지: 동기화 설정 평생 예산 818,182원, 11/20 23:59 KST 종료. 이번 작업에서 예산·일정 변경 없음.
- [X] 10/10\~11/8 관리자 지출 523,273원·결과 25건 확인. 동기화 지출 523,225원과 48원 차이를 남김.

## 평가·운영 기준

가입당 비용은 동일 기간·출처의 비용/가입, 가입→최초 세션은 같은 가입 코호트의 도달률로 산출합니다. Meta 귀속 가입과 전체 웹 가입을 섞지 않습니다. 신규 코호트 비용 분석은 이번 확인의 산출물이 아닙니다. 추적·설정 오류 시 증액보다 복구를 우선하며 추가 증액·연장은 별도 결정합니다. 예정일에 예산이 반드시 소진된다는 보장은 아닙니다.

## 근거

Ego 팀 프로필 실제 미리보기·이벤트 관리자 및 PostHog 동기화 설정 확인. 보고서/마케팅/데이터/2026-11-09/meta-\*.txt, 통합검증-조회증빙.json과 docs의 advertising-operations.md.
```

### Linear 댓글 원문

#### 댓글 25b6966d-79e5-49c8-a057-cd9736a0dd6e

```json
{
  "id": "25b6966d-79e5-49c8-a057-cd9736a0dd6e",
  "attachments": [],
  "createdAt": "2026-11-09T06:00:55.816Z",
  "updatedAt": "2026-11-09T06:00:55.783Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
    "name": "minswon"
  },
  "onBehalfOf": null
}
```

```markdown
2026-11-09 처리 여부 검토: Backlog 유지. 현재 이슈·docs에서 국내 대상의 구체 타깃, 소재 2종, 예산·중단 기준을 갖춘 실행안은 확인하지 못했습니다. PostHog의 Meta 전환 destination은 활성화되어 있지만 이것이 광고 실험안 작성 완료나 실제 전달 성공의 증거는 아닙니다.

후속안: 국내 대상 1개 세그먼트와 검증할 메시지, 소재 2종, 총예산·일예산·중단 기준을 먼저 초안으로 정리합니다. 광고 게시·비용 집행은 이번 국제화 작업에 포함하지 않습니다. EU 진출 전제를 두지 않습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1259",
  "uuid": "46c0265f-deba-433e-9319-2c206ec4c090",
  "title": "Meta 첫 광고 실험 대상·소재·예산안",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1259/meta-첫-광고-실험-대상소재예산안",
  "gitBranchName": "feature/app-1259-meta-첫-광고-실험-대상소재예산안",
  "createdAt": "2026-10-19T07:50:40.466Z",
  "updatedAt": "2026-11-09T08:18:27.443Z",
  "archivedAt": null,
  "completedAt": "2026-11-09T08:18:27.433Z",
  "startedAt": "2026-11-09T06:03:54.963Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "Improvement"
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
      "startedAt": "2026-10-19T07:50:40.466Z",
      "endedAt": "2026-11-09T06:03:54.970Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-09T06:03:54.970Z",
      "endedAt": "2026-11-09T08:18:27.443Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-09T08:18:27.443Z",
      "endedAt": null
    }
  ],
  "createdBy": "minswon",
  "createdById": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-65] 유입 분석과 광고 전환",
  "projectId": "0b725aa0-2f1a-43c4-ab0a-0745789a9b9e",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "a0895d69-f625-433c-ac35-3d79516c0bb5",
  "relations": {
    "blocks": [],
    "blockedBy": [
      {
        "id": "APP-1258",
        "title": "운영 가입·첫 녹음 전환과 중복 제외 검증"
      }
    ],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
