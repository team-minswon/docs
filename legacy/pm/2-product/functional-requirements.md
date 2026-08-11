# 기능 요구사항 (FR)

갱신: 2026-08-01 (정체성 확정 반영 — FR-10·FR-11 신설, FR-1·FR-3 상태 정정) · 이전: 2026-07-25
상태: ✅ 동작 중 · 🔧 결함 있음 · ❌ 미구현 · **FR 번호는 영구 불변**

## 이 문서의 역할

| 이 문서가 담는 것 | 이 문서가 담지 않는 것 |
|---|---|
| **무엇을 만드는가**의 범위와 현재 상태 | 세부 동작 규칙·예외·인수 조건 → [feature-specs/](feature-specs/INDEX.md) |
| FR 번호와 구현 상태 | 화면 구성 → [3-screens/](../3-screens/INDEX.md) |
| 스토리·명세로 가는 링크 | 왜 필요한가 → [1-vision/](../1-vision/INDEX.md) |

FR은 **범위의 좌표계**다. 좌표를 늘리기 전에 기존 좌표로 표현 가능한지 먼저 본다.

![회의 포착에서 승인된 실행까지 이어지는 기능 요구사항 지도](attachment/functional-requirements-overview.png)

1. 회의 근거를 포착한다.
2. 전사와 분석으로 내용을 이해한다.
3. 여러 회의의 맥락을 프로젝트 기억으로 쌓는다.
4. 외부 쓰기는 사람이 승인한다.
5. 승인된 작업을 실행하고 결과를 되돌려 받는다.

## 비전 대응

[한 줄 정의](../1-vision/vision-and-principles.md)의 네 동사가 FR로 어떻게 나뉘는지:

| 동사 | 뜻 | FR |
|---|---|---|
| **회의를 입구로** | 회의를 1차 입력 채널로 삼는다 | FR-2 · FR-3 |
| **축적하고** | 결정·변경·Action Item을 근거와 함께 남긴다 | FR-3 · **FR-8** |
| **꺼내 주며** | 필요한 순간 맥락을 찾아 보여 준다 | FR-4 · FR-5 · **FR-10** · **FR-11** |
| **실행한다** | 승인된 업무를 외부 도구에 반영한다 | FR-6 · FR-9 |

**FR-8이 정체성의 중심이다.** 2026-08-01 정체성 확정으로 "축적된 프로젝트 맥락"이 가치의 무게중심이 되었으므로, FR-8은 더 이상 나중에 붙는 확장이 아니다 — 나머지 FR이 FR-8을 위해 존재한다.

---

## FR-1 인증·워크스페이스 ✅→🔧

- Google 로그인 단일 진입. workspace > project > note **생성·조회·수정**. 초대는 워크스페이스 단위, 역할 ADMIN/MEMBER
- 🔧 **삭제 미구현** (2026-08-01 정정): `NoteController.kt`에 `@DeleteMapping` 부재를 코드로 확인. 이전 표기 "note CRUD ✅"는 D가 없는 상태를 완료로 표시한 것이었다 — [open-issues](open-issues.md) 등재
- ❌ 노트 삭제 + 연쇄 삭제 범위 정의 (전사 세그먼트·요약 3종·공유 챗봇 아카이브·향후 Graph RAG)
- 명세: [F1 인증·워크스페이스](feature-specs/01-workspace-and-notes.md) · 스토리: [E1](../4-user-stories/e1-onboarding-workspace.md)

## FR-2 회의 녹음·실시간 전사 ✅

- 브라우저 마이크(getUserMedia) → WebSocket 음성 → VAD·STT → STOMP partial/final 세그먼트 push
- **STT는 외부 API를 쓴다** — 현재 ElevenLabs 실시간 STT. 자체 서빙(`heymoa-stt`)은 만들지 않는다 ([S-014](../DECISIONS.md)). 벤더 교체는 구현 판단이므로 이 문서가 특정 벤더를 강제하지 않는다 → [벤더 비교](../../develop/MVP2/research/stt-vendor-comparison.md)
- 노트 생성은 `NOT_STARTED`, 전사 세션 start는 `IN_PROGRESS`, 세션 정상 종료·중단은 `PAUSED`, 회의 종료는 `ENDED`다. start/stop이 유일한 시작·중지·재개 명령이다 (APP-288)
- `meetingStartedAt`은 최초 실제 ACTIVE의 절대 시작 시각이고, 기록 시간은 완료 ACTIVE 구간 누적(`recordedDurationMs`)에 현재 ACTIVE 구간만 더한다. READY 연결 대기(`activeSessionStartedAt = null`)와 PAUSED는 시간을 더하지 않는다

### 전사의 필수 요구 2가지 (2026-08-01 확정)

**아래 둘은 "있으면 좋은 것"이 아니라 제품이 성립하기 위한 요구다** ([P-018](../DECISIONS.md)).

| 요구 | 왜 필수인가 | 현재 |
|---|---|---|
| **화자 분리** | [원칙 2](../1-vision/vision-and-principles.md)가 "모든 AI 산출물은 원문 근거와 연결된다"고 규정하는데, **"누가 말했는지"가 없으면 근거의 절반이 빠진다.** FR-8의 제안자·승인자 기록, Action Item 담당자 매칭, 결정의 책임 소재가 전부 여기 의존한다 | ❌ 미구현 (APP-124) |
| **한↔영 처리·번역** | 한국 개발팀 회의는 **한영 혼용이 기본**이다("이 API 리팩터링하고 QA 돌리시죠"). 언어를 하나로 강제하면 전사가 깨진다 — MS Facilitator가 단일 언어를 강제해 불일치 시 **노트를 아예 생성하지 않는** 것이 이 문제의 실례다 | ❌ 미구현 |

**둘 다 벤더가 제공하면 그것을 쓴다.** 자체 구현은 벤더가 못 할 때의 선택지이지 목표가 아니다 — [S-014](../DECISIONS.md)의 논리와 같다.
- 시작자만 조작 UI. 전사 뷰: 하단 근접 시만 auto-follow, 과거 열람 시 "최신 기록 보기"
- ❌ 화자 분리(APP-124 — 계약에 speaker 필드 선행), language·participants 메타(APP-173)
- 명세: [F2 녹음·전사](feature-specs/02-recording-transcription.md) · 스토리: [E2](../4-user-stories/e2-recording-transcription.md)

## FR-3 회의 종료·요약 3종 ✅→🔧

- 시작자 종료 → ACTIVE면 전사 세션을 먼저 닫아 PAUSED → ENDED → 분석 잡 → callback → overview/actionItems/insights 영속화 → STOMP 완료 이벤트 → 요약 탭
- 실패 시 구조화 에러 + 재분석. ENDED는 전사↔요약 탭, 진행 중은 전사만
- 🔧 **Action Item이 읽기 전용** (2026-08-01 신규): 요약 3종은 markdown 덩어리로 저장되어 개별 Action Item을 수정·삭제·완료 처리할 수 없다. AI 추출물이 항상 옳지는 않으므로 **사용자 정정 경로 없이는 신뢰가 성립하지 않는다**
- ❌ Action Item 개별 편집(수정·삭제·완료). **프로젝트 레벨 승격은 FR-8로 이관** — 승격 대상 자료구조가 FR-8에서 정의된다
- 명세: [F3 분석·요약](feature-specs/03-analysis-summary.md) · 스토리: [E3](../4-user-stories/e3-summary-archive.md)

## FR-4 공유 챗봇 ✅→🔧

- ACTIVE(`IN_PROGRESS` + 시작자 있음) 게이트, 입력 잠금(전원 표시), PAUSED·ENDED는 읽기 전용으로 영구 보존, 아카이브 타임라인 조인
- 🔧 chatKind 정합(APP-172): 공유 챗봇이 personal profile로 동작하는 결함 — MVP 1 잔여 최우선
- 명세: [F4 공유 챗봇](feature-specs/04-chatbots.md) · 스토리: [E4](../4-user-stories/e4-shared-chatbot.md)

## FR-5 개인 챗봇 ✅

- 글로벌 플로팅, 여는 위치=스코프, 스코프 대상별 활성 세션(새로고침 유지), "새로운 대화 시작", 노트 side 모드 숨김
- 워크스페이스 스코프: agentic 검색 도구 3종(노트 목록/컨텍스트 조회)
- 명세: [F5 개인 챗봇](feature-specs/04-chatbots.md) · 스토리: [E5](../4-user-stories/e5-personal-chatbot.md)

## FR-6 도구 연동·승인 실행 ✅

- 워크스페이스 연동(GitHub·Linear): ADMIN 연결/해제(OAuth 고정 콜백+서명 state), MEMBER 열람
- 쓰기 승인 카드(입력자)/대기 표시(관전자)/TOOL 메시지 영속화
- ❌ **Slack 연동(APP-174·175)**. 07-31 논의에서 "Slack 연동이 필요한 이유"가 제목만 있고 비어 있었다. 정체성이 "읽기(맥락 수집) 우선"으로 확정된 이상, 세 번째 **쓰기** provider를 늘리는 것은 방향과 어긋난다. 폐기가 아니라 [expansion-backlog](../6-sprints/expansion-backlog.md)로 이동 — 근거가 확보되면 재진입. 범위 판단은 [S-001](../DECISIONS.md)
- ❌ 도구 카탈로그 노출 API(APP-125) — 승인 UX 완성도
- ❌ 정책 기반 자동 승인 룰 레이어 — 리서치 T3 근거
- 명세: [F6 연동·승인](feature-specs/05-integrations-approval.md) · 스토리: [E6](../4-user-stories/e6-integrations-approval.md)

## FR-7 초대·알림 ✅→🔧

- ADMIN 초대, 인앱 알림 벨(인라인 수락/거절), 멤버 탭 ✅
- 🔧 이메일 초대 확장(APP-148: 182~187) — 미가입자·토큰 수락·만료·SES·/invite 랜딩
- **베타 의존**: 외부 팀을 초대하려면 미가입자 유입 경로가 필요하다. 베타 모집의 병목
- 명세: [F7 초대·알림](feature-specs/01-workspace-and-notes.md) · 스토리: [E7](../4-user-stories/e7-notifications.md)

## FR-8 프로젝트 기억 ❌

**2026-08-01 정체성 확정으로 이 FR의 위치가 바뀌었다.** 이제 제품 가치의 본체다 — 베타가 검증해야 할 것이 "전사가 잘 되는가"가 아니라 "전사 다음에 남는 것이 쓸모 있는가"이기 때문이다.

- 결정·변경·Action Item 구조화 저장(제안→확정), **원문 근거 연결 필수**
- 이력 질의: 이전·현재 결정 + 제안자/승인자 + 원문 + 영향 업무. 현재 유효한 결정 우선
- 변경 충돌 감지·영향 확인
- Action Item의 프로젝트 레벨 승격·추적 (FR-3에서 이관)
- 검색 상향 경로: agentic → 임베딩(pgvector) → Hybrid GraphRAG (각각 트리거 충족 시)
- 자동 개입 조건은 **FR-10으로 이관** (2026-08-01) — 개입은 회의 중 표면의 문제이지 저장 구조의 문제가 아니다
- 도메인 방향: [domain-model.md §프로젝트 기억](domain-model.md) · 명세: [F8 프로젝트 기억](feature-specs/06-project-memory.md) · 스토리: [E8](../4-user-stories/e8-project-memory.md)

## FR-9 실행 환류 ❌

- 외부 실행 결과(생성 ID·상태·실패)를 프로젝트 이력에 재저장, 다음 질의·판단에 재사용
- 연동 확장: Jira·Google Calendar. 제한적 음성 확인(TTS)
- 미션 M4(회의 전후 반복 작업 자동화) 대응
- 명세: [F9 실행 환류](feature-specs/06-project-memory.md)

## FR-10 회의 중 맥락 지원 ❌ (신설 2026-08-01)

> **2026-08-01 팀 결정으로 이 FR의 중요도가 올라갔다.** 제품 중점이 "**실시간 정리 · 액션 · 회의 전체 맥락 관리**"로 확정되었다. push 계열(개입)은 회의 유형 조사 결과에 의존한다.
>
> 관계: [differentiation §제품 방향](../1-vision/differentiation.md) · [positioning-defense](../1-vision/positioning-defense.md)

**신설 근거**: 미션 M2(회의 중 이해 지원)에 대응하는 FR이 없었다 — [비전·미션 재진술 인사이트](../6-sprints/insights/2026-07-31-vision-mission-restatement.md). M3(흐름 관리)의 개입 기능도 FR-8에 섞여 있어 분리했다.

**설계 전제**: 회의 중 표면은 **pull(화면에 누적되는 상태 표시)과 push(Agent가 끼어드는 개입)를 엄격히 구분**한다. pull은 원칙 6의 제약을 받지 않고, push는 받는다.

| 구분 | 기능 | 성격 | 구현 상태 |
|---|---|---|---|
| pull | **안건(Agenda) 등록·표시** — 회의 전 **자동 생성**, 회의 중 추가 → [E9](../4-user-stories/e9-pre-meeting-brief.md) | 상태 표시 | ❌ 미구현 |
| pull | 결정·Action Item 후보 실시간 누적 표시 (proposed 상태) | 상태 표시 | ❌ 미구현 |
| push | **용어 설명** — 회의 중 등장한 전문 용어의 의미 제공 | Event | ❌ 미구현 |
| push | 반복 발언 감지 | Event | ❌ 미구현 |
| push | 방향성 이탈 감지 (안건 대비) | Event | ❌ 미구현 |
| push | 참여자 질문의 사전 답변 준비 | Event | ❌ 미구현 |
| push | 기존 결정과의 충돌 → **"별도 안건으로 분리하시겠습니까"** 제안 | Event | ❌ 미구현 |

**안건 등록 판단 근거 (2026-08-01)** — [독립 검토](../6-sprints/insights/2026-08-01-independent-review.md)의 근거를 수용했다. 단계 판단은 [S-003](../DECISIONS.md)을 따른다:

| 미루는 이유 | 내용 |
|---|---|
| 도메인 신설 비용 | 안건 개념이 도메인·화면·스토리 어디에도 없다. 3주 안에 새 1급 객체를 넣으면 다른 P0를 밀어낸다 (추정 8~12 사람·일) |
| 수요 미확인 | 실제 팀들이 안건을 쓰는지 확인되지 않았다. [회의 유형 조사](../5-research/meeting-typology.md)의 "안건 사용 실태"가 답을 준다 |
| 대표 회의 유형이 가설 | 안건 기능의 가치는 회의 유형에 의존하는데, 대표 유형 자체가 아직 미검증이다 |

**재검토 조건** — 조사·인터뷰에서 "안건을 쓰지만 관리 도구가 없다"가 확인되면 [S-003](../DECISIONS.md)을 재검토한다. "안건을 안 쓴다"가 확인되면 push 계열 전체(FR-10 하단 4종)를 재설계해야 한다 — 이탈 판정의 기준이 사라지기 때문이다.

**의존과 제약**:

- **안건이 모든 push의 선행 조건이다.** 방향성 이탈을 판정하려면 "원래 방향"이 구조화되어 있어야 한다. 안건 없이 개입 기능을 만들면 판정 기준이 없다
- push 개입 조건은 **회의 유형에 의존**한다 — 실무 논의에서 주제 이탈은 정상이다. [회의 유형 조사](../5-research/meeting-typology.md) 완료 전까지 push 계열 착수 금지
- Agent는 **페르소나형이 아니라 Event형**이다. 회의 관리자·PM 역할로 참여하지 않는다 ([Agent 재정의](../6-sprints/insights/2026-07-31-agent-redefinition.md))
- **확인 부담 제약**: 회의 중에 확인을 요구하면 회의를 방해한다. 실시간 항목은 표시만 하고 **확인은 종료 후로 미룬다**
- 챗봇 2종과 **별개 계열**이다 (팀 판단) — [domain-model](domain-model.md) 참조
- 명세: **[F10 회의 중 맥락 지원](feature-specs/07-meeting-assist.md)** — 실시간 정리 · **자율 준비(끼어들지 않는 Agent)** · 개입 3조건

## FR-11 외부 맥락 수집 (읽기 연동) ❌

**신설 근거**: 07-31 논의의 "GitHub Action·issue를 보고 **회의 밖의 맥락**을 파악하는 게 더 우선 아닌가"에 대응하는 FR이 없었다. FR-6은 쓰기 승인 UX에 집중했고, FR-5의 검색 도구는 자사 데이터 조회다.

- 외부 도구를 **읽기 전용 맥락 소스**로 사용 — 회의 전 브리핑, 회의 중 질의 응답, 요약 시 배경 보강
- 대상(우선순위 미확정): GitHub Issues·PR·Actions · Notion · Google Drive · Google Calendar · 이메일
- 원칙 1이 "조회 도구는 자동"으로 이미 허용하므로 **원칙 개정 불필요**. FR-6의 OAuth·연동 관리 기반을 재사용한다
- 첨부 파일(docs·pdf)로 회의 맥락을 미리 넣는 경로도 여기 속한다 (M1의 "사전 지식 저장·관리")
- ⚠️ **미결**: 대상 도구의 우선순위는 [설문·인터뷰](../5-research/user-research/README.md) 결과로 정한다. 지금 정하면 우리 추측으로 정하는 것이다
- 명세: `feature-specs/08-external-context.md` — 미작성

---

단계 배정은 [DECISIONS.md](../DECISIONS.md) S층이 소유한다. 이번 스프린트 범위는 [mvp-2-plan](../6-sprints/mvp-2-plan.md).

## 추가 규칙

- 새 FR은 [feature-proposal 템플릿](../0-operations/templates/feature-proposal.md) 작성 → 리뷰 → 여기 병합
- FR 변경 시 대응 명세(feature-specs)·스토리(4-user-stories)·화면(3-screens) 동기 갱신
- **FR 번호 재사용 금지.** 폐기는 ❌ 표기로만 한다

## 변경 이력

| 날짜 | 변경 | 근거 |
|---|---|---|
| 2026-08-01 | MVP 단계 배정 제거 — 최종 제품 범위 정본으로 정리. 단계는 [DECISIONS.md](../DECISIONS.md) S층 | |
| 2026-08-01 | FR-10·FR-11 신설. FR-1·FR-3 상태 정정(삭제·편집 부재). FR-8 중요도 상향. FR-6 Slack 범위 판단. FR-8의 자동 개입을 FR-10으로 이관 | [정체성 확정](../1-vision/vision-and-principles.md) · [인사이트 9건](../6-sprints/insights/) |
| 2026-07-25 | 최초 작성 (FR-1~9) | 기획서 + repo 스펙 종합 |
