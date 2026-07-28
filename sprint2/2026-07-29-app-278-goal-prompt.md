# GOAL 프롬프트 — APP-278 서브 이슈 하나를 끝까지 끌고 간다

에픽 [APP-278](https://linear.app/minswon/issue/APP-278)의 서브 이슈를 하나씩 처리하는 재사용 프롬프트다.
설계 원본은 [`2026-07-29-app-278-viewer-realtime-design.md`](2026-07-29-app-278-viewer-realtime-design.md).

**쓰는 법**: 아래 블록을 복사하고 `{{ISSUE}}`만 바꿔 넣는다.
**순서**: `APP-279` → `APP-281` → `APP-280` → `APP-282` → `APP-284` → `APP-283` → `APP-285`
(279는 목 시드라 web 전부의 선행, 281은 server 계약이라 282·284의 선행. 281은 279와 병행 가능하다.)

---

## 프롬프트

````
# GOAL: {{ISSUE}}을 dev에 넣는다

## 0. 준비

작업 레포는 이슈 라벨이 정한다 — `heymoa-web` → `/Users/kms/Desktop/heymoa/heymoa-web`,
`heymoa-server` → `/Users/kms/Desktop/heymoa/heymoa-server`.
계약을 건드리면 `/Users/kms/Desktop/heymoa/docs`도 함께 본다.

```bash
git checkout dev && git pull origin dev
```

docs 레포는 `dev`가 없다 — `main`을 쓴다.

## 1. 이슈를 읽고 코드와 대조한다 (코드 수정 전)

이슈 본문의 `할 일`을 하나씩 `grep`으로 짚는다. **이슈는 며칠 전 상태라 이미 고쳐졌거나
절반만 남아 있을 수 있다.** 남은 것이 제목과 다르면 이슈를 먼저 고쳐 쓴다.

설계 문서 §4(핵심 결정)와 §5(안 하는 것)를 읽는다. **그 결정을 뒤집으려면 먼저 근거를
대고 확인을 받는다** — 조용히 다르게 구현하지 않는다.

## 2. 착수

1. Linear 상태를 In Progress로, assignee를 채운다
2. `git checkout -b feature/app-N-slug`
3. 착수 댓글 ①을 단다 (3~5줄: 무엇부터 볼지, 어떤 순서로)

**2를 건너뛰기 쉽다.** 코드부터 만지면 옆에서 보는 사람에게는 아무도 안 잡은 이슈로 보인다.

## 3. 구현

- **TDD.** 실패하는 테스트를 먼저 쓴다
- 레포 규칙(`.claude/rules/`)이 매 세션 로드된다. 특히 web은 `error-loading`·`api-data`·
  `architecture`, server는 `architecture`(Service→Service 금지)·`api-contract`·`testing`
- **디자인 판단은 MSW로 실제 앱을 보고 한다. 추측 금지.** web이면 dev 서버를 띄우고 실측한다
- 계약을 바꿨으면 web은 `pnpm orval` 후 MSW 핸들러를, server는 `./gradlew clean openapi3`
  후 docs 미러를 맞춘다 (`clean`을 빼면 삭제된 경로가 되살아난다)
- 설계와 다르게 갔으면 **그 자리에서** 댓글 ③을 단다. 막혔으면 ④

## 4. 로컬 검증 게이트

**web**
```bash
pnpm test:run && pnpm lint && pnpm typecheck && pnpm build && pnpm test:e2e
```
다섯이 각각 다른 것을 본다. `pnpm build`는 Next가 포함하는 파일만 보므로
`.test.tsx`의 계약 위반은 `typecheck`만 잡는다.

**server**
```bash
./gradlew spotlessCheck build
```
계약을 건드렸으면 `npx --yes @asyncapi/cli validate asyncapi.yml`도 (CI에 없다).

**하나라도 실패하면 여기서 멈춘다.** 통과 출력을 실제로 확인하고 넘어간다.

## 5. codex 적대적 리뷰 2회 — 서로 다른 렌즈

`codex exec review --base dev`가 이 레포들의 **유일한 코드 리뷰 게이트**다.
GitHub 원격 `@codex` 봇 리뷰는 요청하지도 반영하지도 않는다.

**두 번 돌린다. 프롬프트를 다르게 준다** — 같은 프롬프트를 두 번 돌리면 같은 것만 두 번 본다.

### 리뷰어 A — 정확성과 실패 경로

```bash
codex exec review --base dev "이 변경을 깨뜨리려고 시도해. 동작한다는 증거가 아니라 깨지는 시나리오를 찾는 게 목적이야.

- 동시성: 두 사람이 동시에 하면? 같은 사람이 탭 두 개면?
- 실패 경로: 네트워크 끊김, 서버 재시작, 트랜잭션 롤백, 예외가 finally를 지나는가
- 순서: 이벤트가 REST보다 먼저/늦게 오면? 구독 전에 발행된 것은?
- 상태 조합: 회의 상태 × 녹음 상태 × 역할(시작자/뷰어) × 뷰 모드(side/full)에서 처리 안 된 칸
- 계약: 응답·이벤트 스키마가 실제 소비자가 기대하는 것과 맞는가. nullable을 optional로 착각했는가
- 권한: 인가 검사가 시점 하나에만 걸려 있는가. 그 사이 권한이 사라지면?

각 발견에 구체적 입력·순서와 file:line을 대. 낙관적으로 넘어가지 마."
```

### 리뷰어 B — 과설계와 레포 규칙

```bash
codex exec review --base dev "이 변경에서 지울 것을 찾아. 그리고 이 레포의 규칙을 어긴 곳을 찾아.

- 이미 있는 것을 다시 만들었나 (레포 안의 헬퍼·유틸·패턴, stdlib, 이미 깔린 의존성)
- 구현이 하나뿐인 인터페이스, 값이 하나뿐인 설정, 미래를 위한 추상화
- 레이어: server는 Service→Service 직접 호출 금지, DTO는 presentation에, 조회는 Dao
- web은 제품 컴포넌트가 API를 직접 fetch하지 않는가, 생성물(lib/api/generated)을 건드렸는가
- 지속 상태를 토스트로 처리했는가 (규칙: 지속 상태는 인라인 Alert)
- 폴링·구독·타이머를 중복으로 걸었는가
- 테스트가 보일러플레이트를 검사하는가

각 발견에 무엇을 무엇으로 대체하는지 한 줄로 써. file:line을 대."
```

**P1·P2를 고치고 4번 게이트를 다시 돌린다.** 회차 기록이 필요하면
`docs/codex-review-app-N.md`에 남긴다 (날짜를 붙이지 않는다 — 리뷰 skill이 찾는 패턴에서 빠진다).

## 6. 머지 — 레포마다 다르다

**heymoa-web (PR 없음)**
```bash
git checkout dev && git merge --squash feature/app-N-slug
git commit -m "[APP-N] 제목"
git push
```
커밋 제목이 `[APP-N] 제목`이다. conventional prefix를 붙이지 않는다.

**heymoa-server (PR 있음)**
- 커밋 제목: conventional prefix + 한글 요약 (`feat: 노트 토픽 구독 인가 추가`)
- **PR 제목: `[APP-N] 제목`** — conventional prefix를 붙이지 않는다
- **이 둘이 다르다. 자주 틀리는 자리다.**
- PR 본문은 repo 템플릿. CI(`spotlessCheck` + `build`) 통과 후 병합

## 7. 완료

머지된 직후 Linear를 Done으로 옮기고 완료 댓글 ⑤를 단다.

```markdown
머지: <커밋 또는 PR 링크>

**된 것**
- 무엇이 실제로 동작합니다 (검증한 방법을 한 줄로)

**안 된 것**
- 무엇이 왜 남았습니다. 후속 이슈가 있으면 링크

**설계와 달라진 것**
- 없으면 "없습니다"라고 적습니다
```

**"안 된 것"이 비어 있으면 대개 안 본 것이다.** 정말 없으면 없다고 적는다.

## 하지 않는 것

- 이슈 번호 없이 코드를 건드리지 않는다 (오타·문구는 `chore:`·`docs:` bare 예외)
- 설계 문서 §5의 "안 하는 것"을 슬쩍 넣지 않는다
- 검증을 건너뛰고 "될 것 같다"로 넘어가지 않는다
- 요청받지 않은 리팩터링을 끼워 넣지 않는다
````

---

## 자율 실행 — 이렇게 프롬프트한다

사람이 자리를 비운 동안 서브 이슈 전부를 끝까지 끄는 모드다. 위 프롬프트의 절차는 그대로 두고
**판단 권한과 정지 조건만 더한다.**

### 붙여 넣을 프롬프트

```
APP-278의 서브 이슈를 순서대로 전부 처리해.
docs/sprint2/2026-07-29-app-278-goal-prompt.md의 절차를 따르고 "자율 실행" 규칙을 적용해.

- 선택은 알아서 하고, 판단 기록만 docs/sprint2/decisions-app-278.md에 남겨
- dev까지 머지해. main은 건드리지 마
- 끝날 때까지 멈추지 마. 막히면 그 이슈만 남기고 다음으로 넘어가

순서: APP-279 → APP-285 → APP-280 → APP-281 → APP-282 → APP-284 → APP-283
```

### 판단 기준 — 위에서 걸리면 아래는 안 본다

| | 기준 |
|---|---|
| 1 | **계약·레포 규칙이 이미 정한 것** — 지속 상태는 인라인 Alert, Service→Service 금지, 생성물 편집 금지 |
| 2 | **실측 근거** — 추측과 충돌하면 실측이 이긴다 |
| 3 | **UI/UX — 화면만 보고 무엇을 할지 아는가** — 막혔으면 왜 막혔는지가 화면에 남아야 하고, 뷰어에게 시작자 어휘를 쓰지 않는다 |
| 4 | **레포에 이미 있는 패턴** — 새 컴포넌트보다 기존 것 재사용 |
| 5 | **게으른 쪽** — 둘 다 되면 diff가 작은 쪽 |

### 멈추는 조건

아래는 혼자 결정하지 않는다. **그 이슈만 브랜치에 남기고 기록한 뒤 다음으로 넘어간다.**

- 설계 문서 §4의 결정 6개를 뒤집어야 할 때
- 계약(openapi3·asyncapi)을 설계에 없던 방향으로 바꿔야 할 때
- 검증 게이트가 2회 이상 같은 이유로 실패할 때
- 되돌리기 어려운 것 — `main` 머지, force push, 데이터 삭제, 외부 서비스 호출

### 되돌아가는 세 겹

| 겹 | 되돌리는 법 |
|---|---|
| 브랜치 | 이슈 하나 = 브랜치 하나. `git branch -D feature/app-N-...` |
| 커밋 | 판단이 갈린 지점마다 커밋을 끊는다 → 그 커밋만 `revert` |
| dev 머지 | squash라 커밋 하나다 → `git revert <sha>` |

### 결정 로그 형식

`docs/sprint2/decisions-app-278.md`에 append한다.

```markdown
### D-03 · APP-280 · side 탭을 셋으로 둔다
- **고른 것**: 진행 중 `전사·챗봇·노트 정보`
- **대안**: 넷(요약 상시) / 챗봇을 시트 하단 컴포저로
- **근거**: 기준 3 — 좁은 면에서 한 번에 하나. 기준 4 — SharedChatPanel 재사용
- **되돌리기**: 커밋 abc1234만 revert. 탭 배열 한 곳
- **뒤집힐 조건**: 실측에서 탭 전환이 대화 맥락을 끊으면
```

**기록하는 것**: 갈림길이 있었고 한쪽을 골랐을 때만. 규칙이 이미 정한 것(기준 1)은 판단이
아니므로 안 적는다. 적는 기준은 *"아침에 이걸 왜 이렇게 했냐고 물을 만한가"*다.

---

## 루프로 돌릴 때

이슈 하나가 끝나면 다음 이슈로 같은 프롬프트를 다시 태운다. 매 회차 시작에 세 레포를
당기고, **직전 이슈가 계약을 바꿨으면 `pnpm orval` / `openapi3` 미러부터 맞춘다.**

의존 때문에 순서를 지켜야 한다.

```
APP-279 (web, 목 시드 + 뷰어 전사)      ─┐
APP-281 (server, 계약 보강)             ─┤ 병행 가능
                                         │
APP-280 (web, side)        ← 279         │
APP-282 (server, 토픽)     ← 281         │
APP-284 (web, 목록)        ← 281         │
APP-283 (web, 구독)        ← 282, 279    │
APP-285 (web, 독 겹침 버그)  독립         ┘
```
