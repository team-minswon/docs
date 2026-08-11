# Microsoft 경쟁 분석 — Teams + Microsoft 365 Copilot + Facilitator

조사일: 2026-08-01 · 조사자: Claude (에이전트 리서치) · 대상: Microsoft Corporation
조사 제약: 이 세션의 WebSearch 예산이 소진되어 **검색 엔진 질의 대신 공식 URL 직접 fetch(WebFetch)** 로만 수집했다. 따라서 "Microsoft가 공개하지 않은 수치"(예: 최신 Teams MAU, 한국 시장 점유율)는 확인하지 못했고 §9에 미확인으로 명시했다.

---

## 0. 한 줄 요약 — 우리에게 무엇인가

Microsoft는 **"회의 노트 제품"이 아니라 "회의를 조직 지식·실행으로 흘려보내는 OS"** 를 만들고 있고, 2026년 상반기에 그 조립이 사실상 끝났다 — Facilitator(회의 중 노트·Q&A) → Planner Agent(작업 실행) → Copilot Notebooks/Pages(지식 축적) → **Cowork(승인 게이트 기반 자율 실행, 2026-06 GA)** 로 이어지는 경로가 완성됐고, 유료 좌석은 FY2026에 **3,000만 석**을 넘었다([Microsoft FY26 Q4 IR](https://www.microsoft.com/en-us/investor/earnings/fy-2026-q4/press-release-webcast)). 우리에게 위협은 "회의 기록 품질"이 아니라 **"승인 기반 실행"이라는 우리 차별화(D4)가 Cowork에서 이미 GA로 제공된다는 사실**이다. 반대로 공백은 여전히 뚜렷하다: Facilitator는 **예약된 Teams 회의 안에서만** 살아 있고, **단일 언어만 지원**하며(한·영 혼용 회의는 노트가 끊김), Planner 외 이슈 트래커(GitHub/Linear/Jira)로는 나가지 못하고, 결정을 1급 객체로 다루지 않는다.

---

## 1. 회사·제품 개요

### 1.1 최근 실적 (FY2026 Q4 — 2026년 6월 종료 분기)

| 항목 | 수치 | 출처 |
|---|---|---|
| FY26 Q4 매출 | **$90.0B**, YoY +18% | [MS IR FY26 Q4](https://www.microsoft.com/en-us/investor/earnings/fy-2026-q4/press-release-webcast) (1차) |
| FY2026 연간 매출 | **$331.8B**, YoY +18% | 동일 |
| Microsoft Cloud 매출 (Q4) | **$59.3B**, +27% | 동일 |
| Commercial RPO (잔여 수주) | **+84% → $678B** | 동일 |
| Microsoft 365 Commercial cloud 매출 (Q4) | +16% (전년 비교 기준 조정 시) | 동일 |
| Microsoft 365 Consumer cloud 매출 (Q4) | +24% (고정환율 +22%) | 동일 |

### 1.2 Copilot 도입 규모

| 항목 | 수치 | 상태 | 출처 |
|---|---|---|---|
| **Microsoft 365 Copilot 유료 좌석** | **"over 30 million paid seats"** (FY2026 중 달성) | 공식 | [MS IR FY26 Q4](https://www.microsoft.com/en-us/investor/earnings/fy-2026-q4/press-release-webcast) (1차) |
| Copilot 매출 별도 공시 | 없음 (IR 보도자료에 분리 공개 안 함) | — | 동일 |
| Teams MAU | **미확인 (unverified)** — FY26 Q4 보도자료에 Teams 사용자 수 없음 | — | 동일 |
| Teams MAU (3차 추정) | 320M~360M 범위로 매체마다 상이 (countly.net 350M, techrt 360M 등) | **2차·신뢰도 낮음** | 검색 결과 스니펫 기준, 원문 검증 못 함 |

> **판단**: "30M 좌석"은 M365 상용 좌석(수억 규모로 추정되나 Microsoft가 최근 분기에 공개하지 않음) 대비 여전히 소수다. 즉 **Copilot이 깔린 Teams 회의보다 안 깔린 Teams 회의가 훨씬 많다** — 이것이 우리에게 남은 시장이다. 다만 좌석 증가 속도(FY2026 중 3,000만 돌파)는 빠르다.

### 1.3 Work Trend Index 2026 — 한국 관련 수치 (1차)

| 항목 | 한국 | 글로벌 | 출처 |
|---|---|---|---|
| AI 뒤처짐 위기의식 | **78%** | — | [MS Asia Work Trend Index 2026 (2026-06-15, 한국어)](https://news.microsoft.com/source/asia/2026/06/15/2026-work-trend-index/?lang=ko) |
| 경영진과 AI 전략 정렬 인식 | **16%** | 26% | 동일 |
| AI로 결과물 품질 향상 | 54% (frontier 종사자 75%) | 58% (frontier 80%) | 동일 |
| "실험이 보상과 연결된다" 인식 | **7%** | 13% | 동일 |

> **시사점**: 한국은 **위기의식은 세계 최고 수준(78%)인데 조직 정렬은 세계 최저 수준(16%)** 이다. 이는 "전사 Copilot 도입"보다 **팀 단위로 즉시 효용을 증명하는 툴**이 한국에서 먼저 팔릴 여지를 뜻한다 — HeyMoa의 bottom-up 진입에 유리한 신호.

---

## 2. 제품 라인업과 회의 AI의 위치

### 2.1 관계도

```mermaid
graph TB
    subgraph capture["① 캡처 — 회의가 일어나는 곳"]
        TM["Teams Meeting<br/>(예약 회의만)"]
        TR["Teams Rooms<br/>(Pro 라이선스)"]
        CAP["Copilot Notebooks<br/><b>Capture</b><br/>(대면·Zoom/Webex/Meet)"]
    end

    subgraph agent["② 회의 중 에이전트"]
        FAC["<b>Facilitator</b><br/>노트·Q&A·타이머·의제<br/>GA + 일부 preview"]
        RECAP["Audio Recap<br/>(8개 언어, 한국어 X)"]
    end

    subgraph knowledge["③ 지식 축적"]
        NB["Copilot Notebooks<br/>최대 300개 파일 grounding"]
        PG["Copilot Pages<br/>.page / SharePoint Embedded"]
        MEM["Copilot Memory<br/>(preview, 개인 단위)"]
        LOOP["Loop 파일<br/>2026-07-31 지원종료"]
    end

    subgraph exec["④ 실행"]
        PLAN["<b>Planner Agent</b><br/>(구 Project Manager agent)"]
        COW["<b>Copilot Cowork</b><br/>승인 게이트 + 위험도 표시<br/>2026-06 GA"]
        WORD["Word 문서작성<br/>(public preview)"]
    end

    subgraph platform["⑤ 플랫폼 레이어"]
        WIQ["<b>Work IQ</b><br/>API GA 2026-06-16<br/>Copilot Credits 종량제"]
        PUR["Microsoft Purview<br/>감사·eDiscovery·보존"]
    end

    TM --> FAC
    TR --> FAC
    CAP --> NB
    FAC --> RECAP
    FAC -->|"Accept to sync<br/>(승인 게이트)"| PLAN
    FAC --> WORD
    FAC -.->|"2026-07-31 종료"| LOOP
    FAC --> NB
    NB --> PG
    WIQ --> COW
    WIQ --> NB
    COW --> PLAN
    PLAN -.->|"Planner Agent OFF 시<br/>Facilitator 문서작성도 OFF"| WORD
    PUR -.-> FAC
    MEM -.-> COW

    style FAC fill:#0078d4,color:#fff
    style COW fill:#d83b01,color:#fff
    style CAP fill:#d83b01,color:#fff
    style WIQ fill:#5c2d91,color:#fff
```

출처: [Facilitator 관리자 문서](https://learn.microsoft.com/en-us/microsoftteams/facilitator-teams) · [Facilitator 사용자 문서](https://support.microsoft.com/en-us/teams/copilot/facilitator-in-microsoft-teams-meetings) · [Planner Agent 관리 문서](https://learn.microsoft.com/en-us/Planner/turn-off-project-manager-agent) · [Cowork overview](https://learn.microsoft.com/en-us/microsoft-365/copilot/cowork/) · [Copilot Notebooks Capture](https://support.microsoft.com/en-us/microsoft-365-copilot/capture-conversations-copilot-notebooks) · [Work IQ GA](https://www.microsoft.com/en-us/licensing/news/work-iq-general-availability) · [Purview for Facilitator](https://learn.microsoft.com/en-us/purview/ai-teams-facilitator)

### 2.2 핵심 관찰 3가지

**(1) Facilitator는 "종착지"가 아니라 "입구"다.** Facilitator 자체는 노트·Q&A·타이머 수준이지만, 그 출력이 Planner(작업) → Word(문서) → Notebooks(지식) → Cowork(실행)으로 흘러가도록 배관이 깔려 있다. 우리가 경쟁하는 대상은 Facilitator 단일 기능이 아니라 **이 파이프라인 전체**다.

**(2) 새 축 — Copilot Notebooks의 Capture가 Teams 밖으로 나왔다.** 공식 문서에 따르면 Windows에서 **"detects third-party meeting platforms (Zoom, Webex, Google Meet) and captures discussions in real-time"** 하고, 대면 회의도 전사한다([출처](https://support.microsoft.com/en-us/microsoft-365-copilot/capture-conversations-copilot-notebooks)). 이는 **"봇 없는 데스크톱 캡처"라는 우리·Tiro·Granola의 진입로를 Microsoft가 직접 밟기 시작했다**는 뜻이다. 다만 현재 Windows판은 **Office Insiders Beta 한정**, iPhone(OneNote) 우선 출시로 단계적 롤아웃 중.

**(3) 관리 스위치가 서로 얽혀 있다.** Planner Agent를 끄면 **Facilitator의 문서작성(document authoring) 스킬도 함께 꺼진다** — 공식 문서 원문: *"Turning off Planner Agent will also disable document authoring skill of Facilitator. All other Facilitator skills remain unaffected."* ([출처](https://learn.microsoft.com/en-us/Planner/turn-off-project-manager-agent), ms.date 2026-06-04). 보안팀이 Planner Agent를 차단한 조직에서는 Facilitator가 반쪽이 된다 — 우리에게 실질적 진입 틈.

---

## 3. 기능 상세

### 3.1 Facilitator (Teams 회의 에이전트)

| 기능 | 동작 | GA/preview | 한국어 | 제약 | 출처 |
|---|---|---|---|---|---|
| 실시간 협업 노트 | *Notes* 탭에서 모든 참가자가 편집 가능한 AI 생성 노트 | **GA** | 지원 (38종에 Korean 포함) | 외부 참가자는 노트 접근 불가 | [Learn](https://learn.microsoft.com/en-us/microsoftteams/facilitator-teams) · [Agents FAQ](https://support.microsoft.com/en-us/teams/platform/frequently-asked-questions-about-agents-in-microsoft-teams) |
| 회의·웹 콘텐츠 기반 Q&A | 회의 중 질문에 답변, 모든 참가자에게 공개 표시 | **GA** | 지원 | 프롬프트/응답이 전원에게 보임(Copilot과 달리 비공개 아님) | [Learn](https://learn.microsoft.com/en-us/microsoftteams/facilitator-teams) |
| 타임라인 마커·타이머 | 주제·시간 추적, 중간·마무리 리마인더 | **GA** | 지원 | — | [Learn](https://learn.microsoft.com/en-us/microsoftteams/facilitator-teams) |
| Teams Rooms 경험 | 채팅·노트·타이머 통합 | **GA** | 지원 | Teams Rooms Pro 라이선스 필요 | [Learn](https://learn.microsoft.com/en-us/microsoftteams/facilitator-teams) |
| 모바일 즉석 캡처 | ad-hoc 논의·액션아이템 모바일 캡처 | **GA** | 지원 | — | [Learn](https://learn.microsoft.com/en-us/microsoftteams/facilitator-teams) |
| @멘션 상호작용 | `@Facilitator add these topics to the agenda…` | **GA** | 지원 | **라이선스 보유자만** 프롬프트 가능 | [Learn](https://learn.microsoft.com/en-us/microsoftteams/facilitator-teams) |
| **Planner 작업 동기화** | Follow-up tasks에서 **"Accept to sync"** 선택 시 Planner로 동기화. 원문: *"Select 'Accept to sync' in Follow-up tasks to sync these tasks to Planner."* 자동 추출 task만 이 게이트를 거치고, **@Facilitator에게 직접 요청한 task는 자동 동기화** | **public preview** | 지원 | **대상은 Planner 단일** (Jira/Linear/GitHub 불가) | [Support](https://support.microsoft.com/en-us/teams/copilot/facilitator-in-microsoft-teams-meetings) · [Learn](https://learn.microsoft.com/en-us/microsoftteams/facilitator-teams) |
| Word 문서 작성 | 회의 내용 기반 Word 문서 생성 | **public preview** | 지원 | **Planner Agent를 끄면 함께 꺼짐** | [Learn](https://learn.microsoft.com/en-us/microsoftteams/facilitator-teams) · [Planner Agent](https://learn.microsoft.com/en-us/Planner/turn-off-project-manager-agent) |
| Loop 파일 생성 | 노트를 Loop 파일로 | **2026-07-31 지원 종료** | — | 백엔드 마이그레이션으로 폐기 | [Learn](https://learn.microsoft.com/en-us/microsoftteams/facilitator-teams) |

**Facilitator 제약 (공식 명시)**

| 제약 | 내용 | 출처 |
|---|---|---|
| **단일 언어만** | 회의 시작 시 **사용 언어를 직접 선택**해야 하고, 선택 언어와 실제 발화가 다르면 **노트가 아예 생성되지 않는다**. 다국어 회의는 **선택 언어 구간만** 노트가 남는다 | [Learn](https://learn.microsoft.com/en-us/microsoftteams/facilitator-teams) |
| 회의 유형 | **예약된 Teams 회의만**. 1:1 채팅·그룹채팅·채널 회의·instant meeting·외부 채팅/회의 미지원. E2EE 회의 미지원 | [Agents FAQ](https://support.microsoft.com/en-us/teams/platform/frequently-asked-questions-about-agents-in-microsoft-teams) · [MS Q&A 2026-03-24](https://learn.microsoft.com/en-us/answers/questions/5835585/facilitator-not-taking-notes) |
| 외부 참가자 | 노트 접근 불가 | [Agents FAQ](https://support.microsoft.com/en-us/teams/platform/frequently-asked-questions-about-agents-in-microsoft-teams) |
| 데이터 저장 | 개시자의 OneDrive **Meetings** 폴더에 `.loop` 파일로 저장, 회의 transcript 데이터로 취급 | [Learn](https://learn.microsoft.com/en-us/microsoftteams/facilitator-teams) |
| 라벨·보호 미적용 | 회의의 sensitivity label을 노트가 **상속하지 않음**. Prevent copy/paste·Watermark도 Facilitator 응답·노트에 **미적용** | [Learn](https://learn.microsoft.com/en-us/microsoftteams/facilitator-teams) |
| eDiscovery cloud attachment | AI 노트가 cloud attachment로 **자동 수집되지 않음** | [Learn](https://learn.microsoft.com/en-us/microsoftteams/facilitator-teams) |
| 전제 조건 | **Loop experiences in Teams가 켜져 있어야** Facilitator 사용 가능 | [Learn](https://learn.microsoft.com/en-us/microsoftteams/facilitator-teams) |

**Purview 거버넌스 지원 매트릭스** ([출처](https://learn.microsoft.com/en-us/purview/ai-teams-facilitator), ms.date 2026-05-01)

| 기능 | Facilitator 지원 |
|---|---|
| Auditing / 데이터 분류 / Communication compliance / eDiscovery / Data Lifecycle Mgmt / Compliance Manager / DSPM | ✅ |
| **Sensitivity labels** | ❌ |
| **Data loss prevention (DLP)** | ❌ |
| **Insider Risk Management** | ❌ |
| 라벨 없는 암호화 | ❌ |

> 규제 산업(금융·의료) 한국 고객에게 **"Facilitator 노트에는 DLP가 안 걸린다"** 는 실질적 도입 장벽이다. HeyMoa가 감사 추적을 차별화 자산으로 삼는다면 여기가 정면 대비 포인트.

### 3.2 Audio Recap

| 기능 | 동작 | GA/preview | 한국어 | 제약 | 출처 |
|---|---|---|---|---|---|
| Audio Recap | 최대 **8개 회의**를 통합 오디오 요약 | GA | **❌ 미지원** | 8개 언어만: Chinese/English/French/German/Italian/Japanese/Portuguese/Spanish | [Support](https://support.microsoft.com/en-us/teams/meetings-events/frequently-asked-questions-about-meeting-audio-recap) |

> **일본어는 되는데 한국어는 안 된다.** Microsoft의 한국어 우선순위가 아시아 2군임을 보여주는 가장 명확한 신호.

### 3.3 Teams Rooms 대면 회의 노트

| 기능 | 동작 | GA/preview | 한국어 | 제약 | 출처 |
|---|---|---|---|---|---|
| QR 스캔 대면 회의 노트 | QR코드 스캔으로 즉석 대면 회의 노트 생성 | **Windows Public Preview만** | 미확인 | **QR 스캔한 1명만 화자 식별**, 나머지는 Speaker 1, 2… / Teams Rooms Pro 라이선스 필요 | [Learn](https://learn.microsoft.com/en-us/microsoftteams/rooms/facilitator-teams-rooms) |

> 화자 식별이 1명뿐이라는 건 **대면 회의 노트의 실용성이 사실상 없다**는 뜻이다(누가 무엇을 결정했는지 모름). 대면·하이브리드가 많은 한국 조직에 이건 큰 공백.

### 3.4 Copilot Notebooks (신규 축 — 주의)

| 기능 | 동작 | GA/preview | 한국어 | 제약 | 출처 |
|---|---|---|---|---|---|
| Notebook grounding | 최대 **300개 파일**을 근거로 답변. 웹 grounding 없음, 전체 OneDrive/메일/Teams 채팅 접근 안 함 | GA | 미확인 | 지원 형식: .docx/.pptx/.xlsx/.pdf/.page/.loop/OneNote 페이지. **회의 transcript는 지원 형식에 명시 없음** | [Support](https://support.microsoft.com/en-us/Microsoft-365-Copilot/how-microsoft-365-copilot-notebooks-works) |
| **Capture** (대면·타사 회의) | 대면 논의 전사 + 사진·노트 캡처 → 구조화된 Copilot Page 생성. Windows에서 **Zoom/Webex/Google Meet 감지해 실시간 캡처** | **iPhone(OneNote) 우선 GA, Windows는 Office Insiders Beta 한정** | **미확인 (unverified)** | 단계적 롤아웃 중 | [Support](https://support.microsoft.com/en-us/microsoft-365-copilot/capture-conversations-copilot-notebooks) |
| 공유 | Notebook 공유 시 **내부 파일 접근권도 함께 부여**. 현재 **전원 편집 권한만**, 읽기 전용 없음. 그룹 추가 불가(개인 SharePoint Embedded 컨테이너라서) | GA | — | 링크 파일별 공유 권한 필요. Premium sources는 M365 Copilot 사용자만 접근 | [FAQ](https://support.microsoft.com/en-us/Microsoft-365-Copilot/frequently-asked-questions-about-microsoft-365-copilot-notebooks) · [Share](https://support.microsoft.com/en-us/Microsoft-365-Copilot/share-a-microsoft-365-copilot-notebook) |
| 라이선스 | M365 Copilot **또는 Copilot Chat** 라이선스 + SharePoint/OneDrive 서비스 플랜 필요. 소비자(Personal/Family/Premium)도 가능하나 Capture·Mind maps 제한, **공유는 소비자 미지원** | — | — | — | [FAQ](https://support.microsoft.com/en-us/Microsoft-365-Copilot/frequently-asked-questions-about-microsoft-365-copilot-notebooks) |

### 3.5 Copilot Pages

| 기능 | 동작 | GA/preview | 한국어 | 제약 | 출처 |
|---|---|---|---|---|---|
| Copilot Pages | Copilot chat 내 협업 가능한 편집 캔버스. AI 응답을 공유 가능한 페이지로 전환 | GA | 미확인 | `.page` 파일로 **사용자 소유 SharePoint Embedded 컨테이너**에 저장. Loop "My workspace"와 같은 저장소를 써서 수신자 접근 방식에 따라 두 앱 중 하나로 열림 | [FAQ](https://support.microsoft.com/en-us/Microsoft-365-Copilot/frequently-asked-questions-about-microsoft-365-copilot-pages) |
| 라이선스 | 업무 계정은 **SharePoint/OneDrive 저장소만 있으면 M365 Copilot 라이선스 없이도 사용 가능** | GA | — | 개인 계정은 M365 Personal/Family/Premium 필요 | 동일 |

> **주목**: Pages는 유료 Copilot 없이도 쓸 수 있다 — 즉 "AI 회의 결과물을 문서로 굳히기"의 하단부는 이미 무료화됐다.

### 3.6 Planner Agent (구 Project Manager agent)

| 항목 | 내용 | 출처 |
|---|---|---|
| 명칭 변경 | 문서 canonical URL이 `turn-off-planner-agent`로, **Project Manager agent → Planner Agent**로 정리됨 | [Learn](https://learn.microsoft.com/en-us/Planner/turn-off-project-manager-agent) (ms.date 2026-06-04) |
| 동작 | *"The Planner Agent automates plan creation and task execution for teams."* 자연어로 계획 생성·작업 실행 | 동일 |
| Planner Agent chat | premium plan 전용(구 "Copilot in Planner"). 계획 업데이트 요청·요약·인사이트 | 동일 |
| 라이선스 | **M365 Copilot 라이선스 필수** | 동일 |
| 관리 | PowerShell `Set-PlannerConfiguration -AllowPlannerCopilot $false` / 보안그룹 한정 허용 가능. 반영에 최대 1시간 | 동일 |
| **Facilitator 연동 부작용** | *"Turning off Planner Agent will also disable document authoring skill of Facilitator."* | 동일 |
| 감사 | Planner Premium audit log 활동으로 제공 예정 | 동일 |
| 한국어 | 문서상 언급 없음 — **미확인 (unverified)** | — |

### 3.7 Copilot Cowork ⚠️ 최대 위협

2026-03-09 발표, **2026-06 GA**. Work IQ 기반 자율 실행 에이전트.

| 항목 | 내용 | 출처 |
|---|---|---|
| 정체 | *"Cowork can carry out tasks on your behalf… sends emails, schedules meetings, creates documents, posts in Teams, and manages your calendar. **You approve each action before it happens.**"* | [Cowork overview](https://learn.microsoft.com/en-us/microsoft-365/copilot/cowork/) (ms.date 2026-06-24) |
| **승인 게이트** | 민감 액션 전 승인 프롬프트 + **medium/high risk 위험도 표시**. 옵션: 이번만 승인 / 세션 내 유사 액션 스킵(수신자·도메인 단위 지정 가능) / 취소. **Show parameters**로 기술 상세 확인 가능. 이메일·Teams 메시지·회의 예약은 **콘텐츠 프리뷰** 제공 | [FAQ](https://learn.microsoft.com/en-us/microsoft-365/copilot/cowork/cowork-faq) (ms.date 2026-07-23) |
| 제어 | Pause(soft/hard) / Resume / Cancel. 연결 끊겨도 자동 재개 | 동일 |
| 내장 스킬 | Word, Excel, PowerPoint, PDF, Email, Scheduling, Calendar Management, **Meetings**, Daily Briefing, Enterprise Search, Communications, Deep Research, Adaptive Cards | 동일 |
| 커스텀 스킬 | OneDrive `/Documents/Cowork/skills/` 에 **`SKILL.md`** 배치 → 최대 **50개**. YAML frontmatter + 지시문 | 동일 |
| 플러그인 | M365 App Store. 출시 시점에 Microsoft(Dynamics 365, Fabric IQ) + 파트너(**Jira, Salesforce, ServiceNow, SAP ERP, Workday HCM, Zendesk**). **GitHub·Linear는 목록에 없음** | [What's new](https://learn.microsoft.com/en-us/microsoft-365/copilot/cowork/whats-new) |
| 이벤트 구동 작업 | 2026-07 신규. 매칭 이메일 도착·Teams 메시지(@멘션 포함) 시 실행. **기본값은 "액션을 준비해 승인 요청"** | 동일 |
| 모델 | **Anthropic Claude 주 subprocessor** (Opus 4.8, Sonnet 5, Fable 5 preview) + GPT 5.5. 이미지는 Imagen 2 | [FAQ](https://learn.microsoft.com/en-us/microsoft-365/copilot/cowork/cowork-faq) |
| 언어 | GA 문구: *"generally available to all Microsoft 365 Copilot tenants worldwide **in tier-1 languages**"* — **tier-1 언어 목록은 문서에 없음. 한국어 포함 여부 미확인 (unverified)** | [What's new](https://learn.microsoft.com/en-us/microsoft-365/copilot/cowork/whats-new) |
| 지역 제한 | **Anthropic 지원 국가로 제한**. *"Cowork isn't an exception, and use and access is currently limited to Anthropic supported regions."* | [FAQ](https://learn.microsoft.com/en-us/microsoft-365/copilot/cowork/cowork-faq) |
| 과금 | **usage-based billing (Copilot Credits)**. 모델 응답·툴/스킬 호출·이미지 생성·브라우저 작업이 소모. 관리자가 사용자/그룹별 한도 설정 | 동일 · [Copilot Credits](https://learn.microsoft.com/en-us/microsoft-365/copilot/usage-based-billing-overview-copilot-credits) (ms.date 2026-07-28) |
| 알려진 한계 | 로컬 파일 접근·편집 불가 / OneDrive·SharePoint 파일 삭제 불가 / 커스텀 스킬은 Microsoft 검증 안 함 / 첨부 200MB 미만 / 암호화 파일 읽기 불가 | [FAQ](https://learn.microsoft.com/en-us/microsoft-365/copilot/cowork/cowork-faq) |

> ⚠️ **이것이 이번 조사의 핵심 발견이다.** 우리 차별화 D4("승인 기반 실행 / HITL")는 **Cowork에서 이미 GA로, 위험도 표시·파라미터 노출·세션 단위 승인 범위 조절까지 갖춰 제공된다**. 이전 조사(2026-07-25 summary.md)에서 Microsoft를 "Planner 한정 승인"으로 평가한 것은 **Facilitator만 본 결과이며, Cowork를 반영하면 재평가가 필요하다.**

### 3.8 Copilot Memory

| 항목 | 내용 | 출처 |
|---|---|---|
| 상태 | **preview**, 개인 단위 | [Learn](https://learn.microsoft.com/en-us/microsoft-365/copilot/copilot-personalization-memory) |
| 저장 | Exchange 사서함 숨김 폴더 | 동일 |
| 거버넌스 공백 | **Purview 보존정책 미적용, 감사 로그 없음** | 동일 |

### 3.9 Work IQ

| 항목 | 내용 | 출처 |
|---|---|---|
| GA | **2026-06-16** | [Work IQ GA](https://www.microsoft.com/en-us/licensing/news/work-iq-general-availability) |
| 과금 | per-user 라이선스 없이 **Copilot Credits 종량제**, Tool API **0.1 credit/call** | 동일 |
| 역할 | Cowork·Notebooks의 컨텍스트 기반 레이어 | [Cowork blog](https://www.microsoft.com/en-us/microsoft-365/blog/2026/03/09/copilot-cowork-a-new-way-of-getting-work-done/) |

---

## 4. 가격

### 4.1 USD (공식)

| SKU | 가격 | 조건 | 출처 |
|---|---|---|---|
| Microsoft 365 Copilot (엔터프라이즈 애드온) | **$30/user/mo** | 연간 약정 · 별도 자격 M365 라이선스 필요 | [MS](https://www.microsoft.com/en-us/microsoft-365/enterprise/copilot-for-microsoft-365) |
| Microsoft 365 Copilot Business (애드온) | **$18/user/mo** | 프로모션 가격 | [MS](https://www.microsoft.com/en-us/microsoft-365/copilot/business) |
| Business Standard + Copilot | **$23.50/user/mo** | 번들 | 동일 |
| Business Premium + Copilot | **$32/user/mo** | 번들 | 동일 |
| Microsoft 365 Premium (소비자) | **$19.99/mo** | — | [MS](https://www.microsoft.com/en-us/microsoft-365/premium) |
| Copilot Chat | **무료** | 자격 있는 M365 구독자 | [MS](https://www.microsoft.com/en-us/microsoft-365/copilot/business) |
| Cowork · Work IQ API | **Copilot Credits 종량제** | 정액 아님 | [Copilot Credits](https://learn.microsoft.com/en-us/microsoft-365/copilot/usage-based-billing-overview-copilot-credits) |

### 4.2 KRW (microsoft.com/ko-kr, 부가세 별도)

| SKU | 연간 결제 | 월간 결제 | 출처 |
|---|---|---|---|
| **Microsoft 365 Copilot** (엔터프라이즈 애드온) | **₩40,500** /사용자/월 | ₩42,525 | [ko-kr enterprise](https://www.microsoft.com/ko-kr/microsoft-365/enterprise/copilot-for-microsoft-365) |
| Microsoft 365 Copilot Business (애드온) | **₩28,400** (프로모션 **₩24,343**) | ₩34,080 | [ko-kr business](https://www.microsoft.com/ko-kr/microsoft-365/copilot/business) |
| Business Standard + Copilot Business | **₩31,800** | ₩38,160 | 동일 |
| Business Premium + Copilot Business | **₩43,200** | ₩51,840 | 동일 |
| Business Standard (Teams 미포함) + Copilot Business | ₩27,400 | ₩32,880 | 동일 |
| Business Premium (Teams 미포함) + Copilot Business | ₩38,900 | ₩46,680 | 동일 |

**가격 해석 (우리 관점)**

- 한국 중소기업 기준 회의 AI를 쓰려면 **최소 ₩28,400/인/월(부가세 별도, 연간 약정)** 을 Copilot Business로 내야 하고, 그 위에 M365 구독이 별도로 있어야 한다. Facilitator 하나 때문에 이 비용을 지불하는 팀은 드물다.
- **Cowork는 정액 밖(Copilot Credits 종량제)** 이라 실제 총비용이 예측 불가하며, 이는 한국 기업의 연간 예산 승인 문화와 마찰이 크다 → **우리의 "정액·팀 단위" 가격이 실질적 반사이익**.
- 반면 **Copilot Chat 무료 + Copilot Pages 무료(저장소만 있으면)** 조합으로 "AI 회의 결과물 문서화"의 하단부는 이미 가격이 0이 됐다. 우리는 **하단부(전사·요약)로 과금하면 안 된다.**

---

## 5. 한국어·한국 시장 대응

| 항목 | 상태 | 출처 |
|---|---|---|
| Microsoft 365 Copilot 지원 언어 | **51개 언어, 한국어 포함** | [Supported languages](https://support.microsoft.com/office/supported-languages-for-microsoft-copilot-94518d61-644b-4118-9492-617eea4801d8) |
| Facilitator 지원 언어 | **38개 언어, Korean 포함** | [Agents FAQ](https://support.microsoft.com/en-us/teams/platform/frequently-asked-questions-about-agents-in-microsoft-teams) |
| **Audio Recap** | **한국어 미지원** (8개 언어: 중·영·불·독·이·일·포·스) | [Audio Recap FAQ](https://support.microsoft.com/en-us/teams/meetings-events/frequently-asked-questions-about-meeting-audio-recap) |
| **다국어(한·영 혼용) 회의** | ❌ **단일 언어만**. 시작 시 언어 선택 필수, 불일치 시 노트 미생성, 혼용 시 선택 언어 구간만 기록 | [Learn](https://learn.microsoft.com/en-us/microsoftteams/facilitator-teams) |
| Cowork 한국어 | "tier-1 languages" 표현만 있고 목록 없음 — **미확인 (unverified)** | [Cowork what's new](https://learn.microsoft.com/en-us/microsoft-365/copilot/cowork/whats-new) |
| Copilot Notebooks Capture 한국어 | 문서에 언어 명시 없음 — **미확인 (unverified)** | [Capture](https://support.microsoft.com/en-us/microsoft-365-copilot/capture-conversations-copilot-notebooks) |
| 한국 원화 가격 | ✅ 제공 (§4.2) | [ko-kr](https://www.microsoft.com/ko-kr/microsoft-365/copilot/business) |
| 한국 시장 Teams 점유율 | **미확인 (unverified)** — 공식·신뢰 가능한 수치 확보 실패 | — |
| 한국 기업 Copilot 도입 사례 | **미확인 (unverified)** — 이번 조사에서 1차 레퍼런스 확보 실패 | — |
| 한국 조직 AI 준비도 | 위기의식 78%(글로벌 최상위) vs 경영진 정렬 16%(글로벌 26% 대비 낮음), 실험-보상 연결 7%(글로벌 13%) | [Work Trend Index 2026 KR](https://news.microsoft.com/source/asia/2026/06/15/2026-work-trend-index/?lang=ko) |

**핵심 판단 — 한국어 3중 공백**

1. **혼용 회의 붕괴**: 한국 IT·스타트업 회의는 "이 sprint에서 deploy 전에 QA 돌리시죠" 같은 한영 혼용이 기본이다. Facilitator는 "회의 언어 1개 선택"을 강제하고 불일치 시 **노트를 아예 만들지 않는다**. 이건 기능 부족이 아니라 **한국 회의 현실과의 구조적 불일치**다.
2. **Audio Recap 한국어 부재**: 일본어는 되고 한국어는 안 된다 — 우선순위 신호.
3. **대면 회의 화자 식별 1명**: 대면·하이브리드 비중이 높은 한국 조직에서 "누가 결정했는지" 기록이 불가능.

→ HeyMoa가 **"한영 혼용 회의에서도 끊기지 않는 노트 + 화자 식별"** 을 증명하면, 이는 Microsoft가 단기에 따라오기 어려운(정책·아키텍처 수준의) 차이다.

---

## 6. 최근 12개월 변화 타임라인 (2025-08 ~ 2026-08)

| 날짜 | 사건 | 구분 | 출처 |
|---|---|---|---|
| 2026-03-09 | **Copilot Cowork 발표** (Limited Research Preview), Work IQ 기반, 승인 게이트 명시 | 1차 | [MS 365 Blog](https://www.microsoft.com/en-us/microsoft-365/blog/2026/03/09/copilot-cowork-a-new-way-of-getting-work-done/) |
| 2026-03-24 | Microsoft Q&A: Facilitator 노트 미작동 문의 — 채널회의·E2EE 미지원이 원인으로 안내됨 | 1차 | [MS Q&A](https://learn.microsoft.com/en-us/answers/questions/5835585/facilitator-not-taking-notes) |
| 2026-03 말 | Cowork, Frontier 프로그램으로 확대 | 1차 | [MS 365 Blog](https://www.microsoft.com/en-us/microsoft-365/blog/2026/03/09/copilot-cowork-a-new-way-of-getting-work-done/) |
| 2026-04 | Cowork: 커스텀 스킬 50개, OneDrive Markdown 지원, 플러그인, 프롬프트 250K자 확대 | 1차 | [Cowork what's new](https://learn.microsoft.com/en-us/microsoft-365/copilot/cowork/whats-new) |
| 2026-05-01 | Purview × Facilitator 문서 갱신 — DLP·sensitivity label·Insider Risk **미지원** 확정 | 1차 | [Purview](https://learn.microsoft.com/en-us/purview/ai-teams-facilitator) |
| 2026-05 | Cowork: Claude Opus 4.7, 모바일(iPhone/Android) 지원 | 1차 | [Cowork what's new](https://learn.microsoft.com/en-us/microsoft-365/copilot/cowork/whats-new) |
| 2026-06-04 | Planner Agent 관리 문서 갱신 — Project Manager agent → **Planner Agent** 명칭 정리, Facilitator 문서작성 연동 종속 명시 | 1차 | [Learn](https://learn.microsoft.com/en-us/Planner/turn-off-project-manager-agent) |
| 2026-06-15 | Work Trend Index 2026 발표 (한국 데이터 포함) | 1차 | [MS Asia](https://news.microsoft.com/source/asia/2026/06/15/2026-work-trend-index/?lang=ko) |
| 2026-06-16 | **Work IQ API GA** — Copilot Credits 종량제, Tool API 0.1 credit/call | 1차 | [Work IQ GA](https://www.microsoft.com/en-us/licensing/news/work-iq-general-availability) |
| 2026-06 | **Copilot Cowork GA** (전 M365 Copilot 테넌트, tier-1 언어). Claude Opus 4.8 / Sonnet 5 / Fable 5(preview), 이미지 생성, 로컬 브라우저 사용, 사용량 기반 과금, 파트너 플러그인(Jira·ServiceNow·SAP·Workday 등) | 1차 | [Cowork what's new](https://learn.microsoft.com/en-us/microsoft-365/copilot/cowork/whats-new) |
| 2026-07-13 | Teams 회의 중 Copilot·Facilitator·Recap 토글 롤아웃 | **2차** | [ghacks](https://www.ghacks.net/2026/07/13/microsoft-teams-adds-in-meeting-toggle-for-copilot-facilitator-and-recap/) (본문 fetch 403, 검색 스니펫 기준) |
| 2026-07-16 | **Facilitator 관리자 문서 갱신** — task tracking + Word 문서작성은 public preview, 노트·Q&A·타이머·Teams Rooms·모바일은 GA | 1차 | [Learn](https://learn.microsoft.com/en-us/microsoftteams/facilitator-teams) |
| 2026-07-17 | Teams가 회의를 기본값으로 AI 아카이브 (토글로 비활성 가능) 보도 | **2차** | windowslatest.com (URL 404, 검색 스니펫 기준) |
| 2026-07-23 | Cowork FAQ / what's new 문서 갱신 — 이벤트 구동 작업 추가 | 1차 | [Cowork FAQ](https://learn.microsoft.com/en-us/microsoft-365/copilot/cowork/cowork-faq) |
| 2026-07-28 | Copilot Credits 사용량 기반 과금 문서 갱신 | 1차 | [Copilot Credits](https://learn.microsoft.com/en-us/microsoft-365/copilot/usage-based-billing-overview-copilot-credits) |
| **2026-07-31** | **Facilitator의 Loop 파일 생성 지원 종료** (백엔드 마이그레이션) | 1차 | [Learn](https://learn.microsoft.com/en-us/microsoftteams/facilitator-teams) |
| 2026-08 (예정) | 로드맵 **560318/560700** 대면회의 노트, **558341** 미해결 질문 자동 감지, **558933** AI 회의 아카이브 지식보존 | **2차** | [SharePointStuff 로드맵 요약](https://sharepointstuff.com/2026/07/05/microsoft-roadmap-roundup-06-july-2026/) |
| 2026-07-31 (FY26 Q4 IR 기준) | **M365 Copilot 유료 좌석 3,000만 돌파** 공시 | 1차 | [MS IR](https://www.microsoft.com/en-us/investor/earnings/fy-2026-q4/press-release-webcast) |
| 2026-11-17~20 (예정) | **Microsoft Ignite 2026** (San Francisco, Moscone Center) — 아직 미개최, 회의 AI 발표 내용 **미확인** | **2차** | ignite.microsoft.com (검색 스니펫 기준) |

### 6.1 타임라인 시각화

```mermaid
timeline
    title Microsoft 회의 AI 12개월 (2026)
    section Q1 2026
        2026-03-09 : Copilot Cowork 발표 (Research Preview)
                   : 승인 게이트 개념 최초 공개
        2026-03-24 : Facilitator 미작동 CS 사례 (채널회의/E2EE 제약)
    section Q2 2026
        2026-04 : Cowork 커스텀 스킬 50개 / 플러그인
        2026-05-01 : Purview - Facilitator DLP/라벨/IRM 미지원 확정
        2026-05 : Cowork 모바일 지원
        2026-06-15 : Work Trend Index 2026 (한국 정렬 16%)
        2026-06-16 : Work IQ API GA (Copilot Credits 종량제)
        2026-06 : Cowork GA - 승인 게이트가 GA로
    section Q3 2026
        2026-07-13 : Teams 회의 중 AI 토글 롤아웃
        2026-07-16 : Facilitator 문서 갱신 (task/Word = preview)
        2026-07-23 : Cowork 이벤트 구동 작업
        2026-07-31 : Facilitator Loop 파일 지원 종료
                   : FY26 Q4 - Copilot 유료 좌석 30M 돌파
        2026-08 : 로드맵 - 대면회의 노트/미해결질문 감지/AI 아카이브
    section Q4 2026 (예정)
        2026-11-17 : Microsoft Ignite 2026 (미개최)
```

---

## 7. 강점 / 약점

### 7.1 강점 (근거 있는 것만)

| # | 강점 | 근거 |
|---|---|---|
| S1 | **배포 비용 0** — Teams가 이미 깔린 조직에서 Facilitator는 기본 허용(`allowed by default`)이며 별도 설치·봇 초대 불필요 | [Learn](https://learn.microsoft.com/en-us/microsoftteams/facilitator-teams) |
| S2 | **유료 좌석 3,000만** — 이미 과금에 성공한 대규모 베이스 위에 기능이 얹힌다 | [MS IR FY26 Q4](https://www.microsoft.com/en-us/investor/earnings/fy-2026-q4/press-release-webcast) |
| S3 | **승인 기반 실행이 GA** — Cowork가 위험도 표시·파라미터 노출·프리뷰·세션 단위 승인 범위까지 갖춘 HITL을 제공 | [Cowork overview](https://learn.microsoft.com/en-us/microsoft-365/copilot/cowork/) · [FAQ](https://learn.microsoft.com/en-us/microsoft-365/copilot/cowork/cowork-faq) |
| S4 | **엔터프라이즈 거버넌스 깊이** — Facilitator에 감사·eDiscovery·보존·Communication compliance·DSPM 지원 | [Purview](https://learn.microsoft.com/en-us/purview/ai-teams-facilitator) |
| S5 | **회의 밖으로의 배관** — Planner(작업)·Word(문서)·Notebooks(지식 300파일 grounding)·Pages(공유)로 연결 | §2.1 다이어그램 출처들 |
| S6 | **Teams 밖 캡처로 확장 시작** — Notebooks Capture가 대면 + Zoom/Webex/Google Meet를 캡처 | [Capture](https://support.microsoft.com/en-us/microsoft-365-copilot/capture-conversations-copilot-notebooks) |
| S7 | **확장성** — Cowork 커스텀 스킬(`SKILL.md`, 50개)·M365 App Store 플러그인·MCP apps 지원 | [Cowork what's new](https://learn.microsoft.com/en-us/microsoft-365/copilot/cowork/whats-new) |
| S8 | **한국 원화 정가 제공** — 조달·구매 프로세스 마찰 낮음 | [ko-kr](https://www.microsoft.com/ko-kr/microsoft-365/copilot/business) |

### 7.2 약점 (근거 있는 것만)

| # | 약점 | 근거 | 우리에게 의미 |
|---|---|---|---|
| W1 | **다국어 회의 붕괴** — 언어 1개 선택 강제, 불일치 시 노트 미생성, 혼용 시 부분 기록 | [Learn](https://learn.microsoft.com/en-us/microsoftteams/facilitator-teams) | 한국 회의 현실과 구조적 불일치 → **최대 공백** |
| W2 | **Audio Recap 한국어 미지원** (일본어는 지원) | [Audio Recap FAQ](https://support.microsoft.com/en-us/teams/meetings-events/frequently-asked-questions-about-meeting-audio-recap) | 한국어 우선순위 낮음의 증거 |
| W3 | **회의 범위 협소** — 예약된 Teams 회의만. 1:1/그룹채팅/채널회의/instant meeting/외부회의/E2EE 미지원 | [Agents FAQ](https://support.microsoft.com/en-us/teams/platform/frequently-asked-questions-about-agents-in-microsoft-teams) · [MS Q&A](https://learn.microsoft.com/en-us/answers/questions/5835585/facilitator-not-taking-notes) | 실무 회의의 상당수가 커버 안 됨 |
| W4 | **대면 회의 화자 식별 1명** — QR 스캔한 사람만 식별, 나머지 Speaker 1,2… + Windows Public Preview only + Rooms Pro 필요 | [Rooms Learn](https://learn.microsoft.com/en-us/microsoftteams/rooms/facilitator-teams-rooms) | 대면 회의에서 "누가 결정했나" 기록 불가 |
| W5 | **작업 연동은 Planner 단일** — GitHub/Linear/Jira로 못 나감. Cowork 플러그인에도 Jira는 있으나 **GitHub·Linear 없음** | [Support](https://support.microsoft.com/en-us/teams/copilot/facilitator-in-microsoft-teams-meetings) · [Cowork what's new](https://learn.microsoft.com/en-us/microsoft-365/copilot/cowork/whats-new) | 개발 조직 워크플로에 못 붙음 |
| W6 | **Purview 보호 구멍** — Facilitator에 **DLP·sensitivity label·Insider Risk 미지원**, 노트가 회의의 민감도 라벨 미상속, watermark/복사방지 미적용, eDiscovery cloud attachment 자동수집 안 됨 | [Purview](https://learn.microsoft.com/en-us/purview/ai-teams-facilitator) · [Learn](https://learn.microsoft.com/en-us/microsoftteams/facilitator-teams) | 규제 산업 도입 장벽 |
| W7 | **Copilot Memory 거버넌스 부재** — preview, 개인 단위, **Purview 보존 미적용·감사 로그 없음** | [Learn](https://learn.microsoft.com/en-us/microsoft-365/copilot/copilot-personalization-memory) | "조직 기억"이 아직 아님 |
| W8 | **핵심 실행 기능이 preview** — task tracking·Word 문서작성이 여전히 public preview (2026-07-16 기준) | [Learn](https://learn.microsoft.com/en-us/microsoftteams/facilitator-teams) | 프로덕션 신뢰 확보 전 |
| W9 | **기능 간 의존이 취약** — Loop experiences 꺼지면 Facilitator 불가, Planner Agent 끄면 Word 문서작성 불가, Loop 파일 생성은 2026-07-31 폐기 | [Learn](https://learn.microsoft.com/en-us/microsoftteams/facilitator-teams) · [Planner](https://learn.microsoft.com/en-us/Planner/turn-off-project-manager-agent) | 관리자 정책에 따라 반쪽 제품이 됨 |
| W10 | **비용 예측 불가** — Cowork·Work IQ가 Copilot Credits 종량제 | [Copilot Credits](https://learn.microsoft.com/en-us/microsoft-365/copilot/usage-based-billing-overview-copilot-credits) | 한국 연간예산 승인 문화와 마찰 |
| W11 | **지역 제한** — Cowork는 Anthropic 지원 국가로 한정 | [Cowork FAQ](https://learn.microsoft.com/en-us/microsoft-365/copilot/cowork/cowork-faq) | 글로벌 균일 제공 아님 |
| W12 | **Notebooks 공유가 거칠다** — 전원 편집 권한만(읽기전용 없음), 그룹 추가 불가, 공유 시 내부 파일 접근권까지 동반 부여 | [FAQ](https://support.microsoft.com/en-us/Microsoft-365-Copilot/frequently-asked-questions-about-microsoft-365-copilot-notebooks) · [Share](https://support.microsoft.com/en-us/Microsoft-365-Copilot/share-a-microsoft-365-copilot-notebook) | 팀 지식 공유 UX 미성숙 |
| W13 | **결정(Decision)을 1급 객체로 다루지 않음** — 어느 공식 문서에도 결정 이력·번복·근거 추적 개념 없음 | 조사 범위 내 공식 문서 전수 (§10) | **우리 D1/D2 공백 유지 확인** |
| W14 | 실사용 신뢰성 불만 존재 — "Copilot 라이선스 있고 Facilitator 켰는데 노트를 안 만든다" CS 사례 | [MS Q&A 2026-03-24](https://learn.microsoft.com/en-us/answers/questions/5835585/facilitator-not-taking-notes) | 표본 1건이라 일반화 불가 (§9) |

---

## 8. 위협(Threat)과 공백(Gap)

### 8.1 위협 점수 (5단계: 1=무시 가능 … 5=존재 위협)

| 위협 벡터 | 점수 | 근거 | 발현 시점 |
|---|:---:|---|---|
| **T1. 승인 기반 실행(D4)의 상품화** — Cowork가 위험도 표시·프리뷰·범위 조절까지 갖춘 HITL을 **GA로** 제공 | **5** | [Cowork overview](https://learn.microsoft.com/en-us/microsoft-365/copilot/cowork/) · [FAQ](https://learn.microsoft.com/en-us/microsoft-365/copilot/cowork/cowork-faq) | **이미 발현 (2026-06)** |
| **T2. 번들 무료화 압력** — Copilot Chat 무료 + Copilot Pages가 Copilot 라이선스 없이 사용 가능 | **4** | [Pages FAQ](https://support.microsoft.com/en-us/Microsoft-365-Copilot/frequently-asked-questions-about-microsoft-365-copilot-pages) · [MS business](https://www.microsoft.com/en-us/microsoft-365/copilot/business) | 이미 발현 |
| **T3. Teams 밖 캡처 침범** — Notebooks Capture가 대면 + Zoom/Webex/Meet 캡처 (우리의 "봇 없는 캡처" 진입로) | **4** | [Capture](https://support.microsoft.com/en-us/microsoft-365-copilot/capture-conversations-copilot-notebooks) | 6~12개월 (현재 Insiders Beta) |
| **T4. 유통력** — 유료 좌석 3,000만 + Teams 기본 탑재, 도입 마찰 0 | **4** | [MS IR](https://www.microsoft.com/en-us/investor/earnings/fy-2026-q4/press-release-webcast) | 상시 |
| **T5. 대면 회의 노트 로드맵** — 560318/560700이 2026-08 예정 | **3** | [SharePointStuff](https://sharepointstuff.com/2026/07/05/microsoft-roadmap-roundup-06-july-2026/) (2차) | 2026-08~ (단, 화자 식별 1명 한계) |
| **T6. AI 회의 아카이브 지식 보존** — 558933, "회의→조직 기억"으로의 직접 이동 | **3** | [SharePointStuff](https://sharepointstuff.com/2026/07/05/microsoft-roadmap-roundup-06-july-2026/) (2차) | 2026-08~ |
| **T7. 미해결 질문 자동 감지** — 558341, 우리 "회의 중 선택적 개입"과 인접 | **3** | [SharePointStuff](https://sharepointstuff.com/2026/07/05/microsoft-roadmap-roundup-06-july-2026/) (2차) | 2026-08~ |
| **T8. 한국어 품질 추격** | **2** | Audio Recap 한국어 미지원, 다국어 회의 미지원 — 우선순위 낮음의 증거 | 12개월+ |
| **T9. 개발 툴체인(GitHub/Linear) 진입** | **2** | Cowork 플러그인에 Jira는 있으나 GitHub·Linear 없음. 단 GitHub은 Microsoft 소유라 언제든 가능 | 미확인 |

**종합 위협 점수: 4 / 5 (High)** — 이전 조사(2026-07-25)의 "차점 위협" 평가에서 **상향**해야 한다. 이유는 Facilitator가 좋아져서가 아니라 **Cowork가 GA로 우리 D4를 먹었기 때문**이다.

### 8.2 공백 (Gap) — 우리가 파고들 곳

```mermaid
graph LR
    subgraph MS["Microsoft가 덮은 영역"]
        A1["예약 Teams 회의<br/>단일 언어 노트"]
        A2["Planner 작업 동기화<br/>(승인 게이트)"]
        A3["Cowork 승인 기반<br/>범용 실행 (GA)"]
        A4["300파일 grounding<br/>Notebooks"]
        A5["엔터프라이즈 감사<br/>eDiscovery"]
    end

    subgraph GAP["공백 — HeyMoa 기회"]
        G1["<b>G1</b> 한·영 혼용 회의<br/>끊기지 않는 노트"]
        G2["<b>G2</b> 대면 회의<br/>다중 화자 식별"]
        G3["<b>G3</b> GitHub / Linear<br/>승인 기반 실행"]
        G4["<b>G4</b> 결정 1급 객체<br/>버전·번복·근거"]
        G5["<b>G5</b> 변경 영향 분석"]
        G6["<b>G6</b> Teams 밖 회의<br/>1:1·채널·즉석"]
        G7["<b>G7</b> 정액 예측 가능 가격<br/>(vs Copilot Credits)"]
        G8["<b>G8</b> DLP 적용되는<br/>회의 노트"]
    end

    A1 -.->|"언어 1개 강제"| G1
    A1 -.->|"예약 회의만"| G6
    A2 -.->|"Planner 단일"| G3
    A3 -.->|"종량제·지역제한"| G7
    A4 -.->|"결정 개념 없음"| G4
    A4 -.->|"영향 분석 없음"| G5
    A5 -.->|"DLP 미지원"| G8

    style G1 fill:#107c10,color:#fff
    style G4 fill:#107c10,color:#fff
    style G3 fill:#107c10,color:#fff
    style G2 fill:#498205,color:#fff
    style G5 fill:#107c10,color:#fff
```

| 공백 | 지속 가능성 | 근거 |
|---|---|---|
| **G1 한·영 혼용 회의** | **높음** — 정책·아키텍처 수준의 제약이라 패치로 안 풀림. 게다가 Audio Recap조차 한국어 미지원 | [Learn](https://learn.microsoft.com/en-us/microsoftteams/facilitator-teams) · [Audio Recap FAQ](https://support.microsoft.com/en-us/teams/meetings-events/frequently-asked-questions-about-meeting-audio-recap) |
| **G2 대면 다중 화자 식별** | 중간 — 로드맵(2026-08)에 대면 회의 노트가 있으나 현재 화자 식별 1명 한계 | [Rooms Learn](https://learn.microsoft.com/en-us/microsoftteams/rooms/facilitator-teams-rooms) · [SharePointStuff](https://sharepointstuff.com/2026/07/05/microsoft-roadmap-roundup-06-july-2026/) |
| **G3 GitHub/Linear 승인 실행** | 중간 — Cowork 플러그인에 없지만 GitHub은 Microsoft 소유. **시간 창이 좁을 수 있음** | [Cowork what's new](https://learn.microsoft.com/en-us/microsoft-365/copilot/cowork/whats-new) |
| **G4 결정 1급 객체** | **높음** — 조사한 모든 공식 문서에 결정 이력·번복·근거 개념 없음 | §10 전체 |
| **G5 변경 영향 분석** | **높음** — 흔적 없음 | §10 전체 |
| **G6 Teams 밖 회의** | 낮아지는 중 — Notebooks Capture가 Zoom/Webex/Meet로 확장 중 | [Capture](https://support.microsoft.com/en-us/microsoft-365-copilot/capture-conversations-copilot-notebooks) |
| **G7 예측 가능한 가격** | 중간 — Cowork는 종량제 확정 | [Copilot Credits](https://learn.microsoft.com/en-us/microsoft-365/copilot/usage-based-billing-overview-copilot-credits) |
| **G8 DLP 적용 회의 노트** | 중간 — Microsoft가 채울 의지는 있어 보이나 아직 ✕ | [Purview](https://learn.microsoft.com/en-us/purview/ai-teams-facilitator) |

### 8.3 전략 시사점 (3가지)

1. **D4(승인 기반 실행)를 "차별화"로 포지셔닝하는 것을 즉시 중단해야 한다.** Cowork가 GA로 같은 것을 제공한다. 우리의 D4는 이제 **"어디에 승인해서 내보내는가"(GitHub/Linear/Jira, 개발 워크플로)** 로 좁혀야 살아남는다 — Microsoft의 승인 게이트는 Planner·Outlook·Teams 안쪽을 향해 있고, **GitHub·Linear는 Cowork 플러그인 목록에 없다**.

2. **한·영 혼용 회의를 1순위 웨지로 승격할 근거가 생겼다.** 이전 조사에서 "한국어 강자는 기록·요약에 머묾"이라 봤는데, 이번에 확인된 건 **Microsoft가 혼용 회의에서 노트를 아예 안 만든다**는 것이다. 이건 품질 열위가 아니라 **기능 부재**다. 데모에서 즉시 증명 가능하고, 한국 IT 조직 대부분이 겪는다.

3. **"기록·요약·문서화"로 과금하는 경로는 닫히고 있다.** Copilot Chat 무료 + Copilot Pages 라이선스 불필요 + Notebooks가 Copilot Chat 라이선스로도 동작. 우리 과금 근거는 **결정 구조화(D1/D2)와 실행 연결(G3)** 에 있어야 하며, 전사 품질은 패리티 항목이다.

---

## 9. 미확인 항목 목록 (unverified)

WebSearch 예산 소진으로 검색 기반 교차검증을 못 한 항목 포함.

| # | 항목 | 왜 미확인인가 | 확인 방법 제안 |
|---|---|---|---|
| U1 | **Teams MAU 최신 공식 수치** | FY26 Q4 IR 보도자료에 Teams 사용자 수 없음. 3차 매체는 320M~360M로 제각각 | FY26 Q4 earnings call transcript(웹캐스트 스크립트) 직접 확인 |
| U2 | **Copilot 좌석 도입률(침투율)** | Microsoft가 M365 상용 좌석 총수를 최근 미공시 → 30M의 분모를 모름 | 10-K(FY2026) 원문 확인 |
| U3 | **Copilot 매출 규모** | IR에서 분리 공시 안 함 | earnings call Q&A 확인 |
| U4 | **한국 Teams 점유율 / 한국 기업 Copilot 도입 사례** | 신뢰 가능한 1차 자료 확보 실패. Naver 블로그는 fetch 차단, 시장조사 리포트는 유료 | 한국MS 뉴스룸(news.microsoft.com/ko-kr), IDC Korea, 국내 언론 확인 |
| U5 | **Cowork "tier-1 languages" 정의 및 한국어 포함 여부** | GA 문구에 "tier-1 languages"만 있고 목록 없음 | 라이선스 문서 또는 한국 테넌트 실제 테스트 |
| U6 | **Copilot Notebooks Capture의 지원 언어 / 한국어 품질** | 공식 문서에 언어 명시 없음 | Office Insiders Beta 실제 테스트 |
| U7 | **Copilot Notebooks / Pages / Planner Agent의 한국어 지원 명시** | 공식 문서에 개별 언어 명시 없음 (M365 Copilot 51개 언어에 포함될 것으로 보이나 확인 안 됨) | 각 제품 문서 갱신 모니터링 |
| U8 | **Facilitator 실사용자 평가 규모** | Microsoft Q&A 1건(2026-03-24)만 확보. Reddit은 fetch 차단(www.reddit.com 접근 불가) | Reddit r/MicrosoftTeams, r/Office365 수동 확인 또는 브라우저 도구 |
| U9 | **2026-07-13 in-meeting AI 토글의 공식 문서** | ghacks(2차)만 확보, 본문 fetch 403. Microsoft 공식 메시지센터 미확인 | Microsoft 365 Message Center / roadmap ID 확인 |
| U10 | **2026-07-17 AI 회의 아카이브 기본값 ON 보도** | windowslatest URL 404. 검색 스니펫만 | 공식 로드맵 558933 상세 확인 |
| U11 | **Microsoft Ignite 2026 회의 AI 발표** | 행사가 2026-11-17~20로 **아직 미개최** | 2026-11 재조사 필수 |
| U12 | **Facilitator의 Planner 동기화 대상 확장 계획** | 로드맵에 흔적 없음 | Microsoft 365 Roadmap 정기 모니터링 |
| U13 | **Copilot Credits의 원화 단가** | ko-kr 페이지에 credit 단가 미표기 | 라이선싱 가이드(aka.ms/CopilotCredits/LicensingGuide) 확인 |
| U14 | **Cowork의 한국 리전 데이터 처리 / EU Data Boundary 대응** | 문서 미확인 | Anthropic subprocessor 문서 + MS Trust Center 확인 |
| U15 | **Facilitator 사용자 문서의 언어 선택 UX 실제 동작** | 문서 서술만 있고 실물 미확인 | Teams 테넌트 실측 |

---

## 10. 출처

### 10.1 1차 출처 (Microsoft 공식)

**IR / 기업**
1. [Microsoft FY26 Q4 Earnings Press Release](https://www.microsoft.com/en-us/investor/earnings/fy-2026-q4/press-release-webcast) — 매출, Copilot 30M 좌석
2. [2026 Work Trend Index (Microsoft Asia, 한국어)](https://news.microsoft.com/source/asia/2026/06/15/2026-work-trend-index/?lang=ko) — 한국 AI 준비도 데이터

**Facilitator**
3. [Set up Facilitator in Microsoft Teams (Learn, ms.date 2026-07-16)](https://learn.microsoft.com/en-us/microsoftteams/facilitator-teams) — GA/preview 구분, 제약, 데이터 저장, Loop 종료
4. [Facilitator in Microsoft Teams meetings (Support)](https://support.microsoft.com/en-us/teams/copilot/facilitator-in-microsoft-teams-meetings) — "Accept to sync" 원문
5. [FAQ about agents in Microsoft Teams (Support)](https://support.microsoft.com/en-us/teams/platform/frequently-asked-questions-about-agents-in-microsoft-teams) — 38개 언어, 회의 유형 제약
6. [Facilitator in Teams Rooms (Learn)](https://learn.microsoft.com/en-us/microsoftteams/rooms/facilitator-teams-rooms) — QR 대면 회의, 화자 식별 1명
7. [FAQ about meeting Audio Recap (Support)](https://support.microsoft.com/en-us/teams/meetings-events/frequently-asked-questions-about-meeting-audio-recap) — 8개 언어, 한국어 미지원
8. [Purview for Microsoft Facilitator (Learn, ms.date 2026-05-01)](https://learn.microsoft.com/en-us/purview/ai-teams-facilitator) — DLP/라벨/IRM 미지원 매트릭스
9. [Microsoft Q&A: Facilitator not taking notes (2026-03-24)](https://learn.microsoft.com/en-us/answers/questions/5835585/facilitator-not-taking-notes) — 실사용 CS 사례

**Copilot Cowork**
10. [Copilot Cowork overview (Learn, ms.date 2026-06-24)](https://learn.microsoft.com/en-us/microsoft-365/copilot/cowork/) — 승인 게이트, 스킬 목록
11. [Copilot Cowork common questions (Learn, ms.date 2026-07-23)](https://learn.microsoft.com/en-us/microsoft-365/copilot/cowork/cowork-faq) — 승인 UX 상세, 모델, 지역 제한, 한계
12. [What's new in Copilot Cowork (Learn, ms.date 2026-07-23)](https://learn.microsoft.com/en-us/microsoft-365/copilot/cowork/whats-new) — 월별 변경 이력, GA 시점, 플러그인 목록
13. [Copilot Cowork: A new way of getting work done (M365 Blog, 2026-03-09)](https://www.microsoft.com/en-us/microsoft-365/blog/2026/03/09/copilot-cowork-a-new-way-of-getting-work-done/) — 발표 원문

**Copilot Notebooks / Pages / Memory**
14. [How Copilot Notebooks works (Support)](https://support.microsoft.com/en-us/Microsoft-365-Copilot/how-microsoft-365-copilot-notebooks-works) — 300파일 grounding, 지원 형식
15. [FAQ about Copilot Notebooks (Support)](https://support.microsoft.com/en-us/Microsoft-365-Copilot/frequently-asked-questions-about-microsoft-365-copilot-notebooks) — 라이선스, 공유 제약
16. [Share a Copilot Notebook (Support)](https://support.microsoft.com/en-us/Microsoft-365-Copilot/share-a-microsoft-365-copilot-notebook) — 공유 권한 모델
17. [Capture conversations in Copilot Notebooks (Support)](https://support.microsoft.com/en-us/microsoft-365-copilot/capture-conversations-copilot-notebooks) — **대면 + Zoom/Webex/Meet 캡처**
18. [FAQ about Copilot Pages (Support)](https://support.microsoft.com/en-us/Microsoft-365-Copilot/frequently-asked-questions-about-microsoft-365-copilot-pages) — 라이선스 불필요, SharePoint Embedded 저장
19. [Copilot personalization and memory (Learn)](https://learn.microsoft.com/en-us/microsoft-365/copilot/copilot-personalization-memory) — preview, 거버넌스 공백

**Planner / Work IQ / 과금**
20. [Turn off or restrict Planner Agent (Learn, ms.date 2026-06-04)](https://learn.microsoft.com/en-us/Planner/turn-off-project-manager-agent) — Planner Agent 상세, Facilitator 연동 종속
21. [Work IQ General Availability (Licensing News, 2026-06-16)](https://www.microsoft.com/en-us/licensing/news/work-iq-general-availability) — GA, Copilot Credits 종량제
22. [Usage-Based Billing and Copilot Credits (Learn, ms.date 2026-07-28)](https://learn.microsoft.com/en-us/microsoft-365/copilot/usage-based-billing-overview-copilot-credits) — 과금 모델

**가격 / 언어**
23. [Microsoft 365 Copilot for enterprise (US)](https://www.microsoft.com/en-us/microsoft-365/enterprise/copilot-for-microsoft-365) — $30
24. [Microsoft 365 Copilot for business (US)](https://www.microsoft.com/en-us/microsoft-365/copilot/business) — $18/$23.50/$32, Copilot Chat 무료
25. [Microsoft 365 Premium (US)](https://www.microsoft.com/en-us/microsoft-365/premium) — $19.99
26. [Microsoft 365 Copilot 엔터프라이즈 (한국)](https://www.microsoft.com/ko-kr/microsoft-365/enterprise/copilot-for-microsoft-365) — **₩40,500**
27. [Microsoft 365 Copilot 비즈니스 (한국)](https://www.microsoft.com/ko-kr/microsoft-365/copilot/business) — **₩28,400 / ₩31,800 / ₩43,200**
28. [Supported languages for Microsoft Copilot (Support)](https://support.microsoft.com/office/supported-languages-for-microsoft-copilot-94518d61-644b-4118-9492-617eea4801d8) — 51개 언어, 한국어 포함

### 10.2 2차 출처 (비공식 — 인용 시 반드시 표기)

29. [SharePointStuff — Microsoft Roadmap Roundup (2026-07-05)](https://sharepointstuff.com/2026/07/05/microsoft-roadmap-roundup-06-july-2026/) — 로드맵 ID 560318 / 560700 / 558341 / 558933. **로드맵 원문 미검증**
30. ghacks.net — Teams in-meeting AI 토글 (2026-07-13). **본문 fetch 403, 검색 스니펫만**
31. windowslatest.com — Teams AI 회의 아카이브 기본값 (2026-07-17). **URL 404, 검색 스니펫만**
32. ignite.microsoft.com — Ignite 2026 일정(2026-11-17~20, San Francisco). **검색 스니펫 기준**
33. Teams MAU 3차 추정치(countly.net 350M, techrt 360M, desk365 320M 등). **원문 미검증 — 인용 비권장**

### 10.3 접근 실패 (참고)

- `www.reddit.com` — Claude Code에서 fetch 차단. Facilitator 커뮤니티 반응 수집 실패
- `m.blog.naver.com` — fetch 차단. 한국 협업툴 점유율 수집 실패
- `learn.microsoft.com/en-us/microsoftteams/meeting-recap`, `.../intelligent-recap` — 404 (URL 변경 추정)

---

## 부록 A. 이전 조사 대비 갱신 사항

[summary.md (2026-07-25)](../summary.md) 대비 이번 조사에서 바뀐 판단:

| 항목 | 2026-07-25 판단 | 2026-08-01 갱신 | 근거 |
|---|---|---|---|
| Microsoft 위협 등급 | "차점 위협 (Facilitator, Planner 한정 승인)" | **주요 위협 4/5로 상향** | Cowork GA (2026-06) 미반영이었음 |
| D4 승인 게이트 | "✅ 부분 공백 — GitHub/Linear 대상 승인 워크플로는 공백" | **판정 유지하되 근거 변경** — 범용 승인 게이트는 이미 Microsoft가 GA로 보유. 공백은 **연동 대상(GitHub/Linear)** 에만 남음 | [Cowork FAQ](https://learn.microsoft.com/en-us/microsoft-365/copilot/cowork/cowork-faq) |
| 봇 없는 캡처 | "Teams는 Teams 안에서만" | **Notebooks Capture가 Zoom/Webex/Meet + 대면으로 확장 중** (Insiders Beta) | [Capture](https://support.microsoft.com/en-us/microsoft-365-copilot/capture-conversations-copilot-notebooks) |
| 한국어 대응 | "Teams(한국어+승인)가 상승 중" | **한국어는 오히려 약점** — Audio Recap 미지원 + **다국어 회의 노트 미생성** | [Learn](https://learn.microsoft.com/en-us/microsoftteams/facilitator-teams) · [Audio Recap FAQ](https://support.microsoft.com/en-us/teams/meetings-events/frequently-asked-questions-about-meeting-audio-recap) |
| D1 결정 이력 / D2 영향 분석 | "✅ 진짜 공백" | **유지** — Cowork·Notebooks·Pages 전수 확인에도 결정 개념 없음 | §10 1차 출처 전체 |

## 부록 B. 다음 조사 체크리스트

- [ ] **2026-11 Ignite 2026** — 회의 AI 발표 (U11, 필수)
- [ ] Cowork tier-1 언어에 한국어 포함 여부 (U5)
- [ ] Notebooks Capture Windows GA 시점 및 한국어 지원 (U6) — **T3 위협 실현 신호**
- [ ] Cowork 플러그인 목록에 GitHub / Linear 등장 여부 (T9) — **G3 공백 소멸 신호**
- [ ] Facilitator 다국어 회의 지원 추가 여부 — **G1 공백 소멸 신호 (최우선 모니터링)**
- [ ] Purview DLP / sensitivity label의 Facilitator 지원 전환 (W6)
- [ ] Facilitator task 동기화의 Planner 외 확장 (U12)
- [ ] 한국 시장 데이터 재수집 (U4) — WebSearch 예산 확보 후
