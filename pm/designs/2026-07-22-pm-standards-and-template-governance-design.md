# PM 규약·템플릿 통합 관리 설계

- 날짜: 2026-07-22
- 상태: 설계 승인
- 범위: Notion, Linear, Slack, GitHub의 문서·템플릿·convention과 변경 관리

## 1. 목표

분산된 도구의 데이터를 한곳으로 복제하지 않고, `pm/`을 규약과 템플릿의 단일 원본으로 사용한다. 실제 Notion·Linear·Slack·GitHub 설정과 양식은 승인된 원본의 배포 사본으로 관리한다.

통일할 대상은 다음 세 가지다.

1. 각 도구가 소유하는 정보
2. 도구 사이를 연결하는 `APP-{번호}`와 원본 URL
3. 템플릿 변경·검토·적용·폐기 절차

## 2. 원칙

- Notion은 왜 만드는지, 무엇을 만들지와 결정 이유를 소유한다.
- Linear는 담당자, 우선순위, cycle, 상태, 일정과 의존성을 소유한다.
- Slack은 사람의 요청, 변경 Proposal, 승인과 실행 결과를 소유한다.
- GitHub와 각 repo는 구현, review, 테스트와 CI 근거를 소유한다.
- `docs/contracts`는 교차 서비스 interface와 원본·mirror 방향을 소유한다.
- 같은 상태를 두 도구에서 함께 관리하지 않고 원본 URL만 연결한다.
- `pm/` 밖에서 먼저 바뀐 플랫폼 양식은 원본으로 인정하지 않고 drift로 처리한다.
- 초기에는 자동 생성기나 배포기를 만들지 않는다.

## 3. 문서 구조

```text
pm/
├── README.md
├── standards.md
├── notion/
│   ├── README.md
│   └── templates/
│       ├── current-mvp.md
│       ├── decision.md
│       ├── meeting.md
│       └── mentoring.md
├── linear/
│   ├── README.md
│   └── templates/
│       ├── work.md
│       ├── bug.md
│       └── project-update.md
├── slack/
│   ├── README.md
│   └── templates/
│       ├── pm-request.md
│       ├── meeting-brief.md
│       ├── action-proposal.md
│       └── action-result.md
└── github/
    ├── README.md
    ├── conventions.md
    └── templates/
        ├── pull-request.md
        ├── implementation-evidence.md
        └── review.md
```

- `pm/README.md`: 전체 운영 경계, 공통 연결 흐름과 적용 순서
- `pm/standards.md`: Template Registry, 버전, 변경·배포·폐기 규칙
- 각 도구의 `README.md`: 책임, convention, 상태와 권한 규칙
- 각 `templates/` 파일: 플랫폼에 복사할 canonical 양식 하나
- `github/conventions.md`: 공통 Git 전략과 repo별 예외

기존 운영 검토 내용은 각 `README.md`에 보존하고, 실제 양식은 템플릿마다 독립 파일로 분리한다. Template ID와 파일은 일대일로 대응하며 여러 템플릿을 한 파일에 합치지 않는다.

## 4. Template Registry

`pm/standards.md`는 다음 열을 가진 표 하나로 관리한다.

| 필드 | 규칙 |
|---|---|
| Template ID | 변경되지 않는 영문 대문자 식별자 |
| Version | 구조나 사용법이 바뀔 때 증가하는 정수 |
| Status | `draft`, `active`, `deprecated` 중 하나 |
| Source | `pm/` 안의 원본 파일과 제목 |
| Applied to | 실제 플랫폼 위치 또는 repo 경로 |
| Applied version | 각 대상에 마지막으로 반영한 버전 |
| Owner | 내용과 배포 결과를 확인할 한 명 |

오탈자와 링크 수정은 버전을 올리지 않는다. 필드 추가·삭제, 상태 의미, 승인 방식, 필수 입력처럼 사용자가 따라야 할 행동이 바뀌면 버전을 1 올린다.

초기 Template ID는 다음으로 제한한다.

- `NOTION-MVP`
- `NOTION-DECISION`
- `NOTION-MEETING`
- `NOTION-MENTORING`
- `LINEAR-WORK`
- `LINEAR-BUG`
- `LINEAR-PROJECT-UPDATE`
- `SLACK-PM-REQUEST`
- `SLACK-MEETING-BRIEF`
- `SLACK-ACTION-PROPOSAL`
- `SLACK-ACTION-RESULT`
- `GITHUB-PR`
- `GITHUB-IMPLEMENTATION-EVIDENCE`
- `GITHUB-REVIEW`

각 템플릿 파일의 첫 부분에는 다음 메타데이터만 둔다.

```markdown
# [템플릿 이름]

- Template ID: `LINEAR-WORK`
- Version: 1
- Status: active
```

실제 적용 URL, 적용 버전과 Owner는 자주 바뀌므로 템플릿 본문에 복제하지 않고 Registry에서만 관리한다.

## 5. Notion 규약과 템플릿

### 목표 구조

```text
ASM 팀 - minswon
├── 현재 MVP                 # 신규 단일 페이지
├── 제품·결정 기록           # 기존 기록 DB 재사용
├── 회의록                   # 기존 DB와 개선된 템플릿 사용
└── 정기 멘토링              # 기존 DB와 개선된 템플릿 사용
```

- 새로 만드는 문서는 `현재 MVP` 페이지 하나다.
- 기존 `기록` DB는 새 DB를 만들지 않고 `제품·결정 기록` 역할로 정리한다.
- 기존 `회의록`과 `정기 멘토링` DB는 속성과 템플릿만 보강한다.
- 별도 Task DB, Agent 전용 DB와 Notion 내부 규약 사본을 만들지 않는다.
- `개발실`의 비밀정보는 회전 후 제거하고 저장 위치와 접근 절차만 남긴다.

### 필수 문서

- `현재 MVP`: 현재 범위, 제외 범위와 성공 기준의 단일 원본
- `결정 기록`: 결정, 이유, 대안, 영향과 관련 원본
- `회의록`: 안건, 결정, 보류와 작업 후보
- `멘토링 기록`: 멘토 권고, 팀의 채택 여부와 검증할 가설

### Convention

- 제목은 `[YYYY-MM-DD] 유형 - 주제`로 쓴다.
- 현재 작업 상태와 담당자를 Notion 체크박스로 계속 관리하지 않는다.
- 확정 작업에는 Linear URL을 남긴다.
- 구현 설명은 GitHub·repo 또는 `docs` 링크와 제품 영향만 남긴다.
- Hermes는 `AI 초안` 영역만 갱신한다.
- `결정사항`과 사람이 확정한 내용은 자동으로 덮어쓰지 않는다.
- Notion에는 비밀번호, token, OAuth secret과 서버 비밀정보를 저장하지 않는다.

### 최소 속성

- 회의록: `유형`, `상태`, `날짜`, `관련 Linear`
- 멘토링: `멘토`, `상태`, `날짜`, `관련 결정`
- 제품·결정 기록: `유형`, `상태`, `검토일`

## 6. Linear 운영 규약

### 구조

```text
Team: App
└── Project: HeyMoa MVP 개발
    └── Parent issue: 사용자 결과 단위
        └── Sub-issue: 한 사람이 1~3일 안에 끝낼 구현 단위
```

- 서비스별 Team이나 Project를 추가하지 않는다.
- Parent issue 담당자는 전체 결과와 하위 작업 누락을 책임진다.
- Sub-issue 담당자는 실제 실행을 책임진다.
- 한 이슈의 최종 책임자는 한 명이다. 공동 작업은 하위 이슈와 댓글로 표현한다.

### 상태

| 상태 | 진입 조건 | 완료·이동 조건 |
|---|---|---|
| `Backlog` | 아직 약속하지 않은 작업 후보 | 범위·담당·완료 조건이 정해지면 `Todo` |
| `Todo` | 담당자, 우선순위, 완료 조건과 cycle이 확정됨 | 실제 작업을 시작하면 `In Progress` |
| `In Progress` | 담당자가 작업 중이고 branch 또는 작업 근거가 있음 | PR·문서 결과가 나오면 `In Review` |
| `In Review` | 결과물과 검증 근거가 있음 | 완료 조건을 확인하면 `Done` |
| `Done` | 완료 조건, 구현 링크와 검증 결과가 확인됨 | 종료 |
| `Duplicate` | 원본 이슈가 관계로 연결됨 | 종료 |
| `Canceled` | 중단 이유가 댓글에 기록됨 | 종료 |

별도 `Blocked` 상태를 추가하지 않는다. blocker 관계와 다음 댓글을 사용한다.

```text
Blocked by: APP-00
원인:
해제 조건:
확인 담당:
다음 확인일:
```

### Cycle

- 1주 cycle을 월요일에 시작한다.
- 월요일 13시 회의에서 이번 cycle의 약속 작업을 확정한다.
- 금요일 13시 회의에서 완료, 이월과 다음 cycle 후보를 검토한다.
- `Todo`, `In Progress`, `In Review`는 현재 cycle에 포함한다.
- `Backlog`는 cycle에 넣지 않는다.
- cycle 중 새 작업은 기존 약속 작업과 교체할 때만 추가한다.
- 이월 시 원인과 남은 범위를 댓글로 기록한다.
- 첫 2개 cycle은 완료량을 측정하고, 이후 최근 3개 cycle의 평균 완료 점수를 다음 cycle 상한으로 사용한다.

### 업무분장과 WIP

- 담당자 한 명의 `In Progress`는 원칙적으로 1개다.
- 담당자 없는 `Todo`는 허용하지 않는다.
- Sub-issue는 1~3일, 최대 5점으로 제한한다.
- 5점을 넘으면 독립적으로 검증 가능한 구현 경계로 나눈다.
- 업무량은 전체 할당 수가 아니라 현재 cycle 점수와 진행 중 이슈로 판단한다.
- 긴급 장애가 아니면 새 작업보다 진행 중 작업 완료를 우선한다.

### Estimate

| 점수 | 기준 |
|---|---|
| 1 | 반나절 이하, 범위 명확 |
| 2 | 하루 내 |
| 3 | 2~3일, 작은 불확실성 |
| 5 | 최대 허용 크기, 분리 가능성 검토 |

Estimate는 정밀 시간 예측이 아니라 cycle 용량과 업무 쏠림을 확인하는 값이다.

### Priority

| 우선순위 | 기준 |
|---|---|
| Urgent | 운영 장애, 보안 문제, 당일 업무를 막는 문제 |
| High | 현재 MVP 목표 달성에 필수 |
| Medium | 이번 목표에 유용하지만 대체 가능 |
| Low | 개선, 정리와 탐색 |
| No priority | 아직 평가하지 않은 Backlog |

`Todo`로 이동할 때는 우선순위를 지정한다.

### Deadline

- Project에는 목표일을 둔다.
- cycle에 들어간 이슈의 기본 약속 기한은 cycle 종료일이다.
- 외부 일정이나 선행 작업으로 더 이른 날짜가 필요할 때만 이슈 Due date를 설정한다.
- Parent issue의 Due date는 마지막 필수 Sub-issue보다 빠를 수 없다.
- 기한 위험은 당일 13시 회의 전에 이유와 새 예상일을 댓글로 기록한다.
- 같은 Due date를 모든 이슈에 복사하지 않는다.

### Label

- 저장소 축: `heymoa-web`, `heymoa-server`, `heymoa-ai`
- 작업 성격 축: `Feature`, `Bug`, `Improvement`
- 여러 저장소를 바꾸면 저장소 라벨은 여러 개를 사용할 수 있다.
- 작업 성격은 하나만 선택한다.
- `urgent`, `blocked`, `meeting`, 사람 이름 라벨은 만들지 않는다.

### 필수 템플릿

- 일반 작업 이슈
- 버그 이슈
- 프로젝트 상태 업데이트

작업 이슈에는 배경·원문, 목표·범위, 완료 조건, 담당·cycle·estimate, 대상 repo, 구현·검증 근거를 포함한다. 버그에는 재현 조건과 기대·실제 결과를 추가한다.

## 7. Slack 규약과 템플릿

### 목표 채널 구조

| 채널 | 역할 | 조치 |
|---|---|---|
| `#heymoa-pm` | 사람의 요청, 회의 브리프, Proposal, 승인과 결과 | 사람이 새로 생성하고 Hermes Bot 초대 |
| `#linear` | Linear·GitHub 원본 이벤트 알림 | 기존 채널 재사용 |
| `#알림` | 장애, 배포와 Hermes Gateway 상태 | 기존 채널 재사용 |

- 새 채널은 `#heymoa-pm` 하나만 만든다.
- `#hermes-nortify`의 Gateway 상태를 `#알림`으로 옮긴 뒤 사람이 보관 여부를 결정한다.
- `#배포-로그`는 실제 배포 기록으로 복구하거나 사람이 보관한다.
- Notion, GitHub와 Agent 역할별 채널을 추가하지 않는다.
- 개별 작업은 새 채널이 아니라 `#heymoa-pm`의 스레드로 분리한다.

### 필수 템플릿

- PM 요청
- 회의 전 브리프
- Action Proposal
- 승인·수정·보류
- 실행 결과와 실패 보고

### Convention

- 최상위 메시지 하나를 작업 하나로 사용한다.
- 후속 질문, Proposal, 승인과 결과는 같은 스레드에 둔다.
- 쓰기 승인은 Action ID와 Proposal Hash를 함께 지정해야 유효하다.
- 알림 채널에서는 Hermes PM 요청과 승인을 처리하지 않는다.
- 장문 원문을 복사하지 않고 Notion·Linear·GitHub URL과 요약만 남긴다.
- Slack 승인만으로 원본 상태가 바뀐 것으로 간주하지 않는다. 승인된 결과를 원본 도구에 반영해야 완료다.

## 8. GitHub 규약과 템플릿

### 공통 Convention

- canonical backlog는 Linear다. GitHub Issue를 같은 제품 작업의 이중 원장으로 사용하지 않는다.
- branch는 `<type>/app-<번호>/<ascii-slug>`로 쓴다.
- commit은 Conventional Commits를 사용한다.
- PR 제목은 `[APP-번호] 제목`으로 쓴다.
- PR 본문은 `Related Linear`, `Summary`, `Verification`, `Impact`, `Notes`를 포함한다.
- 기본 merge 전략은 squash merge다.
- PR, merge commit과 검증 결과를 Linear에 역링크한다.
- 계약 변경은 관련 `docs/contracts` commit SHA를 남긴다.

### Commit type

- `feat`: 사용자 또는 운영 기능
- `fix`: 버그 수정
- `docs`: 문서만 변경
- `refactor`: 동작 변화 없는 구조 변경
- `test`: 테스트만 변경
- `chore`: 도구, 설정과 유지보수
- `ci`: CI workflow 변경

commit subject에는 무엇을 했는지 쓰고 담당자, 일정과 긴 설명을 넣지 않는다. APP 키는 branch와 PR에 필수이며 commit에는 선택이다.

### Repo profile

공통 규칙을 복제하지 않고 다음 예외만 repo별로 기록한다.

- 기본 branch
- 검증 명령
- 필수 CI
- merge 대상 branch
- 배포 또는 계약 sync 조건

web, server, ai의 도구별 검증 명령은 다를 수 있지만 Linear 연결과 PR 근거 형식은 같아야 한다. production 영향이 있는 infra 변경과 계약 변경은 PR을 사용한다.

### 필수 템플릿

- PR 본문
- 구현·검증 근거
- review 결과

## 9. 변경·배포 흐름

1. Linear 이슈에 규약 변경 이유, 영향과 적용 대상을 기록한다.
2. `<type>/app-<번호>/<ascii-slug>` branch에서 `pm/` 원본과 Template Registry를 수정한다.
3. GitHub PR에서 내용, 호환성, 링크와 적용 범위를 검토한다.
4. merge된 버전을 배포 후보로 본다.
5. Notion·Linear·Slack 외부 쓰기는 Slack Action Proposal로 제안한다.
6. 승인된 대상만 반영한다.
7. 실제 URL, 적용 버전과 성공·실패를 Registry와 Linear 이슈에 기록한다.

PR merge는 원본 규약의 승인이며 Slack Proposal은 외부 플랫폼 쓰기 승인이다.

## 10. Drift와 실패 처리

- 플랫폼 사본이 원본과 다르면 자동으로 덮어쓰지 않는다.
- 현재 사본을 다시 읽고 차이를 Slack Proposal에 포함한다.
- 일부 대상만 성공하면 성공한 대상의 적용 버전만 갱신한다.
- 자동 rollback하지 않고 Git의 마지막 active 버전을 기준으로 후속 Proposal을 만든다.
- 폐기한 템플릿은 삭제하지 않고 `deprecated`로 남긴다.
- 사람이 작성한 Notion 확정 영역과 기존 Linear 이슈 본문은 자동 교체하지 않는다.

## 11. 회의 운영과 연결

### 회의 전

각 담당자는 13시 회의 전에 Linear 상태, blocker, 기한 위험과 PR·문서 링크를 갱신한다. PM Agent는 변경과 원본 간 불일치만 Slack 회의 브리프로 요약한다.

### 회의 중

다음 순서로 확인한다.

1. 막힌 작업
2. 기한 위험
3. `In Review`
4. 새로 할당할 `Todo`
5. 새 Urgent 작업

사람은 Notion에 결정과 작업 후보를 기록하고 Slack에서 외부 쓰기 Action을 승인한다.

### 회의 후

승인된 작업만 Linear에 생성·수정하고 Notion 회의록에 Linear URL을 역링크한다. 성공과 실패 Action은 Slack에서 분리해 보고한다.

## 12. 검증

초기에는 별도 검사기와 자동 배포기를 만들지 않는다. PR에서 다음을 확인한다.

- Markdown 상대 링크가 존재하는가
- Template ID가 중복되지 않는가
- Registry의 Source와 실제 제목이 일치하는가
- 필수 제목과 속성이 빠지지 않았는가
- Applied version과 플랫폼 사본의 구조가 일치하는가
- 문서 사이의 승인 원장과 정보 소유권이 충돌하지 않는가

같은 누락이 반복될 때만 Python 표준 라이브러리 기반의 작은 검사기를 추가한다.

## 13. 범위 제외

- 플랫폼 템플릿 자동 생성·배포기
- Notion·Linear·Slack의 즉시 수정
- Slack 채널 생성·이름 변경·보관
- 새 Linear Team·Project·상태·라벨 생성
- 여러 Hermes 전문 프로필과 Kanban
- GitHub branch protection과 repository 설정의 즉시 변경

실제 플랫폼 반영은 원본 문서와 구현 계획을 별도로 승인한 뒤 수행한다.

## 14. 완료 조건

- 모든 관리 대상 양식이 Template Registry에 등록된다.
- 각 도구 README가 책임과 convention을, `templates/`의 개별 파일이 실제 양식을 소유한다.
- Linear issue의 상태·cycle·priority·deadline·estimate·업무분장 규칙이 모호하지 않다.
- GitHub branch·commit·PR·merge·검증 규칙과 repo별 예외가 분리돼 있다.
- 원본 변경부터 플랫폼 적용 결과까지 하나의 APP 이슈로 추적할 수 있다.
- 자동화가 실패해도 어느 문서와 상태가 원본인지 판단할 수 있다.
