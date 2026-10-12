# 요약 탭 「언제 정해졌나」 표시를 누르면 상단바가 잘리고, 펼친 줄은 화살표로 안 접힘

> 회의 뒤 요약 탭에서 「언제 정해졌나」 표시로 그 줄에 갔다가 위로 올라와도 노트 상단바가 제자리에 있다. 펼친 결정 · 할 일 줄은 오른쪽 화살표를 눌러도 접힌다.

- 이슈: [APP-868](https://linear.app/minswon/issue/APP-868)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음
- 근거 계약·ADR: 검토 화면과 「언제 정해졌나」는 [APP-865](../APP-865/spec.md)가 만든 그대로다
- 읽은 문서: docs `origin/main @ 3684407`, heymoa-web `components/notes/note-panel.tsx` · `components/notes/review/review-row.tsx`

## 문제

목 노트 `01K0000000920` 을 1500px 에서 열고 Playwright 로 재현했다.

**상단바가 잘린다.** 「언제 정해졌나」의 끝쪽 표시를 누르면 그 줄을 펼치고 가운데로 옮긴다(`scrollIntoView({ block: "center" })`). `scrollIntoView` 는 넘침을 감춘 조상도 굴린다. 본문을 끝까지 내려도 그 줄이 가운데에 못 닿으면 브라우저가 남는 만큼 바깥 노트 면(`overflow-hidden`)을 굴린다. 면이 17px 밀리면서 상단바 윗부분이 잘린다(상단바 top 11 → -6). 본문을 다시 올려도 면은 돌아오지 않는다.

**화살표로 안 접힌다.** 결정 · 할 일 줄은 버튼 하나가 줄 전체를 덮는다(`::after`). 화살표는 그 뒤에 있는 형제 요소다. 펼치면 화살표가 `rotate-180` 으로 회전하는데, transform 이 걸린 요소는 위치 지정 요소처럼 쌓여 DOM 순서상 뒤에 오는 덮개보다 위에 그려진다. 그래서 펼친 상태에서만 화살표 자리 클릭(`elementFromPoint` 가 svg)이 버튼에 닿지 않는다. 접힌 상태에는 회전이 없어 그대로 눌린다.

## 설계

| 문제 | 고친 자리 | 왜 이것인가 |
|---|---|---|
| 상단바 잘림 | 노트 면을 `overflow-clip` 으로 | `clip` 은 스크롤 컨테이너가 아니어서 프로그램 스크롤이 굴릴 수 없다. 보기(모서리 자르기)는 `hidden` 과 같다. 같은 방식으로 옮기는 자리(스크립트 근거 점프 `use-transcript-focus`, 타임라인 관계 점프)도 한 번에 막힌다 |
| 화살표 | 결정 · 할 일 줄의 화살표 칸에 `pointer-events-none` | 화살표는 표시일 뿐이고(`aria-hidden`) 클릭은 덮개 버튼의 몫이다. 회전과 상관없이 클릭이 버튼에 닿는다 |

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| `scrollIntoView` 대신 가장 가까운 스크롤 영역만 직접 굴린다 | 부르는 자리가 셋이라 셋을 다 고쳐야 하고, 새로 생기는 자리가 또 같은 함정을 밟는다. 면이 굴러가지 않게 하면 원인이 한 곳에서 막힌다 |
| 화살표를 버튼 안으로 옮긴다 | 버튼은 내용 글자만 담고(이름이 곧 내용) 담당 · 기한 칸이 그 사이에 서는 격자다. 구조를 바꾸면 접근성 이름과 격자 배치가 같이 흔들린다 |

## 범위 밖

- 표시를 누를 때 가운데로 옮기는 이동 방식 자체
- 주제 목차 줄 — 화살표가 버튼 안에 있어 같은 문제가 없다

## 실패와 되돌리기

`overflow: clip` 은 Chrome 90 · Safari 16 · Firefox 81 부터 된다. 그보다 오래된 브라우저에서는 `visible` 로 처리되어 둥근 모서리 밖으로 내용이 비칠 수 있다. 되돌리기는 web 커밋 하나다. 데이터는 바꾸지 않는다.

## 성공 기준

- [x] 「언제 정해졌나」의 처음 · 가운데 · 끝 표시를 누른 뒤 위로 올려도 상단바 위치가 그대로다(Playwright: 표시 17개 중 0 · 8 · 16번, 상단바 top 11 유지)
- [x] 펼친 결정 · 할 일 줄에서 화살표를 누르면 접힌다(화살표 자리 `elementFromPoint` 가 덮개 버튼)
- [x] `pnpm test:run && pnpm lint && pnpm typecheck && pnpm build && pnpm test:e2e` 통과

## 구현 기록

- 브랜치: heymoa-web `feature/app-868-summary-scroll-and-chevron` (dev `5db69cd` 기준)
- 머지: heymoa-web [`17111c4`](https://github.com/team-minswon/heymoa-web/commit/17111c4) (dev · main)
- 화면: `components/notes/note-panel.tsx`(노트 면), `components/notes/review/review-row.tsx`(화살표 칸)
- 리뷰: codex 1회차 지적 없음

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

- 확인: 게이트 다섯 종 통과 — vitest 2015 · lint · typecheck · build · e2e 77. 설계 기록은 docs#163 이다.
- 화살표 회귀는 jsdom 이 그리기 순서를 재지 못해 단위 시험으로 붙이지 않았다. 브라우저에서 화살표 자리의 `elementFromPoint` 가 줄을 덮는 버튼을 가리키는 것으로 대신 확인했다.
