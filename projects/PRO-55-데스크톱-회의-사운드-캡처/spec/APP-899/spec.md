# APP-899 회의 내 에이전트 헤더 여백 개선

사용자가 데스크톱/웹 통합 작업 중 보고한 별도 웹 Bug의 구현·검증 기록입니다. Linear의 원래 이슈 관계는 유지하며, 데스크톱 출시를 막는 인위적인 의존 관계를 추가하지 않습니다.

## 문제와 원인

회의 레일의 개인 채팅 제목 아래에 빈 부제 행이 남았습니다. 참조 회의 칩이 있으면 부제 내용은 비워도 `min-h-4`가 유지됐고, 일반 floating chat과 동일한 상하 padding이 더해졌습니다.

## 구현

- `components/chat/personal-chat.tsx`에서 railSlot이 있는 헤더만 `py-2`를 적용합니다. 일반 floating chat은 `py-4`를 유지합니다.
- 참조 칩이 있는 경우 부제 행을 렌더링하지 않습니다.
- 칩이 없으면 기존 workspace 전체 범위 안내를 유지합니다. 회의 레일의 상위 제목·범위 설명도 유지합니다.
- 대화 전환, 전송, 참조 칩, 포털 이동, API 계약에는 변경이 없습니다.

## 수용 조건과 검증

- 실제 CUA 회의 화면: 헤더 49px, 상하 padding 각 8px, 빈 부제 없음.
- 참조 회의 칩을 제거하면 workspace 전체 안내가 복원됩니다.
- 일반 floating chat은 상하 padding 각 16px와 전체 범위 안내를 유지합니다.
- scoped 테스트 186개, 전체 웹 테스트 2018개, lint/typecheck/build, E2E 81개 및 독립 codex 리뷰 통과.
- 처음 E2E geometry 실패는 좌표 불일치가 아닌 workspace API의 404로 화면 자체가 없었던 테스트 환경 문제였습니다. `.env.example`의 API base를 명시하고 원래 기대값으로 재실행했으며 기대값과 timeout은 바꾸지 않았습니다.
- 로컬 source commit: `889311b661017903741a4690629543f3661ee7ce`. 사용자 지시대로 원격 웹 push/PR 없이 로컬 dev에 squash합니다.

## 실패와 되돌리기

이 변경은 헤더 간격과 부제 표시 조건만 바꿉니다. 잘못된 표시가 확인되면 APP-899의 로컬 squash 커밋을 되돌립니다. 운영 배포는 별도이며 이 검증 기록만으로 production이 변경됐다고 판정하지 않습니다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

- 반영: heymoa-web 로컬 `dev` squash `369717af7ffc511049cff99f1ae34a04f3a67f78`. 작업 브랜치 `feature/app-899-agent-chat-header`의 source `889311b`(base `a27ae43`)와 Git tree가 같고(`764047c`) 병합 전 `dev`는 clean이었다. docs는 PRO 브랜치 `abfde8c`에 먼저 반영했다. 부모 작업이 최종 diff와 실제 화면 증거를 확인했다.
- 운영: 이슈를 닫을 때는 사용자 지시대로 원격 웹 push·PR·배포를 하지 않았다. 이 커밋은 이후 PRO-55 웹 호환 배포(main·dev `232ec5c`, [출시](../../docs/rollout.md))의 조상이라 그 배포로 운영에 나갔다. 조상 관계는 `git merge-base --is-ancestor`로 확인했다.
- 검증 중 겪은 일: 첫 E2E에서 15개가 실패한 것은 새 worktree에 API 주소 환경변수가 없어 same-origin `/v1` 요청이 404가 됐기 때문이다. `.env.example`의 `localhost:8080`을 명시해 다시 돌리자 81개가 모두 통과했고 실패를 숨기려고 바꾼 assertion은 없다. `codex exec review --uncommitted`는 발견 사항이 없었다.
- 화면 증거: 실제 Chrome(CUA)에서 참조 있는 회의 채팅 헤더 49px·빈 부제 없음, 칩 삭제 뒤 전체 범위 안내 복원, 일반 채팅 상하 16px 패딩 유지를 확인했다. 독립 화면은 `localhost:3131`에서 봤다. 스크린샷 세 장(`header-after.jpg`·`header-no-reference.jpg`·`header-floating.jpg`)은 저장소가 아니라 작성 PC의 `/Users/kms/.cache/heymoa-harness/app-899/`에만 있다.
- 범위: 레일의 개인정보·현재 회의 안내, 포털 상태, 스트리밍·입력 동작은 바꾸지 않았다. 레일과 포털의 원래 의도는 [APP-863](../../../_미분류/APP-863/spec.md)에 있다.
- 우선순위는 Medium이다. 핵심 대화를 가리지는 않는 국소 UI 오류다.
