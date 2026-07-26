# MVP1 아키텍처 문서 정리 실행 계획

> **에이전트 작업 규칙:** 구현 레포는 읽기만 하고, 문서 변경은 `team-minswon/docs`의 `develop/MVP1/`에만 수행한다.

**목표:** MVP1의 web·server·ai 구조와 서비스 간 관계·공통 규약·인프라를 한곳에서 찾을 수 있게 정리한다.

**구조:** `develop/MVP1/README.md`가 교차 서비스 정본이며, 레포별 폴더는 책임 요약과 GitHub 영구 링크만 소유한다. `decision/`은 Linear 상위 Issue 폴더 아래에 Sub-issue 폴더를 중첩하고 각 단계의 `spec.md`와 `plan.md`를 보관한다.

**표현:** 한국어 Markdown, Mermaid, GitHub commit SHA 링크.

## 공통 제약

- `heymoa-ai`, `heymoa-server`, `heymoa-web`은 수정하지 않는다.
- 확인한 사실과 제안을 구분하고, 확인되지 않은 구현을 현재 상태로 쓰지 않는다.
- 기존 `superpowers/` 산출물은 이동·복제하지 않고 상대 링크로 참조한다.
- 구현 상세는 각 GitHub 레포의 commit SHA 링크로 대체한다.
- 커밋과 push는 수행하지 않는다.

### Task 1: 레포별 현행 조사

**산출물:** ai·server·web 각각의 책임, 주요 흐름, 외부 계약, 인프라 의존성, 주요 문서·코드의 GitHub 영구 링크.

- [ ] 각 전담 에이전트가 자기 레포의 `AGENTS.md`와 문서 구조를 읽는다.
- [ ] 현재 checkout이 아니라 GitHub 링크에 사용할 commit SHA와 기준 브랜치를 확인한다.
- [ ] 구현 레포를 수정하지 않고 조사 결과를 docs 오케스트레이터에게 전달한다.

### Task 2: MVP1 문서 계층 작성

**파일:**

- `develop/INDEX.md`
- `develop/MVP1/INDEX.md`
- `develop/MVP1/README.md`
- `develop/MVP1/{ai,server,web}/INDEX.md`
- `develop/MVP1/{ai,server,web}/README.md`
- `develop/MVP1/decision/INDEX.md`

- [ ] 레포별 에이전트가 담당 README와 INDEX를 작성한다.
- [ ] docs 오케스트레이터가 공통 README에 전체 Mermaid, 인프라, 데이터 소유권, 인증, 오류, 동기·비동기 통신 규약을 통합한다.
- [ ] 루트 `INDEX.md`에 `develop/` 라우팅을 추가한다.

### Task 3: decision 저장 규약 작성

- [ ] `heymoa-agent/docs/issues/APP-{issue}-{slug}/{spec.md,plan.md}` 방식을 출발점으로 삼는다.
- [ ] 상위 Issue 폴더 아래에 Sub-issue 폴더를 중첩하는 규칙과 예시 트리를 `decision/INDEX.md`에 적는다.
- [ ] 실제 Issue가 아닌 빈 예시 폴더는 만들지 않는다.

### Task 4: 교차 검토와 검증

- [ ] 각 구현 레포 에이전트가 공통 README에서 자기 모듈과 서비스 간 경계를 검토한다.
- [ ] docs 오케스트레이터가 중복·모순·확인되지 않은 단정을 제거한다.
- [ ] 저장소 전체 상대 링크 검사를 실행하고 깨진 링크가 없는지 확인한다.
- [ ] `git diff --check`와 `git status --short`로 변경 범위를 확인한다.

### Task 5: 아키텍처·인터페이스 문서 세트 분리

**파일:**

- `develop/MVP1/architecture/{INDEX.md,system-architecture.md,aws-architecture.md,application-architecture.md,information-architecture.md,data-architecture.md}`
- `develop/MVP1/interfaces/{INDEX.md,common-conventions.md,server-web.md,server-ai.md,api-registry.md}`

- [ ] 공통 README의 상세를 각 정본 문서로 분리하고 README는 전체 탐색 시작점으로 줄인다.
- [ ] AA는 Application Architecture, IA는 Information Architecture, DA는 Data Architecture로 정의한다.
- [ ] server-web·server-ai 경계의 인증·프로토콜·오류·멱등성·수명 규약을 각각 한 문서에 둔다.

### Task 6: contracts를 MVP1 계층으로 이관

- [ ] `contracts/` 전체를 `git mv`로 `develop/MVP1/contracts/`에 옮긴다.
- [ ] OpenAPI·AsyncAPI의 원본·미러 방향과 파일명은 유지한다.
- [ ] 루트 README 이관 원장과 관련 INDEX를 갱신한다.
- [ ] 저장소 내부 상대 링크를 새 경로에 맞게 고치고 전수 검사한다.
