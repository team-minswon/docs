# APP-1283 — 사용자 언어 설정과 데스크톱 인증 완료 화면 현지화

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1283/사용자-언어-설정과-데스크톱-인증-완료-화면-현지화)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

`users` 테이블과 `GET /v1/users/me`·`GET /v1/auth/session`에 언어가 없고, 사용자 설정을 바꾸는 API도 없습니다. 데스크톱 브라우저 인증 완료 화면(`DesktopAuthCompletionPage.kt`)은 서버가 한국어로 그립니다. 이 이슈가 끝나면 계정에 언어를 저장해 다른 기기에서도 이어지고, 영어를 고른 데스크톱 사용자는 인증 완료 화면을 영어로 봅니다.

## 하는 것

- [ ] `users.language`(NULL 허용, `ko`·`en`) 컬럼을 더합니다
- [ ] `GET /v1/auth/session`의 `user`와 `GET /v1/users/me`에 `language`를 냅니다
- [ ] `PATCH /v1/users/me`로 `language`를 바꿉니다
- [ ] `POST /v1/auth/desktop/start`에 선택 필드 `language`를 받고 `desktop_auth_flows`에 저장합니다
- [ ] 인증 완료 화면을 저장된 언어로 그립니다(성공·실패, `<html lang>` 포함). 없으면 ko입니다
- [ ] OpenAPI 정본을 갱신합니다

## 안 하는 것

* API 오류 문구 영어판: I06
* 이메일·Slack 영어판: 이번 프로젝트 범위 밖
* `authorizeUrl`에 파라미터 추가: 구버전 앱이 거절합니다(`contract.md`)

## 완료 기준

- [ ] 로컬 마이그레이션이 적용되고 기존 사용자의 `language`는 NULL입니다
- [ ] `PATCH /v1/users/me {"language":"en"}` 뒤 `GET /v1/auth/session`이 `language: "en"`을 냅니다. 잘못된 값은 400입니다(계약 테스트)
- [ ] `language` 없이 시작한 데스크톱 로그인은 지금과 같은 한국어 완료 화면을, `language: "en"`으로 시작한 로그인은 영어 완료 화면을 냅니다(테스트)
- [ ] 구버전 요청 본문(`state`, `codeChallenge`만)이 계속 성공합니다
- [ ] 서버 테스트 전체가 통과합니다

---

* 선행: 없음
* 후속: <issue id="9840eae5-b7c7-46aa-8985-b6672fc1db4c" label="APP-1285" href="https://linear.app/minswon/issue/APP-1285/제품-면-언어-결정과-계정-언어-연동" />, <issue id="93a3bc50-02e5-426e-b951-7a5235d9b710" label="APP-1287" href="https://linear.app/minswon/issue/APP-1287/데스크톱-앱-언어-선택과-앱-문구-영어판" />
* 우선순위: 3 Medium — 초안·PRD에 이슈별 긴급도 근거가 없어 기본값으로 둡니다
* PRD: docs `projects/PRO-66-웹-국제화/prd.md`
* 프로젝트 문서: docs `projects/PRO-66-웹-국제화/docs/contract.md`, `projects/PRO-66-웹-국제화/docs/architecture.md`(5·6절)

Source: PRO-66-I05 · docs `projects/PRO-66-웹-국제화/docs/issues/PRO-66-I05-server-language-setting.md` @ `16c09a6d`
```

### Linear 댓글 원문

#### 댓글 2386b7d0-02d8-4be6-a593-70a8ad708ab6

```json
{
  "id": "2386b7d0-02d8-4be6-a593-70a8ad708ab6",
  "attachments": [],
  "createdAt": "2026-10-21T13:26:02.046Z",
  "updatedAt": "2026-10-21T13:26:22.905Z",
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
- `users.language`, `PATCH /v1/users/me`, 내 정보·세션 `language`, 데스크톱 로그인 시작의 선택 필드 `language`와 언어별 인증 완료 화면

**안 된 것**
- web 쪽 연동(APP-1285)은 마일스톤 3 보류입니다

**설계와 달라진 것**
- 없습니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1283",
  "uuid": "90fb8591-c090-47f5-a9db-58ff7199d524",
  "title": "사용자 언어 설정과 데스크톱 인증 완료 화면 현지화",
  "projectMilestone": {
    "id": "677b37bd-2c33-4e6c-91a3-5fad333a196f",
    "name": "3 · 대시보드·데스크톱·서버"
  },
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1283/사용자-언어-설정과-데스크톱-인증-완료-화면-현지화",
  "gitBranchName": "feature/app-1283-사용자-언어-설정과-데스크톱-인증",
  "createdAt": "2026-10-21T11:24:16.319Z",
  "updatedAt": "2026-11-09T05:15:29.548Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T13:26:03.696Z",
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
      "startedAt": "2026-10-21T11:24:16.319Z",
      "endedAt": "2026-10-21T13:26:03.731Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T13:26:03.731Z",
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
        "id": "APP-1287",
        "title": "데스크톱 앱 언어 선택과 앱 문구 영어판"
      },
      {
        "id": "APP-1285",
        "title": "제품 면 언어 결정과 계정 언어 연동"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1518",
        "title": "영어 신규 가입의 기본 워크스페이스 이름과 공유 메일 제목이 한국어로 남습니다"
      },
      {
        "id": "APP-1299",
        "title": "AI 요청 언어 전달과 채팅·회의 언어 고정"
      },
      {
        "id": "APP-1298",
        "title": "요청 언어에 맞춘 프롬프트 선택 — 채팅 · 회의 분석 · 실시간 · 프로젝트 분석"
      }
    ],
    "duplicateOf": null
  }
}
```
