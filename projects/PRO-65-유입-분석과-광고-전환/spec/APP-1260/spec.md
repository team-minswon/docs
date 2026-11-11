# APP-1260 — Google 검색 광고 키워드·예상 비용 조사

갱신: 2026-11-11

[PRD](../../linear-prd-2026-11-11.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1260/google-검색-광고-키워드예상-비용-조사)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 목적

Google 검색 광고의 실제 등록 키워드·지출·기간과 가입 측정 연결을 확인합니다.

## 완료 기준과 결과

사용자 지시(2026-11-09)에 따라 이미 집행한 광고의 사전 계획·예측 재작성은 마감 조건에서 제외하고 실제 운영 검증으로 범위를 정리했습니다. Keyword Planner 사전 예측은 추가 의사결정이 필요할 때 수행하며 이번 마감 조건에서 제외합니다.

- [X] 등록 키워드 CSV 46개(KR16·EN16·일시중지 global14) 보존. 등록 키워드와 실제 검색어는 구분.
- [X] EN 32노출·3클릭·4,458원, 평균 CPC1,486원 확인. 3회의 영어 클릭을 한국 전체 예상 단가로 일반화하지 않음.
- [X] EN 총 예산 70,000원(11/9\~18), KR 일평균 3,000원·운영 가능/학습 중·0노출, 기존 global 일시중지 확인.
- [X] 11/8 수동 결제 10만원, 잔액95,096원 확인. 광고비와 VAT 포함 차감4,904원 구분. 충전액은 계정 상한이 아님.
- [X] 미작동 수동 웹 가입 전환 발견 후 수정: 연결된 GA4 542612924의 핵심 sign_up을 heymoa (web) sign_up 기본·클릭당1회로 가져옴. 기존 수동 가입은 삭제하지 않고 보조로 변경.
- [X] EN·KR 모두 계정 기본 가입 목표 사용 확인. 클릭수 최대화·예산·일정은 유지.

## 검증 한계

새 Google Ads 전환은 ‘최근 전환 없음’입니다. 설정 저장·캠페인 연결은 확인했지만 첫 실제 광고 귀속 가입 수신은 아직 미확인입니다. 과거 전환 소급 복구나 전환 입찰 최적화를 완료했다고 표현하지 않습니다.

## 근거

Ego 팀 프로필 실제 관리자·GA4 연결 및 핵심 이벤트 선택 화면, Claude Opus5.5 검토. 보고서/마케팅/데이터/2026-11-09/google-ads-keywords.csv, google-ads-conversions-after.txt, google-en-goals-after.txt, google-kr-goals-after.txt와 docs의 advertising-operations.md.
```

### Linear 댓글 원문

#### 댓글 54253546-f513-462e-800f-9a10eae37354

```json
{
  "id": "54253546-f513-462e-800f-9a10eae37354",
  "attachments": [],
  "createdAt": "2026-11-09T06:00:57.450Z",
  "updatedAt": "2026-11-09T06:00:57.398Z",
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
2026-11-09 처리 여부 검토: Todo 유지. docs·이슈에서 실제 Keyword Planner 조회 조건과 결과, 키워드별 비용 근거를 갖춘 조사 완료 증거는 확인하지 못했습니다.

후속안: 한국 지역·한국어·검색 네트워크 조건으로 실제 조회한 수치와 가정을 구분해 남기고, 제외 키워드·예상 지출 범위·전환 측정 연결을 함께 정리한 뒤 완료 판정합니다. 이번 국제화 배포에서 캠페인 생성·광고비 집행은 하지 않습니다. EU 대상 조사는 범위에 두지 않습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1260",
  "uuid": "a14361fc-fb5a-4e34-85be-505feb040974",
  "title": "Google 검색 광고 키워드·예상 비용 조사",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1260/google-검색-광고-키워드예상-비용-조사",
  "gitBranchName": "feature/app-1260-google-검색-광고-키워드예상-비용-조사",
  "createdAt": "2026-10-19T07:50:43.020Z",
  "updatedAt": "2026-11-09T08:18:29.238Z",
  "archivedAt": null,
  "completedAt": "2026-11-09T08:18:29.226Z",
  "startedAt": "2026-11-09T06:04:01.581Z",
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
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-19T07:50:43.020Z",
      "endedAt": "2026-11-09T06:04:01.589Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-09T06:04:01.589Z",
      "endedAt": "2026-11-09T08:18:29.238Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-09T08:18:29.238Z",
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
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1470",
        "title": "검색 의도별 키워드 배치와 회의록 작성 가이드 보강"
      }
    ],
    "duplicateOf": null
  }
}
```
