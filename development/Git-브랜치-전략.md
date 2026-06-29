# Git Flow 및 이슈 워크플로우

이 프로젝트는 `main` 브랜치를 항상 안정 상태로 유지하고, `dev` 브랜치를 통해 작업을 통합하며, 대부분의 작업을 이슈 1개 - 브랜치 1개 - PR 1개 단위로 관리한다.

GitHub 이슈 템플릿은 `realillust-server/.github/ISSUE_TEMPLATE/` 에 있다.
구현을 시작하기 전에 템플릿을 이용하여 목표, 범위, 성공 기준, 실패 기준, 참고 자료, 체크리스트를 작성한다.
PR 템플릿은 `realillust-server/.github/pull_request_template.md` 를 사용한다.

## 브랜치 구조

- `main`: 릴리즈 가능한 안정된 브랜치.
- `dev`: 완료된 작업이 릴리즈 전에 통합되는 브랜치.
- `type/issue/slug`: `dev` 에서 생성하는 단기 작업 브랜치.

브랜치 이름 형식:

```text
feat/12/add-api-keys
fix/18/refresh-auth-cookies
chore/21/reset-web-baseline
docs/22/server-roadmap
feat/7/build-auth-shell
```

중간 경로에는 실제 GitHub 이슈 번호를 사용한다. `#` 은 셸, CI 로그, 웹 도구에서 URL 프래그먼트나 이슈 마커로 해석될 수 있으므로 브랜치 이름에 포함하지 않는다.
슬러그(slug)는 짧고 읽기 쉬운 영문 소문자로 작성한다.

## 이슈 - 브랜치 - PR 매핑

기본 매핑 규칙:

```text
이슈 #12: API 키 추가
브랜치: feat/12/add-api-keys
풀 리퀘스트: feat: add api keys (#12)
대상 브랜치: dev
병합 방식: squash merge
```

PR 본문에는 반드시 다음을 포함한다:

```md
Closes #12
```

PR 제목에 이슈 번호를 포함하면 가독성이 높아진다. `Closes #12` 구문은 병합 후 GitHub이 해당 이슈를 자동으로 닫을 수 있게 해주는 트리거다.
제목은 `Add API keys`, `Build auth shell`, `Restore shared support layer`, `Fix cookie resolution` 처럼 작업 내용을 명확하게 서술하는 영문으로 작성한다.
`build`, `restore`, `add`, `fix`, `docs` 같은 구체적인 행위 동사를 사용한다.

## GitHub 템플릿

### 이슈 템플릿

작업 유형에 맞는 이슈 템플릿을 사용한다:

- `feature_request.yml`: 설정, chore, 문서, 기능, 제품 동작 관련 기본 작업 항목 템플릿.
- `bug_report.yml`: 결함(defect) 및 회귀(regression) 버그용.

이슈 템플릿은 다음과 같은 공통 구조를 사용한다:

- `Goal` (목표)
- `Scope` (범위)
- `Success criteria` (성공 기준)
- `Failure criteria` (실패 기준)
- `References` (참고 자료)
- `Checklist` (체크리스트)
- `Agent notes` (에이전트 메모)

`Goal` 과 `Scope` 는 하나의 브랜치와 하나의 PR로 완료할 수 있을 만큼 간결하게 유지한다.

### PR 템플릿

PR은 단일 템플릿을 사용하며 다음 섹션을 포함한다:

- `Related Issue` (관련 이슈)
- `Summary` (요약)
- `Verification` (검증)
- `Impact` (영향 범위)
- `Checklist` (체크리스트)
- `Notes` (비고)

이슈를 자동으로 닫아야 하는 작업 브랜치의 경우 `Related Issue` 섹션에 `Closes #<issue>` 를 기재한다.

## 대규모 기능 (Epic)

대규모 기능은 하나의 추적 이슈(epic)와 여러 개의 하위 이슈로 구성한다. 하위 이슈는 각각 독립된 브랜치와 PR을 가진다.

예시:

```text
에픽 이슈 #12: API 키 관리

하위 이슈 #13: API 키 도메인 및 영속성
브랜치: feat/13/api-key-domain
PR: feat: add api key domain (#13)

하위 이슈 #14: API 키 엔드포인트
브랜치: feat/14/api-key-endpoints
PR: feat: expose api key endpoints (#14)
```

하위 PR 본문에는 다음을 포함한다:

```md
Closes #13
Part of #12
```

에픽 이슈는 모든 하위 이슈가 완료될 때까지 열린 상태로 유지한다.

## 작업 흐름

```mermaid
flowchart TD
    Main["main\n안정 / 릴리즈 준비 완료"]
    Dev["dev\n통합 브랜치"]
    Issue["GitHub 이슈\n#12 API 키 추가"]
    Branch["작업 브랜치\nfeat/12/add-api-keys"]
    PR["풀 리퀘스트\nfeat: add api keys (#12)"]
    Squash["squash merge\nCloses #12"]
    ReleasePR["릴리즈 PR\ndev -> main"]

    Main --> Dev
    Issue --> Branch
    Dev --> Branch
    Branch --> PR
    PR --> Squash
    Squash --> Dev
    Dev --> ReleasePR
    ReleasePR --> Main
```

## 병합 규칙

- 작업 브랜치는 `dev` 에서 생성한다.
- 작업 PR의 대상 브랜치는 `dev` 다.
- 작업 PR은 squash merge 방식으로 병합한다.
- 릴리즈 PR은 `dev` 를 `main` 으로 이동시킨다.
- `main` 에 직접 커밋하는 것은 지양한다.

## 릴리즈 PR: `dev` → `main`

`dev` → `main` 은 기능 브랜치가 아닌 릴리즈 또는 동기화 단계다. 검증된 현재 `dev` 상태를 `main` 에 반영할 때 사용한다.

권장 PR 제목:

```text
release: merge dev into main (#32)
```

권장 PR 본문:

```md
## Summary
- 검증된 `dev` 상태를 `main` 에 병합한다.
- 이전 릴리즈 이후 완료된 작업을 포함한다.

## Related Issues
- Closes #32

## Included Work
- #26 디자인 parity 복구
- #28 API 키 관리

## Verification
- ./gradlew build
```

권장 병합 커밋 메시지:

```text
release: merge dev into main
```

`merge: dev into main` 도 허용되나, `release:` 접두사를 사용하면 장기 히스토리에서 목적이 더 명확하게 드러난다.

`dev` → `main` 은 릴리즈 경계가 히스토리에 명확하게 남도록 merge commit 방식을 사용한다. `dev` 를 `main` 으로 squash해서는 안 된다. squash는 작업 브랜치가 `dev` 로 들어갈 때만 사용한다.

`dev` 를 `main` 으로 병합한 뒤, 릴리즈 병합 커밋을 복사하기 위해 `main` 을 다시 `dev` 로 merge하거나 pull하지 않는다. 릴리즈 병합 커밋은 `main` 의 릴리즈 경계를 기록하는 것이며, 실제 코드 변경사항은 이미 `dev` 에 존재한다.

일반적인 릴리즈 이후 상태:

```mermaid
gitGraph
    commit id: "base"
    branch dev
    checkout dev
    commit id: "feature-a"
    commit id: "feature-b"
    checkout main
    merge dev id: "release: merge dev into main"
```

`main` 에 `dev` 에 없는 코드 변경이 있는 경우(예: 운영 핫픽스, 릴리즈 전용 버전 범프, 배포 관련 수정)에만 `main` 을 `dev` 에 병합한다.

임시 릴리즈 브랜치가 필요한 경우 다음 형식을 사용한다:

```text
release/2026-06-27
release/1.0.0
release/dev-to-main-2026-06-27
```

소규모 프로젝트에서는 `dev` 에서 `main` 으로 직접 PR을 올리는 것으로 충분하다. 릴리즈에 안정화 커밋, 버전 범프, 체인지로그 수정, 배포 특정 수정이 필요할 때만 별도 `release/*` 브랜치를 생성한다.

## 베이스라인 초기화 작업

현재 코드 히스토리는 보존해야 한다. 코드베이스를 Spring 및 React 베이스라인 상태로 되돌리려면 기존 커밋을 재작성하는 대신 기존 히스토리 위에 새 커밋을 생성한다.

권장 초기화 이슈:

```text
chore/1/reset-server-baseline
chore/2/reset-web-baseline
docs/3/server-roadmap
```

이렇게 하면 이전 구현을 참고용으로 보존하면서 깨끗한 베이스라인에서 향후 작업을 다시 시작할 수 있다.

## 서버 재구축 로드맵

`realillust-server` 의 이슈 순서 및 의존성 그래프는 [server-rebuild-roadmap.md](server-rebuild-roadmap.md) 에 있다.
다음 구현 이슈와 PR의 소스 오브 트루스(Source of Truth)로 해당 문서를 참고한다.

## 네이밍 규칙

- 이슈 제목은 작업을 설명하는 짧은 영어 구문으로 작성한다.
- PR 제목은 타입 접두사와 이슈 번호를 포함한다. 예: `feat: add api keys (#12)`
- 브랜치 슬러그는 하이픈으로 구분된 영문 소문자를 사용한다.
- `chore` 는 설정, 스캐폴딩, 템플릿, 문서, 베이스라인 작업에만 사용한다.
- `feat` 는 사용자 또는 도메인에 노출되는 동작에만 사용한다.
- `fix` 는 버그 수정 및 회귀(regression) 수정에만 사용한다.
