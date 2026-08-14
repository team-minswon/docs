# Information Architecture — HeyMoa

> 갱신일 **2026-08-14** · 기준: 이번 기획의 화면 트리 + `heymoa-web` 워킹트리 실측
> 이 문서가 갖는 것: **사용자가 보는 정보 구조** — 화면 트리, URL, 정보 계층, 권한, 상태가 화면을 가르는 축.
> 여기 없는 것: 모듈 배치([application-architecture.md](../application-architecture/README.md)) · 런타임 경계([system-architecture.md](../system-architecture/README.md)) · 배포 형상([cloud-architecture.md](../cloud-architecture/README.md)) · **회의 전·중·후로 자른 흐름**([user-flow](../user-flow/README.md)).
> 지난 판: [2026-08-13](2026-08-13.md) — 워킹트리만 적은 판. 이번 판은 **기획을 얹고, 구현 여부를 색으로 갈랐다.**

---

## 0. 이번 판에서 달라진 것 넷

| # | 무엇 | IA 가 받는 충격 |
|---|---|---|
| ① | **프로젝트가 페이지가 된다** | project 에 URL 이 생긴다. 지난 판의 "project 를 URL 에 올리지 않았다"가 뒤집힌다 |
| ② | **회의 전 화면이 생긴다** | 안건·맥락(글·파일)·참가자·회의 시간을 넣을 자리. 지난 판 §7 ⑤′ 가 여기서 닫힌다 |
| ③ | **회의 중에 에이전트 둘이 붙는다** | 회의 관리 에이전트(안건·결정·액션·의문)와 미팅 매니저(개입 알림). 전사 면이 3분할이 된다 |
| ④ | **온보딩과 MCP 가 들어온다** | 로그인 직후 녹음 약관 동의 한 단계, 설정에 MCP 인증 토큰 탭 |

---

## 1. 화면 한 장

**모두가 페이지는 아니다.** URL 이 바뀌는 것만 라우트다. 나머지는 셸 안의 영역·오버레이다. 모양과 색으로 구분한다.

| 표기 | 뜻 |
|---|---|
| `▱` 평행사변형 · 파랑 | **라우트** — URL 이 바뀐다 |
| `▭` 둥근 사각 · 초록 | **영역** — 같은 화면 안의 구획 |
| `⬛` 겹사각 · 보라 | **오버레이** — 라우트를 바꾸지 않고 위에 뜬다 |
| 노랑 | **이번 기획에서 새로 생기는 것** — 아직 구현 전 |

```mermaid
flowchart LR
    ROOT(["HeyMoa"])

    LAND[/"/  랜딩 · S1"/]
    PRIV[/"/privacy"/]
    TERM[/"/terms"/]
    CB[/"/auth/callback"/]
    ONB[/"/onboarding  온보딩"/]
    ONB1("녹음 약관 동의")

    INV[/"/invite  초대 링크 · S13"/]
    IV1("초대 정보 확인")
    IV2("수락 · 거절")
    IV3("만료 · 이미 처리됨")

    SHELL[/"/w/{workspaceId}  워크스페이스 셸 · S2"/]
    SIDE("사이드바")
    TOP("상단 바")
    HUB("회의록 목록 · S3")

    SB1("워크스페이스 전환 · 생성")
    SB2("프로젝트 목록 · 생성 · 삭제")
    SB3("설정 이동 — 워크스페이스 · 계정")
    BELL("받은 알림 · S12")
    BL1("워크스페이스 초대")
    BL2("회의 요약 완료")
    BL3("회의 일정")

    TP1("진행 중인 회의록 표시")
    TP2("제목 · 진행 시간 · 녹음 상태")
    TP3("회의록 생성")

    HB1("행: 제목 · 날짜 · 참여자 · 시간 · 상태")

    SET[["설정 다이얼로그"]]
    ST1("계정 — 이름 · 아이콘 · 회원 탈퇴")
    ST2("워크스페이스 — 이름")
    ST3("멤버 · S11 — 초대 · 권한 · 나가기")
    ST4("외부 도구 · S10 — 연결 · 해제 · 권한")
    ST5("MCP — 인증 토큰")
    ST6("알림 설정")
    OAUTH[/"/settings/integrations  OAuth 복귀 전용"/]

    PCHAT[["개인 챗봇 플로팅 · S8"]]
    PC1("질의 범위 설정 — 프로젝트 · 회의록")
    PC2("프로젝트 · 회의록 질의 응답")
    PC3("질의 응답으로 회의록 생성 · 수정")

    PROJ[/"/w/{workspaceId}/projects/{projectId}  프로젝트"/]
    PR1("다가오는 회의 일정")
    PR2("신규 안건")
    PR3("전역 액션 아이템 · 결정 사항")
    PR4("회의 타임라인")
    PR5("회의록 간 의존 관계")

    NOTE[/"/w/{workspaceId}/notes/{noteId}  회의록"/]
    NT("상단 바 — 참여 상태 · 회의 상태 · 종료")
    INFO("회의 정보")
    IN1("제목 · 참가자 · 회의 시간")
    IN2("안건 설정")
    IN3("맥락 추가 — 글 · 파일")

    TRS("회의 전사 정보")
    TR1("실시간 전사 · 화자 표시")
    AGT("회의 관리 에이전트")
    AG1("현재 안건 자동 갱신")
    AG2("결정 사항 · 액션 아이템")
    AG3("의문 사항 관리 · 답변")
    MGR("미팅 매니저")
    MG1("종료 임박 안내")
    MG2("주제 이탈 경고")
    MG3("결정 충돌 알림")
    MG4("개입 설정")
    SCHAT("공유 챗봇 · S7")
    DOCK[["녹음 컨트롤 · S6"]]

    SUM("회의 요약 정보")
    SM0("전체 요약 수정")
    SM1("안건 편집")
    SM2("결정 사항 편집")
    SM3("액션 아이템 — 내용 · 담당자 · 마감일")
    EV("근거 칩 → 전사 줄로 점프")

    ROOT --> LAND
    ROOT --> INV
    LAND --> PRIV
    LAND --> TERM
    LAND -->|"Google 로그인"| CB
    CB --> ONB
    ONB --> ONB1
    ONB1 --> SHELL
    CB -->|"기존 사용자"| SHELL

    INV --> IV1
    INV --> IV2
    INV --> IV3
    IV2 --> SHELL

    SHELL --> SIDE
    SHELL --> TOP
    SHELL --> HUB
    SHELL -.->|"오버레이"| SET
    SHELL -.->|"오버레이"| PCHAT

    SIDE --> SB1
    SIDE --> SB2
    SIDE --> SB3
    SIDE --> BELL
    BELL --> BL1
    BELL --> BL2
    BELL --> BL3
    SB2 --> PROJ
    SB3 --> SET

    TOP --> TP1
    TP1 --> TP2
    TOP --> TP3
    TP1 --> NOTE
    TP3 --> NOTE
    HUB --> HB1
    HB1 --> NOTE
    BL2 --> NOTE
    BL3 --> NOTE

    SET --> ST1
    SET --> ST2
    SET --> ST3
    SET --> ST4
    SET --> ST5
    SET --> ST6
    ST4 -->|"OAuth 왕복"| OAUTH
    OAUTH --> SHELL

    PCHAT --> PC1
    PCHAT --> PC2
    PCHAT --> PC3
    PC3 --> NOTE

    PROJ --> PR1
    PROJ --> PR2
    PROJ --> PR3
    PROJ --> PR4
    PROJ --> PR5
    PR4 --> NOTE
    PR5 --> NOTE

    NOTE --> NT
    NOTE --> INFO
    NOTE --> TRS
    NOTE --> SUM
    NOTE -.->|"오버레이"| DOCK
    NT -->|"회의 기능 이동"| TRS

    INFO --> IN1
    INFO --> IN2
    INFO --> IN3

    TRS --> TR1
    TRS --> SCHAT
    TRS --> AGT
    TRS --> MGR
    AGT --> AG1
    AGT --> AG2
    AGT --> AG3
    MGR --> MG1
    MGR --> MG2
    MGR --> MG3
    MGR --> MG4

    SUM --> SM0
    SUM --> SM1
    SUM --> SM2
    SUM --> SM3
    SM2 --> EV
    SM3 --> EV
    EV --> TR1

    AG2 -->|"회의 종료 시 승계"| SUM
    IN2 -->|"안건이 전사 면의 기준"| AG1

    classDef route fill:#e8f1fa,stroke:#4a7fb0,color:#1c1917
    classDef region fill:#e6f7f1,stroke:#2f8f74,color:#1c1917
    classDef overlay fill:#f0ebf8,stroke:#7a5fa8,color:#1c1917
    classDef next fill:#fff6e0,stroke:#b58b00,color:#1c1917
    classDef actor fill:#ffffff,stroke:#292524,color:#1c1917

    class LAND,PRIV,TERM,CB,INV,SHELL,NOTE,OAUTH route
    class IV1,IV2,IV3,NT,SIDE,TOP,HUB,SB1,SB2,SB3,BELL,BL1,TP3,HB1,ST1,ST2,ST3,ST4,PC1,PC2,TR1,SCHAT,INFO,IN1,SUM,SM0,SM1,SM2 region
    class SET,PCHAT,DOCK overlay
    class ONB,ONB1,PROJ,PR1,PR2,PR3,PR4,PR5,ST5,ST6,BL2,BL3,TP1,TP2,PC3,IN2,IN3,AGT,AG1,AG2,AG3,MGR,MG1,MG2,MG3,MG4,SM3,EV next
    class ROOT actor
```

**설정과 개인 챗봇은 라우트를 바꾸지 않는다.** 회의록을 보던 중에도 열리고, 닫으면 보던 자리로 돌아온다. 개인 챗봇은 **여는 위치가 질의 범위의 기본값을 정한다** — 사용자가 범위를 직접 바꿀 수 있다는 점이 이번 기획에서 새로 붙었다.

**회의록 한 페이지에 회의 정보·전사·요약 셋이 다 있다.** 어느 것을 크게 보여줄지는 **회의 상태**가 정한다 (§4). 지난 판의 `?view=side|full` · `?tab=transcript|summary` 는 이 배치를 담는 그릇으로 그대로 쓴다.

**근거 칩이 요약과 전사를 잇는 유일한 고리다** — 여전히 구현 전이고, [열려 있는 것 ①](../README.md#지금-열려-있는-큰-것-다섯)이다.

### 1.1 회의 상태 — 화면이 아니라 상태다

```mermaid
stateDiagram-v2
    direction LR
    [*] --> NOT_STARTED
    NOT_STARTED --> IN_PROGRESS: 회의 시작
    IN_PROGRESS --> ENDED: 회의 종료
    ENDED --> [*]

    note right of NOT_STARTED
        회의 정보 면이 주인공.
        안건·맥락·참가자·시간을 채운다
    end note
    note right of IN_PROGRESS
        전사 면이 주인공.
        에이전트 둘이 여기서만 돈다
    end note
    note right of ENDED
        요약 면이 주인공
    end note
```

**서버가 상태의 권위를 갖는다.** 웹은 이 값을 받아 어느 면을 펼칠지와 버튼 라벨만 바꾼다. `PAUSED` 는 APP-218 에서 폐기했고 레거시 값만 남아 있다.

---

## 2. 정보 계층 — 무엇이 무엇 안에 있나

```
account ─── notification (초대 · 요약 완료 · 회의 일정)   ← 이번 기획 신설
        ─── notification setting
        ─── mcp token                                     ← 이번 기획 신설
 └ workspace ─── member (ADMIN · MEMBER)      ← 권한 경계
             ─── integration (Linear · GitHub) ← 토큰 소유 경계
             └ project                         ← 페이지가 된다. URL 을 갖는다
                └ note (회의 1건)
                   ├ agenda item (N개)                    ← 안건. 회의 전 입력 · 회의 중 자동 갱신
                   ├ context (글 · 파일)                   ← 이번 기획 신설
                   ├ note dependency → note               ← 회의록 간 의존 관계
                   ├ transcription session (N개)
                   │   └ transcript segment
                   ├ analysis job
                   │   └ meeting item (OVERVIEW · ACTION_ITEM · DECISION · QUESTION)
                   │        └ evidence → transcript segment (최대 3)
                   └ shared chat (노트당 1개 · 영구)
account
 └ personal chat (사용자당 1개 · 질의 범위별 활성 세션)
```

**액션 아이템·결정 사항은 note 아래에 저장되고 project 단위로 다시 모인다** — 그게 프로젝트 페이지의 "전역 액션 아이템 · 전역 결정 사항"이다. 회의 중 에이전트가 만든 항목과 종료 뒤 요약 항목은 **같은 `meeting item` 한 종류다.** 회의가 끝나면 승계될 뿐 새로 만들지 않는다.

**의문 사항(`QUESTION`)이 항목 종류로 하나 더 늘어난다.** 회의 중에 뜨고, 답이 달리면 닫힌다.

---

## 3. URL 표

| URL | 화면 | 인증 | 비고 |
|---|---|---|---|
| `/` | 랜딩 (S1 진입) | ✕ | Google 로그인 단일 진입 |
| `/privacy` · `/terms` | 약관 | ✕ | |
| `/auth/callback` | OAuth 콜백 | ✕ | 처리 후 온보딩 또는 셸로 |
| `/onboarding` | 온보딩 — 녹음 약관 동의 | ✓ | **신규.** 동의 전에는 셸로 못 들어간다 |
| `/invite` | 초대 링크 (S13) | ✕ | 미가입자도 도달. 수락 시 로그인 유도 |
| `/w/{workspaceId}` | 워크스페이스 셸 + 회의록 목록 (S2·S3) | ✓ | 셸은 `layout.tsx` 소유 |
| `/w/{workspaceId}/projects/{projectId}` | 프로젝트 (일정 · 안건 · 액션 · 결정 · 타임라인) | ✓ | **신규** |
| `/w/{workspaceId}/notes/{noteId}` | 회의록 | ✓ | `?view=side\|full`, `?tab=transcript\|summary` |
| `/settings/integrations` | 외부 도구 OAuth 복귀 (S10) | ✓ | 설정은 다이얼로그가 본체. 이 경로는 복귀 지점 |

**project 가 URL 을 갖는다.** 지난 판에서 project 는 사이드바의 그룹핑 축일 뿐이었고, 그래서 "프로젝트 횡단 목록을 공유·북마크할 수 없다"가 열린 문제였다. 프로젝트 페이지가 생기면서 **`projectId` 가 라우트로 승격하고 그 문제가 함께 닫힌다.**

**같은 화면 안의 상태(`view`·`tab`)는 `history.replaceState`, 다른 화면 이동만 `router.push`.** `page.tsx` 가 `searchParams` 를 읽으면 Next 가 쿼리 변경을 진짜 내비게이션으로 취급해 `_rsc=` 왕복이 돈다 (실측 102ms → 10ms).

---

## 4. 상태가 화면을 가르는 축 5개

| 축 | 값 | 화면에서 무엇이 달라지나 |
|---|---|---|
| **회의 상태** | `NOT_STARTED → IN_PROGRESS → ENDED` | 어느 면이 펼쳐지나 — 회의 정보 · 전사 · 요약. 공유 챗봇 쓰기와 녹음 컨트롤도 여기서 열린다 |
| **조작권** | 최초 녹음 시작자 **1인** | 나머지는 뷰어 — 중지·종료 버튼이 **화면에 없다**. 403 은 최후 방어선이지 UX 가 아니다 |
| **역할** | `ADMIN` · `MEMBER` | 초대·멤버 관리·외부 도구 연동은 ADMIN 만 (MEMBER 는 상태 열람만) |
| **참여 상태** | 참가자로 지정됨 · 지금 들어와 있음 | 상단 바가 이 둘을 따로 보여준다. 지정만 된 사람과 지금 듣고 있는 사람은 다르다 |
| **분석 결과** | 없음 → 있음 | 종료 뒤 요약이 회의록에 붙는다. 완료를 **알림으로도 알린다** (§7 ②) |

**ACTIVE 판정 = `IN_PROGRESS && meetingStartedBy != null`.** READY 구간에는 `activeSessionStartedAt = null` 일 수 있고 이때는 실제 녹음 중이 아니다 — **상단 바는 "회의 상태"와 "지금 녹음 중인가"를 따로 보여야 한다.** 셸 상단 바의 "진행 중인 회의록 표시"도 같은 두 값을 쓴다.

### 녹음 컨트롤 라벨

| 회의 상태 | 시작자에게 | 뷰어에게 |
|---|---|---|
| NOT_STARTED | `회의 시작` (누른 멤버가 시작자가 된다) | `회의 시작` |
| IN_PROGRESS | Dock `중지` · 상단 `회의 종료` | 조작 없음 |
| ENDED | `요약 보기` | `요약 보기` |

---

## 5. 회의 중 말하는 것 넷의 자리

전사 면에 말하는 주체가 넷이다. **역할이 겹치면 화면이 시끄러워진다** — 그래서 자리를 갈라 둔다.

| 주체 | 무엇을 하나 | 자리 | 사용자가 부르나 |
|---|---|---|---|
| **회의 관리 에이전트** | 안건 갱신 · 결정 · 액션 · 의문을 **쌓는다** | 전사 옆 상시 패널 | ✕ 자동 |
| **미팅 매니저** | 종료 임박 · 주제 이탈 · 결정 충돌을 **끼어들어 알린다** | 알림 형태로 위에 뜬다. 개입 강도는 설정 | ✕ 자동 |
| **공유 챗봇** (S7) | 팀이 같이 묻는다 | 전사 면 안 | ✓ |
| **개인 챗봇** (S8) | 나만 묻는다. 회의록 생성·수정까지 한다 | 플로팅 | ✓ |

**화면당 "지금 입력 가능한 챗봇"은 항상 하나다.**

| 화면 상황 | 주인공 | 보조 |
|---|---|---|
| 회의록 · IN_PROGRESS | **공유 챗봇** | 개인 챗봇 플로팅 |
| 회의록 · ENDED | 개인 챗봇 (회의록 범위) | 공유 챗봇 아카이브 — 읽기 전용 |
| 프로젝트 화면 | 개인 챗봇 (프로젝트 범위) | — |
| 워크스페이스 화면 | 개인 챗봇 (워크스페이스 범위) | — |

**쌓는 쪽과 끼어드는 쪽을 갈랐다.** 회의 관리 에이전트는 절대 팝업을 띄우지 않고, 미팅 매니저는 절대 항목을 만들지 않는다. 이 선이 무너지면 회의 중 화면이 알림창이 된다.

**공유 챗봇 기록은 회의 기록의 일부다** (제품 원칙 4). 회의록을 지우면 함께 지워진다.

---

## 6. 권한

| 행위 | ADMIN | MEMBER |
|---|---|---|
| 초대 · 역할 변경 · 추방 | ✅ | ❌ |
| 워크스페이스 나가기 | ✅ (단, **마지막 ADMIN 은 불가** — `LAST_WORKSPACE_ADMIN` 409) | ✅ |
| 프로젝트 생성 · 삭제 | ✅ | ✅ |
| 외부 도구 연결 · 해제 · 권한 설정 | ✅ | ❌ (상태 열람만) |
| MCP 인증 토큰 발급 | ✅ 본인 것만 | ✅ 본인 것만 |
| 회의 시작 · 회의록 생성 | ✅ | ✅ |
| 회의 중지 · 종료 | 시작자 1인 (+ 시작자 이탈 시 ADMIN 대리 종료) | 시작자일 때만 |
| 회의 정보 · 요약 · 액션 아이템 편집 | ✅ | ✅ |
| 챗봇을 통한 연동 도구 사용 | ✅ | ✅ — ADMIN 의 연동이 곧 팀 사용 동의 |
| 도구 쓰기 승인 | **해당 메시지 입력자 본인만** | 동일 |
| 회원 탈퇴 | ✅ | ✅ |

**`OWNER` 역할은 만들지 않았다.** 소유권 이전은 "상대를 ADMIN 으로 올리고 내가 나간다" 두 호출이다.
외부 도구에 남는 기록의 **명의는 연동 계정(ADMIN)**, 실제 수행자는 채팅 기록으로 추적한다 — 감수한 트레이드오프.

**MCP 토큰은 계정 자산이다.** 워크스페이스가 아니라 사람에게 붙는다 — 토큰이 새면 그 사람이 보던 범위가 새는 것이지 워크스페이스 전체가 아니다.

---

## 7. 미확인 · 기획과 코드가 갈린 곳

| # | 무엇 | 지금 상태 |
|---|---|---|
| ① | **AI 산출물의 원문 근거 연결** — 제품 원칙 2 | server 가 세그먼트 ID 를 갖고도 AI 로 넘길 때 버렸다. 근거·evidence 구조는 **설계 완료(APP-391), 구현 전.** 회의 관리 에이전트가 회의 중 항목을 쌓으면 근거 연결 대상이 더 늘어난다 |
| ② | **분석 완료 push 채널** | 기획은 "회의 요약 완료 알림"을 약속한다. 현실은 **web 3초 폴링**이고, 화면을 닫은 사용자는 완료를 모른다. **알림 3종(초대·요약 완료·회의 일정)이 오려면 서버 push 가 먼저 필요하다** |
| ③ | **회의 일정이 어디서 오나** | "다가오는 회의 일정"과 "회의 일정 알림"은 회의록에 **예정 시각**이 있어야 성립한다. 회의 정보의 "회의 시간 설정"이 그 자리인지, 캘린더 연동이 따로 필요한지 기획에 없다 |
| ④ | **회의록 간 의존 관계를 누가 만드나** | 사람이 잇는지 AI 가 추론하는지 미정. 후자면 근거·신뢰도 표기가 IA 에 더 붙는다 |
| ⑤ | **인용 타임스탬프** | `evidence[].startedAtMs` 는 **세션별 오프셋**, 전사 화면은 **세션을 이어 붙인 타임라인**. 세션이 둘 이상인 회의록에서 같은 `04:12` 가 다른 줄을 가리킨다 (APP-398) |
| ⑥ | **공유 챗봇의 agent profile** | `chatKind` 가 계약에는 있고 server 요청 DTO 에는 없다 → ai 는 항상 기본값을 받아 **`meeting` 프로필이 도달 불가능** |
| ⑦ | **미팅 매니저의 개입 강도 기본값** | "알림 개입 설정"이 있다는 것만 정했다. 기본값이 조용한 쪽인지 시끄러운 쪽인지가 회의 중 화면 인상을 정한다 |
| ⑧ | **주제 이탈·결정 충돌의 판정 근거** | 이탈은 안건 대비, 충돌은 과거 결정 대비다. 둘 다 **회의록 간 의존 관계와 전역 결정 사항에 기대는데** 그 둘이 아직 없다 |
| ⑨ | **온보딩 미동의 사용자의 자리** | 녹음 약관에 동의하지 않으면 어디까지 쓸 수 있나 — 읽기만 허용인지 전면 차단인지 미정 |
