# APP-1378 — 탈퇴·삭제 즉시 접근 차단 — 토큰·세션 무효화 한 곳 · 실시간 연결 종료 · Google 재로그인 확인

갱신: 2026-11-14

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1378/탈퇴삭제-즉시-접근-차단-토큰세션-무효화-한-곳-실시간-연결-종료-google-재로그인-확인)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

접근 토큰은 30분 상태 없는 JWT이고 검증은 DB를 보지 않는다. 세션은 토큰 해시로만 찾아 사용자 단위 폐기 수단이 없다. 세션 발급 지점은 웹 로그인·데스크톱 교환·refresh 셋이다. SSE는 토큰 만료와 멤버십 재확인으로만 닫히고, WS는 핸드셰이크 한 번 뒤 토큰과 무관하게 산다. 탈퇴·워크스페이스 삭제는 되돌릴 수 없는데 refresh 쿠키는 30일 슬라이딩이라 쿠키 하나로 영구 삭제가 가능하다. 이 이슈가 끝나면 탈퇴 즉시 같은 토큰의 모든 요청과 실시간 연결이 끊기고, 서버는 최근 Google 재로그인을 증명받은 삭제 요청만 받는다.

## 하는 것

- [ ] 사용자 단위 무효화 시각(제안 `users.tokens_invalid_before`)과 JWT `iat`를 비교하는 검사를 `jwtAuthenticationConverter` 또는 바로 뒤 필터 한 곳에 둔다. 요청마다 DB가 부담이면 Valkey 캐시(사건으로 무효화). MCP OAuth 동의 화면의 쿠키 필터(`AgentOAuthCookieAuthenticationFilter`)도 같은 검사를 쓴다
- [ ] `revokeAllByUserId`로 그 사용자의 세션을 모두 폐기한다. 발급 지점 셋(`IssueSessionHandler`, `DesktopAuthHandler` 교환, `RefreshTokensService`)이 삭제된 사용자를 거절하고, 그 사용자의 미완료 데스크톱 인증 흐름을 소비 처리한다
- [ ] 사용자 세션 폐기 사건을 커밋 뒤 Valkey로 모든 인스턴스에 뿌린다. SSE는 기존 사용자 채널로, WS는 `session.principal.name` 색인을 더해 닫는다. 진행 중 녹음이 있으면 정상 종료(정산) 경로로 끝낸다
- [ ] 워크스페이스 삭제 때 그 워크스페이스 연결도 닫는다(멤버십 재확인으로 충분한지 spec에서 확인)
- [ ] Google `prompt=login` + `max_age`로 재로그인을 시작하고 ID 토큰 `auth_time`을 서버가 검사해 짧은 수명의 증명을 발급한다. 증명은 요청한 사용자·작업 종류에 묶고 한 번만 쓴다(방식·유효 시간은 spec)
- [ ] 계약 미러를 갱신한다

## 안 하는 것

* 탈퇴·워크스페이스 삭제 API: <issue id="5ec3f116-a073-49c1-9946-273d225cafe5" label="APP-1380" href="https://linear.app/minswon/issue/APP-1380/워크스페이스-삭제-삭제-상태-기계-비동기-삭제-삭제-api-초대-수락-락" />·<issue id="c903f7d0-e0c4-4b7d-b8a2-70ae37acdb92" label="APP-1381" href="https://linear.app/minswon/issue/APP-1381/계정-탈퇴-api-워크스페이스별-나가기-관리자-넘기기-삭제" />
* 화면: <issue id="d3743538-0043-4bc0-a2a0-ca40ebbc8d2a" label="APP-1383" href="https://linear.app/minswon/issue/APP-1383/계정-탈퇴-워크스페이스-삭제-화면과-삭제-뒤-착지" />

## 완료 기준

- [ ] 무효화 시각 뒤 같은 JWT로 REST가 401이고, 삭제된 사용자의 refresh·데스크톱 교환·웹 로그인이 거절된다(테스트)
- [ ] 폐기 사건 뒤 다른 인스턴스의 SSE·WS 연결이 닫힌다(통합 테스트)
- [ ] 오래된 `auth_time`·다른 사용자·재사용 증명이 거절된다(테스트)
- [ ] `./gradlew spotlessCheck build`가 통과한다

---

* 선행: 없음
* 후속: <issue id="5ec3f116-a073-49c1-9946-273d225cafe5" label="APP-1380" href="https://linear.app/minswon/issue/APP-1380/워크스페이스-삭제-삭제-상태-기계-비동기-삭제-삭제-api-초대-수락-락" />, <issue id="c903f7d0-e0c4-4b7d-b8a2-70ae37acdb92" label="APP-1381" href="https://linear.app/minswon/issue/APP-1381/계정-탈퇴-api-워크스페이스별-나가기-관리자-넘기기-삭제" />
* PRD: docs `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/prd.md`

Source: PRO-69-I07 · docs `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/docs/issues/PRO-69-I07-server-access-revocation.md` @ `1ce8ca65`
```

### Linear 댓글 원문

#### 댓글 3de44b52-3ab1-4fef-a474-7a75a584727b

```json
{
  "id": "3de44b52-3ab1-4fef-a474-7a75a584727b",
  "attachments": [],
  "createdAt": "2026-10-23T01:50:34.648Z",
  "updatedAt": "2026-10-23T01:50:34.555Z",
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
후속(2026-10-23 사용자 결정): 탈퇴·워크스페이스 삭제에서 Google 재로그인 증명을 요구하지 않게 했습니다. 병합은 됐고 아직 배포는 안 했습니다.

- server #524(19eecbf9a, 동의 버전 APP-1385 와 같은 PR, 커밋은 따로): REAUTH_REQUIRED, ?reauth= 인가 요청 해석기, 콜백의 재로그인 분기, Valkey 증명 저장소, reauth_proof 쿠키, IssueReauthProofService, auth.reauth.* 설정을 지웠습니다. 로그인 콜백 경로에서 쿠키 인증을 빼 둔 부분(탈퇴 뒤 새 가입)은 남겼습니다.
- 계약: 경로 수는 156 그대로이고, 두 엔드포인트 설명과 403 예시만 바뀌었습니다. docs 미러 #284(1fe1dc15)에서 PRO-69 contract·userflow·security·state·architecture·prd 도 고쳤습니다.
- 받아들인 위험: 탈취한 쿠키 하나로 탈퇴·삭제를 할 수 있습니다(입력 확인, 메일, 행위자 기록은 그대로).
```

#### 댓글 197e8569-b2d5-41e0-8402-675d03711e6a

```json
{
  "id": "197e8569-b2d5-41e0-8402-675d03711e6a",
  "attachments": [],
  "createdAt": "2026-10-23T01:07:53.595Z",
  "updatedAt": "2026-10-23T01:07:53.579Z",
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
완료(병합, **미배포**). heymoa-server#523 `54cbb24e7`.
- 검사 한 곳: 접근 토큰 디코더(쿠키 체인·MCP 인가 쿠키 필터·세션 조회·WS 핸드셰이크 공용)의 검증기가 「없거나 탈퇴한 사용자」를 거절. `iat` 비교 대신 `users.deleted_at` 정본 + Valkey 판정 캐시(채움 SET NX, 탈퇴 시 덮어쓰기). 세션 조회는 그 토큰이면 anonymous
- 발급 거절: `IssueSessionHandler`(웹 로그인·데스크톱 교환 공통). refresh 는 탈퇴 트랜잭션의 세션 일괄 폐기로 거절. 데스크톱 흐름 삭제
- 실시간: 채널 `heymoa:auth:revoked` → SSE 닫힘(reason=revoked), WS 1008. 워크스페이스 삭제는 멤버 행 삭제 + 노트 토픽 주기 재확인으로 충분(확인 결과)
- 재로그인: `/v1/auth/oauth2/authorize/google?reauth=ACCOUNT_DELETION|WORKSPACE_DELETION`. Google 은 prompt=login·max_age 를 받지 않아 select_account + auth_time claims. 5분·1회 HttpOnly 쿠키 `reauth_proof`, `reauth=ok|failed&reason=`. auth_time 은 Google 콘솔 설정을 켜야 실림 → 켠 뒤 `AUTH_REAUTH_REQUIRE_AUTH_TIME=true`
- 계약 변경: 없는 사용자 토큰 404→401, 오류 `REAUTH_REQUIRED`(403)
- 시험: `UserAccessRevocationIT`, `ReauthAuthorizationRequestResolverTest`, 성공 처리기 단위
```

#### 댓글 6ed5a9a1-18fb-4ce3-9090-d896d174f81a

```json
{
  "id": "6ed5a9a1-18fb-4ce3-9090-d896d174f81a",
  "attachments": [],
  "createdAt": "2026-10-22T23:40:33.462Z",
  "updatedAt": "2026-10-22T23:40:33.435Z",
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
착수. `feature/app-1377-account-workspace-deletion` 브랜치(PRO-69 3단계 server 묶음)에서 진행합니다. 무효화 시각 검사 한 곳, 발급 지점 3곳 거절, Valkey 폐기 사건으로 SSE·WS 종료, Google 재로그인 증명.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1378",
  "uuid": "38170768-cfc4-4557-9402-23ab348a6bc4",
  "title": "탈퇴·삭제 즉시 접근 차단 — 토큰·세션 무효화 한 곳 · 실시간 연결 종료 · Google 재로그인 확인",
  "projectMilestone": {
    "id": "ce7c107b-ce6a-4071-b8ac-edb9d3c52c16",
    "name": "3 · 삭제 기능"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1378/탈퇴삭제-즉시-접근-차단-토큰세션-무효화-한-곳-실시간-연결-종료-google-재로그인-확인",
  "gitBranchName": "feature/app-1378-탈퇴삭제-즉시-접근-차단-토큰세션",
  "createdAt": "2026-10-22T12:04:06.670Z",
  "updatedAt": "2026-10-23T01:50:34.555Z",
  "archivedAt": null,
  "completedAt": "2026-10-23T01:08:12.823Z",
  "startedAt": "2026-10-22T23:40:21.227Z",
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
  "attachments": [
    {
      "id": "1eb3cb9c-c236-42aa-8946-e4a7a1a82195",
      "title": "[APP-1378] PRO-69 탈퇴·워크스페이스 삭제에서 Google 재로그인 빼기 — 계약 미러와 문서",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/284"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-22T12:04:06.670Z",
      "endedAt": "2026-10-22T23:40:21.243Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-22T23:40:21.243Z",
      "endedAt": "2026-10-23T01:08:12.845Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-23T01:08:12.845Z",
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
        "id": "APP-1381",
        "title": "계정 탈퇴 API — 워크스페이스별 나가기 · 관리자 넘기기 · 삭제"
      },
      {
        "id": "APP-1380",
        "title": "워크스페이스 삭제 — 삭제 상태 기계 · 비동기 삭제 · 삭제 API · 초대 수락 락"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1385",
        "title": "처리방침 · 약관 · 도움말 다시 쓰기와 「이용 통계 보내기」 제거"
      },
      {
        "id": "APP-1383",
        "title": "계정 탈퇴 · 워크스페이스 삭제 화면과 삭제 뒤 착지"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1378",
  "uuid": "38170768-cfc4-4557-9402-23ab348a6bc4",
  "title": "탈퇴·삭제 즉시 접근 차단 — 토큰·세션 무효화 한 곳 · 실시간 연결 종료 · Google 재로그인 확인",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-69] 데이터 보관 최소화와 계정·워크스페이스 삭제",
  "projectId": "d41297f4-3033-4d2e-a03f-a2232aa2fa54",
  "parentId": null,
  "createdAt": "2026-10-22T12:04:06.670Z",
  "updatedAt": "2026-10-23T01:50:34.555Z",
  "url": "https://linear.app/minswon/issue/APP-1378/탈퇴삭제-즉시-접근-차단-토큰세션-무효화-한-곳-실시간-연결-종료-google-재로그인-확인"
}
```
