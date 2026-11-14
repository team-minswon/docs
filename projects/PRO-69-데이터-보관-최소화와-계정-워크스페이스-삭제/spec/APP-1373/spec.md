# APP-1373 — 외부 사업자 계정 설정 확인 — OpenRouter · PostHog · GA4

갱신: 2026-11-14

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1373/외부-사업자-계정-설정-확인-openrouter-posthog-ga4)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

우리 계정의 실제 설정은 로그인해야 볼 수 있어 조사에서 확인하지 못했다. OpenRouter 입출력 로깅·입출력 사용 허용, PostHog의 제품·모델 개발 사용(기본 사용), GA4 보존 기간·데이터 공유가 처리방침 문구와 사용자 답변을 바꾼다. pyannote 처리 지역은 EU로 확인됐다(2026-10-22 사용자 확인).

## 하는 것

- [X] OpenRouter: 계정 설정 대신 요청 파라미터(`provider.zdr: true`, `data_collection: "deny"`)로 처리하기로 해 확인 항목에서 제외(<issue id="98712472-be91-4957-9e71-d272f2c1da81" label="APP-1372" href="https://linear.app/minswon/issue/APP-1372/외부-ai-무보관-강제-openrouter-zdr-웹-검색-exa-차단-실험-코드-운영-db-경로-제거" />)
- [X] PostHog: AI 학습(데이터 사용) 옵션 끔(2026-10-22 사용자 확인)
- [X] GA4: 이벤트·사용자 데이터 보관 2개월, 「새 활동 시 사용자 데이터 재설정」 끔(2026-10-22 사용자 확인)
- [ ] pyannote 처리 지역 EU를 다시 확인해 기록한다
- [ ] 결과를 `docs/integration.md` 「확인 결과」 절에 값·확인일·확인자로 덧붙인다

## 안 하는 것

* 코드 변경: <issue id="98712472-be91-4957-9e71-d272f2c1da81" label="APP-1372" href="https://linear.app/minswon/issue/APP-1372/외부-ai-무보관-강제-openrouter-zdr-웹-검색-exa-차단-실험-코드-운영-db-경로-제거" />
* Vercel·Slack·Grafana 설정: 처리방침에 필요하면 <issue id="9e40c091-80f0-43e1-9d82-5cf363d0de46" label="APP-1385" href="https://linear.app/minswon/issue/APP-1385/처리방침-약관-도움말-다시-쓰기와-이용-통계-보내기-제거" />에서 확인

## 완료 기준

- [ ] `docs/integration.md`에 네 사업자의 확인 결과가 기준일과 함께 있다
- [ ] OpenRouter·PostHog의 학습·로깅 관련 토글이 꺼진 화면을 확인자가 확인했다

---

* 대상: 운영 설정 · 담당: 사람(계정 로그인 필요)
* 선행: 없음
* 후속: <issue id="f619e20d-523a-465d-9b0d-33eb4256b81f" label="APP-1376" href="https://linear.app/minswon/issue/APP-1376/차다인-님-문의-답변-발송" />, <issue id="9e40c091-80f0-43e1-9d82-5cf363d0de46" label="APP-1385" href="https://linear.app/minswon/issue/APP-1385/처리방침-약관-도움말-다시-쓰기와-이용-통계-보내기-제거" />
* PRD: docs `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/prd.md`

Source: PRO-69-I02 · docs `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/docs/issues/PRO-69-I02-vendor-account-settings.md` @ `1ce8ca65`

완료(2026-10-22): 사용자가 PostHog·GA4 설정을 확인했고 OpenRouter는 요청 파라미터로 처리한다. 값은 docs `docs/baseline.md`·`docs/integration.md`에 반영했다.
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1373",
  "uuid": "d64931af-cc5d-4ca6-a0eb-7e074454d000",
  "title": "외부 사업자 계정 설정 확인 — OpenRouter · PostHog · GA4",
  "projectMilestone": {
    "id": "ee33b256-5bf9-4f3d-a62d-5ee9e7bccaef",
    "name": "1 · 바로 막기"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1373/외부-사업자-계정-설정-확인-openrouter-posthog-ga4",
  "gitBranchName": "feature/app-1373-외부-사업자-계정-설정-확인-openrouter",
  "createdAt": "2026-10-22T12:03:53.186Z",
  "updatedAt": "2026-10-22T12:07:42.387Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T12:07:42.369Z",
  "startedAt": null,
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
      "startedAt": "2026-10-22T12:03:53.186Z",
      "endedAt": "2026-10-22T12:07:42.387Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T12:07:42.387Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-69] 데이터 보관 최소화와 계정·워크스페이스 삭제",
  "projectId": "d41297f4-3033-4d2e-a03f-a2232aa2fa54",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [
      {
        "id": "APP-1385",
        "title": "처리방침 · 약관 · 도움말 다시 쓰기와 「이용 통계 보내기」 제거"
      },
      {
        "id": "APP-1376",
        "title": "차다인 님 문의 답변 발송"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1372",
        "title": "외부 AI 무보관 강제 — OpenRouter ZDR · 웹 검색 Exa 차단 · 실험 코드 운영 DB 경로 제거"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1373",
  "uuid": "d64931af-cc5d-4ca6-a0eb-7e074454d000",
  "title": "외부 사업자 계정 설정 확인 — OpenRouter · PostHog · GA4",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-69] 데이터 보관 최소화와 계정·워크스페이스 삭제",
  "projectId": "d41297f4-3033-4d2e-a03f-a2232aa2fa54",
  "parentId": null,
  "createdAt": "2026-10-22T12:03:53.186Z",
  "updatedAt": "2026-10-22T12:07:42.387Z",
  "url": "https://linear.app/minswon/issue/APP-1373/외부-사업자-계정-설정-확인-openrouter-posthog-ga4"
}
```
