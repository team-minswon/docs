# 사이트 공유 카드 이미지 교체

> heymoa.app 링크를 메신저에 붙였을 때 뜨는 공유 카드(Open Graph 이미지)를, 코드로 그리던 글자 판에서 팀이 고른 그림 한 장으로 바꾼다. 제목·설명 문구는 그대로 둔다.

- 이슈: [APP-1274](https://linear.app/minswon/issue/APP-1274)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음
- 근거: Next.js 메타데이터 파일 규칙(`opengraph-image.(png|jpg)` · `opengraph-image.alt.txt`), [APP-934](../APP-934/spec.md) 의 OG 결정, APP-1245 의 공유 문구

## 문제

공유 카드는 `app/opengraph-image.tsx` 가 `next/og` 로 그렸다. 라벤더 판에 히어로 문장 두 줄과 작은 줄 하나뿐이다.

- 글꼴이 400 굵기 하나라 랜딩의 굵은 제목이 카드에서는 얇게 나왔다.
- 작은 줄 「AI 실시간 회의록 · 회의 전·중·후의 맥락을 잇는 AI Agent」는 APP-1245 에서 검색어를 담느라 늘어놓은 말이라, 사람이 읽을 문장으로 보이지 않았다.
- 카카오톡 미리보기(카드 폭 약 260px)에서는 글자만 있는 판이라 무엇을 하는 서비스인지 그림으로 드러나지 않았다.

tl;dv · Otter · Read AI · Fireflies 같은 회의록 서비스의 카드는 큰 로고, 한 문장, 제품 그림을 쓴다. 팀이 그 결의 그림을 골랐다.

## 설계

| 자리 | 바꾼 모양 |
|---|---|
| `app/opengraph-image.png` | 고른 그림을 1200×630 으로 맞춘 PNG. 큰 HeyMoa 로고, 「회의에 집중하세요. 기록은 모아가 할게요.」, 회의 화면과 요약·결정·할 일 카드 그림 |
| `app/opengraph-image.alt.txt` | 그림 설명. 두 표기(HeyMoa · 헤이모아)가 다 들어간다 |
| `app/opengraph-image.tsx` | 지운다. 같은 자리에 코드 파일과 그림 파일을 함께 둘 수 없다 |
| 주석 | 지운 파일을 가리키던 `lib/site.ts` · `lib/help/og.tsx` 주석을 고친다 |

`og:image` · `twitter:image` 메타는 Next 가 파일에서 만든다. `twitter-image` 파일을 따로 두지 않아도 `twitter:image` 가 같은 그림을 가리킨다(로컬에서 확인). 그림 주소는 `/opengraph-image.png?<해시>` 라 그림이 바뀌면 주소도 바뀐다.

`proxy.ts` 의 matcher 는 `.*opengraph-image` 와 `.png` 를 이미 빼고 있어 인증을 거치지 않는다.

## 검토한 다른 안

- **코드로 다시 그리기:** 실제 로고와 heymoa.app 화면 캡처로 같은 구성을 `ImageResponse` 로 그리는 안을 냈다. 글자가 선명하고 문구를 고치기 쉽다. 팀이 고른 그림을 그대로 쓰기로 했다.
- **글자 판을 다듬기:** 굵은 글꼴을 넘기고 작은 줄을 한 문장으로 바꾸는 안. 그림이 없어 밋밋하다는 평이었다.

## 범위 밖

- 공유 카드 제목 · 설명(`siteConfig.ogTitle` · `description`). APP-1245 의 검색어 판단과 엮여 있다. 설명은 카카오톡에서 약 40자(두 줄) 뒤로 잘린다.
- 사용 가이드(`/help/**`) · 다운로드(`/download`) 의 공유 카드

## 실패와 되돌리기

되돌리기는 web 커밋 하나다. 데이터와 계약은 바꾸지 않는다. 그림이 안 뜨면 `og:image` 주소가 `200 image/png` 로 응답하는지 먼저 본다.

## 열린 질문

- 그림 안의 앱 화면은 실제 화면이 아니라 그린 것이다(탭 이름 「전사 · 요약 · 결정 · 할 일」, 회색 줄로만 채운 카드, 둥근 사각 앱 아이콘 로고). 실제 화면과 맞출지는 다음에 카드를 고칠 때 정한다.

## 성공 기준

- [x] 로컬 서버 첫 화면의 `og:image` · `twitter:image` 가 `/opengraph-image.png?…` 를 가리키고 1200×630 · 설명 문구가 함께 나온다
- [x] 그 주소가 `200 image/png` 로 응답한다
- [x] 운영 heymoa.app 에서도 같은 메타와 그림이 나온다
- [ ] 배포 뒤 heymoa.app 링크의 카카오톡 미리보기에 새 그림이 뜬다(카카오 캐시는 공유 디버거로 초기화)

## 구현 기록

- heymoa-web `dev` 커밋: [`a7252a3`](https://github.com/team-minswon/heymoa-web/commit/a7252a3) `[APP-1274] 사이트 공유 카드 이미지 교체`
- 검증: `pnpm test:run`(2,877개) · `pnpm verify`(lint · typecheck · build) 통과. `pnpm test:e2e` 는 161 통과 · 3 실패였고, 실패한 셋(회의 검토 · 메일 공유 · 스켈레톤 기하, 공유 카드와 무관)은 다시 돌려 모두 통과했다. `codex exec review --base origin/dev` 지적 없음
- `main` 승격: `dev` 를 fast-forward 로 올렸다. Vercel Production 배포 뒤 운영 heymoa.app 을 카카오 수집기 User-Agent 로 받아, `og:image` 가 새 그림을 가리키고 그 주소가 커밋한 파일과 같은 바이트를 주는 것을 확인했다
