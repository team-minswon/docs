# APP-1423 — 인앱 Google 로그인 외부 브라우저 전환과 유입 이벤트

갱신: 2026-11-14

[PRD](../../linear-prd-2026-11-14.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1423/인앱-google-로그인-외부-브라우저-전환과-유입-이벤트)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

````markdown
## 배경

인스타그램·Threads 인앱에서 Google 로그인 시작 뒤 콜백에 도착하지 않는 사례가 있습니다. 인앱 로그인 세션 부재와 추가 인증, Google의 임베디드 브라우저 제한 등이 가능한 원인이며, 이탈 원인을 오류로 단정하지 않습니다.

## 하는 것

- [X] Instagram·Threads·카카오톡·LINE에서 비로그인 랜딩 진입 시 외부 브라우저 열기 자동 요청
- [X] iOS 앱 외부 브라우저 명령과 Android Chrome Intent 사용
- [X] 흐린 랜딩 위 하단 모달, 두 줄 설명·목적지·1.2초 스피너, 이후 재시도·메뉴 안내·복사 제공
- [X] 동일 언어 랜딩과 UTM·fbclid 보존, 같은 인앱 탭의 반복 자동 전환 방지
- [X] 외부 브라우저에서 약관 동의와 OAuth 시작, 초대·에이전트·메일 직접 진입에도 전환 안내 적용
- [X] 민감 링크는 원래 화면을 외부로 열어 메일 화면의 분석 비활성화 유지
- [X] 전환 시도·도착·안내·복사를 구분하고 자동 요청과 사용자 재시도를 별도 속성으로 기록

## 안 하는 것

* Edgelink 연동 및 OAuth 서버 변경
* 비밀번호·쿠키·인증 코드를 브라우저 사이에서 전달
* 실기기 확인 없는 자동 전환 성공 보장

## 완료 기준

- [X] 일반 브라우저·데스크톱 앱 로그인 회귀 검사
- [X] URL 보안 경계·파라미터 유지·이벤트·수동 안내 검사
- [X] 390·1024·1440px 로딩·안내 캡처와 두 줄 설명·하단 위치 검사
- [X] 실제 앱 전환과 Google 인증 왕복 미검증 범위 명시

## 흐름

```mermaid
flowchart LR
  A[인스타·Threads 링크 클릭] --> B[HeyMoa 랜딩]
  B --> C[외부 브라우저 열기 자동 요청]
  C -->|허용| D[Safari·Chrome에서 같은 랜딩]
  C -->|막힘| E[재시도·메뉴 안내·링크 복사]
  E --> D
  D --> F[직접 약관 동의·Google 인증]
  F --> G[같은 브라우저에서 완료]
```

기존 접속 환경별 집계표와 해석 한계는 댓글에 기록했습니다. 실기기 전환은 미검증입니다.

참고: [https://edgelink.me/blog/instagram-inapp-browser-google-login](<https://edgelink.me/blog/instagram-inapp-browser-google-login>)
````

### Linear 댓글 원문

#### 댓글 584d9acb-6340-472a-9e7d-d040355c3fd0

```json
{
  "id": "584d9acb-6340-472a-9e7d-d040355c3fd0",
  "attachments": [],
  "createdAt": "2026-10-24T09:13:53.189Z",
  "updatedAt": "2026-10-24T09:13:53.154Z",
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
운영 검증 완료: heymoa.app HTTP 200, 인스타 iOS User-Agent를 사용한 격리 브라우저에서 외부 브라우저 명령 1회 요청·UTM 보존·새로고침 반복 방지·모바일 가로 넘침 없음, 일반 Safari User-Agent에서 자동 전환 없음·도착 표식 정리·약관 동의 필수 처리를 확인했습니다. 실제 Instagram 앱에서 Safari가 실행되는 것까지 검증한 것은 아닙니다.

배포: https://vercel.com/minswon/heymoa-web/9aYbnVnkX84pRrixPJnjRMadhuEL

운영 캡처: /Users/kms/.codex/visualizations/2026/10/19/01a151db-4d0e-7c42-9ced-9f50b78ad272/APP-1423/production-browser-handoff.png 및 production-browser-consent.png
```

#### 댓글 f0eefdc9-5647-4767-b33d-a690aa37edc0

```json
{
  "id": "f0eefdc9-5647-4767-b33d-a690aa37edc0",
  "attachments": [],
  "createdAt": "2026-10-24T09:10:00.262Z",
  "updatedAt": "2026-10-24T09:10:00.116Z",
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
머지: https://github.com/team-minswon/heymoa-web/commit/68ccab428a8b3b6f2940ccbc2d8acc1c7419be54

된 것: 로컬 dev squash 및 origin/main 반영을 마쳤습니다. 최종 단위 3,175건, lint(기존 경고 1개), typecheck, build, auth/전환 E2E 11건, OAuth E2E 24건이 통과했습니다. 기본 전체 E2E의 병렬 스켈레톤 흔들림 2건은 절차대로 파일 단독 17건 통과를 확인했습니다.

Vercel 운영 배포 dpl_9aYbnVnkX84pRrixPJnjRMadhuEL가 READY이고 heymoa.app 별칭까지 연결됐습니다. 운영 화면에서 전환 요청·동의·반복 방지를 확인 중입니다.

안 된 것: 실제 Instagram/Threads 앱의 외부 브라우저 실행과 Google 인증 최종 왕복은 연결 실기기가 없어 미검증입니다. 비공개 앱 명령·Android 사용자 제스처 정책에 따라 자동 요청이 막힐 수 있어 재시도·메뉴·복사를 제공합니다.
```

#### 댓글 fb73614d-74c4-4bc2-886a-128fc08981e1

```json
{
  "id": "fb73614d-74c4-4bc2-886a-128fc08981e1",
  "attachments": [],
  "createdAt": "2026-10-24T09:03:13.426Z",
  "updatedAt": "2026-10-24T09:03:13.411Z",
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
검증 중 병렬 E2E에서 설정 guests 스켈레톤 높이가 12px 차이로 흔들렸습니다(e2e/skeleton-geometry.spec.ts:159, :184, 1440·1024px). 저장소 절차대로 해당 파일을 --workers=1로 재검증해 17건 모두 통과했습니다. 기본 E2E 나머지 261건은 통과했고 채팅 선택자 수정 건도 통과했습니다. 추가 auth/브라우저 전환 11건과 OAuth·proxy 24건도 통과했습니다.

최종 검토에서 성공한 전환 뒤 숨겨진 WebView가 안내 노출로 집계될 수 있는 점을 보완했습니다. 안내 이벤트는 문서가 visible일 때만 남기고, 복귀하면 한 번 기록합니다. 해당 회귀 테스트를 추가했고 운영 배포 직전 최종 검사를 마무리 중입니다.
```

#### 댓글 ba4e332c-11e0-4cb6-ab42-8a3049395dc4

```json
{
  "id": "ba4e332c-11e0-4cb6-ab42-8a3049395dc4",
  "attachments": [],
  "createdAt": "2026-10-24T08:33:45.616Z",
  "updatedAt": "2026-10-24T08:33:45.602Z",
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
병렬 검토 결과, 초대·에이전트 연결·메일 재수신의 직접 OAuth 진입 3곳도 전환 안내를 거치도록 보완했습니다. 민감 링크를 분석이 켜진 /auth/login의 returnTo에 중첩하지 않고 원래 경로를 외부로 열어 /unsubscribe의 analytics=false를 유지합니다.

전환 이벤트는 browser_handoff_attempted(interaction=automatic/click, trigger=entry/login, method=app_scheme/android_intent/app_parameter/manual), browser_handoff_arrived, browser_handoff_guide_shown, browser_handoff_link_copied로 분리했습니다. URL·토큰·이메일을 신규 이벤트 속성에 넣지 않습니다. 전환 자체는 login_started가 아니며 익명 식별자는 브라우저마다 달라 사람 단위 연결을 보장하지 않습니다.

단위 테스트 261파일/3,174건, lint(기존 가상목록 경고 1개), typecheck, production build, 신규 브라우저 전환 E2E 5건은 통과했습니다. 기존 E2E 전체를 추가 확인 중입니다. 실제 Instagram/Threads 앱 실행과 Google OAuth 왕복은 연결 실기기가 없어 미검증이며, 운영 배포는 아직 하지 않았습니다.
```

#### 댓글 5546a9f6-9f93-4706-b19d-cabfe1a41cbe

```json
{
  "id": "5546a9f6-9f93-4706-b19d-cabfe1a41cbe",
  "attachments": [],
  "createdAt": "2026-10-24T08:22:54.503Z",
  "updatedAt": "2026-10-24T08:22:54.479Z",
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
## 변경 전 관측

관측 기간: 2026-10-12~2026-10-24, 한국 시간 기준으로 조회했습니다. PostHog의 person_id별 login_started와 login_completed·가입 이벤트를 대조하고 User-Agent로 실제 접속 환경을 재분류한 집계입니다. 순서·시간 제한을 둔 정식 퍼널 수치와는 다를 수 있습니다.

| 실제 접속 환경 | 로그인 시도자 | 로그인·가입 완료 |
| --- | ---: | ---: |
| 일반 iPhone Safari | 2명 | 2명 |
| Instagram 앱 내부 | 14명 | 4명 |
| Threads 앱 내부 | 2명 | 1명 |
| **합계** | **18명** | **7명** |

완료 미확인 11명은 확인한 이벤트에서 /auth/callback 페이지뷰도 없었습니다. Google 차단, 인증 입력의 번거로움, 사용자 중단, 브라우저 전환에 따른 익명 식별 분리 등을 이 집계만으로 구분할 수 없으므로 로그인 오류 11건으로 해석하지 않습니다. 일반 Safari 표본도 2명뿐입니다.

사용자 추가 결정: 로그인 버튼 시점뿐 아니라 Instagram·Threads에서 랜딩을 처음 열었을 때 외부 브라우저 전환을 즉시 시도합니다. 전환이 막히면 재시도·메뉴 안내·복사를 제공하고 반복 이동을 막습니다. 자동 시도는 성공으로 기록하지 않으며 도착 이벤트를 별도로 기록합니다.
```

#### 댓글 6fe5d206-b943-4091-921a-009c5dbaf535

```json
{
  "id": "6fe5d206-b943-4091-921a-009c5dbaf535",
  "attachments": [],
  "createdAt": "2026-10-24T08:14:14.837Z",
  "updatedAt": "2026-10-24T08:14:14.805Z",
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
사용자 요청으로 구현을 중단했습니다. 인앱에 Google 로그인 세션이 없어 인증 단계가 번거로워 이탈했을 가능성도 있으며, 현재 관측으로는 Google 차단과 사용자 중단을 구분할 수 없습니다. 코드 수정·커밋·배포와 시뮬레이터 부팅은 하지 않았습니다. Claude 읽기 검토와 문서 확인만 수행했고, 빈 작업 워크트리는 정리합니다.
```

#### 댓글 d78c3477-c2ee-4e1c-aca8-199d41a8367e

```json
{
  "id": "d78c3477-c2ee-4e1c-aca8-199d41a8367e",
  "attachments": [],
  "createdAt": "2026-10-24T08:12:40.336Z",
  "updatedAt": "2026-10-24T08:12:40.325Z",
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
로그인 공통 진입점과 약관 동의 처리를 확인했습니다. Claude CLI의 읽기 검토와 Edgelink·Chrome 문서를 대조해, 로그인 클릭 시 외부 브라우저를 요청하고 직접 동의·OAuth는 도착 브라우저에서 시작하도록 구현합니다. 전환 시도와 실제 로그인 시작 이벤트를 분리하며, Xcode/연결 iPhone에서 변경 전후 시험 가능한 환경을 확인합니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1423",
  "uuid": "26197156-2bea-4bf7-8859-c1f0609a4952",
  "title": "인앱 Google 로그인 외부 브라우저 전환과 유입 이벤트",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1423/인앱-google-로그인-외부-브라우저-전환과-유입-이벤트",
  "gitBranchName": "feature/app-1423-인앱-google-로그인-외부-브라우저",
  "createdAt": "2026-10-24T08:11:03.908Z",
  "updatedAt": "2026-11-03T14:10:55.747Z",
  "archivedAt": null,
  "completedAt": "2026-10-24T09:05:42.052Z",
  "startedAt": "2026-10-24T08:11:03.908Z",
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
    "Improvement"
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
      "startedAt": "2026-10-24T08:11:03.908Z",
      "endedAt": "2026-10-24T08:14:16.213Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-24T08:14:16.213Z",
      "endedAt": "2026-10-24T08:17:07.502Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-24T08:17:07.502Z",
      "endedAt": "2026-10-24T09:05:42.078Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-24T09:05:42.078Z",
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
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1423",
  "uuid": "26197156-2bea-4bf7-8859-c1f0609a4952",
  "title": "인앱 Google 로그인 외부 브라우저 전환과 유입 이벤트",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-65] 유입 분석과 광고 전환",
  "projectId": "0b725aa0-2f1a-43c4-ab0a-0745789a9b9e",
  "parentId": null,
  "createdAt": "2026-10-24T08:11:03.908Z",
  "updatedAt": "2026-11-03T14:10:55.747Z",
  "url": "https://linear.app/minswon/issue/APP-1423/인앱-google-로그인-외부-브라우저-전환과-유입-이벤트"
}
```
