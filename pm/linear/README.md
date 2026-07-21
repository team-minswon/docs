# Linear 운영

## 책임

Linear는 누가, 언제 무엇을 수행하는지 관리하는 작업 원본이다.

- 이슈의 담당자, 상태, 우선순위와 기한
- 작업 의존성과 프로젝트 연결
- 작업 진행을 증명하는 Notion·repo·PR 링크
- 승인된 변경의 결과

제품 배경과 장문의 회의록은 Notion에, 구현 상세는 repo에 둔다.

## 이슈 형식

```markdown
## 배경과 근거
- 문제 또는 결정: [요약]
- 회의·Notion: [링크]
- repo 근거: [repo / commit / 파일]

## 목표
[완료 후 달라지는 결과]

## 범위
- 포함: [이번 이슈에서 수행할 내용]
- 제외: [이번 이슈에서 하지 않을 내용]

## 완료 조건
- [검증 가능한 조건]

## 담당과 일정
- 담당자: [이름 또는 미확정]
- 기한: [날짜 또는 미확정]

## 미확정
- [작업 시작 전에 확인할 질문]
```

초기에는 별도의 Linear Template 기능에 의존하지 않고 PM Agent가 이 본문 형식을 사용한다.

## 회의 전 수집

마지막 회의 이후 다음 변경을 수집한다.

- 신규 이슈
- 상태·담당자·기한 변경
- 새 댓글과 blocker
- 완료됐지만 검증 근거가 없는 이슈
- repo 변경이 있으나 연결된 이슈가 없는 작업 후보

기존 workspace의 상태와 라벨만 사용한다. 새로운 상태·라벨·프로젝트 구조를 Agent가 임의로 만들지 않는다.

## 쓰기 승인

이슈 생성·수정·댓글 작성은 Slack Proposal의 Action 단위로 승인한다.

1. 변경 전 값을 조회한다.
2. 변경 후 값과 근거를 제안한다.
3. Slack에서 Action ID와 Proposal Hash를 승인한다.
4. 실행 직전에 이슈의 `updatedAt`을 다시 확인한다.
5. 값이 바뀌었으면 실행하지 않고 새 Proposal을 만든다.
6. 성공하면 이슈 URL과 변경된 필드를 보고한다.

## MCP 도구 범위

현재 Linear MCP는 52개 도구를 모두 노출하고 있다. 초기에는 다음 도구만 PM Agent에 노출한다.

### 허용

- `list_comments`, `save_comment`
- `list_cycles`
- `get_issue`, `list_issues`, `save_issue`
- `list_issue_statuses`, `get_issue_status`
- `list_issue_labels`
- `list_projects`, `get_project`
- `list_teams`, `get_team`
- `list_users`, `get_user`

### 제외

- 모든 `delete_*`
- 첨부파일 업로드 도구
- `create_issue_label`
- `save_document`, `save_project`
- release·release note·milestone 변경 도구
- diff 댓글·resolve·review·merge 도구
- 프로젝트 status update 변경 도구

필요한 기능이 생기면 도구 하나를 추가하고 Slack 쓰기 승인 규칙을 그대로 적용한다.

## 상태 판단

- commit 존재만으로 Done 처리하지 않는다.
- PR 존재만으로 검증 완료로 판단하지 않는다.
- 완료 조건과 검증 결과가 확인돼야 완료 상태를 제안한다.
- 담당자와 기한이 없으면 임의 배정하지 않고 회의 안건으로 올린다.

## 현재 상태

2026-07-21 기준 OAuth MCP 연결과 52개 도구 탐색은 정상이다. 도구 allowlist는 아직 적용되지 않았다.
