# Hermes PM 운영 모델

## 목표

Linear·Slack·Notion이 완전히 정형화되기 전부터 하나의 PM Agent가 현재 상태를 읽고 회의 준비와 작업 변경안을 제안한다. 사람이 Slack에서 승인한 변경만 같은 세션에서 즉시 반영한다.

## PM Agent

초기에는 `default` 프로필 하나를 PM Agent로 사용한다.

- Slack 대화와 요청 분류
- Notion·Linear·repo·`docs` 직접 조회
- 여러 원본의 비교와 변경 제안
- Slack 승인 후 Notion·Linear 직접 실행
- 회의 전 수동 준비와 추후 Cron 실행

대화형 요청을 `notion`, `delivery` 프로필에 Kanban으로 넘기지 않는다. 기본 dispatcher 대기와 추가 모델 실행 때문에 응답이 느려지고 문맥이 손실될 수 있기 때문이다.

전문 프로필은 다음 조건이 생겼을 때 추가한다.

- 장시간 코드 작업이나 PR review
- 독립된 메모리와 모델이 필요한 반복 업무
- 프로세스·sandbox 수준의 권한 분리가 필요한 작업
- 즉시 응답보다 재시도와 감사 기록이 중요한 백그라운드 업무

## 도구 연결

- Slack: [요청과 승인](../slack/README.md)
- Linear: [작업과 일정](../linear/README.md)
- Notion: [제품·회의 기록](../notion/README.md)
- GitHub·repo: [구현 근거](../github/README.md)

PM Agent는 필요한 MCP를 직접 사용한다. 프로필 분리 대신 각 MCP의 도구 include·exclude와 대상 범위로 권한을 제한한다.

## 요청형 흐름

### 조회

1. 사용자가 `#heymoa-pm`의 최상위 메시지에서 PM Agent를 mention한다.
2. PM Agent가 필요한 원본을 직접 조회한다.
3. 답변에 Notion URL, Linear URL, commit SHA와 파일 경로를 포함한다.
4. 외부 데이터는 변경하지 않는다.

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

Kanban은 대화형 PM 요청에 사용하지 않는다. 다음과 같은 장시간 작업에만 사용한다.

- repo 전체 분석
- 코드 작성·테스트·PR 준비
- 실패 후 재시도가 필요한 백그라운드 작업
- 여러 전문 프로필이 병렬로 수행하는 조사

회의 준비 Cron도 처음에는 PM Agent가 직접 실행한다. 처리 시간이 실제 운영에서 문제가 될 때만 하위 작업을 Kanban으로 분리한다.

## 도입 순서

1. `#heymoa-pm` 생성, Bot 초대, 사용자·채널 allowlist 적용
2. `default` 프로필에 PM Skill과 필요한 읽기·쓰기 MCP 연결
3. Linear MCP 도구 범위 축소
4. Notion 연결과 대상 상위 페이지 지정
5. Notion 초기 구조 Proposal 생성과 승인
6. 회의 준비를 수동으로 2~3회 실행
7. 회의 전 Cron과 자동 회의 페이지 생성을 별도로 승인
8. 코드 작업이 필요해지면 `coder` 프로필과 Kanban을 설계
