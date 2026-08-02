# GOAL 프롬프트 — APP-288 회의 생명주기와 화면을 끝까지 정합화한다

이 프롬프트는 [APP-288](https://linear.app/minswon/issue/APP-288)를 server·docs·web·
`mvp.pen`까지 한 루프로 완성한다.

## 시작 상태

- Linear: APP-288 `In Progress`
- 브랜치: 세 저장소 모두 `feature/app-288-meeting-lifecycle`
- worktree:
  - server: `/Users/kms/Desktop/heymoa/heymoa-server/.worktrees/app-288-meeting-lifecycle`
  - docs: `/Users/kms/Desktop/heymoa/docs/.worktrees/app-288-meeting-lifecycle`
  - web: `/Users/kms/Desktop/heymoa/heymoa-web/.worktrees/app-288-meeting-lifecycle`
- 기준선: server `./gradlew test`, web `pnpm test:run` 통과
- 아직 구현·설계 문서·Pencil 화면 변경은 없다

## 실행 프롬프트

```text
# GOAL: APP-288을 server·docs·web·mvp.pen에 적용하고 dev까지 통합한다

APP-288의 이슈 본문과
docs/sprint2/2026-07-29-app-288-goal-prompt.md를 정본으로 삼아 자율 실행한다.
갈림길만 docs/sprint2/decisions-app-288.md에 기록한다.

## 완료 상태

1. 회의록 생성 → 시작 → 중지 → 재개 → 회의 종료가 서버 권위 상태로 동작한다.
2. 상태는 NOT_STARTED → IN_PROGRESS ↔ PAUSED → ENDED다.
3. 전사 세션 생성이 NOT_STARTED/PAUSED를 IN_PROGRESS로 전이하고,
   세션 정상 종료·중단이 IN_PROGRESS를 PAUSED로 전이한다.
4. PAUSED는 모든 사용자·탭·기기에서 `중지됨`으로 보이며 `진행 중`으로 보이지 않는다.
5. `meetingStartedAt`은 절대 시작 시각으로만, 실제 시간은 누적 기록 시간으로 표시한다.
6. `새 노트`는 회의록만 만들고 전체 화면을 열며 마이크를 자동 시작하지 않는다.
7. 노트 상세의 상태·시작·중지·재개·종료·확장·닫기 위계를 개선한다.
8. 로컬 MSW 실제 화면을 mvp.pen에 import해 최신 화면 키를 만들고,
   개선된 최종 화면도 다시 import해 문서의 키 매핑을 최신화한다.
9. server/docs/web 검증과 Codex 적대적 리뷰를 통과한다.
10. 각 저장소는 dev까지 통합·push한다. main·운영 배포는 건드리지 않는다.

## 제품 상태

- NOT_STARTED
  - 생성 직후 상태
  - 표시: `시작 전`
  - 주 액션: `회의 시작`
- IN_PROGRESS
  - 전사 세션을 시작한 상태
  - 표시: `기록 중`
  - 주 액션: `중지`
  - 보조 액션: `회의 종료`
- PAUSED
  - 전사 세션이 정상 종료되거나 중단됐지만 회의는 끝내지 않은 상태
  - 표시: `중지됨`
  - 주 액션: `재개`
  - 보조 액션: `회의 종료`
- ENDED
  - 최종 상태
  - 표시: `종료됨`
  - 주 액션: `요약 보기`

별도 pause/resume REST 명령과 녹음 stop/start를 사용자에게 이중으로 요구하지 않는다.
전사 세션 생명주기가 회의 상태를 함께 전이한다. 기록 중 `회의 종료`는 사용자 확인 한 번으로
web이 세션을 먼저 닫고 회의 종료를 이어서 호출한다.

## 필수 전이 시나리오

아래 시나리오를 server 통합 테스트와 web 상태/E2E 테스트에서 각각 검증한다.

| 시나리오 | 상태 순서 | 시간 기대값 |
|---|---|---|
| 생성만 | NOT_STARTED | 시작 시각 없음, 누적 0 |
| 시작 → 종료 | NOT_STARTED → IN_PROGRESS → PAUSED → ENDED | 확인 한 번으로 내부 순차 처리, 마지막 활성 구간까지 누적 |
| 시작 → 중지 | NOT_STARTED → IN_PROGRESS → PAUSED | 중지 뒤 누적 시간이 증가하지 않음 |
| 시작 → 중지 → 종료 | NOT_STARTED → IN_PROGRESS → PAUSED → ENDED | 중지 시점의 누적 시간 유지 |
| 시작 → 중지 → 재개 → 중지 | NOT_STARTED → IN_PROGRESS → PAUSED → IN_PROGRESS → PAUSED | 두 활성 구간의 합, 중지 구간 제외 |
| 중지/재개 반복 → 종료 | IN_PROGRESS ↔ PAUSED → ENDED | 모든 활성 구간만 합산하고 종료 뒤 고정 |

각 시나리오는 같은 상태를 목록·full·side에서 동시에 확인한다. 다른 탭의 중지/재개/종료,
중지와 종료의 동시 요청, 늦게 도착한 세션 이벤트, 새로고침과 재접속도 최종 서버 상태에
수렴해야 한다.

## 시간 계약

- `meetingStartedAt`: 최초 시작 절대 시각. 예: `7월 28일 오후 11:21 시작`
- `recordedDurationMs`: 완료된 전사 세션의 활성 구간(`endedAt - startedAt`) 합
- `activeSessionStartedAt`: 현재 활성 세션 시작 시각. IN_PROGRESS가 아니면 null
- 화면의 현재 누적 기록 시간:
  - NOT_STARTED: 0
  - IN_PROGRESS: `recordedDurationMs + (now - activeSessionStartedAt)`
  - PAUSED/ENDED: `recordedDurationMs`

`now - meetingStartedAt`을 회의/기록 시간으로 표시하지 않는다. 쉬는 시간이 섞이기 때문이다.
세션을 만들었지만 WebSocket이 아직 연결되지 않은 READY 구간에는 `meetingStatus`가
IN_PROGRESS여도 `activeSessionStartedAt`은 null일 수 있다. 이 짧은 연결 구간은 기록 시간에
포함하지 않고 기존 누적값을 고정해서 표시한다.

## 기존 데이터

마이그레이션은 실제 스키마와 세션 상태를 확인하고 테스트로 고정한다.

- `meeting_status = ENDED` → ENDED 유지
- 시작자 없음 → NOT_STARTED
- 시작자 있음 + READY/ACTIVE 세션 존재 → IN_PROGRESS
- 시작자 있음 + 열린 세션 없음 → PAUSED

운영 데이터 삭제·임의 종료는 하지 않는다. 값 변환만 한다.

## Pencil + 로컬 실제 화면

- 파일: `/Users/kms/Desktop/heymoa/mvp.pen`
- `.pen`은 Pencil MCP로만 읽고 쓴다.
- 첫 Pencil 작업 전에 반드시 `get_app_state` 전체 스키마와 Web App 가이드를 읽는다.
- web worktree에서 `NEXT_PUBLIC_API_MOCKING=enabled`로 로컬 앱을 실행한다.
- Pencil browser의 `import-to-canvas`로 현재 실제 화면을 가져온다.
- 수동으로 과거 화면 ID를 재사용하지 않는다. import가 반환한 새 frame ID가 최신 화면 키다.
- 한 화면씩 끝낸다:
  1. 목록: NOT_STARTED / IN_PROGRESS / PAUSED / ENDED
  2. full 상세: 네 상태와 액션
  3. side 상세: 네 상태와 액션
  4. 회의 종료 확인
- 디자인은 현재 Minimal Ink·editorial 톤, 기존 토큰·컴포넌트를 재사용한다.
- 녹음 시작·중지·재개는 full·side 공통 floating `RecordingDock` 한 곳에 둔다. 상단은 상태,
  누적 시간, 최종 회의 종료를 맡고 확장·닫기는 구분선 뒤 icon 그룹으로 둔다.
- side의 `view === "full"` dock gate를 제거하고 상태·시작자·로컬 세션 소유권으로만 판정한다.
- full 확정 전 전사 행은 `max-content minmax(0, 1fr)`로 상태 레이블을 한 줄 유지한다.
- 구현 후 로컬 화면을 다시 import하고, Pencil 구조·스크린샷·실제 앱을 대조한다.
- 최종 frame ID를 web `docs/design-decisions.md`와 제품 화면 문서에 반영한다.

## 6개 역할

동시 실행 한도는 루트 포함 4개이므로 두 파동으로 운용한다.

### 구현 역할 4개

1. server-domain: 상태 enum·전이·마이그레이션·도메인/서비스 테스트
2. contract-docs: REST Docs/OpenAPI/제품 도메인·화면 문서·미러
3. web-state: 생성/중지/재개/종료 오케스트레이션·캐시·MSW·테스트
4. pencil-ui: 로컬 실행·Pencil import·화면 키·상세/목록 시각 개선

공유 파일 충돌을 피한다. contract-docs는 server 계약 산출 후, web-state는 계약 생성 후
진행한다. pencil-ui는 현재 화면 import를 먼저 하고 최종 import는 web-state 뒤에 한다.

### 검증 역할 2개

5. state-race-validator: Codex가 구현 diff를 수정하지 않고 공격적으로 깨 본다.
   필수 전이 시나리오, 시작/중지/재개/종료의 중복 요청, 다중 탭·사용자, stop/end 순서 역전,
   늦은 lifecycle event, rollback과 재시작을 검사한다. 재현 절차와 P1/P2만 보고한다.
6. time-ui-validator: 별도 Codex가 구현 diff를 수정하지 않고 공격적으로 깨 본다.
   누적 시간의 pause freeze/resume continuation, 직접 종료 시 마지막 활성 구간, 시간대·자정,
   잘못된/누락 timestamp, 목록/full/side 일치, viewer/starter 권한, 반응형·키보드·스크린리더,
   Pencil 최신 키와 실제 DOM parity를 검사한다. 재현 절차와 P1/P2만 보고한다.

구현 역할이 슬롯을 반환한 뒤 검증 역할을 투입한다.
두 검증자는 서로의 결론을 공유하지 않고 독립적으로 실행한다. 둘 다 P1/P2 0건이어야 하며,
발견된 P1/P2는 구현 역할이 수정한 뒤 해당 검증자와 전체 게이트를 다시 통과해야 한다.

Claude 리뷰는 사용하지 않는다. 토큰 부족으로 취소된 결정이다.

## 구현 순서

1. 세 저장소 규칙, APP-120·APP-218·APP-219 설계, 현재 코드와 계약을 대조한다.
2. 승인된 설계를 web spec과 세 저장소 계획에 기록하고 커밋한다.
3. 로컬 baseline 화면을 Pencil에 import하고 반환 frame ID를 결정 로그에 기록한다.
4. server를 TDD로 구현한다.
5. server REST Docs/OpenAPI를 생성하고 docs 미러·제품 문서를 맞춘다.
6. web에서 계약을 가져와 `pnpm orval`로 생성한다. 생성 파일은 직접 편집하지 않는다.
7. MSW를 먼저 네 상태로 만들고 web을 TDD로 구현한다.
8. 로컬 실제 화면을 보고 Pencil과 코드를 왕복 개선한다.
9. 최종 화면을 Pencil에 재-import하고 최신 화면 키 문서를 갱신한다.
10. 전체 게이트와 검증 역할 둘, Codex 리뷰를 통과한다.
11. P1·P2를 수정하고 전체 게이트를 다시 돌린다.
12. docs → server → web 순으로 dev에 통합·push하고 APP-288을 Done 처리한다.

## 검증 게이트

server:
`./gradlew spotlessCheck build`

계약:
- `./gradlew clean openapi3`
- AsyncAPI를 바꿨다면 `npx --yes @asyncapi/cli validate asyncapi.yml`
- server 생성 계약과 docs 미러 의미 비교

web:
`pnpm test:run && pnpm lint && pnpm typecheck && pnpm build && pnpm test:e2e`

Pencil:
- import된 최종 화면의 frame ID와 문서 키 일치
- 레이아웃 문제 0개
- 목록/full/side/종료 확인 스크린샷 대조
- 상태 문구·주 액션·보조 액션·절대 시작 시각·누적 기록 시간 확인

리뷰:
- `codex exec review --base dev`
- 정확성/경쟁 조건 렌즈 1회
- 과설계/레포 규칙/접근성 렌즈 1회
- P1·P2는 반드시 수정

## 자율 판단

우선순위:
1. 실제 server 계약과 레포 규칙
2. 서버 권위 상태 정합성
3. 로컬 실제 화면 실측
4. 기존 패턴 재사용
5. 더 작은 diff

갈림길은 decisions-app-288.md에 고른 것·대안·근거·되돌리기·뒤집힐 조건을 남긴다.

## 멈춤 조건

다음만 사용자 입력을 기다린다.

- main 병합·운영 배포·force push·데이터 삭제가 필요할 때
- 기존 데이터 변환이 값 보존만으로 불가능할 때
- 동일 검증이 같은 이유로 세 번 연속 실패하고 안전한 우회가 없을 때

그 밖에는 끝날 때까지 다음 안전한 작업을 계속한다.
```
