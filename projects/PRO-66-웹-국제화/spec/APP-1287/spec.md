# APP-1287 — 데스크톱 앱 언어 선택과 앱 문구 영어판

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1287/데스크톱-앱-언어-선택과-앱-문구-영어판)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

`apps/desktop`의 트레이 메뉴, 대화상자, 녹음 상태, 온보딩·회의 창 HTML이 한국어 고정이고(`lang="ko"`), 앱에는 언어 설정이 없습니다. 온보딩은 메인 웹 창보다 먼저 별도 세션에서 뜨므로 계정 언어를 알 수 없습니다. 이 이슈가 끝나면 앱이 OS·저장 언어로 시작하고, 로그인 뒤에는 웹(계정)이 정한 언어를 따릅니다.

## 하는 것

- [ ] `userData/preferences.json`에 언어를 저장하고, 없으면 OS 언어(ko 이면 ko, 그 밖은 en)로 정합니다
- [ ] 트레이, 대화상자, 녹음 상태, 온보딩·회의·캡처 화면 문구를 앱 언어 파일로 옮기고 영어판을 씁니다. 렌더러 HTML의 `lang`과 시간 형식도 언어를 따릅니다
- [ ] 메인 웹 창을 처음 열기 전에 `heymoa-lang` 쿠키가 없으면 앱 언어로 심습니다
- [ ] bridge에 `reportLanguage`를 더하고(`desktop-contracts` 포함), web이 함수가 있을 때만 화면 언어를 알립니다. main은 저장하고 트레이·열린 창을 갱신합니다
- [ ] 로그인 시작 요청에 `language`를 실어 보냅니다
- [ ] 렌더러 CSS에 전역 줄바꿈 규칙을 둡니다

## 안 하는 것

* 구버전 앱 지원 추가: 구버전은 한국어로 동작하면 됩니다
* 자동 업데이트 정책 변경

## 완료 기준

- [ ] 영어 OS에서 처음 실행하면 온보딩·트레이가 영어이고, 한국어 OS에서는 한국어입니다
- [ ] 영어 계정으로 로그인하면 한국어 OS에서도 트레이·회의 창·대화상자가 영어로 바뀌고, 앱 재시작·로그아웃 뒤에도 영어가 유지됩니다
- [ ] 영어 앱에서 로그인하면 브라우저 인증 완료 화면이 영어입니다
- [ ] 새 web이 `reportLanguage`가 없는 bridge(구버전 앱 흉내)에서 오류 없이 동작합니다(단위 테스트)
- [ ] `pnpm desktop:typecheck`, `pnpm desktop:test`, `pnpm verify`가 통과하고 `pnpm desktop:package`로 만든 앱을 위 시나리오로 확인합니다

---

* 선행: <issue id="90fb8591-c090-47f5-a9db-58ff7199d524" label="APP-1283" href="https://linear.app/minswon/issue/APP-1283/사용자-언어-설정과-데스크톱-인증-완료-화면-현지화" />, <issue id="9840eae5-b7c7-46aa-8985-b6672fc1db4c" label="APP-1285" href="https://linear.app/minswon/issue/APP-1285/제품-면-언어-결정과-계정-언어-연동" />
* 후속: 없음(영어판 검색 공개는 이슈가 아니라 운영 환경 변수 전환, `rollout.md`)
* 우선순위: 3 Medium — 초안·PRD에 이슈별 긴급도 근거가 없어 기본값으로 둡니다
* PRD: docs `projects/PRO-66-웹-국제화/prd.md`
* 프로젝트 문서: docs `projects/PRO-66-웹-국제화/docs/architecture.md`(6절), `projects/PRO-66-웹-국제화/docs/contract.md`, `projects/PRO-66-웹-국제화/docs/rollout.md`

Source: PRO-66-I09 · docs `projects/PRO-66-웹-국제화/docs/issues/PRO-66-I09-desktop-en.md` @ `16c09a6d`

## 최종 검증 · 2026-11-09

macOS/Windows 빌드 CI 42574745034 성공(소스 2a6e8373). 공개 0.1.3 릴리스 6개 자산과 SHA256SUMS 다운로드 검증, Homebrew cask 485cf4d 반영 및 온라인 audit·실제 설치 성공. 설치된 /Applications/HeyMoa.app 서명·Apple 공증 검사 통과, 실제 앱에서 한국어→English 온보딩과 네이티브 메뉴 전환 확인. 네이티브 테스트 147개 통과. Windows 실제 기기 검증은 미실행이며 Windows 빌드는 unsigned; 자동 업데이트 없음.
릴리스: [https://github.com/team-minswon/homebrew-tap/releases/tag/desktop-v0.1.3](<https://github.com/team-minswon/homebrew-tap/releases/tag/desktop-v0.1.3>)
```

### Linear 댓글 원문

#### 댓글 5f9b0456-26d6-4462-bbc3-a462e59c18d4

```json
{
  "id": "5f9b0456-26d6-4462-bbc3-a462e59c18d4",
  "attachments": [],
  "createdAt": "2026-11-09T05:10:53.830Z",
  "updatedAt": "2026-11-09T05:10:53.576Z",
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
① 착수합니다. 최신 dev f3e852c9, docs main 76e7824d 및 선행 APP-1283·1285 완료를 확인했습니다. 앱 고유 온보딩·트레이·회의 창과 언어 저장/웹 계정 동기화, 인증 언어 전달을 구현합니다. 녹음 중 가이드 열기 후속 메모도 확인했습니다. 로컬 squash 병합 후 웹 배포와 homebrew-tap 새 앱 릴리스까지 진행하며, Claude·Codex 양쪽 누락 리뷰를 받습니다.
```

#### 댓글 95cf759f-5ca9-4c15-8e82-01f39526d27f

```json
{
  "id": "95cf759f-5ca9-4c15-8e82-01f39526d27f",
  "attachments": [],
  "createdAt": "2026-10-21T12:02:53.057Z",
  "updatedAt": "2026-10-21T12:02:53.009Z",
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
APP-1279 후속 메모: 마케팅 면과 제품 면이 다른 루트 레이아웃이 되면서, 앱 안에서 사이트 페이지(사용 가이드 등)로 가는 이동이 전체 로드가 됐습니다. 녹음 중에는 `recording-provider.tsx`의 `beforeunload` 막음 때문에 이동이 취소되므로, 지금은 `lib/desktop/open-site-page.ts`의 `blockedByRecording()`이 이동하지 않고 안내 토스트를 띄웁니다(web `a0230f16`).

이 이슈에서 새 앱 버전을 낼 때, 같은 사이트의 마케팅 페이지를 별도 창(또는 외부 브라우저)으로 열도록 `apps/desktop/src/security.ts`·`policy.ts`의 창 정책을 정해 주세요. 그러면 녹음 중에도 가이드를 열 수 있습니다. 구버전 앱은 지금의 토스트 동작을 유지합니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1287",
  "uuid": "93a3bc50-02e5-426e-b951-7a5235d9b710",
  "title": "데스크톱 앱 언어 선택과 앱 문구 영어판",
  "projectMilestone": {
    "id": "677b37bd-2c33-4e6c-91a3-5fad333a196f",
    "name": "3 · 대시보드·데스크톱·서버"
  },
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1287/데스크톱-앱-언어-선택과-앱-문구-영어판",
  "gitBranchName": "feature/app-1287-데스크톱-앱-언어-선택과-앱-문구",
  "createdAt": "2026-10-21T11:25:06.663Z",
  "updatedAt": "2026-11-09T07:31:16.068Z",
  "archivedAt": null,
  "completedAt": "2026-11-09T07:31:16.043Z",
  "startedAt": "2026-11-09T05:10:06.720Z",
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
    "Feature"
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
      "startedAt": "2026-10-21T11:25:06.663Z",
      "endedAt": "2026-11-09T05:10:06.759Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-09T05:10:06.759Z",
      "endedAt": "2026-11-09T07:31:16.068Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-09T07:31:16.068Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "minswon",
  "assigneeId": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "project": "[PRO-66] 웹 국제화(한국어·영어)",
  "projectId": "94d17c06-84c4-46a3-bd66-4574ae54d52a",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "a0895d69-f625-433c-ac35-3d79516c0bb5",
  "relations": {
    "blocks": [],
    "blockedBy": [
      {
        "id": "APP-1283",
        "title": "사용자 언어 설정과 데스크톱 인증 완료 화면 현지화"
      },
      {
        "id": "APP-1285",
        "title": "제품 면 언어 결정과 계정 언어 연동"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-1279",
        "title": "웹 국제화 기반과 마케팅 루트 분리"
      },
      {
        "id": "APP-1519",
        "title": "영어 로그인 언어 전달과 회의록 공유 메일 미리보기 정합성 수정"
      },
      {
        "id": "APP-1518",
        "title": "영어 신규 가입의 기본 워크스페이스 이름과 공유 메일 제목이 한국어로 남습니다"
      },
      {
        "id": "APP-1511",
        "title": "영어 사용 가이드의 이미지와 영상이 한국어 화면으로 나옵니다"
      },
      {
        "id": "APP-1286",
        "title": "대시보드 문구 영어판과 문구 정리"
      }
    ],
    "duplicateOf": null
  }
}
```
