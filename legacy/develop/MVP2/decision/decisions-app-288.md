# APP-288 자율 실행 판단 기록

갈림길에서 선택한 결정만 기록한다. 계약이나 저장소 규칙이 이미 정한 내용은 반복하지 않는다.

### D-01 · 과거 v5 키를 수정하지 않고 로컬 실제 화면을 새로 import한다
- **고른 것**: `http://localhost:3100`의 현재 full 노트를 Pencil browser로 import하고
  baseline frame `H442P`(`app288/import/current/full-in-progress`)를 만들었습니다.
- **대안**: 과거 `MFFmb`·`Ftvu9` 프레임을 직접 수정 / 스크린샷 이미지만 붙이기
- **근거**: 실제 앱의 DOM을 editable layer로 가져와야 화면 키와 구현이 같은 시점을
  가리킵니다. 과거 키를 덮으면 어떤 구현을 기준으로 했는지 사라집니다.
- **되돌리기**: `mvp.pen`에서 frame `H442P`만 삭제합니다. 코드·계약에는 영향이 없습니다.
- **뒤집힐 조건**: Pencil import가 반복해서 레이아웃을 보존하지 못하면 기존 v1 프레임 복사로
  전환하고 실제 화면 스크린샷을 옆에 근거로 둡니다.

### D-02 · READY 연결 대기 시간은 기록 시간에서 제외한다
- **고른 것**: `activeSessionStartedAt`은 실제 ACTIVE 전환 시각만 뜻합니다. 세션 생성 직후
  `meetingStatus = IN_PROGRESS`여도 READY 동안은 null을 허용하고 타이머를 기존 누적값에
  고정합니다.
- **대안**: 세션 생성 시각부터 타이머 시작 / ACTIVE가 될 때까지 NOT_STARTED·PAUSED 유지
- **근거**: 현재 세션의 `startedAt`과 누적 시간은 실제 오디오 스트림만 셉니다. 생성 시각을
  쓰면 권한·연결 지연까지 기록 시간에 섞이고, 상태 전이 시점을 ACTIVE로 미루면 정본의
  “세션 생성이 시작/재개” 규칙과 어긋납니다.
- **되돌리기**: 계약 설명과 web 계산을 세션 생성 시각 기준으로 바꿉니다. DB 변경은 없습니다.
- **뒤집힐 조건**: 제품이 연결 대기까지 회의 시간으로 정의하거나 서버가 세션 생성 즉시
  ACTIVE를 원자적으로 보장하게 되면 null을 금지합니다.

### D-03 · PAUSED 전용 API·실시간 이벤트를 추가하지 않는다
- **고른 것**: 기존 전사 세션 start/stop이 회의 상태도 바꾸고, 기존
  `recording.started`·`recording.stopped`를 REST note/list 재조회 신호로 재사용합니다.
- **대안**: meeting pause/resume REST / `meeting.paused` topic event 추가
- **근거**: 별도 명령은 APP-218에서 제거한 이중 상태축을 되살립니다. 기존 recording 이벤트가
  ACTIVE 시작·종료를 이미 알리고, 늦은 이벤트도 상태 payload를 쓰지 않고 REST를 다시 읽으면
  현재 서버 상태에 안전하게 수렴합니다.
- **되돌리기**: 서버 상태 변경을 알릴 기존 이벤트가 사라지거나 safety poll로 감당할 수 없는
  READY timeout 지연이 측정되면 payload 없는 `meeting.paused` invalidate 이벤트만 추가합니다.
- **뒤집힐 조건**: PAUSED 전이가 녹음 종료와 독립적으로 발생하는 제품 요구가 생길 때입니다.

### D-04 · 녹음 start/stop/resume은 full·side 공통 floating dock 한 곳에 둔다
- **고른 것**: `RecordingDock`을 full과 side에 같은 상태 규칙으로 유지하고, 상단은 서버 상태,
  누적 시간, 최종 `회의 종료`만 맡깁니다.
- **대안**: side에서 dock 숨김 / 상단과 dock에 시작·중지 버튼 중복
- **근거**: 기존 `view === "full"` gate 때문에 side에서 로컬 녹음을 중지할 수 없는 실제
  조작 불가 화면이 확인됐습니다. dock을 숨기거나 두 군데에 같은 명령을 두는 것보다 기존
  단일 녹음 컨트롤을 두 화면에서 유지하는 편이 작고 일관됩니다.
- **되돌리기**: side 전용 inline control이 디자인 정본이 되면 dock을 그 컴포넌트로 교체하되
  `RecordingProvider` 명령 경로는 유지합니다.
- **뒤집힐 조건**: side의 viewport에서 floating dock이 본문이나 시스템 입력을 지속적으로
  가리는 것이 실제 기기 테스트에서 확인될 때입니다.

### D-05 · docs도 main을 건드리지 않고 dev를 새로 만든다
- **고른 것**: docs 원격에 `dev`가 없으므로 `origin/main`을 기준으로 `dev`를 만들고 APP-288을
  squash 통합해 push합니다.
- **대안**: docs만 main에 통합 / docs는 feature 브랜치에만 남기기
- **근거**: 완료 조건은 세 저장소 모두 dev 통합이고 main 변경은 금지합니다. 기존 main을
  기준선으로 쓰는 새 dev가 두 조건을 동시에 만족합니다.
- **되돌리기**: dev가 아직 다른 작업의 기준선이 되지 않았다면 원격 브랜치를 별도 승인 후
  제거할 수 있습니다. main에는 영향이 없습니다.
- **뒤집힐 조건**: 저장소 관리자가 docs는 main 단일 브랜치 정책이라고 명시하면 feature
  브랜치를 유지하고 통합 대상 결정을 다시 받습니다.
