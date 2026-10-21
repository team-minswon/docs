# APP-1245 — 사용 가이드 화면이 위쪽을 크게 차지하고 글이 어려워 읽기 불편합니다

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1245/사용-가이드-화면이-위쪽을-크게-차지하고-글이-어려워-읽기-불편합니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 현상

사용 가이드(`/help`)가 (1) 머리말 박스가 화면 위쪽을 크게 차지하고, (2) 사이드바가 눌러 펼쳐지는 방식이라 큰 덩어리가 나타나며, (3) 본문 칸이 좁고, (4) 문장이 길고 딱딱해 이해하기 어렵고, (5) 허브에서 ⌘K 가 동작하지 않으며, (6) 형광펜이 살구색이라 형광펜처럼 보이지 않습니다.

## 하는 것 (한 이슈에서 처리)

* 문서형 셸: 고정 상단바(로고·가운데 큰 검색 ⌘K·앱 다운로드·대시보드)와 기능별/상황별 탭, 전체 높이 고정 사이드바(항상 펼쳐진 평평한 목록), 오른쪽 「이 페이지에서」 목차, 화면 폭을 넓게 쓰는 본문 칸
* 머리말을 작은 경로 → 제목 → 요약 한두 줄로 줄임(색 박스 제거)
* ⌘K / Ctrl+K 가 `/help` 모든 페이지(허브 포함)에서 검색 팔레트를 염
* 형광펜을 연한 노랑으로
* 본문 문장을 담백한 해요체로 다시 씀(사실·라벨·URL·앵커는 유지)

## 안 하는 것

* 모바일 대응, 새 라이브러리, 본문 구조(slug·그룹) 변경

## 완료 기준

* 머리말 높이 절반 이하, 1440·1920 에서 본문이 폭을 넓게 사용, 가로 스크롤·CLS 0
* 허브·기능 페이지에서 ⌘K 동작(e2e), Lighthouse 접근성·SEO 100, test·lint·typecheck·build·e2e 통과

## 추가: 공유 미리보기(OG)·메타 문구

* 링크 공유 카드의 제목·설명이 서비스 특징을 말하지 않고 길게 잘림 → 제목에 「AI 실시간 회의록 서비스」, 설명에 「(HeyMoa) 회의 전·중·후의 맥락을 연결하여 팀의 의사결정을 돕는 AI Agent 서비스」를 넣음. OG 이미지의 한 줄 「회의에서 받아 적던 손, 이제 쉬어도 됩니다」는 유지.

## 추가: 테마색을 로고 주황 계열로 통일

* 랜딩·`/download`·`/help`·OG 이미지의 보라·연보라(`--tv-brand #5a3df0`, `--tv-lav #ece8ff` 등)가 사실상 테마색으로 보이는데 로고(코랄 주황 `#fd7765`)와 맞지 않음 → 로고에서 뽑은 주황·연주황 계열(+기존 노랑 포인트)로 팔레트를 바꾸고, 인디고 기운이 도는 잉크·회색도 앱의 따뜻한 중립색(stone)으로 맞춤. 글자·버튼 대비 AA 유지.
```

### Linear 댓글 원문

#### 댓글 62353947-9800-496d-9f33-a39dd188ba70

```json
{
  "id": "62353947-9800-496d-9f33-a39dd188ba70",
  "attachments": [],
  "createdAt": "2026-10-18T16:34:37.913Z",
  "updatedAt": "2026-10-18T16:34:37.877Z",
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
dev·main `33344259` 까지 모두 반영했고 Done 으로 옮깁니다. **운영 배포는 일부 보류 중입니다.** Vercel 이 `c25ca2c3`(가이드 OG 줄바꿈·다운로드/약관 구조화 데이터·noindex)과 `33344259`(기록 시작하기 영상 재녹화)를 「Deployment rate limited — retry in 24 hours」로 거절했습니다(2026-10-18 16:29Z). 운영은 `b8b27cce`(레이아웃 개편·모션·⌘K 깜빡임·이미지 확대·사이드바·중지 버벅임 수정 포함)에 머물러 있습니다. 제한이 풀린 뒤 main 에 다시 push 하거나 Vercel 에서 재배포하면 반영됩니다(코드 변경 필요 없음). Vercel 설정은 건드리지 않았습니다.
```

#### 댓글 7fbddeb9-5308-44ff-9ef6-46b175e467d7

```json
{
  "id": "7fbddeb9-5308-44ff-9ef6-46b175e467d7",
  "attachments": [],
  "createdAt": "2026-10-18T16:29:13.053Z",
  "updatedAt": "2026-10-18T16:29:13.031Z",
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
SEO·OG 보완 4건 완료 (dev·main c25ca2c3).
- 가이드 OG: 어절 단위 줄 나눔(낱말 중간 끊김·한 글자 줄 제거), 제목 크기 단계 축소, 설명 2줄 말줄임
- 그룹 설명 7개 모두 50자 이상으로 보강 (fix 63자, situations 71자)
- /download·/terms·/privacy JSON-LD(WebPage+BreadcrumbList, download 는 SoftwareApplication), /download 전용 OG
- /auth/callback·/settings/integrations noindex, nofollow
게이트(test·lint·typecheck·build) 통과.
```

#### 댓글 dff8e233-fe94-4daa-8da6-fa51430fd45f

```json
{
  "id": "dff8e233-fe94-4daa-8da6-fa51430fd45f",
  "attachments": [],
  "createdAt": "2026-10-18T16:15:51.041Z",
  "updatedAt": "2026-10-18T16:15:51.019Z",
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
⑤ 추가 완료 (dev·main b8b27cce, push 완료): 영상·이미지 확대(공용 HelpZoomDialog)·⌘K 깜빡임(Base UI 스크롤 잠금이 스크롤바 있는 데스크톱에서 상단바를 -365px 끌어올림 → modal=trap-focus + scrollbar-gutter)·사이드바 굵기/줄바꿈/즉시 활성·상황별 navTitle+묶음·뒤로가기 ?q 지연·데스크톱 배지·전환 시간(200/300ms, 페이지 이동 450ms)·분석 이벤트 11종. Lighthouse(desktop) 접근성·SEO 100.
```

#### 댓글 6ad7716a-b5d8-4793-994d-8bb27c02e2fd

```json
{
  "id": "6ad7716a-b5d8-4793-994d-8bb27c02e2fd",
  "attachments": [],
  "createdAt": "2026-10-18T15:38:58.472Z",
  "updatedAt": "2026-10-18T15:38:58.425Z",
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
문장 다시 쓰기 완료 (상태는 In Progress 유지, 레이아웃 작업과 함께 Done 처리 예정)

머지: dev·main 370dcc41 `[APP-1245] 사용 가이드 본문을 담백한 해요체 마크다운으로 다시 씀`

**된 것**
- 본문 31페이지(기능 19·상황 12)를 `content/help/<그룹>/<slug>.md` 로 옮기며 해요체·짧은 문장·번호 단계·증상/원인/해결 방법·자주 묻는 질문으로 다시 씀
- 낫표를 없애 화면 이름은 굵은 대괄호, 화면 문구는 큰따옴표로 통일 (가이드 범위 낫표 1026 → 0, 남은 2건은 규칙을 설명하는 문장)
- 마크다운 렌더러(`components/help/md`)와 로더(`lib/help/content.ts`): 단계 카드·알림 4종·표·탭·접이식 질문·형광펜·키캡·배지·링크 카드. URL·섹션 id·옛 앵커·JSON-LD 구조 불변
- 표현 샘플 `/help-samples`(noindex, sitemap 제외)와 작성 안내 `content/help/README.md`
- 검증: test:run 2720 통과, lint 0 error, typecheck, build, e2e(help-search·deep-links·noindex) 25 통과

**안 된 것**
- 「페이지 복사」(원본 마크다운 복사) 버튼은 만들지 않음 (선택 항목)
- codex 윤문 제안 52건 중 48건 채택, 4건 기각. 기각 사유는 화면 라벨과 어긋나거나 뜻이 바뀌는 것

**설계와 달라진 것**
- JSX 대신 마크다운으로 옮김 (사용자 추가 지시). 의존성 `remark-directive`, `remark-parse`, `unified` 추가 (탭·증상 블록 지시문 문법과 블록 분할에 필요)
```

#### 댓글 f92166f6-f18b-4092-aa8c-ef27519d038c

```json
{
  "id": "f92166f6-f18b-4092-aa8c-ef27519d038c",
  "attachments": [],
  "createdAt": "2026-10-18T15:33:49.130Z",
  "updatedAt": "2026-10-18T15:33:49.103Z",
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
⑤ 완료 보고 — 추가: 테마색을 로고 주황 계열로 통일 (dev/main cf6c8d9b)

- 팔레트를 로고 코랄 `#fd7765`(연한 면 `#fec5a8`)에서 파생해 `TV_VARS` 한 곳에서 교체. 랜딩 전 구간·/download·처리방침·약관·/help(토큰 경유)·OG 두 장(색만) 반영.
- 새 값: brand `#fd7765`(채움) · brand-hover `#ff9a8a` · brand-deep `#b93a26`(링크 글자, 흰 5.7:1·연주황 4.9:1) · on-brand `#1c1917`(코랄 위 글자 6.7:1, 흰 글자는 2.6:1이라 불가) · lav `#ffe9df` · lav-soft `#fff5f0` · peach `#ffd3bd` · rule `#f1ddd3` · ink/body/muted `#1c1917`/`#44403c`/`#665f59`(body 8.8:1 이상, muted 4.9:1 이상). 노랑 포인트·버터·민트 유지.
- 대비 단언 시험 추가(`components/heymoa/landing/tokens.test.ts`). 게이트: test:run 2708 통과, lint·typecheck·build 통과, e2e(landing·download·help-search·smoke) 68 통과.
- 미실행: Lighthouse 접근성 점수. 도움말 허브의 회색 판(`HELP_VARS` 의 lav 덮어쓰기)은 레이아웃 작업 소관이라 그대로 두었음.
```

#### 댓글 8cc1b5c2-d944-4726-b5ce-72a0975d9c7e

```json
{
  "id": "8cc1b5c2-d944-4726-b5ce-72a0975d9c7e",
  "attachments": [],
  "createdAt": "2026-10-18T15:28:21.126Z",
  "updatedAt": "2026-10-18T15:28:21.105Z",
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
⑤ 완료 (dev·main f4541ad2, push 완료)

커밋 2개 (squash 병합)
- 418cb5a4 사용 가이드 문서 셸: 고정 상단바(로고·가운데 검색 ⌘K·앱 다운로드/대시보드)+기능별/상황별 탭, 항상 펼친 평평한 사이드바(전체 높이 고정), breadcrumb→h1→요약 머리말, 오른쪽 이 페이지에서 목차, 화면 폭을 거의 다 쓰는 본문(읽기 폭 920 상한), 허브 카드 3~4열, ⌘K 상단바 한 곳 등록, ?q= 일치 이동 막대
- f4541ad2 형광펜을 연한 노랑(#fff3a3 58%)으로 변경

수치(1440 기준): 머리말 높이 374px → 137px, 본문 칸 756(글 폭 658) → 816px, 사이드바 240 → 263px, 목차 220 → 240px, 좌우 빈 여백 80/80 → 0/40px. 1920: 본문 756 → 920px, 좌우 여백 320/320 → 60/100px(상한 1800).
검증: test:run 2704 통과, lint·typecheck·build 통과, 가이드 e2e 18건 통과(⌘K 허브·그룹·기능·상황 포함), Lighthouse(desktop) 접근성·SEO 100(허브·기능·상황), CLS 0.0001 안팎(1024 상황 페이지 0.0166).
한계: 1024 미만(모바일)은 사이드바를 숨김(범위 밖).
```

#### 댓글 b5946888-a655-4227-9a38-69c8dc9e61d3

```json
{
  "id": "b5946888-a655-4227-9a38-69c8dc9e61d3",
  "attachments": [],
  "createdAt": "2026-10-18T15:24:06.242Z",
  "updatedAt": "2026-10-18T15:24:06.220Z",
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
⑤ 완료 (메타·OG 문구) — dev/main ccf7eb61

- `<title>` `HeyMoa(헤이모아) | AI 실시간 회의록 서비스`, `og:title`·`twitter:title` `HeyMoa(헤이모아) – AI 실시간 회의록 서비스`
- description·og:description·twitter:description: 「HeyMoa(헤이모아)는 회의 전·중·후의 맥락을 연결하여 팀의 의사결정을 돕는 AI Agent 서비스입니다. AI 실시간 회의록, 화자 분리, 결정·할 일 정리를 한 곳에서 제공합니다.」
- OG 이미지: 헤드라인·노랑 형광펜·색 유지, 작은 줄 → 「AI 실시간 회의록 · 회의 전·중·후의 맥락을 잇는 AI Agent」, alt 갱신
- 게이트: test 2706 통과, lint·typecheck·build 통과, /opengraph-image 200 · 1200×630. 상태는 바꾸지 않음.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1245",
  "uuid": "0b96f264-3471-4313-bef6-9772f6934ded",
  "title": "사용 가이드 화면이 위쪽을 크게 차지하고 글이 어려워 읽기 불편합니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1245/사용-가이드-화면이-위쪽을-크게-차지하고-글이-어려워-읽기-불편합니다",
  "gitBranchName": "feature/app-1245-사용-가이드-화면이-위쪽을-크게-차지하고-글이-어려워",
  "createdAt": "2026-10-18T15:12:06.127Z",
  "updatedAt": "2026-10-21T05:45:17.131Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T15:28:22.509Z",
  "startedAt": "2026-10-18T15:12:06.226Z",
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
      "startedAt": "2026-10-18T15:12:06.127Z",
      "endedAt": "2026-10-18T15:28:22.528Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T15:28:22.528Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1274",
        "title": "사이트 공유 카드 이미지 교체"
      }
    ],
    "duplicateOf": null
  }
}
```
