# APP-1599 — 한국어 화면의 큰 제목에서 숫자·영문이 한글보다 굵게 보입니다

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1599/한국어-화면의-큰-제목에서-숫자영문이-한글보다-굵게-보입니다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

한국어 화면의 큰 제목(예: 노트 제목 「11/11 - 문의 당번 인수인계」)에서 숫자·영문·기호가 한글보다 획이 굵게 보입니다(사용자 화면 확인, 2026-11-12).

* 숫자·영문·기호는 Inter 로, 한글은 Inter 에 한글이 없어 시스템 글꼴로 그려집니다. 가는 굵기의 제목에서는 두 글꼴의 획 굵기가 원래 조금 다릅니다.
* <issue id="ab66c9a1-4fa3-4e28-bd83-91e13a106775" label="APP-1510" href="https://linear.app/minswon/issue/APP-1510/큰-제목에-inter-display-광학-크기-적용" />(2026-11-06)이 본문 전체에서 Inter 의 광학 크기 자동 전환을 끄고(`font-optical-sizing: none`), 영어 화면의 제목에서만 다시 켰습니다. 그 전에는 큰 글자에서 Inter 가 획이 가는 Display 모양으로 바뀌었는데, 한국어 화면의 큰 제목은 이제 본문용 모양으로 그려져 숫자가 더 굵게 보이는 것으로 추정합니다(코드로 확인, 화면 측정 전).

## 하는 것

- [ ] 한국어 화면의 제목에서 숫자와 한글의 획 굵기를 변경 전·후로 실제로 잽니다.
- [ ] 한국어 화면의 큰 제목에서도 광학 크기 자동 전환을 켭니다. 본문은 지금처럼 끈 채로 둡니다.
- [ ] 켰을 때 제목 속 띄어쓰기·문장부호의 폭이 얼마나 바뀌는지 재서 남깁니다(<issue id="ab66c9a1-4fa3-4e28-bd83-91e13a106775" label="APP-1510" href="https://linear.app/minswon/issue/APP-1510/큰-제목에-inter-display-광학-크기-적용" /> 이 한국어에서 켜지 않은 이유).

## 안 하는 것

* 한글 글꼴을 새로 싣지 않습니다(Pretendard 등은 이 수정으로 부족할 때 따로 정합니다).
* 영어 화면의 제목 규칙과 본문 모양은 바꾸지 않습니다.

## 완료 기준

- [ ] 같은 제목의 변경 전·후 확대 화면에서 숫자와 한글의 획 굵기 차이가 줄어든 것을 수치로 확인합니다.
- [ ] 영어 화면 제목과 16px 본문의 적용 값이 그대로입니다.
- [ ] typecheck 와 시험이 통과합니다.

---

* 선행: 없음
* 후속: 부족하면 한글 글꼴 도입 여부 결정
* 관련: <issue id="ab66c9a1-4fa3-4e28-bd83-91e13a106775" label="APP-1510" href="https://linear.app/minswon/issue/APP-1510/큰-제목에-inter-display-광학-크기-적용" />(광학 크기 변경). 프로젝트에 속하지 않는 화면 결함이라 project 는 비웠습니다.
```

### Linear 댓글 원문

#### 댓글 36903592-8b7f-4511-902b-92eaad569a55

```json
{
  "id": "36903592-8b7f-4511-902b-92eaad569a55",
  "attachments": [],
  "createdAt": "2026-11-14T06:29:37.364Z",
  "updatedAt": "2026-11-14T06:29:37.344Z",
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
**운영 빌드에서 이 수정이 통째로 빠져 있었고, Vercel 빌드 캐시를 꺼서 고쳤습니다 (2026-11-14).**

- 증상: 14:13 배포(`1e2c02b8`)의 운영 CSS 에 한글 글꼴 면 9개와 `--font-inter` 의 `HeyMoa Hangul` 이 없었습니다. 원격 소스에는 다 있었습니다.
- 좁힌 것: 운영 CSS 가 「globals.css 만 이 커밋 전 내용으로 되돌려 빌드한 CSS」와 바이트까지 같았습니다(268,721바이트). 맥과 docker(`node:24`, `VERCEL=1`, 옛 빌드 캐시 복원)에서는 재현되지 않았습니다.
- 고침: `next.config.ts` 에 `experimental.turbopackFileSystemCacheForBuild: !process.env.VERCEL` (`da0d138a`). Next 16.3 부터 빌드 캐시가 기본으로 켜져 있습니다. Vercel 에서만 끄고 로컬은 그대로입니다.
- 결과: 15:27 배포의 운영 CSS 에 `HeyMoa Hangul` 이 10곳 들어왔습니다. 캐시가 원인이었던 것으로 봅니다(Vercel 빌드 로그는 보지 못했습니다).
- 대가: Vercel 빌드가 조금 느려집니다.
- 확인 명령: `curl -sL https://heymoa.app/ | grep -o '/_next/static/immutable/chunks/[^"\\]*\.css' | sort -u | while read p; do echo "$p $(curl -s https://heymoa.app$p | grep -c 'HeyMoa Hangul')"; done`
```

#### 댓글 34db1960-a5f8-409f-b551-718943275fa6

```json
{
  "id": "34db1960-a5f8-409f-b551-718943275fa6",
  "attachments": [],
  "createdAt": "2026-11-12T10:29:41.811Z",
  "updatedAt": "2026-11-12T10:29:41.791Z",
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
머지: 로컬 `dev` `89270985` (squash). 올리지 않아 아직 운영에는 나가지 않았습니다.

**된 것**
- 맥 Chrome 에서 굵기 300 의 한글이 숫자·영문보다 가늘게 그려지던 것을 고쳤습니다. 한글·CJK 문장부호 범위만 가진 `HeyMoa Hangul` 글꼴 면을 굵기 100~900 마다 같은 굵기의 시스템 한글 글꼴에 잇고, Inter 다음에 둡니다(`app/globals.css`, `DESIGN.md`).
- 굵기 300 에서 한글 세로획 0.88px → 2.18px, 숫자와 한글의 굵기 비 2.6배 → 1.07배. 굵기 400 이상은 전과 같습니다.
- 확인한 방법: 병합 전 브랜치(`cf1d225e`, 최신 dev 위)에서 typecheck, vitest 301파일 3,671건, lint, `pnpm build` 통과. 맥 Chrome 에서 화면을 봤습니다.

**안 된 것**
- Safari 와 Windows 에서는 보지 못했습니다.
- e2e 는 이 브랜치만으로는 돌리지 않았습니다. 이 수정을 포함해 다시 올린 결제 브랜치에서 전체 e2e 를 돌리는 중입니다.

**설계와 달라진 것**
- 이슈 본문은 「한국어 큰 제목에서 광학 크기 자동 전환을 켠다」였는데, 원인이 Inter 가 아니라 한글을 그리는 시스템 글꼴의 굵기 선택(Thin 으로 떨어짐)이라 한글 글꼴 면을 굵기별로 잇는 쪽으로 고쳤습니다. 새 글꼴 파일은 싣지 않았습니다.
```

#### 댓글 8e766c12-a603-4300-8e3e-908f9c5ec875

```json
{
  "id": "8e766c12-a603-4300-8e3e-908f9c5ec875",
  "attachments": [],
  "createdAt": "2026-11-12T04:55:23.096Z",
  "updatedAt": "2026-11-12T04:55:23.057Z",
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
원인이 처음 추정(광학 크기)과 달랐습니다. 고쳐서 로컬 브랜치 `feature/app-1599-heading-optical-size` 의 `0b514e21` 에 있습니다(올리지 않았고 dev 에 합치지 않았습니다).

**실제 원인**
- 맥의 Chrome 이 굵기 300 을 요청받으면 한글(Apple SD Gothic Neo)을 Light 가 아니라 가장 가는 Thin 으로 그립니다. 글꼴 순서에 한글 글꼴 이름을 적어도 같았습니다.
- 34px 제목에서 숫자 「1」의 세로 획 2.33px, 한글 세로 획 0.88px(2.63배). 굵기 400 이상은 1.2~1.3배로 정상 범위입니다.
- 광학 크기를 켜면 숫자 획이 6%만 가늘어지고 제목 폭이 3~6% 줄어 쓰지 않았습니다. APP-1510 이 주원인은 아닙니다.

**고친 것**
- `app/globals.css` 에 한글 범위(자모·호환 자모·음절·문장부호 U+3000-303F)만 가진 `@font-face` 묶음 `"HeyMoa Hangul"` 을 굵기 100~900 마다 두고, `local()` 로 Apple SD Gothic Neo 의 해당 면을 잇습니다. `--font-inter` 에서 Inter 다음에 둡니다.
- 사용자가 「한글을 굵게」를 골랐습니다(숫자를 가늘게 하는 방안은 윈도에서 반대로 어긋날 수 있어 버림).

**확인**
- 굵기 300 의 한글 획 0.88 → 2.18px, 숫자와의 비율 2.63 → 1.07. 400·500·600·700 은 전과 같습니다.
- 16px 본문의 높이와 줄바꿈, 제목 폭이 노트·목록·설정·랜딩에서 전후 같습니다. 영어 화면은 변화 없음.
- typecheck 통과, 시험 3,671건 통과. 감독이 노트 제목과 설정 창의 수정 뒤 화면을 봤습니다.

**확인하지 못한 것**
- Safari 계열(webkit 미설치)과 실제 윈도. 맥이 아닌 환경은 `local()` 이 없어 이 규칙이 건너뛰어진다는 것이 근거입니다.
- 회의록 PDF 와 데스크톱 온보딩은 글꼴 순서를 따로 적고 있어 그대로입니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1599",
  "uuid": "028e1dd3-0ef7-4c7c-8953-450ffb868fd9",
  "title": "한국어 화면의 큰 제목에서 숫자·영문이 한글보다 굵게 보입니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1599/한국어-화면의-큰-제목에서-숫자영문이-한글보다-굵게-보입니다",
  "gitBranchName": "feature/app-1599-한국어-화면의-큰-제목에서",
  "createdAt": "2026-11-12T04:28:44.751Z",
  "updatedAt": "2026-11-14T06:29:37.344Z",
  "archivedAt": null,
  "completedAt": "2026-11-12T10:29:27.034Z",
  "startedAt": "2026-11-12T04:28:44.878Z",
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
      "startedAt": "2026-11-12T04:28:44.751Z",
      "endedAt": "2026-11-12T10:29:27.063Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-12T10:29:27.063Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "a0895d69-f625-433c-ac35-3d79516c0bb5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1600",
        "title": "나이스페이 연결 — 우리 화면에서 카드 정보를 받아 정기결제용 키 발급 · 승인 · 조회 · 취소"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1599",
  "uuid": "028e1dd3-0ef7-4c7c-8953-450ffb868fd9",
  "title": "한국어 화면의 큰 제목에서 숫자·영문이 한글보다 굵게 보입니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-11-12T04:28:44.751Z",
  "updatedAt": "2026-11-14T06:29:37.344Z",
  "url": "https://linear.app/minswon/issue/APP-1599/한국어-화면의-큰-제목에서-숫자영문이-한글보다-굵게-보입니다"
}
```
