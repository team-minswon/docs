# 기능 요구사항 (FR)

갱신: 2026-07-29 · 상태: ✅ 구현 완료 · 🔧 진행 중 · 📋 계획 · ❌ 폐기 · FR 번호는 영구 불변

## FR-1 인증·워크스페이스 ✅

- Google 로그인 단일 진입. workspace > project > note CRUD. 초대는 워크스페이스 단위, 역할 ADMIN/MEMBER.
- 스토리: [E1](../4-user-stories/e1-onboarding-workspace.md)

## FR-2 회의 녹음·실시간 전사 ✅

- 브라우저 마이크(getUserMedia) → WebSocket 음성 → VAD·STT → STOMP partial/final 세그먼트 push
- 노트 생성은 `NOT_STARTED`, 전사 세션 start는 `IN_PROGRESS`, 세션 정상 종료·중단은 `PAUSED`, 회의 종료는 `ENDED`다. start/stop이 유일한 시작·중지·재개 명령이다.
- 시작 전에는 멤버가 시작자가 될 수 있고, 이후 start/stop/회의 종료는 시작자만 조작한다. 전사 뷰: 하단 근접 시만 auto-follow, 과거 열람 시 "최신 기록 보기"
- `meetingStartedAt`은 최초 실제 ACTIVE의 절대 시작 시각이고, 기록 시간은 완료 ACTIVE 구간 누적(`recordedDurationMs`)에 현재 ACTIVE 구간만 더한다. READY 연결 대기(`activeSessionStartedAt = null`)와 PAUSED는 시간을 더하지 않는다.
- 📋 MVP 2: 화자 분리(APP-124, 계약에 speaker 필드), language·participants 메타(APP-173)
- 스토리: [E2](../4-user-stories/e2-recording-transcription.md)

## FR-3 회의 종료·요약 3종 ✅

- 시작자 종료 → ACTIVE면 전사 세션을 먼저 닫아 PAUSED → ENDED → 분석 잡 → callback → overview/actionItems/insights 영속화 → STOMP 완료 이벤트 → 요약 탭
- 실패 시 구조화 에러 + 재분석. ENDED는 전사↔요약 탭, 진행 중은 전사만
- 스토리: [E3](../4-user-stories/e3-summary-archive.md)

## FR-4 공유 챗봇 ✅→🔧

- IN_PROGRESS 게이트, 입력 잠금(전원 표시), PAUSED·ENDED 읽기 전용 기록, 아카이브 타임라인 조인
- 🔧 chatKind 정합(APP-172): 공유 챗봇이 personal profile로 동작하는 결함 — MVP 1 잔여 최우선
- 스토리: [E4](../4-user-stories/e4-shared-chatbot.md)

## FR-5 개인 챗봇 ✅

- 글로벌 플로팅, 여는 위치=스코프, 스코프 대상별 활성 세션(새로고침 유지), "새로운 대화 시작", 노트 side 모드 숨김
- 워크스페이스 스코프: agentic 검색 도구 3종(노트 목록/컨텍스트 조회)
- 스토리: [E5](../4-user-stories/e5-personal-chatbot.md)

## FR-6 도구 연동·승인 실행 ✅

- 워크스페이스 연동(GitHub·Linear): ADMIN 연결/해제(OAuth 고정 콜백+서명 state), MEMBER 열람
- 쓰기 승인 카드(입력자)/대기 표시(관전자)/TOOL 메시지 영속화
- 📋 MVP 2: Slack 연동(APP-174·175), 도구 카탈로그 노출 API(APP-125)
- 📋 장기: 정책 기반 자동 승인 룰 레이어(예: "P2 이하 자동, 마일스톤 변경 승인") — 리서치 T3 근거, [expansion-backlog](../6-sprints/expansion-backlog.md)
- 스토리: [E6](../4-user-stories/e6-integrations-approval.md)

## FR-7 초대·알림 ✅→🔧

- ADMIN 초대, 인앱 알림 벨(인라인 수락/거절), 멤버 탭 ✅
- 🔧 이메일 초대 확장(APP-148: 182~187) — 미가입자·토큰 수락·만료·SES·/invite 랜딩
- 스토리: [E7](../4-user-stories/e7-notifications.md)

## FR-8 프로젝트 기억 📋 (MVP 3~4)

- 결정·변경·Action Item 구조화 저장(제안→확정), 원문 근거 연결 필수
- 이력 질의: 이전·현재 결정 + 제안자/승인자 + 원문 + 영향 업무. 현재 유효한 결정 우선
- 변경 충돌 감지·영향 확인·자동 개입 조건 3종(충돌·범위 변경·필수 정보 누락) 화면 제안
- 검색 상향 경로: agentic → 임베딩(pgvector) → Hybrid GraphRAG (각각 트리거 충족 시)
- 도메인 방향: [domain-model.md §프로젝트 기억](domain-model.md) · 스토리: [E8](../4-user-stories/e8-project-memory.md)

## FR-9 실행 환류 📋 (MVP 5)

- 외부 실행 결과(생성 ID·상태·실패)를 프로젝트 이력에 재저장, 다음 질의·판단에 재사용
- 연동 확장: Jira·Google Calendar. 제한적 음성 확인(TTS)

## 추가 규칙

- 새 FR은 [feature-proposal 템플릿](../0-operations/templates/feature-proposal.md) 작성 → 리뷰 → 여기 병합
- FR 변경 시 대응 스토리(4-user-stories)·화면(3-screens) 동기 갱신
