# APP-1520 — 만료된 인증 쿠키가 SSR 요청에 남아 인증 갱신 오류가 발생합니다

갱신: 2026-11-11

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1520/만료된-인증-쿠키가-ssr-요청에-남아-인증-갱신-오류가-발생합니다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

운영 워크스페이스 진입에서 AuthRefreshError(expired: true)가 기록됩니다. 서버가 토큰 만료를 확정해도 proxy가 응답 쿠키만 지워, 같은 요청의 서버 렌더링이 죽은 인증 쿠키로 조회를 계속합니다.

## 하는 것

- [ ] 만료가 확정된 경우 현재 SSR 요청과 브라우저 응답 양쪽에서 인증 쿠키를 제거합니다.
- [ ] 언어 등 비인증 쿠키와 일시적인 갱신 실패의 기존 세션을 보존합니다.
- [ ] 첫 응답에서 재로그인 화면이 보이는 회귀 검증을 추가하고 운영 배포합니다.

## 안 하는 것

* 세션 수명·토큰 회전 정책 변경과 모든 SSR fetch 경로 재설계는 포함하지 않습니다.

## 완료 기준

- [ ] 폐기 토큰으로 워크스페이스에 직접 진입하면 불필요한 서버 갱신 없이 로그인 카드가 나옵니다.
- [ ] 네트워크·5xx·회전 경쟁 응답에서는 인증 쿠키를 지우지 않습니다.
- [ ] 언어 쿠키가 유지되어 로그인 화면도 선택한 언어로 표시됩니다.

우선순위는 재로그인 착지 오류의 범위와 운영 로그 1건을 근거로 Medium입니다.
```

### Linear 댓글 원문

#### 댓글 f55231af-7536-4514-acb1-cfc845c1e747

```json
{
  "id": "f55231af-7536-4514-acb1-cfc845c1e747",
  "attachments": [],
  "createdAt": "2026-11-09T06:38:36.765Z",
  "updatedAt": "2026-11-09T06:38:36.745Z",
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
구현·로컬 squash·dev/main push·Vercel 운영 배포를 완료했습니다.

- 운영 커밋: https://github.com/team-minswon/heymoa-web/commit/e6702d39d3691a32333b2ac4871992e7ad4a2913
- 원인: proxy가 응답 인증 쿠키만 지워 같은 SSR 요청이 죽은 쿠키를 계속 소비했습니다. Next가 삭제 Set-Cookie를 빈 값으로 SSR에 병합하므로 세 인증 진입 화면도 키 존재 대신 실제 값으로 판정하도록 맞췄습니다.
- 적용 범위: 워크스페이스·알림 설정·문의 메일 진입. 언어 등 비인증 쿠키와 일시 실패·회전 경쟁·prefetch 동작은 보존합니다.
- 검증: proxy 단위 51, 실제 가짜 API HTTP 15, 전체 웹 단위 3,523, 전체 E2E 304 통과/1 제외, lint/typecheck/build 통과. Claude·Codex 적대적 리뷰 반영.
- 운영에서 격리된 무효 쿠키 요청으로 첫 응답의 영문 로그인 카드·언어 보존과 AuthRefreshError 부재를 확인했습니다. 배포 후 Vercel error/fatal 조회(15:24~15:37 KST)도 0건입니다. 실제 사용자 인증 쿠키는 변경하지 않았습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1520",
  "uuid": "568c8497-e455-4417-ab5d-9f21bce1de1c",
  "title": "만료된 인증 쿠키가 SSR 요청에 남아 인증 갱신 오류가 발생합니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1520/만료된-인증-쿠키가-ssr-요청에-남아-인증-갱신-오류가-발생합니다",
  "gitBranchName": "feature/app-1520-만료된-인증-쿠키가-ssr-요청에-남아",
  "createdAt": "2026-11-09T06:08:18.225Z",
  "updatedAt": "2026-11-09T06:38:38.389Z",
  "archivedAt": null,
  "completedAt": "2026-11-09T06:38:38.369Z",
  "startedAt": "2026-11-09T06:08:18.292Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-web",
    "Bug"
  ],
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-09T06:08:18.225Z",
      "endedAt": "2026-11-09T06:38:38.384Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-09T06:38:38.384Z",
      "endedAt": null
    }
  ],
  "createdBy": "minswon",
  "createdById": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "assignee": "minswon",
  "assigneeId": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "a0895d69-f625-433c-ac35-3d79516c0bb5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
