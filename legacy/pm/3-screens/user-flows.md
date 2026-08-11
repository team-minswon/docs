# 유저 플로우 — Job Story 기반

갱신: **2026-08-04** (JTBD job story에서 재도출) · 이전: 2026-07-29 (시스템 관점 Flow A~F)
대상: **3~6인 소프트웨어 프로젝트 팀의 주간 정기 회의** ([target-users](../1-vision/target-users.md) 고정값)
표기 — **[사실]** 출처 있는 데이터 / **[추론]** 우리 판단 / **[미확보]** 1차 조사 필요 ([as-is-to-be](../1-vision/as-is-to-be.md) 규칙 계승)

## 왜 다시 썼나

이전 버전은 **시스템 관점**이었다. Flow A~F가 상태 머신·시퀀스 다이어그램이고, 사용자가 **왜** 그 경로를 지나는지가 없었다. [as-is-to-be](../1-vision/as-is-to-be.md)가 화면에 대해 지적한 것과 같은 문제다:

> "`3-screens/`의 S1~S13은 전부 ✅지만, 이 화면들은 **이미 만든 것을 사후에 문서화**한 것이다. 여정에서 도출된 것이 아니다."

Flow A~F도 MVP 1 구현을 그린 것이라 To-Be가 **최우선 신규**로 판정한 N1(회의 전 브리핑)·N6(종료 후 확인)·N7(프로젝트 목록)이 flow에 없었다.

> **이 문서의 규칙: job story에서 도출되지 않은 flow는 쓰지 않는다.**

---

## 1. Job Story — 회의 전

### J1. 지난주에 뭘 하기로 했는지 모르는 채로 회의를 시작한다

**When** 주간 회의 시간이 됐는데 지난 회의에서 무엇을 하기로 했는지 아무도 정확히 기억하지 못할 때,
**I want to** 지난 미해결 항목을 회의 시작 전에 한눈에 보고,
**so I can** 같은 논의를 처음부터 다시 하지 않는다.

| 항목 | 내용 |
|---|---|
| **상황 근거** | 정기 회의의 **64%가 안건 없음**, 있는 안건도 약 50%는 재활용된 껍데기 **[사실]** Flowtrace·Rogelberg |
| **As-Is 우회** | 아무것도 안 함(다수) / 슬랙 스크롤 / 노션 회의록 찾기 **[추론]** |
| **왜 우회가 실패하나** | 안건 미작성은 **도구 부재가 아니라 비용 문제**다. 입력 창을 하나 더 만들어도 64%는 안 움직인다 **[추론]** |
| **대응** | [E9](../4-user-stories/e9-pre-meeting-brief.md) · [FR-10 pull](../2-product/functional-requirements.md) · 화면 N1(미설계) |

> **요구 행동을 작성 → 확인으로 바꾸는 것이 이 story의 전부다.** [H-X02](../HYPOTHESES.md)가 "입력 창을 늘려도 안 움직인다"로 기각된 지점을 우회한다.

---

## 2. Job Story — 회의 중

### J2. 기록하는 사람이 논의에서 빠진다

**When** 회의가 시작됐는데 전담 서기가 없어 누군가 타이핑을 맡아야 할 때,
**I want to** 아무도 기록하지 않아도 발화가 남게 하고,
**so I can** 팀 전원이 논의에만 집중한다.

| 항목 | 내용 |
|---|---|
| **상황 근거** | 전담 서기가 없다 **[사실]** Rogelberg · 회의록 담당자 없는 팀에서는 **아무도 기록하지 않는다** **[사실]** [F-003](../HYPOTHESES.md) |
| **비용** | 3~6인 팀에서 한 명이 타이핑하면 논의 참여자가 20% 줄어든다 **[추론]** |
| **As-Is 우회** | 기존 전사 서비스 — "**전사본이 남지 결정이 남지 않는다.** 30분 회의의 전사본을 누가 다시 읽나" |
| **대응** | [FR-2](../2-product/functional-requirements.md) ✅ · [S6](note-detail.md) · **S5 전사 뷰는 축소 대상** |

> **전사본 열람 UI에 자원을 더 쓰지 않는다 [사실]** — 불참자가 원한다고 답한 것은 **결정 / 날짜·마감 / Action Item과 담당자**였고, **"필요 없다"고 명시된 것이 정확히 전사본·녹음·녹화**다. [P-008](../DECISIONS.md)의 근거.

### J3. 지난번에 정한 걸 아무도 기억 못 해서 같은 논의를 반복한다

**When** 논의 중에 "이거 전에 어떻게 하기로 했었지?"가 나올 때,
**I want to** 회의를 멈추지 않고 과거 결정과 그 근거를 확인하고,
**so I can** 같은 결론을 다시 도출하는 데 시간을 쓰지 않는다.

| 항목 | 내용 |
|---|---|
| **상황 근거** | 참석자 약 **69%가 실질적 침묵**, 본인 생각의 **29.4%만 발언** **[사실]** 대한상의 |
| **As-Is 우회** | 슬랙 검색 — "검색은 되지만 구조가 없어 '지난달에 뭐 정했지'에 답 못 함" |
| **대응** | [FR-4](../2-product/functional-requirements.md) 공유 챗봇 ✅ · [S7](chatbots.md) |
| **현재 결함** | `chatKind` 미전달로 회의를 가로지르는 질문에 "제공된 노트에는 없습니다"로 답한다 ([APP-172](../2-product/open-issues.md)) |

### J4. 모르고 이전 결정을 뒤집는다

**When** 논의 중 내린 결론이 3주 전 결정과 어긋나는데 아무도 그 사실을 모를 때,
**I want to** 그 충돌을 **회의 흐름을 끊지 않는 방식으로** 알게 되고,
**so I can** 나중에 발견해서 되돌리는 비용을 치르지 않는다.

| 항목 | 내용 |
|---|---|
| **상황 근거** | **[미확보]** 충돌 발생 빈도의 정량 데이터 없음. 우리 팀 자기 관찰로만 확인 **[사실]** [F-001](../HYPOTHESES.md) |
| **전략적 위치** | C3는 **축적된 기억이 있어야만 가능하다** — 우리 정체성이 기능으로 드러나는 유일한 지점 |
| **대응** | [S-011](../DECISIONS.md) MVP 4 · taxonomy는 [decision-ontology](../2-product/decision-ontology.md) |

> **경고는 conflict taxonomy 5종 중 1종에만 나간다.** [독립 검토 3](../6-sprints/insights/2026-08-01-independent-review-3.md): *"충돌 경고의 오탐은 사람의 합의를 의심하게 하고 회의를 중단시킨다. recall을 높이겠다고 경고를 늘리면 제품이 죽는다."*
>
> **주제 이탈은 감지하지 않는다** — 스탠드업 시간의 **35%가 3질문 밖 논의인데 그것이 참여자 만족의 원천** **[사실]** Stray et al. [H-X01 기각](../HYPOTHESES.md).

---

## 3. Job Story — 회의 후 (가장 중요한 구간)

### J5. 회의가 끝났는데 아무것도 안 남는다 ★핵심

**When** 회의가 끝나고 AI가 뽑은 할 일 목록을 받았지만 일부가 틀렸을 때,
**I want to** 5분 안에 고치고 확정해서 팀의 공식 기록으로 만들고,
**so I can** 정한 일이 실제로 실행되게 한다.

| 항목 | 내용 |
|---|---|
| **상황 근거** | **55.2%가 명확한 결론 없이 종료** **[사실]** 대한상의 · **54%가 담당자·기한 불분명한 채 종료** **[사실]** Otter×Rogelberg · **46.1%가 실행되지 않음** **[사실]** |
| **As-Is 우회** | 요약을 복사해 Notion·이슈 트래커에 손으로 옮김 — 이 과정에서 담당자·기한이 빠진다 **[추론]** |
| **현재 결함** | Action Item이 **markdown 덩어리라 읽기 전용**이다. AI가 틀려도 고칠 방법이 없다 |
| **대응** | [F8-1·F8-2](../2-product/feature-specs/06-project-memory.md) · **[S14](note-detail.md)** |

> **"전체 확정 1클릭"과 "확정 안 해도 손해 없음"이 성패다.** [독립 검토 3](../6-sprints/insights/2026-08-01-independent-review-3.md)이 **"가장 먼저 실패할 지점은 A5의 사용자 확정률"**로 지목했다.

### J6. "이거 왜 이렇게 하기로 했지"에 아무도 답 못 한다

**When** 몇 주 전 결정의 이유를 확인해야 할 때,
**I want to** 그 결정이 나온 실제 발화로 바로 이동하고,
**so I can** 기억에 의존한 잘못된 번복을 하지 않는다.

| 항목 | 내용 |
|---|---|
| **상황 근거** | [P1 결정 근거 단절](../1-vision/problem.md) — "회의록에는 결과만 남는다" |
| **As-Is 우회** | 이슈 트래커에 바로 등록 — "**결정의 근거(왜)가 사라진다.** 티켓 제목만 남음" |
| **현재 결함** | ⛔ **원칙 2가 미구현이다.** 서버가 세그먼트 ID를 보유하고도 **AI 전달 시 버린다** ([open-issues ①](../2-product/open-issues.md)) |
| **대응** | [F8-1](../2-product/feature-specs/06-project-memory.md) `evidence` · S14·S17의 근거 링크 |

> **AI가 근거를 못 찾으면 항목을 만들지 않는다.** 신뢰도와 재현율의 의도적 트레이드오프이고, 그래서 **폐기 수를 따로 센다.** 세지 않으면 제품이 조용히 할 일을 잃는다.

### J7. 불참자가 맥락을 못 따라간다

**When** 회의에 못 들어온 팀원이 무슨 일이 있었는지 알아야 할 때,
**I want to** 전사본이 아니라 **결정·담당자·기한**만 받고,
**so I can** 30분짜리 전사본을 읽지 않고도 다음 작업을 이어간다.

| 항목 | 내용 |
|---|---|
| **상황 근거** | **77%가 1일 이내 공유를 기대** **[사실]** · 불참자가 원한 것은 결정/날짜·마감/Action Item+담당자 **[사실]** |
| **대응** | [F8-3](../2-product/feature-specs/06-project-memory.md) · **[S17](project-action-items.md)** |

> **다른 날 이 목록을 다시 여는 행위가 H0 판정의 핵심 지표다** (L4 재열람률, 분모 = 회의를 기록한 프로젝트).

### J8. 합의한 일이 이슈 트래커에 안 들어간다

**When** 확정한 Action Item을 팀이 실제로 쓰는 도구에 등록해야 할 때,
**I want to** 승인 한 번으로 등록되게 하고,
**so I can** 같은 내용을 두 번 입력하지 않는다.

| 항목 | 내용 |
|---|---|
| **상황 근거** | **46.1%가 결론이 실행되지 않음** **[사실]** · 수동 재입력에서 담당자·기한이 빠진다 **[추론]** |
| **대응** | [FR-6](../2-product/functional-requirements.md) ✅ · [S9](approvals-and-integrations.md) |
| **미해소 결함** | 연동 해제 후 대기 중이던 승인이 실행된다 ([open-issues ⑤](../2-product/open-issues.md)) — **경계 위반** |

---

## 4. Job Story에서 도출된 Flow

### Flow 1 — 주간 회의 1회전 (J1 → J8)

```mermaid
flowchart TD
    START([주간 회의 시간]) --> J1{지난 미해결<br/>항목 있나?}
    J1 -->|있음| BRIEF["<b>회의 전 브리핑</b><br/>안건 초안 최대 5건<br/><i>J1 · E9 · MVP 3</i>"]
    J1 -->|0건| REC
    BRIEF -->|확인·수정| REC["<b>S6 녹음 시작</b> 1클릭<br/><i>J2 · 구현됨</i>"]

    REC --> DURING["회의 진행<br/>사람은 논의에 집중"]
    DURING -.질문.-> CHAT["<b>S7 공유 챗봇</b><br/><i>J3 · 구현됨</i>"]
    DURING -.누적.-> ACC["결정·할일 실시간 표시<br/>확인은 요구하지 않음<br/><i>J4 · MVP 3</i>"]
    CHAT --> DURING
    ACC --> DURING

    DURING --> END_M["회의 종료<br/>분석 잡"]
    END_M --> CONFIRM["<b>S14 종료 후 확인</b><br/>수정·기각·확정 · 전체확정 1클릭<br/><i>J5 · MVP 2</i>"]

    CONFIRM -.근거 클릭.-> EVID["전사 원문 발화로 이동<br/><i>J6 · 연결 필요</i>"]
    CONFIRM --> LIST["<b>S17 프로젝트 Action Item 목록</b><br/><i>J7 · MVP 2</i>"]
    CONFIRM -.승인.-> EXT["<b>S9 외부 도구 등록</b><br/><i>J8 · 구현됨</i>"]

    LIST -.다음 주.-> J1
    EXT -.실행 결과.-> LIST

    style BRIEF fill:#fff4e0
    style CONFIRM fill:#ffe0e0
    style LIST fill:#ffe0e0
```

**이 flow가 As-Is와 다른 단 하나** — `LIST` → `J1`로 돌아가는 점선이다. [as-is-to-be](../1-vision/as-is-to-be.md)의 표현으로: *"회의 후 산출물이 다음 회의 전 입력이 되게 만드는 것."* **이 선이 없으면 우리는 전사 서비스다.**

### Flow 2 — 확인 부담 경로 (J5 상세)

```mermaid
flowchart LR
    A[요약 탭 진입] --> B{후보가<br/>대부분 맞나?}
    B -->|예| C["전체 확정<br/><b>클릭 1회</b>"]
    B -->|일부 틀림| D["개별 수정<br/>클릭 n회"]
    D --> E["나머지 확정<br/>클릭 1회"]
    B -->|확인 안 함| F["아무것도 안 함<br/><b>클릭 0회</b>"]
    C & E --> G[(프로젝트 축적)]
    F -.-> H["proposed로 목록에 보임<br/><b>손해 없음</b>"]
    H -.-> G
    style C fill:#e0ffe0
    style F fill:#fff4e0
```

`F` 경로(아무것도 안 함)가 **막다른 길이 아니다.** 확정을 강요하면 부담이 되고, 부담은 이탈이 된다 ([P-015](../DECISIONS.md)).

> **여기가 H0 판정 지점이다.** 실제로 어느 경로를 지나는지가 [H-006](../HYPOTHESES.md)의 답이다. **확정률 20% 미만이면 H0 기각.**

### Flow 3 — 충돌 전달 경로 (J4)

```mermaid
flowchart TD
    A[새 결정 확정 시도] --> B{같은 subject의<br/>유효 결정 있나?}
    B -->|없음| Z[그냥 저장]
    B -->|있음| C{값이 다른가?}
    C -->|같음/부분집합| R["refines<br/><b>경고 없음</b>"]
    C -->|다름| D{이전 결정을<br/>인지했나?}
    D -->|언급·조회·carried_over| S["supersedes<br/>valid_to 설정<br/><b>경고 없음</b>"]
    D -->|아니오| W["contradicts<br/><b>경고 1건</b>"]
    W --> Q["회의 <b>후</b> review queue"]
    Q --> U{사용자 판단}
    U -->|맞다| S
    U -->|아니다| X["dismissal 기록<br/><b>재경고 없음</b>"]
    style W fill:#ffe0e0
    style Q fill:#fff4e0
```

**경고가 나가는 경로는 전체 분기 중 하나뿐이다.** 판정 규칙은 [decision-ontology §3](../2-product/decision-ontology.md).

---

## 5. 시스템 계약 flow (별도 보존)

아래는 사용자 여정이 아니라 **구현 계약**이므로 job story와 무관하게 유지한다.

### 회의 상태 머신

```mermaid
stateDiagram-v2
    [*] --> NOT_STARTED: 노트 생성
    NOT_STARTED --> IN_PROGRESS: 전사 세션 시작
    IN_PROGRESS --> IN_PROGRESS: 발화 → partial/final 전사
    IN_PROGRESS --> PAUSED: 전사 세션 종료(중지 또는 회의 종료 선행)
    PAUSED --> IN_PROGRESS: 전사 세션 재개
    PAUSED --> ENDED: 회의 종료
```

시작·중지·재개는 전사 세션 start/stop 하나다. 다른 탭·기기의 조작도 REST 재조회로 같은 서버 상태에 수렴하며, 기록 시간은 ACTIVE 구간만 누적한다. 분석 성공·실패·재시도는 회의 상태를 바꾸지 않는다.

### 공유 챗봇 + 쓰기 도구 승인

```mermaid
sequenceDiagram
    actor A as 입력자 A
    actor B as 관전자 B
    participant W as web
    participant S as server
    participant AI as agent
    participant EXT as Linear/GitHub

    A->>W: 질문 입력
    W->>S: POST /v1/notes/{noteId}/chat/messages (SSE)
    S->>S: ACTIVE 게이트 + 입력 잠금
    Note over B: "A님이 입력 중" (폴링)
    S->>AI: SSE 중계 + 워크스페이스 toolCredentials
    AI-->>A: token 스트리밍 (입력자만)
    alt 조회 도구
        AI->>EXT: 자동 실행
    else 쓰기 도구
        AI-->>A: tool_approval_request → S9 승인 카드
        Note over B: "A님이 승인 대기 중"
        A->>S: 승인
        S->>AI: 승인 전달
        AI->>EXT: 실행 (연동 계정 명의)
    end
    AI-->>W: tool_call_result + message_end
    S->>S: tee 저장(TOOL 메시지) + 잠금 해제
```

---

## 6. ⚠️ 드러난 공백 — job story가 없는 구현 3건

| 기존 flow | 대응 job story | 처리 |
|---|---|---|
| 온보딩 (S1→S2→프로젝트→노트) | **없음** | ⚠️ [L8 첫 녹음 도달률](../5-research/market-metrics-for-certification.md)이 **"500명 확보의 병목"**으로 지목한 구간인데 job story가 없다 |
| 개인 챗봇 스코프 (S8) | **없음** | 어떤 job을 푸는지 문서에 없다 |
| 초대 (S11~S13) | **없음** | J8의 일부만 걸린다 |

**세 flow 모두 구현은 ✅인데 어떤 job을 푸는지 문서에 없다.** [feature-value-map](../2-product/feature-value-map.md)의 재판정 대상으로 넘긴다.

---

> **인덱스 갱신 의무** — 이 문서를 고치면 [INDEX.md](INDEX.md)의 설명도 함께 본다. 규칙: [AGENTS.md](../../../AGENTS.md)
