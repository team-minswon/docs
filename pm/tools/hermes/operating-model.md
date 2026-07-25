# Hermes PM 운영 모델

## 목표

Linear·Slack·Notion이 완전히 정형화되기 전부터 하나의 PM Agent가 현재 상태를 읽고 회의 준비와 작업 변경안을 제안한다. 사람이 Slack에서 승인한 변경만 같은 세션에서 즉시 반영한다.

## PM Agent

`heymoa`를 단일 Slack Gateway와 Orchestrator로 사용하고 전문 작업만 named Profile에 맡긴다.

- Slack 대화와 요청 분류
- 짧은 Notion·Linear·repo·`docs` 조회
- 여러 원본의 비교 작업을 `pm`, `repo`, `reviewer`에 명시적으로 위임
- Slack 승인 후 Notion·Linear 직접 실행
- 회의 전 수동 준비와 추후 Cron 실행

전문 Profile은 다음 조건에서 Kanban으로 사용한다.

- 장시간 코드 작업이나 PR review
- 독립된 메모리와 모델이 필요한 반복 업무
- 프로세스·sandbox 수준의 권한 분리가 필요한 작업
- 즉시 응답보다 재시도와 감사 기록이 중요한 백그라운드 업무

## 도구 연결

- Slack: [요청과 승인](../slack/README.md)
- Linear: [작업과 일정](../linear/README.md)
- Notion: [제품·회의 기록](../notion/README.md)
- GitHub·repo: [구현 근거](../github/README.md)

`heymoa`는 승인과 쓰기를 소유한다. `pm`은 Linear·Notion 읽기 비교, `repo`와 `reviewer`는 저장소·GitHub 읽기를 담당한다. Profile은 filesystem sandbox가 아니므로 작업 지침과 도구 범위를 함께 적용한다.

## 요청형 흐름

### 조회

1. 사용자가 `#heymoa-pm`의 최상위 메시지에서 mention 없이 요청한다.
2. 프로젝트·코드베이스 질문이면 current `docs/main` SHA를 고정하고 `INDEX.md`에서 시작한다.
3. 목표·사용자·기능·설계·계약·결정은 docs 원문을 먼저 읽는다. 구현 사실이 필요할 때만 코드 저장소와 Knowledge Graph로 교차 검증한다.
4. 담당자·상태·기한은 Linear, 특정 회의의 원문은 Notion을 먼저 읽는다.
5. 답변에 source 상태, docs main SHA, Git path 또는 외부 source URL을 포함한다.
6. 외부 데이터는 변경하지 않는다.

### 변경

1. PM Agent가 여러 원본을 읽고 변경안을 만든다.
2. 변경 대상을 Action ID로 나누고 Proposal Hash를 표시한다.
3. 사용자는 같은 스레드에서 승인, 수정 또는 보류한다.
4. 승인 후 원본 revision을 다시 확인한다.
5. 원본이 바뀌지 않았으면 PM Agent가 해당 MCP로 즉시 실행한다.
6. 성공한 Action, 실패한 Action과 대상 URL을 같은 스레드에 남긴다.

승인은 `승인 A1 A3 / P-83F1`처럼 대상과 Proposal Hash를 함께 적는다. 단순한 `승인`만으로 실행하지 않는다.

## 회의 전 준비

초기 2~3회는 Cron 없이 Slack에서 수동으로 실행한다. 입력과 결과가 안정된 뒤 회의 전 실행 시각을 정한다.

### 입력

- 마지막 회의 이후 Linear 이슈와 댓글 변경
- 각 repo의 commit, PR, 구현 문서 변경
- Notion 회의록·기획·멘토링 기록 변경
- 구현 근거는 있지만 Linear에 반영되지 않은 작업 후보
- 서로 충돌하거나 담당자·기한이 불명확한 항목

### 결과

- 구현 변경
- Linear 변경
- 문서 변경
- 원본 간 불일치
- 오늘 논의할 안건
- Notion과 Linear에 반영할 Action 제안

repo 변경만으로 Linear 이슈를 Done 처리하지 않는다. Linear 이슈 내용만으로 실제 회의 결정사항을 만들지 않는다. 불명확한 값은 채우지 않고 질문으로 남긴다.

## 지식 그래프 정기 실행

지식 그래프는 Slack 대화형 PM 업무와 분리한다. Hermes는 Slack Gateway에서 질의응답·승인·상태만 담당하고, 승인된 scheduler는 native `--no-agent --script`로 deterministic launcher를 호출한다. Codex는 disposable source checkout 분석과 staging만 수행하며, launcher/publisher가 validation·docs Git 발행을 소유한다.

cron 예시, clean runtime worktree, 03:00 Asia/Seoul, 수동 dry-run·3회 pilot gate, Git/Slack 최소 권한과 rollback 없는 복구는 [지식 그래프 운영](knowledge-graph/README.md)이 정본이다. 그 gate 전에는 push, PR, auto-merge와 `#공지` 전송을 하지 않는다. main 반영 확인 뒤에만 Hermes notifier가 결과를 보낼 수 있다.

## 승인 단계

### 초기

- 조회는 자동
- Notion 구조 생성은 승인
- Notion 내용 작성은 승인
- Linear 생성·수정은 승인
- repo는 읽기 전용

### 안정화 이후

- 승인된 템플릿으로 당일 빈 회의 페이지 자동 생성
- `AI 초안` 영역만 자동 갱신
- 사람이 작성하는 결정사항과 확정 작업은 보존
- Linear 변경은 계속 승인

## 일관성과 실패 처리

- 하나의 Proposal은 여러 읽기 원본을 사용할 수 있다.
- 쓰기는 Action과 대상 시스템 단위로 순서대로 실행한다.
- Notion과 Linear을 하나의 원자적 트랜잭션으로 취급하지 않는다.
- 성공한 Action과 실패한 Action을 Slack에 분리해 보고한다.
- Proposal Hash를 재실행 키로 사용해 이슈와 페이지의 중복 생성을 막는다.
- 승인 후 원본이 변경되면 실행을 중단하고 새 Proposal을 만든다.
- 자동 rollback은 하지 않는다. 실제 상태를 다시 읽고 후속 Action을 제안한다.

## Kanban 사용 기준

Kanban은 한 링크를 읽는 짧은 요청에는 사용하지 않는다. 다음 작업은 named Profile에 배정한다.

- Alert·Notion·Linear처럼 여러 원본을 비교하는 PM 분석
- repo 전체 분석
- PR·commit·검증 근거 review
- 실패 후 재시도가 필요한 백그라운드 작업

Profile 결과는 역할별 Agent 채널에 terminal 상태만 게시한다. 명령과 승인은 `#heymoa-pm`에서만 처리한다.

## 도입 순서

1. `#heymoa-pm` 생성, Bot 초대, 사용자·채널 allowlist 적용
2. `heymoa`, `pm`, `repo`, `reviewer`와 `heymoa-ops` board 생성
3. Linear·Notion MCP와 Slack Alert 읽기 연결
4. 역할별 Agent 채널과 서비스별 Alert 채널 연결
5. Notion 초기 구조 Proposal 생성과 승인
6. 회의 준비를 수동으로 2~3회 실행
7. 회의 전 Cron과 자동 회의 페이지 생성을 별도로 승인
8. 지식 그래프 dry-run과 수동 pilot 3회 증빙 후, 별도 Proposal로 publisher·notifier·cron을 활성화
