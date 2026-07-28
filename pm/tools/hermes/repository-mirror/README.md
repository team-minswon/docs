# Repository 동기화와 Issue spec mirror

> 갱신일 2026-07-28

구현 저장소가 소유한 Issue/Sub-issue 문서를 정확한 40자 commit에서 읽어
[`develop/MVP1/decision/mirrors/`](../../../../develop/MVP1/decision/mirrors/INDEX.md)로
단방향 복사하는 실행 도구다. legacy `repository_mirror.py`와 migration CLI는 외부 시스템에 쓰지 않는다. `daily_sync.py`는 기본 dry-run이며, 전용 automation checkout에서 명시적 `--apply --push-pr`를 함께 준 경우에만 branch·commit·push·PR을 만들고 merge는 하지 않는다.

## 한 번에 실행하는 안전 명령

저장소 checkout의 local work를 건드리지 않고 fetch와 freshness만 검사한다.

```bash
python3 pm/tools/hermes/repository-mirror/repository_mirror.py \
  --manifest pm/tools/hermes/repository-mirror/manifest.json sync
```

clean `dev`가 `origin/dev`보다 뒤에 있을 때만 명시적으로 fast-forward한다.

```bash
python3 pm/tools/hermes/repository-mirror/repository_mirror.py \
  --manifest pm/tools/hermes/repository-mirror/manifest.json sync --apply
```

dirty, wrong branch, ahead, diverged, fetch 실패면 checkout을 수정하지 않고 non-zero로 끝난다.
`sync`의 기본값은 check이며 `pull`하지 않는다.

## Phase A: v2 schema와 compact destination

v2 manifest는 전체 destination을 저장하지 않는다. `owner`, `source`, `target_name`에서
`develop/MVP1/decision/mirrors/current/<service>/<APP-ID>/<target_name>`을 결정적으로
파생한다. `target_name`은 단일 상대 파일명만 허용하며 absolute path, `..`, 하위 경로,
동일 service/owner filename 충돌을 거부한다.

schema migration은 기본 check와 write를 분리한다. `--write`는 manifest/state와 mirror
root의 `latest.json` 세 파일을 하나의 transaction으로 갱신하며, 중간 교체 실패 시
세 파일 모두 실행 전 bytes로 rollback한다.

```bash
python3 pm/tools/hermes/repository-mirror/migrate_v1_to_v2.py \
  --manifest pm/tools/hermes/repository-mirror/manifest.json \
  --state pm/tools/hermes/repository-mirror/state.json \
  --check --report /tmp/mirror-v2-migration.json
```

layout migration은 dry-run 검토와 authenticated apply를 거쳐 2026-07-28에 real corpus에 적용했다. 적용 결과는 191개 본문 이동, legacy `INDEX.md` 84개 제거, 오류 0이며 같은 state로 재실행하면 action 0인 no-op이다.

적용된 real corpus plan의 legacy `INDEX.md` 삭제 84건은 compact `current/`의
`catalog.json`·root `INDEX.md`가 대신하는 **생성 navigation 제거**로 의도한 것이다.
삭제 plan은 mapped legacy 본문으로 이어지는 디렉터리 경로 아래의 `INDEX.md`에만
한정하며, 그 밖의 파일이나 unrelated mirror 디렉터리의 `INDEX.md`는 포함하지 않는다.
각 삭제·이동 action의 SHA-256과 manifest/state에서 재생성한 전체 action set이 모두
일치해야 apply할 수 있다.

```bash
python3 pm/tools/hermes/repository-mirror/migrate_layout.py \
  --manifest pm/tools/hermes/repository-mirror/manifest.json \
  --state pm/tools/hermes/repository-mirror/state.json \
  --output /tmp/mirror-layout-migration.json
```

검토가 끝난 별도 단계에서만 같은 명령에 `--apply`를 붙인다. plan의 manifest hash,
source hash, resolved containment를 다시 검증하므로 변조·manual drift·symlink escape면
이동을 시작하지 않는다. apply 중 filesystem 오류가 발생하면 이미 이동한 본문과 삭제한
legacy `INDEX.md`, 기존 destination을 실행 전 bytes로 rollback한다.

## Phase A: changed-only incremental dry-run

[`latest.json`](../../../../develop/MVP1/decision/mirrors/latest.json)의 service별
`last_synced_sha`와 immutable remote head 사이를 NUL-delimited
`git diff --name-status -z --find-renames`로 읽는다.

```bash
python3 pm/tools/hermes/repository-mirror/git_diff.py \
  --manifest pm/tools/hermes/repository-mirror/manifest.json \
  --state pm/tools/hermes/repository-mirror/state.json \
  --latest develop/MVP1/decision/mirrors/latest.json \
  --output /tmp/mirror-incremental-plan.json
```

정상 일일 plan은 changed mapped source만 `git show <head_sha>:<path>`로 읽고 working
tree body나 unchanged mapping을 읽지 않는다. `A/M` mapped만 write하며 unmapped `A/C`,
`D`, `R`, ownership 불명확, destination collision, affected manual drift는 review/error로
중단한다. checkpoint 없음은 `bootstrap_required`, ancestry 단절은 `history_rewrite`,
같은 SHA는 `no_change`, manifest hash/schema 변경은 `full_audit_required`와
`EXIT_INTEGRITY_ERROR(30)`이다. checkpoint는
affected apply와 byte 검증이 성공한 뒤에만 임시 파일과 `os.replace`로 전진한다.

## Legacy full Mirror plan과 apply

docs 저장소 루트에서 exact source SHA가 든 JSON plan을 만든다.

```bash
python3 pm/tools/hermes/repository-mirror/repository_mirror.py \
  --manifest pm/tools/hermes/repository-mirror/manifest.json \
  --state pm/tools/hermes/repository-mirror/state.json \
  plan --output /tmp/heymoa-mirror-plan.json
```

`plan`도 dirty/branch를 검사하고 `fetch --prune`을 다시 수행한 뒤
`origin/dev == HEAD`인 40자 commit의 Git object만 읽는다. working-tree bytes는 읽지
않는다. 결과에는 `source_shas`, `write`, `unchanged`, `candidates`, `errors`가 있다.
새 후보의 parent를 추측하지 않으며 `hierarchy: null`로 둔다.

plan을 검토한 뒤에만 apply한다.

```bash
python3 pm/tools/hermes/repository-mirror/repository_mirror.py \
  --manifest pm/tools/hermes/repository-mirror/manifest.json \
  --state pm/tools/hermes/repository-mirror/state.json \
  apply --plan /tmp/heymoa-mirror-plan.json
```

apply는 plan version·plan errors·manifest membership·action 종류·destination 중복과
resolved path containment를 먼저 검증한다. 이어 세 source checkout 모두에
`fetch --prune`을 다시 실행하고 clean `dev`의 HEAD가 현재 remote와 plan SHA에
동시에 일치하는지 확인한다. 이 모든 검증이 끝나기 전에는 destination이나 state를
쓰지 않는다.
source bytes는 임시 파일을 거쳐 원자적으로 교체하며 본문을 decode하거나 정규화하지 않는다.
성공한 apply는 `state.json`을 갱신한다. 같은 source로 두 번째 실행하면 `unchanged`다.

## 설정과 생성물 경계

- `manifest.json`: 사람이 검토한다. 저장소, checkout, `dev`, 탐색 scope와
  `owner/source/target_name` mapping 191개를 명시한다.
- `state.json`: `generated: true`인 생성 baseline이다. compact destination별 마지막 승인
  bytes와 source SHA를 기록한다. layout 이관이 끝나 `legacy_mirror`는 더 이상 존재하지 않는다.
- `develop/MVP1/decision/mirrors/latest.json`: repository별 마지막 성공 SHA, Linear checkpoint와 manifest
  hash다. affected apply/verify가 실패하면 전진하지 않는다.
- `develop/MVP1/decision/mirrors/catalog.json`: manifest owner와 명시적 parent closure, 서비스별
  current 문서 링크를 보관하는 전역 생성 graph다.
- root `develop/MVP1/decision/mirrors/INDEX.md`: catalog/latest에서 결정적으로 렌더링하는 사람용 routing이다.
  issue/service별 legacy INDEX는 v2 입력이나 출력이 아니다.

## apply 후 routing/metadata gate

runtime 안전성은 자유 형식 Markdown을 파싱하지 않고 manifest/state/catalog/latest의 구조와 bytes로 검증한다. apply 후에는 다음을 확인한다.

- manifest destination, state key, `current/` 실제 파일 집합이 정확히 같은가
- 191개 current body가 state의 SHA-256 및 immutable source SHA bytes와 같은가
- catalog document 링크가 191개 mapping에 정확히 대응하고 extra/missing link가 없는가
- catalog node가 manifest owner와 Linear의 명시적 parent closure만 포함하며 cycle/orphan이 없는가
- `latest.json`의 repository SHA, Linear window, manifest hash가 검증된 적용 시점과 같은가
- root `mirrors/INDEX.md`가 catalog/latest에서 결정적으로 재생성되고 일반 docs 링크가 모두 유효한가

source 원문의 상대 링크는 source 저장소 위치를 기준으로 하므로 byte-identical `current/` 본문 링크 검사의 대상에서 제외한다.

## 실패는 보존 쪽으로

| 오류 | 동작 |
|---|---|
| `dirty`, `wrong_branch`, `ahead`, `diverged`, `ff_failed` | source checkout 수정 거부 |
| `stale_source_sha` | plan apply 거부 |
| `invalid_plan_version`, `plan_has_errors`, `non_manifest_action` | 변조되거나 실패한 plan 전체 apply 거부 |
| `manual_drift` | destination 덮어쓰기 거부 |
| `source_deleted` | 누락 보고, 기존 mirror 유지 |
| `ambiguous_ownership` | 후보/mapping 거부, parent 추측 안 함 |
| `destination_collision`, `duplicate_destination`, `outside_mirror_root` | 전체 plan/apply 실패 |

테스트:

```bash
python3 -m unittest discover \
  -s pm/tools/hermes/repository-mirror/tests -v
```

## Phase B: Linear 계층, metadata, 일일 runner

Phase B는 Linear의 명시적 `parentId`만 사용하는 전역 APP graph를 만든다. 경로·제목·cycle,
related/duplicate 관계로 parent를 추론하지 않는다. 같은 APP의 ai/server/web 문서는
`catalog.json` 한 node에 합치며 문서 없는 ancestor도 유지한다. parent가 바뀌어도
`current/<service>/<APP-ID>/` 본문은 이동하지 않고 catalog와 root INDEX만 바뀐다.

초기 순서는 **v2 schema 적용 → layout apply/재검증 → snapshot metadata bootstrap
→ 변경 검토·commit/merge → automation clone에서 daily runner dry-run → cron 등록**이다.
layout과 snapshot metadata bootstrap은 2026-07-28에 이 순서로 적용·검증됐다. 다음 명령은
metadata와 일일 runner의 현재 상태를 쓰기 없이 재검증한다.

```bash
python3 pm/tools/hermes/repository-mirror/metadata.py bootstrap \
  --manifest pm/tools/hermes/repository-mirror/manifest.json \
  --state pm/tools/hermes/repository-mirror/state.json \
  --snapshot /tmp/heymoa-linear-hierarchy-snapshot.json

python3 pm/tools/hermes/repository-mirror/daily_sync.py \
  --snapshot /tmp/heymoa-linear-hierarchy-snapshot.json
```

운영 Linear 조회는 runtime의 `LINEAR_API_KEY`만 사용한다. **현재 실제 API dry-run의
선행 blocker는 automation 환경에 이 key를 주입하는 것**이다. 저장소와 로그에는 key를
쓰지 않는다. key 누락, 권한/timeout/API 오류, pagination cursor 반복·상한 초과,
orphan/cycle이면 body 쓰기 전에 실패하고 Git과 Linear checkpoint를 모두 유지한다.
조회는 `includeArchived:true`와 cursor pagination을 사용한다. snapshot provider는
테스트와 초기 bootstrap 전용이다.

daily runner는 manifest owner 합집합과 현재 catalog node key 합집합을 **relevant
identifier**로 전달한다. window pagination은 APP team 전체를 훑을 수 있지만 이 집합
밖의 변경은 `changed_identifiers`와 provider 결과에서 버린다. manifest owner 중 현재
catalog에 없는 항목만 **owner lookup hint**로 exact 조회하며, 변경된 relevant issue가
가리키는 catalog 미등록 parent만 root 또는 기존 known ancestor에 닿을 때까지 재귀 exact
조회한다. 따라서 unchanged mapped owner는 매일 exact 조회하지 않는다.

`daily_sync.py` 기본값은 fetch도 write도 하지 않는 read-only dry-run이다. `--apply`는
fully clean인 전용 automation checkout이 `main == origin/main`일 때만 source remote를
fetch/pin한 뒤 local branch와 commit까지 만든다. 게시까지는 `--apply --push-pr`가
필요하며 merge 명령은 없다. branch는 `chore/mirror-sync-YYYY-MM-DD`, commit/PR title은
`chore: sync repository mirrors for YYYY-MM-DD`다. candidate,
delete/rename/copy, hierarchy pending, history rewrite, manifest mismatch, manual drift는
write와 checkpoint 전진을 막는다. no-change는 Git run ledger/commit/PR을 만들지 않는다.

API incremental 조회 결과만으로 catalog를 만들지 않는다. 기존 `catalog.json`의 schema,
manifest hash, graph 파생 필드, 전체 mapping 문서 링크와 current hash를 검증하고,
unchanged issue를 복원한 뒤 changed issue와 ancestor를 merge해 전체 graph를 다시 만든다.
catalog가 없거나 malformed/stale이면 write 전에 중단한다. bootstrap만 full snapshot을 쓴다.
catalog 재구성은 manifest owner를 하나도 버리지 않고 각 owner의 명시적 parent 재귀
closure만 남긴다. 더는 owner가 가리키지 않는 bodyless ancestor와 unrelated raw node는
결정적으로 제거한다.

본문·catalog·INDEX·run·state를 쓴 뒤 affected hash와 전역 graph/state/current 불변식을
검증하고 마지막에 latest checkpoint를 쓴다. branch 생성·add·commit 실패까지는 모든
파일과 checkpoint를 실행 전 bytes로 rollback한다. commit 뒤 push/PR이 실패하면 commit을
되돌리지 않고 `publish_pending`과 branch를 남겨 같은 날짜 재실행이 source bytes를 다시
적용하지 않고 publish만 retry하게 한다. 기존 PR이면 update하며 자동 merge는 없다.

### 상태와 종료 코드

| status | 뜻 | 종료 |
|---|---|---:|
| `no_change` | Git/Linear 변경 없음, write 없음 | 0 |
| `change_planned` | dry-run에서 안전한 변경 감지 | 0 |
| `changed` | local apply·검증·docs commit 성공 (또는 pending publish retry 성공) | 0 |
| `publish_pending` | commit은 보존, push 또는 PR 재시도 필요 | non-zero |
| `review_required`, `history_rewrite`, `linear_failure`, `catalog_invalid`, `commit_failure`, `prerequisite_failure` | write 금지 또는 transaction rollback된 차단/실패 | non-zero |

운영 순서는 다음과 같다.

1. v2 schema와 layout을 별도 검토·적용하고 두 번째 dry-run이 idempotent인지 확인한다.
2. full Linear snapshot으로 metadata bootstrap dry-run 후 transaction write를 별도 변경으로 commit/merge한다.
3. 전용 automation clone에 `LINEAR_API_KEY`를 주입하고 API daily dry-run을 수행한다.
4. `--apply`로 local commit까지 검증한다.
5. `--apply --push-pr`로 push/PR create 또는 같은 날짜 PR update를 검증한다.
6. 수동 성공 증빙 뒤에만 cron을 별도 승인으로 등록한다. merge는 사람이 수행한다.

cron은 v2 layout과 initial metadata가 별도 PR로 merge되고, automation clone이 clean하며,
snapshot 없는 API dry-run과 수동 `--apply` 검증이 끝난 뒤에만 등록한다. 권장 schedule은
KST `0 12 * * *`이고 cron은 LLM 없이 이 script만 실행한다.
