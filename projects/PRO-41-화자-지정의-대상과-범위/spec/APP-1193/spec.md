# 임시 참여자의 이름을 고치는 API

> 갱신: 2026-10-18

- 이슈: [APP-1193](https://linear.app/minswon/issue/APP-1193) · 후행 web [APP-1194](https://linear.app/minswon/issue/APP-1194)
- 프로젝트: [PRO-41 화자 지정의 대상과 범위](../../prd.md)
- 영향받는 서비스: **heymoa-server**
- 계약 변경: **있음** — `PATCH /v1/workspaces/{workspaceId}/guests/{guestId}` 신설

## 무엇을 바꾸나

도메인(`WorkspaceGuest.rename`)에만 있던 이름 변경을 API 로 연다. 오타가 나면 지우고 다시 만들 수밖에
없었고, 지우면 연결된 화자 지정이 CASCADE 로 사라졌다.

- 요청 `{ displayName }` → 응답은 목록 항목과 같은 모양(`guestId`·`displayName`·`noteCount`·`createdAt`)
- **ADMIN 만**(연동·삭제와 같은 규칙, 목록은 전원이 본다)
- 이름은 앞뒤 공백 제거·1~100자, 빈 값은 400. 최종 정규화(제어문자 접기)와 판정은 도메인
- **같은 이름 허용** — 만들 때(`create`)와 같다. 동명이인이 정상 입력이고 DB 에도 이름 유니크가 없다
- 같은 행의 이름만 바꾸므로 `id` 가 그대로다 — **참석자 연결과 화자 지정은 건드리지 않는다**(시험으로 고정)
- 삭제와 겹쳐 지워진 행을 되살리지 않도록 잠그고 읽는다. 로그에는 id 만 남기고 이름은 남기지 않는다

## 하지 않는 것

이미 만들어진 요약·확정 지식 본문 속 옛 이름 정정, 일반 멤버의 이름 변경.
