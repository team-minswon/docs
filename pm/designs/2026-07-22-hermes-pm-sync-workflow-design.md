# Hermes PM 연동·동기화 워크플로우 설계

- 날짜: 2026-07-22
- Linear: APP-93
- 승인 창구: Slack `#heymoa-pm`
- 원칙: 원본은 복제하지 않고 링크로 연결한다.

## 목표

Slack 요청 하나로 Hermes가 Notion·Linear·repo를 조회하고, 사람이 승인한 변경만 실행한 뒤 결과 링크를 같은 스레드에 돌려준다. 첫 단계에서는 수동 요청으로 회의록과 Linear 이슈의 왕복 연결을 재현한다.

## 범위

### 포함

- Notion 회의록에서 작업 후보를 찾아 Linear 이슈를 생성하거나 수정
- Linear 이슈를 근거로 Notion 회의 준비 초안을 생성하거나 수정
- Notion과 Linear에 서로의 URL 기록
- Slack 스레드에서 Proposal 제시, 선택 승인, 실행 결과 보고
- 원본 변경 감지, 중복 방지와 부분 실패 복구

### 제외

- Cron, n8n, 별도 Adapter, 큐와 실행 이력 DB
- 완전한 양방향 실시간 동기화
- 삭제, 권한 변경, 비밀정보 접근과 repo 쓰기
- Gmail, Google Drive와 Calendar 연동
- 새 템플릿 추가

## 역할과 원본

| 대상 | 책임 |
|---|---|
| Slack | 요청, Proposal, 승인, 실행 결과 |
| Notion | 회의 내용, 제품 결정과 이유 |
| Linear | 작업의 담당자, 기한, Cycle, 우선순위와 상태 |
| GitHub·repo | 구현, PR과 검증 근거 |
| Hermes | 원본 조회, 차이 비교와 승인된 변경 실행 |

Hermes는 자체 원장을 만들지 않는다. 자동화가 멈춰도 Notion과 Linear의 원본과 상호 링크만으로 현재 상태를 찾을 수 있어야 한다.

## 선행 조건

- `soma` Hermes Gateway가 `#heymoa-pm`에서 mention과 thread reply를 처리한다.
- Hermes의 Linear MCP 연결이 읽기·쓰기에 성공한다.
- Hermes의 Notion MCP OAuth를 완료하고 대상 `❇️ 회의록` DB에 접근할 수 있다.
- Notion의 `인증정보` 페이지와 비밀정보는 조회 대상에서 제외한다.
- 기존 [Notion 기록 양식](../notion/templates/note.md), [Linear 이슈 양식](../linear/templates/issue.md), [Slack PM 스레드 양식](../slack/templates/pm-thread.md)을 사용한다.

## 공통 요청·승인 규약

요청자는 최상위 메시지에 원하는 결과와 원본 URL 또는 `APP-번호`만 남긴다.

```text
@Hermes 회의 결과를 Linear에 반영해줘
https://notion.so/...
```

Hermes는 읽기 후 쓰기 Action만 제안하고 멈춘다.

```text
P-83F1
A1. Linear 이슈 생성
A2. Notion 다음 작업에 Linear 링크 추가

승인 A1 A2 / P-83F1
```

- Action ID는 제안 순서대로 `A1`, `A2`를 사용한다.
- Proposal ID는 대상 URL, 변경 전후 값과 원본 수정 시각을 정규화한 문자열의 SHA-256 앞 4자리를 사용한다.
- 일반적인 `승인`은 실행 권한이 아니다.
- 일부 Action만 승인할 수 있으며 승인하지 않은 Action은 실행하지 않는다.
- 승인 직전 대상 원본을 다시 읽고 수정 시각이나 값이 달라졌으면 실행하지 않고 새 Proposal을 만든다.

## 회의록에서 Linear로

1. Hermes가 Notion 회의록의 `결정`과 `다음 작업`을 읽는다.
2. 각 작업에 연결된 `APP-번호`와 Linear URL을 먼저 확인한다.
3. 링크가 없으면 Notion URL과 핵심 제목으로 기존 Linear 이슈를 검색한다.
4. 기존 이슈가 있으면 필요한 필드와 본문 변경만 제안하고, 없으면 생성 Action을 제안한다.
5. 승인 후 Linear 이슈의 `링크 / Notion`에 원문 URL을 넣는다.
6. Linear 반영이 성공하면 Notion `다음 작업`에 담당자와 Linear URL을 넣는다.
7. 같은 Slack 스레드에 성공·실패 Action과 양쪽 URL을 보고한다.

Notion의 작업 문장을 Linear에 그대로 복사하지 않는다. `이유 / 범위 / 완료 조건 / 링크`로만 정리하고 담당자, 기한, Cycle, 우선순위와 상태는 Linear 필드를 사용한다.

## Linear에서 회의록으로

1. 사용자가 `@Hermes APP-번호 기준으로 오늘 회의 준비해줘`라고 요청한다.
2. Hermes가 이슈의 상태, 담당자, 기한, 댓글과 연결된 PR·문서 근거를 읽는다.
3. 당일 Notion 회의록을 찾는다. 없으면 기존 기록 양식으로 새 페이지 생성 Action을 제안한다.
4. `핵심 내용`에는 변경·불일치·결정이 필요한 질문만 제안한다.
5. `결정`은 사람이 확정한 내용만 유지하고 Hermes가 추론해 채우지 않는다.
6. `다음 작업`에는 Linear URL을 연결하되 Linear 상태를 Notion 체크박스로 복제하지 않는다.
7. 승인 후 반영 결과와 Notion URL을 Slack 스레드에 보고한다.

## 중복과 재실행

- Notion에 Linear URL이 있거나 Linear에 같은 Notion URL이 있으면 새 항목을 만들지 않는다.
- 제목 유사도만으로 같은 작업이라고 확정하지 않는다. 후보가 여러 개면 질문한다.
- 동일 요청을 다시 실행하면 이미 연결된 Action은 완료로 보고하고 누락된 Action만 제안한다.
- Proposal ID는 승인 대상을 고정하기 위한 값이며 별도 실행 원장을 대신하지 않는다.

## 실패 처리

- 필수 원본을 읽지 못하면 쓰기 Proposal을 만들지 않고 연결 실패를 보고한다.
- 쓰기는 Action 단위로 순차 실행한다.
- Linear 성공 후 Notion 실패처럼 부분 성공이 발생하면 성공 결과를 되돌리지 않는다.
- 다음 요청에서는 실제 원본을 다시 읽고 실패한 연결만 새 Action으로 제안한다.
- 담당자, 기한이나 완료 조건이 불명확하면 값을 만들지 않고 질문으로 전환한다.

## 재현 시나리오

### 조회 검증

1. 기존 Notion 회의록 URL로 작업 후보 조회를 요청한다.
2. Hermes가 원본 링크와 함께 후보만 반환하는지 확인한다.
3. Notion과 Linear에 변경이 없는지 확인한다.

### 회의록 → Linear 검증

1. 실제 회의록 한 건에 `다음 작업` 하나를 짧게 작성한다.
2. Slack에서 Linear 반영을 요청한다.
3. 생성과 역링크 Action 중 생성 Action만 먼저 승인한다.
4. 생성된 이슈의 Notion URL과 Linear 필드를 확인한다.
5. 역링크 Action을 새 Proposal로 승인하고 Notion의 Linear URL을 확인한다.

### Linear → 회의록 검증

1. 생성된 `APP-번호`로 회의 준비를 요청한다.
2. Notion 변경 Proposal만 생성되는지 확인한다.
3. 승인 후 `핵심 내용`과 `다음 작업`에 원본 링크가 남는지 확인한다.
4. 같은 요청을 반복하고 신규 이슈나 중복 링크가 생기지 않는지 확인한다.

## 완료 조건

- Slack 조회 요청은 Notion과 Linear을 변경하지 않는다.
- 정확한 Action과 Proposal ID 승인만 쓰기를 실행한다.
- 회의록과 Linear 이슈가 서로의 URL로 연결된다.
- 동일 요청을 반복해도 중복 이슈나 중복 링크가 생기지 않는다.
- 부분 실패가 성공과 실패로 구분되어 같은 Slack 스레드에 남는다.
- 기존 템플릿 3개 외에 작성 양식이 늘어나지 않는다.
- 수동 왕복 흐름을 실제 회의록 한 건으로 재현할 수 있다.
