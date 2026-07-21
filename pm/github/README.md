# GitHub·repo 운영

## 책임

GitHub와 각 repo는 실제 구현과 검증 결과의 원본이다.

- commit과 변경 파일
- PR과 review 상태
- 저장소 내부 구현 문서
- 테스트·빌드 결과
- Linear과 Notion이 참조할 구현 근거

제품 범위와 일정은 repo에서 결정하지 않는다.

## 초기 접근

초기 PM Agent는 repo를 읽기 전용으로 사용한다.

- 마지막 회의 이후 commit 조회
- 변경된 문서와 주요 구현 파일 요약
- Linear 이슈 ID가 포함된 commit·branch·PR 연결
- 구현됐지만 이슈나 회의록에 연결되지 않은 후보 탐지
- 테스트 결과가 있는지 확인

코드 수정, commit, push, branch 생성, PR 생성과 review는 초기 범위에서 제외한다.

## 근거 형식

Hermes가 Notion 또는 Linear에 구현 근거를 전달할 때 다음 값을 포함한다.

```markdown
- repository: [저장소]
- branch: [브랜치]
- commit: [SHA]
- path: [파일 경로]
- change: [확인된 변경 요약]
- verification: [테스트·빌드 결과 또는 확인되지 않음]
- link: [GitHub URL 또는 로컬 근거]
```

commit 메시지만 읽고 구현 완료를 판단하지 않는다. 실제 diff, 관련 파일과 검증 결과를 함께 확인한다.

## PM 연결 규칙

- repo 변경은 Linear 이슈의 상태 변경 근거가 아니라 제안 근거다.
- PR이 생성돼도 완료 조건이 충족됐는지는 별도로 확인한다.
- Notion에는 구현 세부를 복사하지 않고 repo 링크와 제품 영향만 적는다.
- Linear에는 관련 commit·PR 링크와 검증 결과만 적는다.
- Linear 이슈 ID가 없는 변경은 회의 전 `미연결 구현`으로 보고한다.

## 권한

### 허용

- 저장소·branch·commit·diff·PR 조회
- 파일과 repo 문서 읽기
- 테스트 결과와 CI 상태 조회

### 제외

- 코드와 문서 파일 수정
- commit, push, force push
- branch와 tag 생성·삭제
- PR 생성·merge·review 제출
- GitHub Issue 생성
- repository 설정과 권한 변경

코드 작업이 필요해지면 별도 `coder` 프로필과 worktree, 검증 명령, PR 승인 절차를 먼저 정의한다.

## 현재 상태

2026-07-21 홈서버에는 다음 checkout이 있다.

- `/home/soma/Project/heymoa-web`
- `/home/soma/Project/heymoa-server`
- `/home/soma/Project/heymoa-ai`

공통 `docs` checkout은 없다. `docs` 근거까지 자동 수집하려면 홈서버에 checkout을 추가하거나 GitHub 읽기 연결을 구성해야 한다.
