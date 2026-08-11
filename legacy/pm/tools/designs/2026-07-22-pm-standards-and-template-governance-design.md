# 3인 팀 PM 문서·규약 설계

- 날짜: 2026-07-22
- Linear: APP-92
- 원칙: 적게 쓰고 원본을 링크한다.

## 목표

Notion·Linear·Slack·GitHub에 같은 내용을 반복하지 않는다. 세 명이 매일 유지할 수 있도록 각 도구당 짧은 양식 하나만 둔다.

## 문서 구조

```text
pm/
├── README.md
├── notion/
│   ├── README.md
│   └── templates/note.md
├── linear/
│   ├── README.md
│   └── templates/issue.md
├── slack/
│   ├── README.md
│   └── templates/pm-thread.md
└── github/
    ├── README.md
    └── templates/pull-request.md
```

별도 Registry, template version, 배포 상태와 자동 동기화 문서를 만들지 않는다. 변경 이력은 Git과 APP-92로 충분하다.

## Notion

Notion은 제품 범위와 결정 이유를 기록한다.

- `현재 MVP` 페이지 하나를 기준으로 사용한다.
- 기존 회의록·멘토링 DB를 유지한다.
- 회의, 멘토링과 결정은 `note.md`의 `핵심 내용 / 결정 / 다음 작업`만 사용한다.
- 담당자와 진행 상태는 Linear 링크로 대신한다.
- 비밀번호와 secret을 저장하지 않는다.

## Linear

Linear는 담당자, 우선순위, Cycle, 상태와 기한을 관리한다.

### 상태

| 상태 | 의미 |
|---|---|
| Backlog | 아직 약속하지 않은 후보 |
| Todo | 담당자와 완료 조건이 있고 이번 Cycle에 하기로 한 작업 |
| In Progress | 실제 작업 중인 작업 |
| In Review | PR이나 문서를 확인 중인 작업 |
| Done | 완료 조건과 검증을 확인한 작업 |

Duplicate는 원본 이슈를 연결하고 Canceled는 이유를 댓글로 남긴다. Blocked 상태를 추가하지 않고 blocker 관계를 사용한다.

### Cycle과 업무분장

- 1주 Cycle, 월요일 시작
- 한 사람의 `In Progress`는 원칙적으로 1개
- 담당자 없는 Todo는 만들지 않음
- 월요일 회의에서 이번 주 작업을 정하고 금요일에 완료·이월 확인
- Cycle 중 긴급 작업을 넣으면 기존 작업 하나를 빼거나 미룬 이유를 기록

### 필드

- Priority: Urgent는 장애·보안, High는 MVP 필수, 나머지는 Medium·Low
- Estimate: 1·2·3·5만 사용하고 5보다 크면 나눔
- Deadline: Cycle 종료가 기본 기한이며 외부 날짜가 있을 때만 Due date 설정
- Label: 저장소 라벨과 `Feature / Bug / Improvement` 중 하나만 사용

이슈 본문은 `이유 / 범위 / 완료 조건 / 링크`만 작성한다. 담당자·Priority·Cycle·Deadline을 본문에 반복하지 않는다.

## Slack

Slack은 요청과 승인만 담당한다.

- 새 채널은 `#heymoa-pm` 하나만 사용한다.
- `#linear`는 개발 이벤트, `#알림`은 장애·배포·Gateway 상태에 사용한다.
- 최상위 메시지 하나를 작업 하나로 보고 후속 대화는 같은 스레드에서 한다.
- 요청은 원하는 결과와 원본 링크만 적는다.
- 쓰기는 Action ID와 Proposal Hash를 지정해 승인한다.

## GitHub

GitHub는 구현과 검증 근거를 관리한다.

- branch: `<type>/app-<번호>/<ascii-slug>`
- commit: Conventional Commits
- PR 제목: `[APP-번호] 제목`
- PR 본문: `변경 / 검증 / 참고`만 작성
- 기본 merge: squash
- PR과 검증 결과를 Linear에 연결

repo별 테스트 명령과 배포 방식은 각 repo의 `AGENTS.md`에서 관리한다. PM 문서에 복사하지 않는다.

## 변경 규칙

1. 규약 변경은 Linear 이슈를 먼저 만든다.
2. `pm/` 문서를 수정하고 PR에서 확인한다.
3. Notion·Linear·Slack 실제 변경은 별도 승인 후 적용한다.

## 완료 조건

- 네 템플릿이 짧고 바로 복사해 쓸 수 있다.
- Linear 상태·Cycle·업무분장 규칙이 한 곳에 정리된다.
- 같은 정보를 두 도구에 적으라고 요구하지 않는다.
- `pm/` 밖의 문서는 APP-92 커밋에서 제외한다.
