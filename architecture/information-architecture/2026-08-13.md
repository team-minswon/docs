# Information Architecture — HeyMoa

> 갱신일 **2026-08-13** · 기준: `heymoa-web` 워킹트리 실측 + `docs/pm/3-screens/` + 계약 생성물
> 이 문서가 갖는 것: **사용자가 보는 정보 구조** — 화면 트리, URL, 정보 계층, 권한, 상태가 화면을 가르는 축.
> 여기 없는 것: 모듈 배치([application-architecture.md](../application-architecture/README.md)) · 런타임 경계([system-architecture.md](../system-architecture/README.md)) · 배포 형상([cloud-architecture.md](../cloud-architecture/README.md)) · **회의 전·중·후로 자른 흐름**([user-flow](../user-flow/README.md)).

---

## 1. 화면 한 장

**모두가 페이지는 아니다.** 라우트는 9개뿐이고 나머지는 셸 안의 영역·오버레이다. 모양으로 구분한다.

| 표기 | 뜻 |
|---|---|
| `▱` 평행사변형 · 파랑 | **라우트** — URL 이 바뀐다 |
| `▭` 둥근 사각 · 초록 | **영역** — 같은 화면 안의 구획 |
| `⬛` 겹사각 · 보라 | **오버레이** — 라우트를 바꾸지 않고 위에 뜬다 |
| 노랑 | MVP 2 예정 |

```mermaid
flowchart LR
    ROOT(["HeyMoa"])

    LAND[/"/  랜딩 · S1"/]
    PRIV[/"/privacy"/]
    TERM[/"/terms"/]
    INV[/"/invite  초대 토큰 · S13"/]
    CB[/"/auth/callback"/]
    MOCK[/"/mock-oauth  MSW 개발 전용"/]

    IV1("초대 정보 확인")
    IV2("수락")
    IV3("거절")
    IV4("만료 · 이미 처리됨")

    SHELL[/"/w/{workspaceId}  워크스페이스 셸 · S2"/]

    SIDE("사이드바")
    HUB("노트 허브 · S3")
    TOP("상단 바")

    SB1("워크스페이스 전환 · 생성")
    SB2("프로젝트 목록 · 생성")
    SB3("계정 메뉴 · 로그아웃")

    H1("노트 탭 · flat 목록")
    H1F("필터 칩 · 진행중 / 종료")
    H1R("노트 행 · 제목 · 상태 · 참여자")
    H2("할 일 탭 · S17<br/>프로젝트 횡단")
    H3("새 회의 만들기")

    T1("알림 벨 · S12")
    T2("녹음 중 전역 인디케이터")

    SET[["설정 다이얼로그"]]
    ST1("계정")
    ST2("워크스페이스 이름")
    ST3("멤버 · S11<br/>초대 · 역할 · 추방 · 나가기")
    ST4("연동 · S10 · Linear · GitHub")
    OAUTH[/"/settings/integrations  OAuth 복귀 전용"/]

    PCHAT[["개인 챗봇 플로팅 · S8"]]
    PC1("스코프 WORKSPACE · agentic 검색")
    PC2("스코프 NOTE · 전사 통째 주입")
    PC3("도구 승인 카드 · S9")

    NOTE[/"/w/{workspaceId}/notes/{noteId}  노트 상세"/]
    VSIDE[/"?view=side  회의 면 · S4"/]
    VFULL[/"?view=full  기록 면 · S5"/]
    DOCK[["녹음 컨트롤 · S6 · 두 면 공통"]]

    VS1("전사 스트림")
    VS2("공유 챗봇 · S7")
    VS3("노트 정보 · 제목 · 참여자")

    TAB1[/"?tab=transcript"/]
    TAB2[/"?tab=summary"/]
    VF3("노트 정보 · 참여자 편집 · 삭제")

    T11("세션 이어붙인 타임라인")
    T12("발화 줄 · 타임스탬프")

    SM1("OVERVIEW")
    SM2("ACTION_ITEM · S14")
    SM3("DECISION")
    EV("근거 칩 · 최대 3개")

    ROOT --> LAND
    ROOT --> PRIV
    ROOT --> TERM
    ROOT --> INV
    ROOT --> MOCK
    LAND -->|"Google 로그인"| CB
    CB --> SHELL
    INV --> IV1
    INV --> IV2
    INV --> IV3
    INV --> IV4
    IV2 --> SHELL

    SHELL --> SIDE
    SHELL --> HUB
    SHELL --> TOP
    SHELL -.->|"오버레이"| SET
    SHELL -.->|"오버레이"| PCHAT

    SIDE --> SB1
    SIDE --> SB2
    SIDE --> SB3
    HUB --> H1
    HUB --> H2
    HUB --> H3
    H1 --> H1F
    H1 --> H1R
    H1R --> NOTE
    H3 --> NOTE
    TOP --> T1
    TOP --> T2

    SET --> ST1
    SET --> ST2
    SET --> ST3
    SET --> ST4
    ST4 -->|"OAuth 왕복"| OAUTH
    OAUTH --> SHELL

    PCHAT --> PC1
    PCHAT --> PC2
    PCHAT --> PC3

    NOTE --> VSIDE
    NOTE --> VFULL
    NOTE -.->|"오버레이"| DOCK

    VSIDE --> VS1
    VSIDE --> VS2
    VSIDE --> VS3

    VFULL --> TAB1
    VFULL --> TAB2
    VFULL --> VF3
    TAB1 --> T11
    TAB1 --> T12
    TAB2 --> SM1
    TAB2 --> SM2
    TAB2 --> SM3
    SM2 --> EV
    SM3 --> EV
    EV -->|"클릭 → 전사 줄로 점프"| TAB1

    classDef route fill:#e8f1fa,stroke:#4a7fb0,color:#1c1917
    classDef region fill:#e6f7f1,stroke:#2f8f74,color:#1c1917
    classDef overlay fill:#f0ebf8,stroke:#7a5fa8,color:#1c1917
    classDef next fill:#fff6e0,stroke:#b58b00,color:#1c1917
    classDef dev fill:#f0efed,stroke:#777169,color:#1c1917,stroke-dasharray:4 3
    classDef actor fill:#ffffff,stroke:#292524,color:#1c1917

    class LAND,PRIV,TERM,INV,CB,SHELL,NOTE,VSIDE,VFULL,TAB1,TAB2,OAUTH route
    class IV1,IV2,IV3,IV4,SIDE,HUB,TOP,SB1,SB2,SB3,H1,H1F,H1R,H3,T1,T2,ST1,ST2,ST3,ST4,PC1,PC2,PC3,VS1,VS2,VS3,VF3,T11,T12,SM1,SM3 region
    class SET,PCHAT,DOCK overlay
    class H2,SM2,EV next
    class MOCK dev
    class ROOT actor
```

**설정과 개인 챗봇은 라우트를 바꾸지 않는다.** 노트를 보던 중에도 열리고, 닫으면 보던 자리로 돌아온다. 개인 챗봇은 **여는 위치가 스코프를 정한다.**

**면(`view`)과 탭(`tab`)은 쿼리스트링이다.** 링크를 공유하면 보던 면 그대로 열린다.

**근거 칩이 요약과 전사를 잇는 유일한 고리다** — 아직 구현 전이고, 이게 [열려 있는 것 ①](../README.md#지금-열려-있는-큰-것-다섯)이다.

### 1.1 녹음 컨트롤 — 화면이 아니라 상태다

```mermaid
stateDiagram-v2
    direction LR
    [*] --> NOT_STARTED
    NOT_STARTED --> IN_PROGRESS: 회의 시작
    IN_PROGRESS --> ENDED: 회의 종료
    PAUSED --> IN_PROGRESS: 재개
    PAUSED --> ENDED: 회의 종료
    ENDED --> [*]

    note right of PAUSED
        APP-218 에서 폐기.
        레거시 값만 남아 있다
    end note
    note right of ENDED
        요약 보기로 전환
    end note
```

**서버가 상태의 권위를 갖는다.** 웹은 이 값을 받아 버튼 라벨만 바꾼다 — 전이 규칙의 정본은 server 다.

---

## 2. 정보 계층 — 무엇이 무엇 안에 있나

```
account
 └ workspace ─── member (ADMIN · MEMBER)      ← 권한 경계
             ─── integration (Linear · GitHub) ← 토큰 소유 경계
             └ project                         ← 노트를 묶는 축 (URL 없음)
                └ note (회의 1건)
                   ├ transcription session (N개)
                   │   └ transcript segment
                   ├ analysis job
                   │   └ meeting item (OVERVIEW · ACTION_ITEM · DECISION)
                   │        └ evidence → transcript segment (최대 3)
                   └ shared chat (노트당 1개 · 영구)
account
 └ personal chat (사용자당 1개 · 스코프별 활성 세션)
```

**Action Item은 note 아래에 저장되지만 project 단위로 다시 모인다** — 그게 S17 "할 일" 탭이다.

---

## 3. URL 표

| URL | 화면 | 인증 | 비고 |
|---|---|---|---|
| `/` | 랜딩 (S1 진입) | ✕ | Google 로그인 단일 진입 |
| `/privacy` · `/terms` | 약관 | ✕ | |
| `/auth/callback` | OAuth 콜백 | ✕ | 처리 후 셸로 |
| `/invite` | 초대 토큰 랜딩 (S13) | ✕ | 미가입자도 도달. 수락 시 로그인 유도 |
| `/w/{workspaceId}` | 워크스페이스 셸 + 노트 허브 (S2·S3) | ✓ | `layout.tsx`가 셸을 소유, `page.tsx`는 `null` |
| `/w/{workspaceId}/notes/{noteId}` | 노트 상세 (S4·S5) | ✓ | `?view=side\|full`, `?tab=transcript\|summary` |
| `/settings/integrations` | 연동 OAuth 복귀 (S10) | ✓ | 설정은 다이얼로그가 본체. 이 경로는 복귀 지점 |
| `/mock-oauth` | MSW 전용 | — | 제품 IA가 아니다 |

**project를 URL에 올리지 않았다.** 노트는 워크스페이스 안에서 유일하게 식별된다. project는 사이드바·목록의 그룹핑 축으로만 존재한다.

> ⚠️ **S17(할 일 탭)의 선행 조건**: 프로젝트 선택이 지금은 셸의 지역 상태다. 프로젝트 횡단 목록을 공유·북마크하려면 **search param으로 승격**해야 한다. S17보다 먼저 필요하다.

**같은 화면 안의 상태(`view`·`tab`)는 `history.replaceState`, 다른 화면 이동만 `router.push`.** `page.tsx`가 `searchParams`를 읽으면 Next가 쿼리 변경을 진짜 내비게이션으로 취급해 `_rsc=` 왕복이 돈다 (실측 102ms → 10ms).

---

## 4. 상태가 화면을 가르는 축 4개

| 축 | 값 | 화면에서 무엇이 달라지나 |
|---|---|---|
| **회의 상태** | `NOT_STARTED → IN_PROGRESS ⇄ PAUSED → ENDED` | ACTIVE 판정이 공유 챗봇 쓰기와 녹음 컨트롤을 연다 |
| **조작권** | 최초 녹음 시작자 **1인** | 나머지는 뷰어 — 중지·재개·종료 버튼이 **화면에 없다**. 403은 최후 방어선이지 UX가 아니다 |
| **역할** | `ADMIN` · `MEMBER` | 초대·멤버 관리·도구 연동은 ADMIN만 (MEMBER는 상태 열람만) |
| **분석 결과** | 없음 → 있음 | 종료 뒤 요약이 노트에 붙는다. **web은 폴링으로 도착을 안다** (§7 미확인 ②) |

**ACTIVE 판정 = `IN_PROGRESS && meetingStartedBy != null`.** READY 구간에는 `activeSessionStartedAt = null`일 수 있고 이때는 실제 녹음 중이 아니다 — **뷰어 화면은 "회의 상태"와 "지금 녹음 중인가"를 따로 보여야 한다.**

### 녹음 컨트롤 라벨

| 회의 상태 | 시작자에게 | 뷰어에게 |
|---|---|---|
| NOT_STARTED | `회의 시작` (누른 멤버가 시작자가 된다) | `회의 시작` |
| IN_PROGRESS | Dock `중지` · 상단 `회의 종료` | 조작 없음 |
| PAUSED | Dock `재개` · 상단 `회의 종료` | 조작 없음 |
| ENDED | `요약 보기` | `요약 보기` |

---

## 5. 챗봇 2종의 탐색 위치

**화면당 "지금 입력 가능한 챗봇"은 항상 하나다.**

| 화면 상황 | 주인공 | 보조 |
|---|---|---|
| 노트 full · IN_PROGRESS | **공유 챗봇** (S7) | 개인 챗봇 플로팅 |
| 노트 full · PAUSED | 개인 챗봇 (노트 스코프) | 공유 챗봇 기록 — 읽기 전용 |
| 노트 full · ENDED | 개인 챗봇 (노트 스코프) | 공유 챗봇 아카이브 |
| 워크스페이스 화면 | 개인 챗봇 (워크스페이스 스코프) | — |
| 노트 side | 공유 챗봇 | 개인 챗봇 **숨김** |

이 문서는 **어느 화면에서 어느 쪽이 주인공인가**만 정한다.

**공유 챗봇 기록은 회의 기록의 일부다** (제품 원칙 4). 노트를 지우면 함께 지워진다.

---

## 6. 권한

| 행위 | ADMIN | MEMBER |
|---|---|---|
| 초대 · 역할 변경 · 추방 | ✅ | ❌ |
| 워크스페이스 나가기 | ✅ (단, **마지막 ADMIN은 불가** — `LAST_WORKSPACE_ADMIN` 409) | ✅ |
| 도구 연동 연결 · 해제 | ✅ | ❌ (상태 열람만) |
| 회의 시작 · 노트 생성 | ✅ | ✅ |
| 회의 중지 · 재개 · 종료 | 시작자 1인 (+ 시작자 이탈 시 ADMIN 대리 종료) | 시작자일 때만 |
| 챗봇을 통한 연동 도구 사용 | ✅ | ✅ — ADMIN의 연동이 곧 팀 사용 동의 |
| 도구 쓰기 승인 | **해당 메시지 입력자 본인만** | 동일 |

**`OWNER` 역할은 만들지 않았다.** 소유권 이전은 "상대를 ADMIN으로 올리고 내가 나간다" 두 호출이다.
외부 도구에 남는 기록의 **명의는 연동 계정(ADMIN)**, 실제 수행자는 채팅 기록으로 추적한다 — 감수한 트레이드오프.

---

## 7. 미확인 · 문서와 코드가 갈린 곳

| # | 무엇 | 지금 상태 |
|---|---|---|
| ① | **AI 산출물의 원문 근거 연결** — 제품 원칙 2 | server가 세그먼트 ID를 갖고도 AI로 넘길 때 버렸다. 근거·evidence 구조는 **설계 완료(APP-391), 구현 전** |
| ② | **분석 완료 push 채널** | 의도는 STOMP 완료 이벤트, 현실은 **web 3초 폴링**. 화면을 닫은 사용자는 요약 완료를 영영 알 수 없다 |
| ③ | **공유 챗봇의 agent profile** | `chatKind`가 계약에는 있고 server 요청 DTO에는 없다 → ai는 항상 기본값을 받아 **`meeting` 프로필이 도달 불가능**. 그래서 이 문서는 "공유 챗이 어느 profile로 간다"를 단정하지 않는다 |
| ④ | **인용 타임스탬프** | `evidence[].startedAtMs`는 **세션별 오프셋**, 전사 화면은 **세션을 이어 붙인 타임라인**. 세션이 둘 이상인 노트에서 같은 `04:12`가 다른 줄을 가리킨다 (APP-398) |
| ⑤ | **온보딩 · 개인 챗봇 스코프 · 초대 흐름** | 구현은 되어 있는데 **어떤 사용자 문제를 푸는지 문서에 없다** |
| ⑤′ | **회의 전 화면이 없다** | 노트 생성 다이얼로그가 전부고 제목·참여자 말고 채울 칸이 없다. 안건·배경을 넣을 자리가 생기면 이 문서의 §1이 바뀐다 — [사용자 흐름 §2](../user-flow/README.md#2-회의-전--제목-하나가-전부다) |
| ⑥ | **알림 폴링 주기** | 계약이 정하지 않는다. web이 고르는데 어느 문서에도 규약이 없다 |
| ⑦ | 화면 목록의 기준 | MVP1 IA 문서는 라우트 6개만 적는다. `/invite`·`/settings/integrations`는 그 뒤에 생겼다 — 이 문서가 워킹트리 실측 기준이다 |
