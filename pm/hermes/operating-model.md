# Hermes PM 운영 모델

## 목표

Linear·Slack·Notion이 완전히 정형화되기 전부터 Hermes가 현재 상태를 읽고 회의 준비와 작업 변경안을 제안하게 한다. 초기에는 사람이 Slack에서 승인한 변경만 반영하고, 반복 패턴이 안정되면 낮은 위험의 초안 생성을 자동화한다.

## 프로필

### `default`: PM Coordinator

- Slack 대화와 요청 분류
- Notion·Linear·repo의 읽기와 교차 분석
- 변경 제안과 Action Hash 생성
- 승인 후 담당 프로필에 Kanban 작업 전달
- 외부 시스템 직접 쓰기 금지

### `notion`: Knowledge Curator

- 지정된 HeyMoa 상위 페이지 안에서 페이지와 데이터베이스 생성
- 회의록·멘토링 기록·결정사항 정리
- 승인된 실행 패킷만 반영
- 페이지 삭제, 공유 권한 변경, 범위 밖 이동 금지

### `delivery`: Work Operator

- Linear 이슈 생성·수정·댓글 작성
- 상태·담당자·기한·기존 라벨 연결
- 추후 Calendar 일정 생성·수정
- 삭제, PR merge·review 승인, workspace·team·release 관리 금지

### 추후 `coder`

코드 변경, 테스트, commit, PR 생성·리뷰가 실제 범위가 될 때 추가한다. 현재 repo 접근은 구현 근거를 읽는 용도로만 사용한다.

프로필은 파일시스템 sandbox가 아니다. 코드 쓰기를 허용할 때는 별도 worktree 또는 격리된 terminal backend를 사용한다.

## Slack 운영

### 채널

- `#heymoa-alerts`: 기존 모니터링 Alert만 유지한다.
- `#heymoa-ops`: Hermes 요청, 제안, 승인, 완료 알림을 모은다.
- 역할별 채널과 프로필별 Slack Bot은 만들지 않는다.
- Slack Gateway는 `default` 프로필 하나만 실행한다.

운영 채널에서는 최상위 메시지마다 새 작업을 시작하고 모든 후속 대화는 해당 스레드에서 이어간다. 세 명의 허용 사용자만 접근하며 스레드는 공동 세션으로 사용한다.

권장 설정은 다음과 같다. 채널 ID는 채널 생성 후 실제 값으로 설정한다.

```yaml
group_sessions_per_user: false

slack:
  require_mention: true
  strict_mention: false
  allowed_channels:
    - "C_HEYMOA_OPS"
  unauthorized_dm_behavior: "ignore"
  channel_skill_bindings:
    - id: "C_HEYMOA_OPS"
      skills:
        - heymoa-pm

platforms:
  slack:
    reply_to_mode: "all"
    extra:
      reply_in_thread: true
      reply_broadcast: false

display:
  platforms:
    slack:
      live_status: "verb"
```

DM은 개인 조회와 초안 작성에만 사용한다. 외부 쓰기 승인과 실행은 `#heymoa-ops` 스레드에 남긴다.

## 요청형 흐름

### 조회

1. 사용자가 최상위 메시지에서 `@Hermes`를 mention한다.
2. `default`가 필요한 원본을 조회한다.
3. 답변에 Notion URL, Linear URL, commit SHA와 파일 경로를 포함한다.
4. 외부 데이터는 변경하지 않는다.

### 변경

1. `default`가 여러 원본을 읽고 변경안을 만든다.
2. 변경 대상을 Action ID로 나누고 Proposal Hash를 표시한다.
3. 사용자는 같은 스레드에서 승인, 수정 또는 보류한다.
4. 승인 후 원본의 `updatedAt`, `last_edited_time`, commit SHA를 다시 확인한다.
5. 원본이 바뀌지 않았으면 `notion` 또는 `delivery` Kanban 작업을 생성한다.
6. 담당 프로필이 실행 결과와 생성된 링크를 기록한다.
7. Kanban 완료·차단·실패 알림이 원래 Slack 스레드에 전달된다.

승인은 `승인 A1 A3 / P-83F1`처럼 대상과 Proposal Hash를 함께 적는다. 단순한 `승인`만으로 실행하지 않는다.

## 회의 전 준비

초기 2~3회는 Cron 없이 Slack에서 수동으로 실행한다. 입력과 결과가 안정된 뒤 회의 전 실행 시각을 정한다.

### 입력

- 마지막 회의 이후 Linear 이슈와 댓글의 변경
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

## Notion 초기 구조

초기 구조는 하나의 HeyMoa 상위 페이지와 회의록 데이터베이스로 제한한다.

```text
HeyMoa
├── 제품 개요
├── 회의록
├── 멘토링 기록
└── 결정·운영 원칙
```

회의록 데이터베이스에는 제목, 날짜, 유형, 상태, 관련 Linear 링크만 둔다. 별도의 Task 데이터베이스는 만들지 않는다. 작업의 원본은 Linear다.

구조 변경은 매일 자동 실행하지 않는다. Hermes가 현재 페이지와 속성을 읽고 생성·변경할 구조를 미리 보여준 뒤 명시적 승인을 받아 한 번 적용한다.

## 권한

초기에는 업무에 필요한 쓰기를 열고 파괴적이거나 범위 밖인 도구만 제외한다.

### Linear 허용

- 이슈·댓글·상태·기존 라벨·프로젝트·팀원 조회
- 이슈 생성·수정
- 댓글 생성·수정
- 상태·담당자·기한·기존 라벨 변경

### Linear 제외

- 모든 delete 도구
- 첨부파일 업로드
- 새로운 라벨 생성
- Linear 문서, 프로젝트, release, milestone 생성·수정
- diff 댓글·review·merge
- workspace와 team 관리

### Notion 허용

- 지정된 HeyMoa 상위 페이지의 검색과 조회
- 하위 페이지·데이터베이스 생성
- 승인된 페이지와 속성 수정
- Linear·repo 근거 링크 삽입

### Notion 제외

- 삭제·archive
- 공유와 권한 변경
- 지정 범위 밖 이동·수정
- 기존 속성 삭제
- 사람이 작성한 확정 영역 덮어쓰기

MCP는 프로필별 `tools.include` 또는 `tools.exclude`로 필요한 도구만 모델에 노출한다. 단순한 Prompt 지시는 권한 경계로 간주하지 않는다.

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
- 자동 rollback은 하지 않는다. 생성된 링크와 실제 상태를 기준으로 후속 Action을 제안한다.

## 도입 순서

1. 운영 채널 생성, Bot 초대, 사용자·채널 allowlist 적용
2. `default`, `notion`, `delivery` 프로필 생성
3. `default`에 Kanban과 읽기 도구 연결
4. Linear MCP 도구 범위 축소
5. Notion 연결과 대상 상위 페이지 지정
6. Notion 초기 구조 Proposal 생성과 승인
7. 회의 준비를 수동으로 2~3회 실행
8. 회의 전 Cron과 자동 회의 페이지 생성을 별도로 승인
