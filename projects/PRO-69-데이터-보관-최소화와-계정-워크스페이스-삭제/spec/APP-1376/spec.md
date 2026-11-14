# APP-1376 — 차다인 님 문의 답변 발송

갱신: 2026-11-14

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1376/차다인-님-문의-답변-발송)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

2026-10-22 문의(`feedbackId 0S08TAHM2P93T`)에 지금 처리방침으로는 숫자로 답할 수 없다. 1·2단계가 운영에 나가면 확인된 사실로 답할 수 있다.

## 하는 것

- [ ] `docs/customer-reply.md`의 대괄호를 <issue id="d64931af-cc5d-4ca6-a0eb-7e074454d000" label="APP-1373" href="https://linear.app/minswon/issue/APP-1373/외부-사업자-계정-설정-확인-openrouter-posthog-ga4" /> 확인 결과와 발송일로 채운다
- [ ] 운영에서 음성 직후 삭제·30일 규칙이 동작하는지 다시 확인한다
- [ ] 사람이 검토해 보내고 보낸 날짜를 초안 문서에 적는다

## 안 하는 것

* 처리방침 개정: <issue id="9e40c091-80f0-43e1-9d82-5cf363d0de46" label="APP-1385" href="https://linear.app/minswon/issue/APP-1385/처리방침-약관-도움말-다시-쓰기와-이용-통계-보내기-제거" />. 답변이 처리방침보다 앞서는 숫자를 약속하지 않는다

## 완료 기준

- [ ] 대괄호가 없는 답변이 발송됐고 발송일이 문서에 있다

---

* 대상: docs · 담당: 사람(발송)
* 선행: <issue id="98712472-be91-4957-9e71-d272f2c1da81" label="APP-1372" href="https://linear.app/minswon/issue/APP-1372/외부-ai-무보관-강제-openrouter-zdr-웹-검색-exa-차단-실험-코드-운영-db-경로-제거" />, <issue id="d64931af-cc5d-4ca6-a0eb-7e074454d000" label="APP-1373" href="https://linear.app/minswon/issue/APP-1373/외부-사업자-계정-설정-확인-openrouter-posthog-ga4" />, <issue id="c267a720-2144-45e8-8fdb-0b4a5c8958cc" label="APP-1374" href="https://linear.app/minswon/issue/APP-1374/회의-음성-삭제-화자-분리-종결-뒤-녹음-전용-삭제-기존-음성-일괄-삭제" />, <issue id="a10e38b6-a9c7-4255-ba33-33ea4155d1cf" label="APP-1375" href="https://linear.app/minswon/issue/APP-1375/heymoa-audio-음성-30일-수명주기와-버킷-정책-강화" />
* 후속: 없음
* PRD: docs `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/prd.md`

Source: PRO-69-I05 · docs `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/docs/issues/PRO-69-I05-docs-customer-reply.md` @ `1ce8ca65`
```

### Linear 댓글 원문

#### 댓글 4aaf552c-c5ba-461a-af47-fa8d0c20e3a7

```json
{
  "id": "4aaf552c-c5ba-461a-af47-fa8d0c20e3a7",
  "attachments": [],
  "createdAt": "2026-10-23T09:44:36.432Z",
  "updatedAt": "2026-10-23T09:44:36.408Z",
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
2026-10-23 13:43 KST 운영자 API 로 답변 등록, 인앱 알림·메일 발송(SES 200, `sesMessageId 010c01a1671216c5-…`).

**된 것**
- 1·2·3단계와 처리방침 10-23판이 운영에 나간 뒤, 사람이 검토한 최종 문안으로 보냈습니다(베타 운영·처리방침 갱신 안내·링크 포함, 대괄호 없음). 앞서 같은 문안으로 운영자 본인 문의에 시험 발송해 메일·알림 수신을 확인했습니다.

**안 된 것**
- docs `customer-reply.md` 의 초안은 최종 발송본과 다릅니다(발송본은 아티팩트에 보관). 문서 갱신은 다음 docs 정리 때 합니다.

**설계와 달라진 것**
- 내부 사정(문의를 계기로 고침·기존 음성 삭제)과 세부 사업자 나열은 빼고 처리방침 제6·7조 링크로 대신했습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1376",
  "uuid": "f619e20d-523a-465d-9b0d-33eb4256b81f",
  "title": "차다인 님 문의 답변 발송",
  "projectMilestone": {
    "id": "2356eab2-c75a-47ad-b0e8-63534172d939",
    "name": "2 · 음성 남기지 않기"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1376/차다인-님-문의-답변-발송",
  "gitBranchName": "feature/app-1376-차다인-님-문의-답변-발송",
  "createdAt": "2026-10-22T12:04:01.567Z",
  "updatedAt": "2026-10-23T09:44:33.496Z",
  "archivedAt": null,
  "completedAt": "2026-10-23T09:44:33.476Z",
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
      "startedAt": "2026-10-22T12:04:01.567Z",
      "endedAt": "2026-10-23T09:44:33.488Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-23T09:44:33.488Z",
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
    "blocks": [],
    "blockedBy": [
      {
        "id": "APP-1372",
        "title": "외부 AI 무보관 강제 — OpenRouter ZDR · 웹 검색 Exa 차단 · 실험 코드 운영 DB 경로 제거"
      },
      {
        "id": "APP-1373",
        "title": "외부 사업자 계정 설정 확인 — OpenRouter · PostHog · GA4"
      },
      {
        "id": "APP-1374",
        "title": "회의 음성 삭제 — 화자 분리 종결 뒤 녹음 전용 삭제 · 기존 음성 일괄 삭제"
      },
      {
        "id": "APP-1375",
        "title": "heymoa-audio 음성 30일 수명주기와 버킷 정책 강화"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-1385",
        "title": "처리방침 · 약관 · 도움말 다시 쓰기와 「이용 통계 보내기」 제거"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1376",
  "uuid": "f619e20d-523a-465d-9b0d-33eb4256b81f",
  "title": "차다인 님 문의 답변 발송",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-69] 데이터 보관 최소화와 계정·워크스페이스 삭제",
  "projectId": "d41297f4-3033-4d2e-a03f-a2232aa2fa54",
  "parentId": null,
  "createdAt": "2026-10-22T12:04:01.567Z",
  "updatedAt": "2026-10-23T09:44:33.496Z",
  "url": "https://linear.app/minswon/issue/APP-1376/차다인-님-문의-답변-발송"
}
```
