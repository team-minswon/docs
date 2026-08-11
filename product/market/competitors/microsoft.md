# Microsoft Copilot · Facilitator

조사일: 2026-08-01 · 재확인: 미실시 (2026-08-11 기준 10일 경과) · 감시 주기: 월 1회

원본 조사는 2026-08-01 기업별 심층(01-microsoft, legacy 동결)이다. 단계·조건 이름의 정의는 [landscape](../landscape.md)를 따른다.

## 개요

Microsoft가 만드는 것은 회의 노트 제품이 아니다. **회의를 조직 지식과 실행으로 흘려보내는 배관**이고, 2026년 상반기에 그 배관이 대체로 이어졌다.

회의 안에는 Facilitator가 있다. 참가자 전원이 편집할 수 있는 실시간 AI 노트, 회의 중 Q&A, 주제 타이머, 모바일 즉석 기록이 GA고, Follow-up tasks의 Planner 동기화와 Word 문서 작성은 public preview다. 그 출력은 Planner(작업) · Word(문서) · Copilot Notebooks(최대 300개 파일 grounding) · Copilot Pages(공유 캔버스)로 흘러가고, 그 끝에 2026-06 GA한 **Copilot Cowork**가 있다 — 이메일 발송·회의 예약·문서 생성·Teams 게시를 대신 수행하되 **액션마다 사람의 승인을 받는** 자율 실행 에이전트다.

우리가 마주하는 상대는 Facilitator라는 기능 하나가 아니라 이 파이프라인 전체다. 다만 파이프라인의 입구가 좁다. Facilitator는 **예약된 Teams 회의 안에서만** 살아 있고, 1:1 채팅·그룹채팅·채널 회의·즉석 회의·외부 회의·E2EE 회의에서는 작동하지 않는다.

## 단계 위 위치
| 단계 | Microsoft의 도달점 | 근거 |
|---|---|---|
| 기록(A1) | 예약 Teams 회의는 완비. Notebooks Capture가 대면·Zoom·Webex·Meet로 나오는 중 (iPhone 우선, Windows는 Office Insiders Beta) | Capture 지원문서 |
| 이해(A2) | 온라인은 성립. **대면은 QR 스캔한 1명만 화자 식별**, 나머지는 Speaker 1·2… | Teams Rooms 문서 |
| 압축(A3) | 노트 GA(38개 언어, 한국어 포함). Audio Recap은 8개 언어로 **한국어 없음** | Facilitator FAQ · Audio Recap FAQ |
| 추출(A4) | Follow-up tasks 추출까지. **결정 전용 섹션은 없다** | Facilitator 지원문서 |
| 구조화·확정(A5) | **도달하지 않았다.** 조사한 공식 문서 전부에 결정의 이력·번복·근거 개념이 없다 | 01-microsoft §10 전체 |
| 축적·회상(A6) | Notebooks 300파일 grounding · Copilot Memory(preview, 개인 단위). 회의를 가로지르는 결정 변천은 없다 | Notebooks 문서 · Memory 문서 |
| 판단·개입(A7) | **없다.** 로드맵 558341(미해결 질문 자동 감지)이 인접하나 2차 출처 | — |
| 실행(A8) | **"Accept to sync" 승인 게이트 보유. 대상은 Planner 단일.** Cowork는 범용 승인 게이트를 GA로 제공 | Facilitator 지원문서 · Cowork FAQ |
| 실행 결과 추적(A9) | **없다** | — |

횡단 조건은 이렇게 걸린다.

**X1 언어** — Facilitator의 지원 언어 38종에 한국어가 있지만, 회의당 **언어를 하나만** 고를 수 있고 고른 언어와 실제 발화가 다르면 **노트를 아예 만들지 않는다.** Audio Recap은 일본어를 지원하면서 한국어를 지원하지 않는다. Cowork의 GA 문구는 "tier-1 languages"라고만 적혀 있고 목록이 없다.

**X2 기록 환경** — 대면 회의 노트는 Windows Public Preview고 Teams Rooms Pro 라이선스가 필요하며, QR을 스캔한 한 사람만 이름으로 식별된다. 누가 무엇을 결정했는지가 기록되지 않는다.

**X3 신뢰** — Purview의 감사·eDiscovery·데이터 분류·Communication compliance·DSPM은 Facilitator에 적용되지만, **DLP·sensitivity label·Insider Risk Management는 적용되지 않는다.** 회의에 걸린 민감도 라벨을 노트가 상속하지 않고 워터마크·복사 방지도 노트에는 걸리지 않는다.

**X4 확인 부담** — Facilitator는 아젠다를 사람이 넣는다는 전제로 설계돼 있다(`@Facilitator add these topics to the agenda…`). 그 전제가 현실과 어긋난다는 것이 아래 §확인된 사실의 네 번째 항목이다.

**X5 번들·가격** — Copilot Chat이 무료고 Copilot Pages는 SharePoint/OneDrive 저장소만 있으면 Copilot 라이선스 없이 쓸 수 있다. 반대로 Cowork와 Work IQ는 정액 밖의 Copilot Credits 종량제다.

## 확인된 사실

**승인 게이트를 이미 갖고 있다.** Facilitator의 Follow-up tasks는 *"Select 'Accept to sync' in Follow-up tasks to sync these tasks to Planner"* — 자동 추출된 task는 사람이 수락해야 Planner로 넘어간다([지원문서](https://support.microsoft.com/en-us/teams/copilot/facilitator-in-microsoft-teams-meetings)). Cowork는 여기서 한참 더 갔다. 민감한 액션 전에 승인 프롬프트를 띄우고 medium/high 위험도를 표시하며, "이번만 승인 / 세션 내 유사 액션 스킵(수신자·도메인 단위 지정 가능) / 취소"를 고르게 하고, 이메일·Teams 메시지·회의 예약은 **콘텐츠 프리뷰**까지 보여준다([Cowork FAQ](https://learn.microsoft.com/en-us/microsoft-365/copilot/cowork/cowork-faq), ms.date 2026-07-23). 이것이 [승인 게이트 비차별화](../../ledger/decisions.md#승인-게이트-비차별화)의 근거다 — **승인 게이트는 우리 차별화가 아니라 신뢰 장치다.** 다만 게이트에 구멍이 하나 있다. `@Facilitator`에게 직접 요청한 task는 승인 없이 자동 동기화된다.

**그러나 회의 1건 내부에서 끝난다.** Facilitator의 노트·Q&A·타이머·task 추출은 모두 그 회의의 경계 안에서 완결되고, 지난 회의에서 정한 것과 이번 회의의 발언을 맞대는 동작은 어느 공식 문서에도 없다. 저장 위치도 회의 단위다 — 개시자의 OneDrive `Meetings` 폴더에 회의 transcript 데이터로 취급되어 쌓인다. Copilot Memory가 회의 밖의 기억을 다루지만 preview고 **개인 단위**이며, Purview 보존 정책이 적용되지 않고 감사 로그도 없다. 조직의 기억이 아니다.

**실행은 Planner 단일이다.** Facilitator가 task를 내보낼 수 있는 대상은 Planner뿐이고 Jira·Linear·GitHub으로는 나가지 못한다. Cowork의 M365 App Store 플러그인 목록에는 Jira·Salesforce·ServiceNow·SAP ERP·Workday HCM·Zendesk가 있는데 **GitHub과 Linear는 없다** — GitHub이 Microsoft 소유라는 점을 감안하면 이 부재는 능력의 문제가 아니라 우선순위의 문제다([Cowork what's new](https://learn.microsoft.com/en-us/microsoft-365/copilot/cowork/whats-new)). 이것이 A8의 도달 한계다.

**아젠다 기반 설계인데, 정기 회의의 64%는 아젠다를 쓰지 않는다.** 수치의 출처는 legacy 안에 있다 — Flowtrace 자체 캘린더 데이터로 표기되어 있고([집계 페이지](https://www.flowtrace.co/collaboration-blog/50-meeting-statistics)), 존재하는 아젠다의 약 50%는 회의마다 재활용된 껍데기라는 Rogelberg의 요약이 함께 붙어 있다(meeting-typology.md §5). 다만 같은 문서가 모집단 한계도 명시한다 — **회사 캘린더에 등록된 회의만 집계한 값이라 학생 팀·사이드 프로젝트 팀은 모집단에 없다.** 그래서 이 64%는 "일반적인 정기 회의"에 대한 사실이고 우리 1차 타깃([근거](../../ledger/decisions.md#대기업-제외))에 그대로 적용할 수 있는 값은 아니다. 그럼에도 방향은 분명하다. 아젠다를 입력으로 받는 설계는 입력 창을 늘려도 채워지지 않고, 그래서 우리는 아젠다를 **입력이 아니라 산출로 뒤집었다**([근거](../../ledger/decisions.md#요약-템플릿-토글)).

**언어가 불일치하면 노트를 아예 만들지 않는다.** 회의 시작 시 사용 언어를 직접 골라야 하고, 고른 언어와 실제 발화가 다르면 노트가 생성되지 않으며, 혼용 회의에서는 고른 언어 구간만 남는다([Facilitator 관리자 문서](https://learn.microsoft.com/en-us/microsoftteams/facilitator-teams), ms.date 2026-07-16). 한영 혼용이 기본인 한국 개발팀 회의에서 이건 품질 열위가 아니라 **기능 부재**다. [화자 분리 핵심 요구](../../ledger/decisions.md#화자분리-핵심요구)이 한↔영 처리를 "있으면 좋은 것"이 아니라 핵심 요구로 판정한 실례가 여기다.

**대면 회의에서는 QR을 스캔한 1명만 화자로 식별된다.** 나머지 참석자는 Speaker 1·2로 남는다([Teams Rooms 문서](https://learn.microsoft.com/en-us/microsoftteams/rooms/facilitator-teams-rooms)). 대면 노트가 만들어지긴 하지만 "누가 결정했는가"가 기록되지 않는다 — X2 조건이 A2를 무너뜨리는 전형이다.

**규모와 가격.** M365 Copilot 유료 좌석은 FY2026 중 3,000만 석을 넘었다([FY26 Q4 IR](https://www.microsoft.com/en-us/investor/earnings/fy-2026-q4/press-release-webcast)). Teams MAU는 IR 보도자료에 없어 **미확인**이다. 한국 원화 정가는 있다 — Copilot Business 애드온이 연간 결제 기준 사용자당 월 ₩28,400(프로모션 ₩24,343), 엔터프라이즈 애드온이 ₩40,500이며 둘 다 부가세 별도이고 별도의 M365 구독이 전제다([ko-kr business](https://www.microsoft.com/ko-kr/microsoft-365/copilot/business)). 그 아래로 **Copilot Chat은 무료**고 Copilot Pages는 저장소만 있으면 Copilot 라이선스 없이 쓸 수 있다.

**기능 간 의존이 취약하다.** Teams의 Loop experiences가 꺼져 있으면 Facilitator를 쓸 수 없고, Planner Agent를 끄면 *"document authoring skill of Facilitator"*도 함께 꺼지며([Planner 관리 문서](https://learn.microsoft.com/en-us/Planner/turn-off-project-manager-agent), ms.date 2026-06-04), Loop 파일 생성은 2026-07-31에 지원이 끝났다. 관리자 정책 하나로 반쪽이 되는 구조다.

## 겹침과 공백

겹치는 곳부터 적는다. 승인 후 외부 도구에 쓰는 동작은 우리가 GitHub·Linear 대상으로 ✅ 동작 중이지만, Microsoft도 Planner 대상으로 같은 것을 갖고 있고 Cowork에서는 범용으로 갖고 있다. 전사와 종료 시 요약도 우리 ✅ 동작 중이고 Facilitator·Audio Recap이 같은 칸에 있다(한국어에서는 Audio Recap이 빠진다). 프로젝트 자료 문답은 우리 챗봇이 ✅ 동작 중이고 Copilot Notebooks가 300파일 grounding으로 같은 칸에 있다 — [자료 문답 배관](../../ledger/decisions.md#자료-문답-배관)이 이것을 배관으로 강등한 근거의 절반이 여기다.

비어 있는 곳은 A5 이후다. 결정을 수정·기각·상태 전이가 가능한 레코드로 다루는 동작, 회의를 가로질러 같은 주제의 결정 변천을 추적하는 동작, 이전 결정과 충돌하는 발언을 감지해 알리는 동작, 실행 결과가 다시 기억이 되는 동작 — 넷 다 조사한 공식 문서에 흔적이 없다. 우리 쪽도 이 칸들은 아직 ❌ 미구현이다. **비어 있다는 관측이 곧 수요의 증거는 아니다.**

X 조건 쪽에서는 대칭이 다르다. 한영 혼용은 Microsoft가 기능 자체를 갖고 있지 않고, 대면 다중 화자 식별은 **양쪽 모두 없다** — 우리 화자 분리는 ❌ 미구현이다([근거](../../ledger/decisions.md#화자분리-이월)). 여기를 공백으로 세는 것은 우리가 그것을 갖고 있다는 뜻이 아니다.

## 위협 판정

Microsoft는 우리가 기능으로 이기고 지는 상대가 아니다. **우리 가격의 하한을 정하는 제약**이다(`X5`).

이유는 Facilitator가 좋아서가 아니다. Copilot Chat이 무료이고 Copilot Pages가 유료 라이선스 없이 동작하기 때문에, **전사·요약·문서화의 가격이 이미 0으로 내려앉았다.** 우리가 그 구간으로 과금하려 하면 지불 의사가 아니라 지불 근거가 없어진다. 여기에 유통력이 곱해진다 — 유료 좌석 3,000만 석 위에 Facilitator가 기본 허용으로 얹혀 있어서 설치도 봇 초대도 없다. 도입 마찰이 0인 무료 대안이 이미 사용자의 회의 안에 있는 상태가 위협의 실체다.

두 번째 층위는 우리 차별화 서술의 강등이다. Cowork가 위험도 표시·파라미터 노출·콘텐츠 프리뷰·세션 단위 승인 범위 조절까지 갖춘 승인 게이트를 GA로 제공하는 이상, "승인 기반 실행"은 차별화 문장이 될 수 없다([근거](../../ledger/decisions.md#승인-게이트-비차별화)). 남는 것은 승인의 **대상**이 어디냐는 좁은 질문이고, 그 답의 판정은 [strategy](../strategy.md)가 한다.

반대 방향의 제약도 기록해 둔다. Cowork는 Anthropic 지원 국가로 접근이 제한되고, 과금이 Copilot Credits 종량제라 총비용이 예측되지 않으며, 한국어 포함 여부는 미확인이다. 즉 Microsoft의 상단부(A8 범용 승인 실행)는 한국에서 아직 온전히 켜져 있지 않다. 무료 하한을 정하는 힘은 이미 발현했고, 상단부의 압력은 조건부다.

## 감시 대상

| 신호 | 무엇이 흔들리나 |
|---|---|
| Facilitator가 다국어(한·영 혼용) 회의를 지원 | [화자 분리와 한영 혼용 처리는 핵심 요구다](../../ledger/decisions.md#화자분리-핵심요구)·[한국어 최우선](../../ledger/decisions.md#한국어-최우선)의 근거 한 축. **최우선** |
| Cowork의 tier-1 언어 목록에 한국어 확인 | 상단부 압력이 한국에서 실제로 켜진다 |
| Cowork 플러그인 목록에 GitHub·Linear 등장 | A8에서 승인 대상이 겹친다 |
| Notebooks Capture의 Windows GA + 한국어 지원 | 대면·타사 플랫폼 기록 조건(X2)이 닫힌다 |
| 로드맵 560318·560700(대면 회의 노트) 실제 출시 + 다중 화자 식별 | X2 조건이 닫힌다. 화자 1명 한계가 남는지가 관건 |
| 로드맵 558341(미해결 질문 자동 감지) 출시 | A7에 인접한 첫 진입 |
| 로드맵 558933(AI 회의 아카이브 지식 보존) 출시 | A6로의 직접 이동 |
| Purview DLP·sensitivity label의 Facilitator 지원 전환 | X3 조건이 닫힌다 |
| Microsoft Ignite 2026 (2026-11-17~20, 미개최) | 회의 AI 발표 전량 |

로드맵 ID 4건은 모두 2차 출처([SharePointStuff, 2026-07-05](https://sharepointstuff.com/2026/07/05/microsoft-roadmap-roundup-06-july-2026/))에서 온 것이고 로드맵 원문을 검증하지 않았다.

## 미확인

- **Teams MAU** — FY26 Q4 IR 보도자료에 사용자 수가 없다. 3차 매체 추정은 320M~360M로 제각각이라 인용하지 않는다.
- **Copilot 좌석 침투율** — Microsoft가 M365 상용 좌석 총수를 최근 분기에 공개하지 않아 3,000만의 분모를 모른다.
- **Cowork의 "tier-1 languages" 정의와 한국어 포함 여부** — GA 문구에 목록이 없다.
- **Copilot Notebooks Capture의 지원 언어와 한국어 품질** — 공식 문서에 언어 명시가 없다.
- **Notebooks·Pages·Planner Agent의 한국어 지원 명시** — M365 Copilot 51개 언어에 포함될 것으로 보이나 개별 확인이 안 됐다.
- **Copilot Credits의 원화 단가** — ko-kr 페이지에 credit 단가가 없다.
- **한국 Teams 점유율 · 한국 기업 Copilot 도입 사례** — 신뢰 가능한 1차 자료를 확보하지 못했다.
- **Cowork의 한국 리전 데이터 처리** — 문서 미확인.
- **Facilitator의 언어 선택 UX 실제 동작** — 문서 서술만 있고 실물을 확인하지 않았다.
- **로드맵 4건(560318·560700·558341·558933)** — 2차 출처만 있고 로드맵 원문 미검증.
- **2026-08-11 시점의 재확인 전체** — 이 문서는 2026-08-01 조사의 이관이다. 그 사이 10일의 변화를 확인하지 않았다.
