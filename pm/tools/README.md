# pm/tools — 도구 운영·연동

> 파일 목록: [INDEX.md](INDEX.md) — 문서를 추가·이동·삭제하면 INDEX.md를 같은 커밋에서 갱신한다.

> 점검 기준일: 2026-07-22 · 경로 이관: 2026-07-26 (구 `pm/` 루트 → `pm/tools/`)

제품 판단·요구사항·스토리는 [상위 층위](../README.md)(`1-vision`~`6-sprints`)에 있다. 이 폴더는 **그것을 어떤 도구로 굴리는가** — Slack 요청·승인, Linear 실행 원장, Notion 결정 기록, GitHub 구현 근거, Hermes 제어 계층 — 만 다룬다.

도구는 원본을 소유하지 않는다. 같은 사실을 제품 문서와 이 폴더에 복사하지 않고, 어느 쪽이 원본인지만 명시한다.

## 결론

HeyMoa의 정보를 하나의 도구로 옮길 필요는 없다. **Slack을 사람의 단일 요청·승인 창구**, **`APP-{번호}`를 공통 연결 키**, **Hermes를 조회·비교·실행하는 제어 계층**으로 두고 각 원본은 현재 도구에 남기는 방식이 가장 적합하다.

```text
사람 ── Slack 요청·승인 ── Hermes
                            ├─ Notion: 왜·무엇·결정
                            ├─ Linear: 누가·언제·상태
                            ├─ GitHub: 구현·review·검증
                            └─ docs/contracts: 서비스 연결 계약
```

여기서 일원화는 데이터를 복제하는 것이 아니라 다음 세 가지를 통일하는 뜻이다.

1. 들어오는 곳: `#heymoa-pm`
2. 작업 식별자: `APP-{번호}`
3. 원본 간 연결: Notion → Linear → GitHub → Linear의 URL 사슬

## 현재 상태 요약

| 영역 | 확인된 현재 방식 | 가장 큰 문제 | 집중할 지점 | 상세 |
|---|---|---|---|---|
| Slack | 목적별 채널은 많지만 대부분 비어 있고, `#linear`는 생성 알림 위주, `#hermes-nortify`는 Gateway 상태와 장문 출력이 혼재 | 요청·승인 진입점과 알림의 경계가 없음 | PM 채널 1개와 이벤트·시스템 알림 채널 분리 | [Slack 운영](slack/README.md) |
| Linear | `App` 단일 팀·MVP 프로젝트·repo 라벨 사용, 활성 11건 모두 담당자는 있으나 기한 없음 | 목표일과 이슈 일정, 하위 이슈 상태, 외부 근거가 연결되지 않음 | 실행 원장으로 고정하고 기한·검증·링크 복구 | [Linear 운영](linear/README.md) |
| Notion | 기록·회의록·멘토링 DB에서 제품 판단과 개인 할 일을 함께 관리 | MVP 결정이 분산되고 Linear와 상태가 중복됨 | 현재 MVP 한 페이지와 결정/작업 경계 확립 | [Notion 운영](notion/README.md) |
| GitHub·repo | web/server/ai/infra/docs마다 branch·PR·CI 방식이 다름 | APP 키, 완료 근거, 계약 sync 방향이 불일치 | 공통 추적 키와 최소 PR·검증 규칙 | [GitHub·repo 운영](github/README.md) |
| `docs` | 교차 서비스 계약과 제품·운영 문서를 보관 | 계약별 원본·mirror 방향을 모르면 잘못 수정할 수 있음 | `contracts/README.md`를 계약 registry로 유지 | [서비스 통신 계약](../../develop/MVP1/contracts/README.md) |
| Hermes | Slack에서 요청받아 여러 원본을 연결하는 방향으로 설계 | 원본 정형화 전에 쓰기를 넓히면 오류가 확산됨 | 읽기·불일치 탐지부터 시작하고 쓰기는 승인 | [Hermes PM 운영](hermes/README.md) |

## 최우선 조치

### P0 — Notion 평문 비밀정보 회전

Notion `개발실`에서 공용 계정 비밀번호, OAuth secret, 서버 접속 정보가 평문으로 확인됐다. 실제 값은 이 저장소에 복사하지 않았다.

- 해당 자격증명을 이미 노출된 것으로 간주하고 회전한다.
- 실제 값은 비밀번호 관리 도구와 용도별 secret 저장소로 옮긴다.
- Notion에는 저장 위치, 담당자, 접근 절차, 마지막 회전일만 남긴다.

문서 템플릿이나 자동화보다 먼저 처리해야 한다.

### P0 — 승인 원장 하나로 통일

현재 PM 문서는 Slack 승인을, Linear APP-91/93은 Linear 승인을 정의해 충돌한다. 앞서 정한 운영 방향에 따라 다음으로 고정한다.

- Slack: 사람의 요청, 변경 Proposal, 승인·보류
- Linear: 승인 후 실행된 작업의 범위, 담당, 기한, 상태, 결과
- 필요하면 Linear 댓글에 Slack 승인 스레드 URL만 연결

APP-91/93의 “Linear 단일 승인 창구” 문구는 별도 승인 후 개정해야 한다.

### P0 — 최신 구현 판단 기준 교정

홈서버 checkout은 GitHub 최신보다 뒤처진 저장소가 있고 `heymoa-ai` checkout은 현재 구현을 반영하지 못한다.

- 회의 준비는 GitHub connector를 먼저 조회한다.
- 로컬 파일이 필요할 때만 checkout을 보조로 쓰고 fetch 시각·branch·HEAD를 기록한다.
- `git status`의 clean/up-to-date 문구만으로 최신 상태를 판단하지 않는다.

## 목표 운영 경계

| 정보 | 단일 원본 | 다른 도구에 남길 것 |
|---|---|---|
| 제품 문제, 현재 MVP, 결정 이유 | Notion | 결정 링크와 한 줄 요약 |
| 담당자, 기한, 우선순위, 상태, 의존성 | Linear | 구조화 필드와 원본 링크 |
| 코드, repo-local 설계, diff, review, CI 결과 | GitHub·repo | PR·commit·검증 링크 |
| 교차 서비스 interface와 sync 방향 | `docs/contracts` | 계약 commit SHA |
| 사람 요청, 변경 제안, 승인 | Slack | Proposal Hash, Action ID, 결과 URL |
| 원본 비교, 불일치 탐지, 승인된 실행 | Hermes | 원본을 소유하지 않음 |

담당자·상태를 Notion 체크박스와 Linear에서 동시에 관리하거나, 구현 세부를 Notion에 복사하지 않는다. 자동화가 멈춰도 어느 곳이 원본인지 알 수 있어야 한다.

## 공통 연결 규칙

1. Notion 회의록에서 결정과 작업 후보를 구분한다.
2. 작업 후보는 기존 Linear 이슈를 먼저 찾고, 없을 때만 생성 Proposal을 만든다.
3. Slack PM 스레드에서 Action ID와 Proposal Hash로 쓰기를 승인한다.
4. 승인된 작업을 Linear에 반영하고 Notion 원문 URL을 연결한다.
5. branch는 `<type>/app-<번호>/<ascii-slug>`, PR 제목은 `[APP-번호] 제목`을 사용한다.
6. PR·commit·검증 결과를 Linear에 되돌리고, Notion에는 제품 영향과 대표 링크만 남긴다.
7. 계약 변경이면 관련 `docs/contracts` commit SHA를 PR과 Linear에 추가한다.
8. Slack에는 전체 내용을 복사하지 않고 결과와 원본 URL만 보고한다.

repo 변경만으로 Linear 이슈를 자동 완료하지 않는다. PR·검증 근거와 Linear 완료 조건이 확인된 뒤 `In Review`, 사람의 확인 후 `Done`으로 이동한다.

## 매일 13시 회의 운영

### 회의 전

PM Agent가 마지막 회의 이후의 원본을 읽어 하나의 Slack 스레드에 다음만 요약한다.

- Linear 담당자·상태·기한 변화
- 연결된 GitHub PR·commit·검증 결과
- Notion 결정·MVP 범위 변화
- Linear 링크 없는 구현, Notion 근거 없는 작업, 오래된 checkout 같은 불일치
- 오늘 결정할 질문과 작업 후보

### 회의 중

- 사람은 Notion에 안건, 결정, 보류, 작업 후보만 간단히 기록한다.
- 작업 후보의 담당자·기한을 확정하되 Notion 체크박스로 진행 상태를 계속 관리하지 않는다.
- PM Agent의 변경안은 Slack 스레드에서 승인·수정·보류한다.

### 회의 후

- 승인된 Action만 Notion·Linear에 반영한다.
- 생성·수정된 Linear URL을 회의록에 역링크한다.
- 실패한 Action은 성공한 Action과 분리해 보고하고 자동 rollback하지 않는다.

초기 2~3회는 수동 호출로 운영한다. 결과 형식과 누락 탐지가 안정된 뒤에만 회의 전 Cron을 켠다.

## 도입 순서

1. Notion 비밀정보 회전 및 저장 위치 분리
2. `#heymoa-pm` 생성 또는 `#hermes-nortify` 정리·전환
3. Slack 승인 / Linear 실행 원장 경계 확정 및 APP-91/93 문구 정리
4. Notion `현재 MVP` 기준 페이지와 회의록 최소 템플릿 승인
5. Linear APP-91 하위 이슈의 실제 상태·기한·중복 관계 정리
6. GitHub APP 키·PR·검증 최소 규칙을 repo별로 적용
7. 수동 회의 전 요약 2~3회 검증
8. 승인된 쓰기 연결 후 Cron 도입
9. 장시간 코드 작업이 필요할 때만 별도 coding profile과 Kanban 검토

## 검토 범위와 한계

- GitHub, Linear, Notion, Slack 플러그인/MCP를 병렬로 사용해 2026-07-22 시점의 접근 가능한 데이터를 읽기 전용으로 조사했다.
- GitHub는 추가로 홈서버 checkout을 읽기 전용 확인했으며 fetch·pull하지 않았다.
- Notion에서 발견한 비밀정보의 실제 값은 복사·기록하지 않았다.
- 이번 작업은 운영 문서만 수정했다. Slack 채널, Linear 이슈, Notion 구조, GitHub 설정에는 쓰지 않았다.
- Codex에서 connector가 동작한다는 사실은 홈서버 Hermes에도 같은 MCP가 연결됐다는 뜻이 아니다. Hermes 자동화 전에 연결·권한·대상 범위를 별도로 검증한다.
- 과거 `pm/designs/`와 `pm/plans/`에는 Linear 승인이나 폐기된 Adapter 설계가 남아 있을 수 있다. 현재 운영 판단은 이 문서와 각 도구별 README를 우선한다.
