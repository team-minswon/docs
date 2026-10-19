# 워크스페이스 멤버 표시 이름

> 갱신: 2026-10-18

- 이슈: [APP-1204](https://linear.app/minswon/issue/APP-1204) · 후행 web [APP-1206](https://linear.app/minswon/issue/APP-1206)
- 프로젝트: [PRO-41 화자 지정의 대상과 범위](../../prd.md)
- 영향받는 서비스: **heymoa-server**
- 계약 변경: **있음** — `PATCH /v1/workspaces/{workspaceId}/members/{userId}/display-name` 신설, 멤버 응답에 `displayName`·`accountName` 추가

## 무엇을 바꾸나

계정 이름(`users.name`)은 구글이 정해 고칠 수 없다. 부적절한 계정 이름이 멤버 목록·참석자·화자에 그대로 보였다.

- `workspace_members.display_name`(nullable, 1~30자, 줄바꿈 접고 앞뒤 공백 제거). 비면 계정 이름
- 고칠 수 있는 사람: 본인, 그 워크스페이스 ADMIN. 요청 `{ displayName: string | null }` — null·빈 값이면 계정 이름으로 되돌림
- 응답은 멤버 목록 항목과 같은 모양. `name` = 유효 이름, `displayName` = 정한 이름(없으면 null), `accountName` = 계정 이름
- 역할 변경·내보내기와 같은 워크스페이스 잠금 안에서 바꾼다(내보내기와 겹쳐 멤버십을 되살리지 않게)
- **유효 이름 `coalesce(display_name, users.name)` 을 읽는 자리**: 멤버 목록(에이전트 내부 포함), 노트 참석자(분석 원천·MCP 전사), 회의 시작자, 화자 지정·AI 화자 이름, 할 일·검토 담당, 전사 맥락, 에이전트 대화 요청자, 초대 알림·메일, 회의록 메일, 연동·위임 목록
- 멤버십은 leftJoin 이라 떠난 사람은 계정 이름으로 남는다

## 하지 않는 것

이미 만들어진 요약·확정 지식 본문 속 옛 이름 정정, 워크스페이스 밖(로그인·계정 설정·문의·기본 워크스페이스 이름)의 이름.
