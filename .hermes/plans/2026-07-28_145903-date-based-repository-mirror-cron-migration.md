# Date-based Repository Mirror & Daily Cron Migration Implementation Plan

> **For Hermes:** Use subagent-driven-development skill to implement this plan task-by-task.

**Goal:** 분산된 Linear 계층형 미러를 `current + catalog + dated runs` 구조로 이관하고, 매일 12:00 KST에 안전하게 소스 저장소를 확인해 변경이 있을 때만 검토 가능한 GitHub PR을 생성한다.

**Architecture:** 미러 본문은 `current/<service>/<APP-ID>/` 아래에 한 벌만 유지하고, 날짜는 본문 스냅샷 복제가 아니라 `runs/YYYY/MM/YYYY-MM-DD.json` 실행 원장으로 관리한다. `latest.json`에 서비스별 **마지막 성공 동기화 commit**을 checkpoint로 저장하고, 매일 `git diff --name-status -z <last_synced_sha>..<origin/dev>`로 달라진 파일만 plan/apply한다. Git 이력이 이미 본문 스냅샷을 보존하므로 매일 191개 파일을 재검사·복제하지 않는다. Cron은 개발자 checkout을 건드리지 않고 전용 automation clone의 immutable Git object를 읽으며, 새 문서·모호한 소유권·삭제·history rewrite·drift는 자동 결정하지 않고 실패 보고한다.

**Tech Stack:** Python 3 stdlib, Git/Git worktree, GitHub CLI (`gh`), JSON manifest/state/run ledger, `unittest`, Hermes cron (`0 12 * * *`, KST), Markdown INDEX.

---

## 1. 결정 사항과 전제

- `12시`는 **매일 정오 12:00 KST (`Asia/Seoul`)**로 가정한다. 자정을 의미한다면 cron 표현식을 `0 0 * * *`로 바꾼다.
- 현재 `develop/MVP1/decision/mirrors/<service>/<Linear hierarchy>/...` 구조는 79개 Issue 디렉터리와 다수의 `INDEX.md`를 만들어 탐색·갱신 책임이 분산된다.
- 새 구조에서 Linear 부모/자식 관계는 **경로가 아니라 catalog metadata**로 보존한다. 폴더는 source service와 owner만 나타낸다.
- Cron은 **직접 merge하지 않는다**. 변경이 있을 때 date branch와 PR까지만 만들고 사람이 검토한다.
- **마이그레이션 자체는 cron으로 등록하지 않는다.** v1→v2 schema/layout 이관은 한 번만 수동 실행하고 검증·PR·merge한다. Cron에는 merge된 v2의 `daily_sync.py`만 등록한다.
- 변경이 없는 날은 Git에 빈 run record를 커밋하지 않는다. cron stdout/local log에 `no_change`를 남긴다. 변경이 있는 날만 run ledger가 PR에 포함된다.
- 새 후보가 발견되면 manifest를 자동 수정하지 않는다. `candidate_review_required`로 종료하고 사람이 owner/target을 검토한다.
- 증분 동기화의 기준은 `latest.json.repositories.<service>.last_synced_sha`다. 모든 apply·검증·commit이 성공한 뒤에만 새 SHA로 원자적으로 전진시킨다.
- checkpoint가 없거나 manifest schema/hash가 바뀐 첫 실행만 full bootstrap/audit를 수행한다. 정상 일일 실행은 diff 대상만 읽는다.
- `last_synced_sha`가 현재 `origin/dev`의 ancestor가 아니면 force-push/history rewrite로 보고 중단한다. checkpoint를 자동 되감지 않는다.
- 현재 worktree의 미커밋 v1 구현을 먼저 보존한 뒤 v2 이관을 시작한다.

## 2. 목표 폴더 구조

```text
develop/MVP1/decision/mirrors/
├── INDEX.md                         # 유일한 사람용 진입점
├── catalog.json                     # APP/service/source/current path/parent metadata
├── latest.json                      # 마지막 성공 run과 세 source SHA
├── current/
│   ├── ai/
│   │   └── APP-102/
│   │       ├── goal-prompt.md
│   │       ├── report.md
│   │       └── spec.md
│   ├── server/
│   │   └── APP-104/
│   │       ├── plan.md
│   │       └── spec.md
│   └── web/
│       └── APP-110/
│           ├── plan.md
│           └── spec.md
└── runs/
    └── 2026/
        └── 07/
            └── 2026-07-28.json      # 변경이 있었던 run의 immutable provenance
```

운영 checkout은 문서 저장소 밖에 모은다.

```text
/home/soma/Project/.mirror-sync/
├── docs/                            # docs automation clone
├── sources/
│   ├── ai/
│   ├── server/
│   └── web/
├── logs/YYYY/MM/YYYY-MM-DD.json     # no-op/실패를 포함한 모든 일일 실행 기록
└── repository-mirror.lock
```

## 3. v2 데이터 계약

### `manifest.json`

기존의 분산된 destination 전체 경로 대신 target filename만 명시한다. destination은 코드가 하나의 규칙으로 파생한다.

```json
{
  "version": 2,
  "mirror_root": "develop/MVP1/decision/mirrors",
  "current_root": "develop/MVP1/decision/mirrors/current",
  "timezone": "Asia/Seoul",
  "repositories": [
    {
      "name": "ai",
      "url": "https://github.com/team-minswon/heymoa-ai.git",
      "branch": "dev",
      "checkout": "/home/soma/Project/.mirror-sync/sources/ai",
      "scopes": ["docs/issues", "docs/superpowers/specs", "docs/superpowers/plans"],
      "mappings": [
        {
          "owner": "APP-102",
          "source": "docs/issues/APP-102-chat-agent/spec.md",
          "target_name": "spec.md"
        }
      ]
    }
  ]
}
```

파생 규칙:

```python
def destination_for(current_root: str, repository: str, owner: str, target_name: str) -> str:
    return f"{current_root}/{repository}/{owner}/{target_name}"
```

### `catalog.json` — 전역 Issue graph

Issue key는 service별이 아니라 Linear identifier 하나다. 같은 APP 이슈가 여러 구현 저장소에 문서를 가져도 hierarchy node는 하나만 존재한다.

```json
{
  "version": 1,
  "generated": true,
  "issues": {
    "APP-102": {
      "identifier": "APP-102",
      "title": "오프라인 회의 중심 MVP",
      "parent": null,
      "children": ["APP-110"],
      "ancestors": [],
      "hierarchy_status": "verified",
      "linear_updated_at": "2026-07-28T02:15:00Z",
      "documents": {
        "ai": [
          {
            "source": "docs/issues/APP-102-chat-agent/spec.md",
            "current": "current/ai/APP-102/spec.md"
          }
        ],
        "server": [],
        "web": []
      }
    },
    "APP-110": {
      "identifier": "APP-110",
      "title": "계약 반영",
      "parent": "APP-102",
      "children": [],
      "ancestors": ["APP-102"],
      "hierarchy_status": "verified",
      "linear_updated_at": "2026-07-28T03:00:00Z",
      "documents": {
        "web": [
          {
            "source": "docs/superpowers/specs/2026-07-23-app-110-contract-sync-design.md",
            "current": "current/web/APP-110/spec.md"
          }
        ]
      }
    }
  }
}
```

부모 이슈에 미러 문서가 없어도 자식 경로를 설명하기 위해 catalog node는 유지한다. `children`과 `ancestors`는 `parent`에서 결정적으로 재생성하며 사람이 중복 편집하지 않는다.
### `runs/YYYY/MM/YYYY-MM-DD.json`

```json
{
  "version": 1,
  "run_date": "2026-07-28",
  "timezone": "Asia/Seoul",
  "started_at": "2026-07-28T12:00:00+09:00",
  "status": "changed",
  "repositories": {
    "ai": {
      "base_sha": "<last-successful-40-char-sha>",
      "head_sha": "<current-origin-dev-40-char-sha>",
      "diff_sha256": "<sha256-of-NUL-delimited-name-status>"
    },
    "server": {
      "base_sha": "<last-successful-40-char-sha>",
      "head_sha": "<current-origin-dev-40-char-sha>",
      "diff_sha256": "<sha256>"
    },
    "web": {
      "base_sha": "<last-successful-40-char-sha>",
      "head_sha": "<current-origin-dev-40-char-sha>",
      "diff_sha256": "<sha256>"
    }
  },
  "manifest_sha256": "<sha256>",
  "summary": {
    "write": 3,
    "unchanged": 0,
    "candidates": 0,
    "errors": 0
  },
  "changes": [
    {
      "type": "updated",
      "owner": "APP-102",
      "repository": "ai",
      "source": "docs/issues/APP-102-chat-agent/spec.md",
      "current": "current/ai/APP-102/spec.md",
      "sha256": "<sha256>"
    }
  ]
}
```

### `latest.json` — 증분 동기화 checkpoint

```json
{
  "version": 1,
  "generated": true,
  "last_successful_run": "2026-07-28",
  "manifest_sha256": "<sha256>",
  "repositories": {
    "ai": {"last_synced_sha": "<40-char-sha>"},
    "server": {"last_synced_sha": "<40-char-sha>"},
    "web": {"last_synced_sha": "<40-char-sha>"}
  },
  "linear": {
    "team": "APP",
    "last_synced_at": "2026-07-28T03:00:00Z"
  }
}
```

일일 변경 집합은 다음 명령의 NUL-delimited 출력을 파싱한다.

```bash
git -C <source-clone> diff --name-status -z --find-renames \
  <last_synced_sha>..<origin-dev-sha> -- \
  docs/issues docs/superpowers/specs docs/superpowers/plans docs/design docs
```

처리 규칙:

- `A`: APP owner가 명확한 새 파일은 `candidate_review_required`; 이미 manifest에 있으면 write.
- `M`: manifest mapping이 있으면 해당 파일만 immutable `head_sha` object에서 읽어 update.
- `D`: current body를 지우지 않고 `source_deleted`로 중단.
- `R`: old/new source를 함께 기록하고 manifest mapping 변경 검토를 요구. 자동 rename 금지.
- `C`: 새 후보와 동일하게 검토 요구.
- scope 밖 변경: local run 통계에는 기록하되 mirror action은 만들지 않는다.
- diff가 비어 있으면 `no_change`; 191개 body/hash 전체 순회는 하지 않는다.
- apply 성공 전에는 `latest.json` checkpoint를 수정하지 않는다.

### 상위·하위 이슈 동기화 규칙

Linear가 status, title, parent/child 관계의 source of truth다. Git 경로나 파일명에서 parent를 추측하지 않는다.

1. 일일 run 시작 시 `linear.last_synced_at`을 `base_time`으로 읽고, API 조회 직전의 server time을 `window_end`로 고정한다.
2. `(base_time, window_end]`에 갱신된 APP issue 중 catalog에 있거나 이번 Git diff의 owner인 이슈를 조회한다.
3. 변경된 issue의 `parentId`와 필요한 ancestor chain을 exact identifier/ID로 가져온다.
4. 하나의 global issue node에 `parent`를 저장하고 `children`/`ancestors`는 전체 graph에서 재생성한다.
5. parent 변경은 mirror body를 이동하지 않는다. `current/<service>/<APP-ID>/`는 그대로 두고 catalog와 root INDEX tree만 갱신한다.
6. parent issue에 mirror document가 없어도 ancestor node로 catalog에 포함한다.
7. parent가 workspace 밖이거나 접근 불가하면 `hierarchy_status: pending`으로 자동 진행하지 않고 `hierarchy_review_required`를 반환한다.
8. cycle, duplicate 관계, related issue는 parent/child로 취급하지 않는다. Linear의 명시적 parent relation만 사용한다.
9. Linear 조회 실패 시 Git mirror apply도 시작하지 않는다. body와 hierarchy checkpoint가 서로 다른 날짜로 전진하는 것을 막는다.
10. 성공 commit에 catalog/INDEX와 Git SHA checkpoint, `linear.last_synced_at=window_end`를 함께 포함한다. 실패하면 두 checkpoint 모두 유지한다.

상위 이슈가 완료·취소·archive되어도 하위 문서와 current body를 자동 삭제하거나 이동하지 않는다. catalog에 상태만 반영한다. 하위 이슈가 다른 parent로 이동하면 다음 run에서 tree view만 바뀐다.

---

### Task 1: 현재 v1 변경을 독립 체크포인트로 보존

**Objective:** 구조 이관과 현재 검증된 191-file 미러 구현을 섞지 않는다.

**Files:**
- Existing worktree: `/home/soma/Project/docs-worktrees/repository-spec-mirroring`
- Verify: `pm/tools/hermes/repository-mirror/**`

**Step 1: 현재 테스트 재실행**

Run:

```bash
python3 -m unittest discover -s pm/tools/hermes/repository-mirror/tests -v
```

Expected: `Ran 16 tests`, `OK`.

**Step 2: 현재 idempotency 확인**

```bash
python3 pm/tools/hermes/repository-mirror/repository_mirror.py \
  --manifest pm/tools/hermes/repository-mirror/manifest.json \
  --state pm/tools/hermes/repository-mirror/state.json \
  plan --output /tmp/heymoa-mirror-v1-final.json
```

Expected: `write=0`, `unchanged=191`, `candidates=0`, `errors=0`.

**Step 3: v1 구현을 별도 commit으로 보존**

```bash
git add .gitignore develop/MVP1/decision pm/tools/hermes
git commit -m "feat: add safe repository document mirroring"
```

**Step 4: v2 이관용 branch/worktree 생성**

```bash
git switch -c docs/date-based-repository-mirrors
```

Expected: v1 commit을 부모로 하는 새 branch.

---

### Task 2: v2 layout 파생 규칙을 테스트로 고정

**Objective:** Linear hierarchy와 전체 destination 문자열을 manifest에서 제거한다.

**Files:**
- Modify: `pm/tools/hermes/repository-mirror/tests/test_repository_mirror.py`
- Modify: `pm/tools/hermes/repository-mirror/repository_mirror.py`

**Step 1: 실패 테스트 작성**

```python
def test_v2_destination_is_flat_by_service_and_owner(self):
    self.assertEqual(
        mirror.destination_for(
            "develop/MVP1/decision/mirrors/current",
            "web",
            "APP-110",
            "spec.md",
        ),
        "develop/MVP1/decision/mirrors/current/web/APP-110/spec.md",
    )
```

추가로 `../escape.md`, `/absolute.md`, 중복 `target_name`을 거부하는 테스트를 작성한다.

**Step 2: 테스트 실패 확인**

```bash
python3 -m unittest \
  pm.tools.hermes.repository-mirror.tests.test_repository_mirror.RepositoryMirrorTest.test_v2_destination_is_flat_by_service_and_owner -v
```

Expected: `AttributeError` 또는 미구현 실패.

**Step 3: 최소 구현**

```python
def destination_for(current_root, repository, owner, target_name):
    owner = normalize_owner(owner)
    target = PurePosixPath(target_name)
    if target.name != target_name or target.is_absolute():
        raise ValueError("target_name must be a single relative filename")
    return str(PurePosixPath(current_root) / repository / owner / target_name)
```

**Step 4: 테스트 통과 확인**

Run: 전체 mirror unit tests.

Expected: 기존 16개 + 신규 layout tests 모두 통과.

**Step 5: Commit**

```bash
git add pm/tools/hermes/repository-mirror/repository_mirror.py \
  pm/tools/hermes/repository-mirror/tests/test_repository_mirror.py
git commit -m "refactor: derive compact mirror destinations"
```

---

### Task 3: manifest v2와 state migration 구현

**Objective:** 191개 mapping을 owner/source/target_name 중심의 v2 schema로 전환한다.

**Files:**
- Create: `pm/tools/hermes/repository-mirror/migrate_v1_to_v2.py`
- Create: `pm/tools/hermes/repository-mirror/tests/test_migrate_v1_to_v2.py`
- Modify: `pm/tools/hermes/repository-mirror/manifest.json`
- Modify: `pm/tools/hermes/repository-mirror/state.json`

**Step 1: migration fixture 테스트 작성**

입력:

```json
{"mirror":"develop/MVP1/decision/mirrors/web/APP-102/APP-110/spec.md","owner":"APP-110","source":"docs/spec.md"}
```

기대 출력:

```json
{"owner":"APP-110","source":"docs/spec.md","target_name":"spec.md"}
```

동일 service/owner/target_name 충돌은 실패해야 한다.

**Step 2: 실패 확인**

```bash
python3 -m unittest pm/tools/hermes/repository-mirror/tests/test_migrate_v1_to_v2.py -v
```

Expected: migration module 미존재로 FAIL.

**Step 3: migration 구현**

- repository별 mapping을 순회한다.
- `target_name = PurePosixPath(old["mirror"]).name`으로 보존한다.
- 새 destination collision을 전체 사전 검증한다.
- v1 state key를 새 destination으로 변환하되 source SHA/hash는 변경하지 않는다.
- `--check`와 `--write`를 분리하고 기본값은 `--check`로 둔다.

**Step 4: 실제 corpus dry-run**

```bash
python3 pm/tools/hermes/repository-mirror/migrate_v1_to_v2.py \
  --manifest pm/tools/hermes/repository-mirror/manifest.json \
  --state pm/tools/hermes/repository-mirror/state.json \
  --check --report /tmp/mirror-v2-migration.json
```

Expected: `mappings=191`, `collisions=0`, `missing_sources=0`.

**Step 5: 변환 적용 및 테스트**

```bash
python3 pm/tools/hermes/repository-mirror/migrate_v1_to_v2.py \
  --manifest pm/tools/hermes/repository-mirror/manifest.json \
  --state pm/tools/hermes/repository-mirror/state.json \
  --write
python3 -m unittest discover -s pm/tools/hermes/repository-mirror/tests -v
```

**Step 6: Commit**

```bash
git add pm/tools/hermes/repository-mirror
git commit -m "refactor: migrate repository mirror manifest to v2"
```

---

### Task 4: current tree one-time 이관

**Objective:** 기존 79개 계층형 디렉터리를 flat `current/<service>/<APP-ID>/`로 byte-identical 이동한다.

**Files:**
- Create: `pm/tools/hermes/repository-mirror/migrate_layout.py`
- Create: `pm/tools/hermes/repository-mirror/tests/test_migrate_layout.py`
- Move: `develop/MVP1/decision/mirrors/{ai,server,web}/**`
- Create: `develop/MVP1/decision/mirrors/current/**`

**Step 1: 실패 테스트 작성**

테스트는 다음을 증명해야 한다.

- 모든 mapped body가 새 destination에 존재한다.
- source bytes와 destination bytes가 동일하다.
- 기존 deep destination은 사라진다.
- `INDEX.md`는 mirror body로 취급하지 않는다.
- 어느 파일도 mirror root 밖으로 이동하지 않는다.

**Step 2: dry-run migration 구현**

`migrate_layout.py`는 v2 manifest와 현재 state를 입력받아 `move`, `delete_index`, `error` 계획만 출력한다. 기본 실행은 write하지 않는다.

**Step 3: dry-run 검토**

```bash
python3 pm/tools/hermes/repository-mirror/migrate_layout.py \
  --manifest pm/tools/hermes/repository-mirror/manifest.json \
  --state pm/tools/hermes/repository-mirror/state.json \
  --output /tmp/mirror-layout-migration.json
```

Expected: mapped bodies 191개, collision 0, byte mismatch 0.

**Step 4: apply**

```bash
python3 pm/tools/hermes/repository-mirror/migrate_layout.py \
  --manifest pm/tools/hermes/repository-mirror/manifest.json \
  --state pm/tools/hermes/repository-mirror/state.json \
  --apply
```

**Step 5: 검증**

```bash
python3 pm/tools/hermes/repository-mirror/repository_mirror.py \
  --manifest pm/tools/hermes/repository-mirror/manifest.json \
  --state pm/tools/hermes/repository-mirror/state.json \
  plan --output /tmp/mirror-v2-plan.json
```

Expected: `write=0`, `unchanged=191`, `errors=0`.

**Step 6: Commit**

```bash
git add develop/MVP1/decision/mirrors pm/tools/hermes/repository-mirror
git commit -m "refactor: consolidate repository mirrors into current tree"
```

---

### Task 5: catalog/latest/run ledger 생성

**Objective:** 85개 안팎의 분산 INDEX 책임을 root catalog와 실행 원장으로 통합한다.

**Files:**
- Create: `pm/tools/hermes/repository-mirror/metadata.py`
- Create: `pm/tools/hermes/repository-mirror/linear_hierarchy.py`
- Create: `pm/tools/hermes/repository-mirror/tests/test_metadata.py`
- Create: `pm/tools/hermes/repository-mirror/tests/test_linear_hierarchy.py`
- Create: `develop/MVP1/decision/mirrors/catalog.json`
- Create: `develop/MVP1/decision/mirrors/latest.json`
- Create: `develop/MVP1/decision/mirrors/runs/2026/07/2026-07-28.json`
- Rewrite: `develop/MVP1/decision/mirrors/INDEX.md`
- Remove: issue-level generated `INDEX.md` files under former service trees

**Step 1: 전역 catalog와 hierarchy 실패 테스트**

- catalog item 수는 unique APP owner와 문서 없는 필수 ancestor의 합과 같아야 한다.
- 동일 APP owner의 ai/server/web 문서는 하나의 issue node의 `documents` 아래에 모여야 한다.
- 각 mapping이 정확히 한 global issue entry에 포함되어야 한다.
- Linear `parentId`만 parent로 인정하며 파일 경로·제목·cycle에서 추론하지 않는다.
- `children`과 `ancestors`는 parent graph에서 결정적으로 계산한다.
- cycle/duplicate/circular parent/orphan parent는 각각 명시적으로 검증한다.
- parent 변경은 current body path를 바꾸지 않고 catalog tree만 바꾼다.
- 부모에 문서가 없어도 ancestor node가 유지되어야 한다.
- 모든 `current` 경로가 존재해야 한다.

**Step 2: Linear incremental hierarchy sync 테스트**

- `(last_synced_at, window_end]`의 변경 이슈만 조회한다.
- Git diff에서 새 owner가 나오면 시간 범위 밖이어도 해당 이슈와 ancestor chain을 exact lookup한다.
- Linear timeout/권한 오류 시 mirror apply와 두 checkpoint 갱신이 모두 0이어야 한다.
- 동일 window를 재실행해도 catalog JSON이 byte-identical해야 한다.

**Step 3: run ledger 실패 테스트**

같은 `run_date`, base/head SHA, Linear window로 두 번 생성하면 byte-identical JSON이어야 한다. run date는 `datetime.now(ZoneInfo("Asia/Seoul")).date()`에서 얻고 시스템 UTC 날짜를 사용하지 않는다.

**Step 4: metadata writer와 hierarchy graph 구현**

JSON은 `sort_keys=True`, `indent=2`, trailing newline으로 원자적 작성한다. `parent`가 canonical field이고 `children`/`ancestors`는 매번 재생성한다.

**Step 5: root INDEX를 catalog 기반으로 축소**

INDEX에는 다음만 둔다.

- 현재 세 source SHA와 마지막 성공 날짜
- service별 Issue/file 수
- `catalog.json`, `latest.json`, 최근 run 링크
- APP 찾기 예시: `python3 ... query --owner APP-110`
- current는 읽기 전용이라는 경고
- Linear parent/child를 nested tree로 보여주되 문서 링크는 flat current path를 사용

**Step 6: Commit**

```bash
git add develop/MVP1/decision/mirrors pm/tools/hermes/repository-mirror
git commit -m "feat: add dated mirror run ledger and catalog"
```

---

### Task 6: Git diff 기반 증분 planner와 안전 정책 구현

**Objective:** 마지막 성공 checkpoint와 현재 `origin/dev` 사이의 변경 파일만 읽고, 판단이 필요한 변경에서는 안전하게 중단한다.

**Files:**
- Modify: `pm/tools/hermes/repository-mirror/repository_mirror.py`
- Create: `pm/tools/hermes/repository-mirror/git_diff.py`
- Modify: `pm/tools/hermes/repository-mirror/tests/test_repository_mirror.py`
- Create: `pm/tools/hermes/repository-mirror/tests/test_git_diff.py`

**Step 1: NUL-delimited diff parser 실패 테스트 작성**

임시 Git repo에서 `A`, `M`, `D`, `R`, 공백·한글이 포함된 경로를 만든 뒤 다음 명령의 raw bytes를 fixture로 사용한다.

```bash
git diff --name-status -z --find-renames <base>..<head> -- docs
```

parser는 rename의 old/new path를 잃지 않아야 하며 줄바꿈 기반 split을 사용하면 안 된다.

**Step 2: ancestry/checkpoint 실패 테스트 작성**

- `base_sha`가 `head_sha`의 ancestor → 허용
- 같은 SHA → `no_change`
- base 없음 → `bootstrap_required`
- base가 ancestor가 아님 → `history_rewrite`
- `manifest_sha256` 변경 → `full_audit_required`

**Step 3: 변경 종류별 정책 테스트 작성**

- mapped `M` → 해당 mapping 하나만 `write`
- mapped `A` → write
- unmapped APP `A`/`C` → `candidate_review_required`
- owner 없는 문서 → `missing_ownership`
- `D` → current 유지 + `source_deleted`
- `R` → old/new source와 함께 `rename_review_required`
- 동일 owner/target collision → `destination_collision`
- affected current 수동 수정 → `manual_drift`
- unchanged 190개 body는 읽지 않음

**Step 4: 최소 diff planner 구현**

```python
def build_incremental_plan(repository, checkpoint, head_sha, manifest):
    assert_ancestor(repository, checkpoint.last_synced_sha, head_sha)
    changes = read_name_status_z(
        repository,
        checkpoint.last_synced_sha,
        head_sha,
        manifest["scopes"],
    )
    return classify_changed_paths(changes, manifest, head_sha)
```

source body는 `git show <head_sha>:<path>`로 affected mapping만 읽는다. working tree file을 읽지 않는다.

**Step 5: checkpoint 원자성 구현**

`latest.json`은 다음 순서가 모두 성공한 뒤 마지막에 임시 파일 + `os.replace`로 갱신한다.

1. diff plan 오류 0
2. affected destination preflight 통과
3. body apply 통과
4. affected byte hash 검증 통과
5. catalog/run metadata 통과
6. docs commit 생성 통과

중간 실패에서는 기존 `last_synced_sha`가 그대로여야 한다.

**Step 6: 상태 코드 추가**

```python
EXIT_OK = 0
EXIT_REVIEW_REQUIRED = 10
EXIT_FRESHNESS_ERROR = 20
EXIT_INTEGRITY_ERROR = 30
EXIT_HISTORY_REWRITE = 40
EXIT_BOOTSTRAP_REQUIRED = 50
```

Cron wrapper가 문자열 파싱 대신 exit code와 JSON schema로 분기하게 한다.

**Step 7: 전체 테스트 후 Commit**

```bash
python3 -m unittest discover -s pm/tools/hermes/repository-mirror/tests -v
git add pm/tools/hermes/repository-mirror
git commit -m "feat: plan repository mirrors from git diffs"
```

---

### Task 7: 전용 automation clone bootstrap

**Objective:** 개발자가 사용하는 `/home/soma/Project/heymoa-*` checkout과 cron 실행을 분리한다.

**Files:**
- Create: `pm/tools/hermes/repository-mirror/bootstrap.py`
- Create: `pm/tools/hermes/repository-mirror/tests/test_bootstrap.py`
- Modify: `pm/tools/hermes/repository-mirror/README.md`

**Step 1: bootstrap test 작성**

임시 bare remote 4개를 사용해 다음을 검증한다.

- 없는 clone만 생성한다.
- 기존 remote URL이 다르면 중단한다.
- dirty docs automation clone이면 중단한다.
- source clone은 `origin/dev` object를 fetch하지만 개발 checkout을 수정하지 않는다.
- 재실행이 idempotent하다.

**Step 2: bootstrap 구현**

기본 root:

```python
MIRROR_HOME = Path(os.environ.get(
    "HEYMOA_MIRROR_HOME",
    "/home/soma/Project/.mirror-sync",
))
```

**Step 3: 실제 bootstrap dry-run과 apply 분리**

```bash
python3 pm/tools/hermes/repository-mirror/bootstrap.py --check
python3 pm/tools/hermes/repository-mirror/bootstrap.py --apply
```

**Step 4: Commit**

```bash
git add pm/tools/hermes/repository-mirror
git commit -m "feat: isolate repository mirror automation clones"
```

---

### Task 8: 일일 deterministic runner 구현

**Objective:** LLM 없이 fetch→checkpoint ancestry 확인→git diff plan→affected apply/verify→branch/PR 흐름을 한 번 실행한다.

**Files:**
- Create: `pm/tools/hermes/repository-mirror/daily_sync.py`
- Create: `pm/tools/hermes/repository-mirror/tests/test_daily_sync.py`
- Modify: `pm/tools/hermes/repository-mirror/README.md`

**Step 1: orchestration 실패 테스트 작성**

mock가 아니라 임시 Git remote를 사용해 검증한다.

1. lock 중복 실행 거부
2. source fetch 실패 시 docs write 0
3. `base_sha == head_sha`면 commit/PR 0, local run log만 작성
4. mapped 파일 1개 변경 시 source body 1개만 읽고 date branch/commit/PR 1개 생성
5. 같은 날짜 재실행은 checkpoint 때문에 no-op 또는 기존 PR 안전 업데이트
6. candidate/rename/delete가 있으면 apply/commit/push/checkpoint update 0
7. 검증 실패 시 push/checkpoint update 0
8. force-push로 base가 head의 ancestor가 아니면 `history_rewrite` 중단
9. checkpoint 없는 첫 실행은 명시적인 bootstrap flag 없이는 중단

**Step 2: runner 단계 구현**

```python
def run_daily(run_date, mirror_home, push=False):
    with exclusive_lock(mirror_home / "repository-mirror.lock"):
        ensure_clean_automation_clone()
        fetch_docs_main_ff_only()
        heads = fetch_all_source_refs()
        checkpoint = load_latest_checkpoint()
        linear = fetch_incremental_hierarchy(
            checkpoint["linear"]["last_synced_at"],
            owner_hints=owners_from_git_diff_preview(checkpoint, heads),
        )
        plans = build_diff_plans(checkpoint, heads)
        if linear["errors"] or any(
            plan["errors"] or plan["candidates"] for plan in plans
        ):
            return write_local_report(plans, linear, status="review_required")
        git_unchanged = all(
            plan["base_sha"] == plan["head_sha"] for plan in plans
        )
        if git_unchanged and not linear["changed_issues"]:
            return write_local_report(plans, linear, status="no_change")
        apply_affected_actions(plans)
        verify_affected_destinations(plans)
        write_catalog_and_run(plans, linear)
        update_git_and_linear_checkpoints_for_commit(plans, linear)
        commit_docs_change_or_restore_checkpoints(run_date)
        if push:
            push_and_create_pull_request(run_date)
        return write_local_report(plans, linear, status="changed")
```

`update_git_and_linear_checkpoints_for_commit()`은 affected apply/verify와 hierarchy graph 검증이 모두 끝난 뒤에만 임시 파일 + `os.replace`로 두 checkpoint를 함께 갱신한다. `commit_docs_change_or_restore_checkpoints()`는 mirror bodies, run ledger, catalog, latest를 한 commit에 넣고 commit 실패 시 기존 Git SHA와 Linear timestamp를 모두 복원한다. push/PR 실패 시에는 로컬 commit과 checkpoint를 보존하되 status를 `publish_failed`로 남기고 같은 날짜 재실행에서 동일 commit을 재게시한다.

**Step 3: Git 제목 규칙 적용**

- branch: `docs/mirror-YYYY-MM-DD`
- commit: `chore: sync repository mirrors for YYYY-MM-DD`
- PR: `chore: sync repository mirrors for YYYY-MM-DD`
- PR body에 source SHA, write count, candidates/errors, 검증 결과를 포함한다.
- 자동 merge하지 않는다.

**Step 4: 실제 dry-run**

```bash
python3 pm/tools/hermes/repository-mirror/daily_sync.py \
  --mirror-home /home/soma/Project/.mirror-sync \
  --date 2026-07-28 \
  --dry-run
```

Expected: source SHA 3개, write/candidate/error summary, 외부 write 0.

**Step 5: Commit**

```bash
git add pm/tools/hermes/repository-mirror
git commit -m "feat: add deterministic daily mirror runner"
```

---

### Task 9: 기존 링크와 이관 원장 갱신

**Objective:** deep mirror path 제거로 인한 docs 내부 broken link를 모두 제거한다.

**Files:**
- Modify: `INDEX.md`
- Modify: `README.md`
- Modify: `develop/MVP1/decision/INDEX.md`
- Modify: `develop/MVP1/decision/mirrors/INDEX.md`
- Modify: mirror deep path를 참조하는 모든 tracked Markdown
- Create: `develop/MVP1/decision/mirrors/legacy-paths.json`

**Step 1: old-path reference inventory**

```bash
git grep -n 'decision/mirrors/\(ai\|server\|web\)/' -- '*.md'
```

Expected: 이관 전 참조 목록을 저장한다.

**Step 2: `legacy-paths.json` 생성**

각 old destination을 new `current/<service>/<APP-ID>/<filename>`에 대응시킨다. 본문 중복 사본이나 symlink는 만들지 않는다.

**Step 3: tracked links 갱신**

사람용 링크는 가능하면 Issue directory가 아니라 `catalog.json` 또는 `current` 파일에 직접 연결한다.

**Step 4: README 이관 원장 추가**

다음을 기록한다.

- 이관 날짜
- v1 root와 v2 root
- deep Linear hierarchy 제거 이유
- Git commit history가 날짜별 본문 snapshot 역할을 한다는 결정
- `legacy-paths.json` 사용법

**Step 5: 링크 검사와 Commit**

```bash
python3 pm/tools/hermes/repository-mirror/validate.py --links --catalog --state
git diff --check
git add INDEX.md README.md develop/MVP1 pm/tools/hermes
git commit -m "docs: migrate repository mirror routing"
```

Expected: broken link 0, orphan mapping 0, byte mismatch 0.

---

### Task 10: End-to-end acceptance 검증

**Objective:** 구조 이관과 자동화가 실제 191 mappings에서 안전하게 동작함을 증명한다.

**Files:**
- Test: `pm/tools/hermes/repository-mirror/tests/**`
- Verify: `develop/MVP1/decision/mirrors/**`

**Step 1: unit tests**

```bash
python3 -m unittest discover -s pm/tools/hermes/repository-mirror/tests -v
```

Expected: 모두 PASS.

**Step 2: real plan idempotency**

Expected: `write=0`, `unchanged=191`, `candidates=0`, `errors=0`.

**Step 3: independent byte audit**

각 source를 exact SHA의 `git show <sha>:<source>`로 읽고 current body와 비교한다.

Expected: `191/191`, mismatch 0.

**Step 4: 구조 감사**

- `current/<service>/<APP-ID>/` 외 body 없음
- issue-level `INDEX.md` 없음
- catalog에서 191 mapping 전부 도달
- run ledger date/timezone/source SHA 유효
- old deep path tracked reference 0
- `__pycache__` 0

**Step 5: security tests**

- tampered plan
- stale remote
- symlink escape
- dirty automation clone
- duplicate cron lock
- source deletion
- candidate review gate

**Step 6: Commit**

```bash
git add pm/tools/hermes/repository-mirror develop/MVP1/decision/mirrors
git commit -m "test: verify date-based repository mirror workflow"
```

---

### Task 11: Hermes cron 등록 및 1회 수동 실행

**Objective:** 매일 12:00 KST에 deterministic script를 실행하고 결과를 보존한다.

**Files:**
- Runtime script: `/home/soma/Project/.mirror-sync/docs/pm/tools/hermes/repository-mirror/daily_sync.py`
- Runtime workdir: `/home/soma/Project/.mirror-sync/docs`
- Runtime logs: `/home/soma/Project/.mirror-sync/logs/YYYY/MM/`

**Step 1: timezone 확인**

```bash
date '+%Z %z'
```

Expected: `KST +0900`. 다르면 scheduler timezone을 먼저 명시적으로 교정한다.

**Step 2: cron 없이 동일 명령 수동 실행**

```bash
python3 pm/tools/hermes/repository-mirror/daily_sync.py \
  --mirror-home /home/soma/Project/.mirror-sync \
  --push-pr
```

Expected: JSON stdout 1개. `no_change`, `changed`, `review_required`, `failed` 중 하나.

**Step 3: Hermes cron 생성**

Hermes `cronjob` 도구에 다음 값을 사용한다.

```text
name: heymoa-repository-mirror-noon-kst
schedule: 0 12 * * *
script: /home/soma/Project/.mirror-sync/docs/pm/tools/hermes/repository-mirror/daily_sync.py
no_agent: true
workdir: /home/soma/Project/.mirror-sync/docs
```

`no_agent=true`를 사용해 LLM이 manifest/계층/삭제를 임의 판단하지 못하게 한다. script는 non-empty stdout만 사용자 메시지로 내보내고, no-change도 감사 목적상 한 줄 JSON을 출력한다.

**Step 4: delivery 결정**

현재 TUI의 기본/origin delivery는 실시간 알림 채널이 아니다.

- 로컬 기록만 필요: `deliver="local"`
- 메시징 알림 필요: gateway가 연결된 `telegram:<id>:<thread>`, `slack:<channel>`, 또는 `all`을 명시

알림 destination은 cron 생성 전에 사용자가 확정해야 한다.

**Step 5: cron 수동 run으로 검증**

cron 생성 후 `cronjob(action="run", job_id=<returned-id>)`을 한 번 실행한다.

Expected:

- 중복 lock 없음
- source SHA 3개 포함
- local log 생성
- 변경 없으면 Git commit/PR 없음
- 변경 있으면 date branch/PR 하나만 생성

**Step 6: 운영 문서 Commit**

```bash
git add pm/tools/hermes/repository-mirror/README.md pm/tools/hermes/repository-mirror/INDEX.md
git commit -m "docs: document daily repository mirror operation"
```

---

## Files Likely to Change

### Tooling

- `pm/tools/hermes/repository-mirror/repository_mirror.py`
- `pm/tools/hermes/repository-mirror/git_diff.py`
- `pm/tools/hermes/repository-mirror/manifest.json`
- `pm/tools/hermes/repository-mirror/state.json`
- `pm/tools/hermes/repository-mirror/metadata.py`
- `pm/tools/hermes/repository-mirror/linear_hierarchy.py`
- `pm/tools/hermes/repository-mirror/migrate_v1_to_v2.py`
- `pm/tools/hermes/repository-mirror/migrate_layout.py`
- `pm/tools/hermes/repository-mirror/bootstrap.py`
- `pm/tools/hermes/repository-mirror/daily_sync.py`
- `pm/tools/hermes/repository-mirror/validate.py`
- `pm/tools/hermes/repository-mirror/README.md`
- `pm/tools/hermes/repository-mirror/INDEX.md`
- `pm/tools/hermes/repository-mirror/tests/test_repository_mirror.py`
- `pm/tools/hermes/repository-mirror/tests/test_git_diff.py`
- `pm/tools/hermes/repository-mirror/tests/test_migrate_v1_to_v2.py`
- `pm/tools/hermes/repository-mirror/tests/test_migrate_layout.py`
- `pm/tools/hermes/repository-mirror/tests/test_metadata.py`
- `pm/tools/hermes/repository-mirror/tests/test_linear_hierarchy.py`
- `pm/tools/hermes/repository-mirror/tests/test_bootstrap.py`
- `pm/tools/hermes/repository-mirror/tests/test_daily_sync.py`

### Mirror storage and routing

- `develop/MVP1/decision/mirrors/INDEX.md`
- `develop/MVP1/decision/mirrors/catalog.json`
- `develop/MVP1/decision/mirrors/latest.json`
- `develop/MVP1/decision/mirrors/legacy-paths.json`
- `develop/MVP1/decision/mirrors/current/**`
- `develop/MVP1/decision/mirrors/runs/YYYY/MM/YYYY-MM-DD.json`
- `develop/MVP1/decision/INDEX.md`
- `INDEX.md`
- `README.md`

## Validation Checklist

- [ ] 세 source repo의 immutable `origin/dev` head SHA와 마지막 성공 `base_sha`를 기록한다.
- [ ] `base_sha`는 `head_sha`의 ancestor이며 history rewrite 시 자동 진행하지 않는다.
- [ ] 정상 일일 run은 `git diff --name-status -z base..head`의 affected path만 읽는다.
- [ ] mapped 파일 1개 변경 테스트에서 source body read와 destination write가 각각 1개다.
- [ ] 최초 bootstrap/full audit에서 191 mapping 모두 current body와 byte-identical이다.
- [ ] apply/verify/commit 실패 시 `latest.json.last_synced_sha`가 전진하지 않는다.
- [ ] 성공 commit에는 body, catalog, run ledger, latest checkpoint가 함께 포함된다.
- [ ] manifest destination collision이 0이다.
- [ ] current 아래 구조는 `service/APP-ID/filename` 하나뿐이며 parent 변경으로 body path가 이동하지 않는다.
- [ ] catalog key는 global APP identifier이고 동일 APP의 여러 service 문서가 한 node에 모인다.
- [ ] `parent`는 Linear `parentId`에서만 오며 `children`/`ancestors`는 결정적으로 재생성된다.
- [ ] 문서 없는 parent node도 유지되고 circular/orphan hierarchy는 자동 반영되지 않는다.
- [ ] Linear hierarchy 변경만 있는 날에도 catalog/INDEX PR이 생성된다.
- [ ] Linear 조회 실패 시 Git SHA와 Linear timestamp checkpoint가 모두 전진하지 않는다.
- [ ] catalog mapping 191/191, orphan 0이다.
- [ ] 새 후보·삭제·manual drift는 자동 반영되지 않는다.
- [ ] run date는 KST 기준이다.
- [ ] 변경 없는 날에는 PR/commit이 없다.
- [ ] 변경 있는 날에는 날짜별 branch/PR 하나만 생성된다.
- [ ] cron 재실행이 idempotent하고 lock으로 중복 실행이 차단된다.
- [ ] Markdown 상대 링크와 legacy path reference 오류가 0이다.
- [ ] 자동 merge는 없다.

## Risks and Tradeoffs

1. **날짜별 full snapshot을 두지 않음:** 폴더만 보면 과거 본문을 바로 열 수 없지만, Git commit/tree와 run ledger의 base/head SHA로 정확히 복원할 수 있다. 저장소 팽창과 191개 파일/일 중복을 피하는 이득이 더 크다.
2. **일일 run은 Git diff 기반:** 빠르고 변경 범위가 작지만 checkpoint 손상이나 history rewrite를 그대로 신뢰하면 누락될 수 있다. ancestry 검사, manifest hash gate, 최초 bootstrap full audit를 필수로 두고, 별도 `full-audit` 명령을 수동 또는 주기적으로 실행한다. 일일 12시 cron 자체는 전건 순회하지 않는다.
3. **Linear hierarchy를 경로에서 제거:** 탐색 시 계층이 덜 보이지만 catalog가 관계를 보존하고, 경로 이동 churn과 79개 INDEX 유지 비용이 크게 줄어든다.
4. **PR 자동 생성 권한:** `gh` credential이 필요하다. 권한이 없으면 runner는 local branch/report까지만 만들고 실패를 명시해야 한다.
5. **Cron 시간대:** 현재 host는 KST이나 서버 이전 시 달라질 수 있다. timezone preflight를 runner와 운영 문서에 고정한다.
6. **새 문서 발견:** 완전 자동 수집보다 안전한 중단을 선택한다. owner/target/hierarchy는 human review 후 manifest에 추가한다.
7. **기존 미커밋 worktree:** v1 체크포인트 없이 이관하면 rollback 경계가 흐려진다. Task 1을 반드시 먼저 수행한다.

## Open Questions Before Cron Activation

1. `12시`가 **정오 12:00 KST**인지 **자정 00:00 KST**인지 최종 확인.
2. cron 결과를 local-only로 둘지, Telegram/Slack 등 gateway destination으로 알릴지 결정.
3. 변경 PR을 자동 push/create까지 허용할지, local branch 생성까지만 허용할지 결정.
4. 날짜별 no-change 기록도 Git에 남길지. 권장값은 **local log만 유지하고 Git commit/PR은 만들지 않음**.

## Rollback

- v1 체크포인트 commit으로 돌아가면 기존 deep mirror 구조와 191 mapping/state를 즉시 복구할 수 있다.
- v2 migration commit들은 schema, layout, metadata, cron runner로 분리하므로 문제 구간만 revert한다.
- cron은 migration PR이 merge되고 수동 run이 통과하기 전에는 생성하지 않는다.
- 생성 후 문제가 생기면 cron을 pause하고 automation clone만 격리한다. source 개발 checkout과 docs main은 reset/clean하지 않는다.
