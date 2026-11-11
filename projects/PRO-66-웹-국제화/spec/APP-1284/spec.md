# APP-1284 — 요청 언어에 맞춘 API 오류 문구

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1284/요청-언어에-맞춘-api-오류-문구)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

오류 봉투의 `error.message`는 `AppErrorType`(약 86개)에 박힌 한국어이고, 검증 오류 `details[].message`는 `ValidationMessages.properties`와 DTO 인라인 문구, `GlobalExceptionHandler`의 형식 오류 문구에서 옵니다. 서버에는 `MessageSource`·`LocaleResolver`·`Accept-Language` 처리가 없습니다. web은 서버 문구를 먼저 보여 주므로, 이 이슈 없이는 영어 화면에 한국어 오류가 남습니다.

## 하는 것

- [ ] `Accept-Language`에서 `ko`·`en`을 고르고 없으면 ko로 하는 언어 해석을 둡니다(계정 조회 없음)
- [ ] 모든 `AppErrorType`에 영어 문구를 더합니다. 빠지면 컴파일되지 않게 합니다
- [ ] 검증 문구 영어판을 두고, DTO 인라인 문구와 형식 오류 문구도 언어를 따르게 합니다
- [ ] 보안 계층의 401·403 응답(`RestAuthenticationEntryPoint`, `RestAccessDeniedHandler`)도 같은 규칙을 따릅니다
- [ ] `contracts/server-web.md` 오류 봉투 설명을 갱신합니다

## 안 하는 것

* 성공 응답에 실린 한국어 문구(토큰 갱신 등). 화면에 보이지 않습니다
* MCP 도구 문구, 이메일, Slack
* 오류 코드 세분화. 지금 코드를 그대로 둡니다

## 완료 기준

- [ ] `Accept-Language: en` 요청의 404·400·검증 오류·401이 영어 `message`를, 헤더 없음·`ja`는 지금과 같은 한국어를 냅니다(테스트)
- [ ] 모든 `AppErrorType`의 영어 문구가 비어 있지 않고, 검증 문구의 ko·en 키가 같습니다(테스트)
- [ ] 서버 테스트 전체가 통과합니다

---

* 선행: 없음
* 후속: <issue id="3628f9ce-832e-46b7-8105-c32e08151ffc" label="APP-1286" href="https://linear.app/minswon/issue/APP-1286/대시보드-문구-영어판과-문구-정리" />(완료 확인: 영어 서버 오류)
* 우선순위: 3 Medium — 초안·PRD에 이슈별 긴급도 근거가 없어 기본값으로 둡니다
* PRD: docs `projects/PRO-66-웹-국제화/prd.md`
* 프로젝트 문서: docs `projects/PRO-66-웹-국제화/docs/architecture.md`(7절), `projects/PRO-66-웹-국제화/docs/contract.md`

Source: PRO-66-I06 · docs `projects/PRO-66-웹-국제화/docs/issues/PRO-66-I06-server-error-messages-en.md` @ `16c09a6d`
```

### Linear 댓글 원문

#### 댓글 8ea49fbe-eab9-4404-b33c-67b9ac80996c

```json
{
  "id": "8ea49fbe-eab9-4404-b33c-67b9ac80996c",
  "attachments": [],
  "createdAt": "2026-10-21T13:26:02.270Z",
  "updatedAt": "2026-10-21T13:26:24.880Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/494 (dev `6a99f027`, 2026-10-21)

**된 것**
- `AppErrorType` 87종 영어 문구와 검증 문구가 `Accept-Language`(ko·en, 기본 ko)를 따릅니다

**안 된 것**
- 영어 문구 원어민 검수는 하지 않았습니다
- 지금 web은 `Accept-Language`를 보내지 않아 화면은 그대로 한국어입니다(APP-1285)

**설계와 달라진 것**
- 없습니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1284",
  "uuid": "11e8bd66-4453-43fd-bcde-c0e67b7efecc",
  "title": "요청 언어에 맞춘 API 오류 문구",
  "projectMilestone": {
    "id": "677b37bd-2c33-4e6c-91a3-5fad333a196f",
    "name": "3 · 대시보드·데스크톱·서버"
  },
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1284/요청-언어에-맞춘-api-오류-문구",
  "gitBranchName": "feature/app-1284-요청-언어에-맞춘-api-오류-문구",
  "createdAt": "2026-10-21T11:24:24.125Z",
  "updatedAt": "2026-10-21T13:46:41.370Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T13:26:04.884Z",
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
    "heymoa-server",
    "Feature"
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
      "startedAt": "2026-10-21T11:24:24.125Z",
      "endedAt": "2026-10-21T13:26:04.922Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T13:26:04.922Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-66] 웹 국제화(한국어·영어)",
  "projectId": "94d17c06-84c4-46a3-bd66-4574ae54d52a",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [
      {
        "id": "APP-1286",
        "title": "대시보드 문구 영어판과 문구 정리"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1285",
        "title": "제품 면 언어 결정과 계정 언어 연동"
      }
    ],
    "duplicateOf": null
  }
}
```
