# features — 기능별 범위와 요구

갱신: 2026-08-11

**기능 하나가 폴더 하나를 갖는다([근거](../../ledger/decisions.md#기능-폴더)).** 아홉 기능 모두 `README.md`·`architecture.md`·`userflow.md`·`backlog.md`를 갖는다. README가 요구 정본이고 나머지 셋은 파생 문서다. Linear Project와 Issue를 바로 대조할 수 있는 구체성이 목표이며 구조 예시는 [실시간 전사](a1-transcription/README.md)다.

기능 파일은 **범위의 지도**다. 기능 목록이 아니다. 새 요구가 들어오면 파일을 늘리기 전에 **기존 파일로 표현 가능한지 먼저 본다.** 이 순서를 어기면 파일이 늘어나는 속도가 제품이 커지는 속도로 착각된다.

## 층위

| 층 | 위치 | 담는 것 |
|---|---|---|
| **범위 + 요구** | 여기의 기능 파일 | 무엇이 이 기능이고 무엇이 아닌가, 그리고 그 기능이 무엇을 해야 하는가 — 그대로 테스트 시나리오가 되는 서술 |
| 구조 | [model.md](../model.md) | 데이터·관계·확정 모델의 정본 |
| 시점 | [roadmap](../../roadmap/README.md) | 언제 만드는가 — MVP 회차는 roadmap이 독점하고, 기능 파일에 쓰지 않는다 |
| 현재 구현 서술 (Feature Spec) | 별도 작업 | 분류 체계는 `product/` 확정 후 결정 ([product/README](../../README.md)) |

각 기능 폴더의 고정 형식은 [standard.md](../../standard.md) 2부를 따른다. 구현 API·DDL·라이브러리 선택은 여기에 쓰지 않는다.

### 동작 요구의 작성 원칙

- 요구는 "~하면 ~한다"로 쓴다. 읽는 사람이 참/거짓을 판정할 수 없으면 요구가 아니다.
- 지위를 문장에 드러낸다: **사용자 확정(날짜)** / **제안 — 원장 확정 대기** / **가설** / **미확인**. 제안을 확정처럼 쓰지 않는다.
- 수치는 결정·정본 문서에 이미 있는 것만 쓴다. 새로 필요한 수치(지연 한도·정확도 목표 등)는 지어내지 않고 미확인으로 남긴다.
- 같은 사실은 한 곳에만 둔다. 구조와 규칙의 정본이 [model.md](../model.md)에 있으면 링크하고 반복하지 않는다. 다시 적는 순간 한쪽이 낡는다.
- 새 요구 번호 체계를 만들지 않는다. 구 `FR-{n}`은 영구 동결이므로([AGENTS](../../../AGENTS.md)) 새 참조는 문서·절 이름(불변 앵커)으로 한다.
- 동작 요구가 미작성인 기능은 그 절에 "미작성"을 명시하고 범위 절이 정의를 맡는다. 자리 표시 요구를 미리 쓰지 않는다. 자리 표시는 반드시 낡고, 낡은 문서는 조용히 거짓말을 한다.

## 상태 표기

| 표기 | 뜻 |
|---|---|
| ✅ | 동작 중 |
| 🔧 | 결함 있음 |
| ❌ | 미구현 |
| 부분 | 일부만 동작 또는 일부만 작성 — 무엇이 빠졌는지를 반드시 병기한다 |

상태에 ✅가 붙어 있다는 사실이 그 기능을 유지할 근거가 되지 않는다. 판정은 **최종 제품(To-Be)에 무엇을 기여하는가**로 한다. 배경은 [CLAUDE.md](../../../CLAUDE.md)에 있다.

## 단계 배정표

**파일과 단계의 대응은 이 표가 정본이다.** 기능 단계 지도(단계 1~9 + 조건)의 정의 자체는 [landscape.md](../../market/landscape.md)를 정본으로 둔다.

| 파일 | 주 단계 | 다중 배정 | 동작 요구 |
|---|---|---|---|
| [a0-workspace](a0-workspace/README.md) 인증·워크스페이스·초대 | **기반** | — | 작성됨 |
| [a1-transcription/](a1-transcription/README.md) 실시간 전사 | 1 기록 | 2 이해 | 작성됨 + 아키텍처 안·유저플로우·백로그 |
| [a3-summary](a3-summary/README.md) 회의 종료·요약 | 3 압축 | 4 추출 | 작성됨 |
| [a4-classification](a4-classification/README.md) 발화 분류 | 4 추출 | — | 작성됨 |
| [a5-memory/README.md](a5-memory/README.md) 프로젝트 기억 | 5 구조화·확정 ★ 정체성 중심 | 6 축적·회상 | 작성됨 — 회의 전 표면 상세는 [a5-memory/](a5-memory/README.md) 하위 4문서 |
| [a6-chatbots](a6-chatbots/README.md) 공유·개인 챗봇 | 6 축적·회상 (대화 표면) | — | 작성됨 |
| [a8-external-tools](a8-external-tools/README.md) 외부 도구 연동 (읽기) | 6 축적·회상 (입력) | — | 작성됨 — 읽기 대상은 제안 상태 |
| [a7-meeting-assist/README.md](a7-meeting-assist/README.md) 회의 중 맥락 지원 | 7 판단·개입 | — | 작성됨 |
| [a8-external-tools](a8-external-tools/README.md) 외부 도구 연동 (쓰기) | 8 실행 | — | 작성됨 |
| [a9-feedback-loop](a9-feedback-loop/README.md) 실행 결과 추적 | 9 실행 결과 추적 | — | 작성됨 |

a0의 "기반"은 시장의 단계가 아니라 이 폴더의 내부 정의다. **가치 사슬 진입 전의 기반**, 곧 가치를 만들지 않지만 없으면 제품을 쓸 수 없는 기능을 담는다.

`a2-` 폴더가 없는 것은 누락이 아니다. 단계 2(이해 — 화자 분리·용어·발화 구조)는 전사 파이프라인과 한 몸이라 [a1-transcription](a1-transcription/README.md)이 함께 진다. 단계 6의 대화 표면([a6-chatbots](a6-chatbots/README.md))과 외부 자료 입력([a8-external-tools](a8-external-tools/README.md))은 의존과 갱신 주기가 달라 나눴고, 축적과 이력 질의 자체는 [a5-memory](a5-memory/README.md)의 몫이다.

*단계 1~9 사슬 위에 각 기능 파일이 어디에 앉는가.*

```mermaid
flowchart LR
    A0["기반<br/>a0-workspace"] -.-> S1
    S1["1 기록<br/>a1-transcription"] --> S2["2 이해<br/>(a1)"]
    S2 --> S3["3 압축<br/>a3-summary"]
    S3 --> S4["4 추출<br/>a4-classification · (a3)"]
    S4 --> S5["5 구조화·확정 ★<br/>a5-memory"]
    S5 --> S6["6 축적·회상<br/>(a5) · a6-chatbots · a8-external-tools(읽기)"]
    S6 --> S7["7 판단·개입<br/>a7-meeting-assist"]
    S7 --> S8["8 실행<br/>a8-external-tools"]
    S8 --> S9["9 실행 결과 추적<br/>a9-feedback-loop"]
```

동작 요구가 작성된 다섯(a1·a3·a4·a5·a7)은 [2026-08-11 논의](../../ledger/decisions.md#논의분-2026-08-11)·[전사 2트랙 확정](../../ledger/decisions.md#전사-2트랙)·[agent 패널 확정](../../ledger/decisions.md#agent-패널)에서 설계가 확정·구체화된 기능이다. 나머지는 설계 확정이 트리거다.

## 비전 대응 — 네 동사와 기능

한 줄 정의([지향](../../foundation.md#지향))는 네 개의 동사로 되어 있다. "회의를 입구로 / 축적하고 / 꺼내 주며 / 실행한다."

| 동사 | 뜻 | 기능 |
|---|---|---|
| **회의를 입구로** | 회의를 1차 입력 채널로 삼는다 | [a1-transcription](a1-transcription/README.md) · [a3-summary](a3-summary/README.md) |
| **축적하고** | 결정·변경·Action Item을 근거와 함께 남긴다 | [a3-summary](a3-summary/README.md) · [a4-classification](a4-classification/README.md) · **[a5-memory](a5-memory/README.md)** |
| **꺼내 주며** | 필요한 순간 맥락을 찾아 보여 준다 | [a6-chatbots](a6-chatbots/README.md) · [a8-external-tools](a8-external-tools/README.md) · [a7-meeting-assist](a7-meeting-assist/README.md) |
| **실행한다** | 승인된 업무를 외부 도구에 반영한다 | [a8-external-tools](a8-external-tools/README.md) · [a9-feedback-loop](a9-feedback-loop/README.md) |

**a5-memory가 정체성의 중심이고 나머지 기능은 a5-memory를 위해 존재한다.** 가치의 무게중심이 전사·요약이 아니라 축적된 프로젝트 맥락에 있다고 이미 확정했다([근거](../../ledger/decisions.md#정체성)). 프로젝트 기억은 나중에 붙는 확장이 아니다. 예컨대 전사 품질을 제품의 중심으로 놓아 이 배치를 뒤집으면 우리는 노트테이커의 열화판을 만들게 된다. 우리가 겨루는 지점은 전사가 끝난 다음에 무엇이 남는가다.

a0-workspace는 어느 동사에도 대응하지 않는다. **가치를 만들지 않지만 없으면 제품을 쓸 수 없는 기본기**다. 아래 우선순위 절에서 다시 다룬다.

## 우선순위 — 네 칸

기능을 네 칸으로 나눈다. **어느 칸에 있는지가 그 기능에 얼마를 쓸지를 정한다.**

### 핵심 — 없으면 제품이 성립하지 않는다

| 기능 | 상태 | 왜 핵심인가 |
|---|---|---|
| 녹음·전사 엔진 | ✅ | 입력 채널. 이것이 없으면 아무것도 들어오지 않는다 |
| **발화 분류 층 (7유형)** | ❌ | 전사와 기억 사이의 변환 층 — 분류가 없으면 항목이 태어나지 않는다 (2026-08-11 사용자 확정, [원장 등재는 제안 상태](../../ledger/decisions.md#발화-분류-층) · [a4-classification](a4-classification/README.md)) |
| **항목 구조화·확정** | ❌ | 회의 후 산출물 그 자체 |
| **프로젝트 항목 목록** | ❌ | 축적이 보이는 유일한 창구. 없으면 사용자는 축적이 일어나는지 알 수 없다 |
| 근거 원문 연결 | 부분 | 원칙 2. 없으면 노트테이커와 구분되지 않는다 |
| 공유 챗봇 | 🔧 | 회의 중 과거 결정을 확인하는 유일한 경로 |
| 화자 분리 | ❌ | 근거의 절반이자 담당자 매칭의 전제 ([근거](../../ledger/decisions.md#화자분리-핵심요구)). 수단은 확정됐다([전사 2트랙](../../ledger/decisions.md#전사-2트랙)) |

화자 분리가 여기 있는 것이 **legacy를 정정한 것이다.** 이전에는 보류 칸("실제 회의 데이터 확보 후 품질 비교")에 있었다. 화자 분리를 핵심 요구로 올린 결정([근거](../../ledger/decisions.md#화자분리-핵심요구))에 따라 보류 칸에서 빼고 여기로 옮긴다. 두 문서가 어긋나 있었다. 이 문서가 맞다.

### 기본기 — 가치를 만들지 않지만 없으면 못 쓴다

**베타를 차단하는 요소가 전부 여기 있다.** 이 칸이 위험하다. 어느 기능도 자랑거리가 아니어서 계획에서 늘 밀리기 때문이다. 그런데 밀린 결과는 "가치를 못 보여준다"가 아니라 "**외부 팀에게 보여줄 수 없다**"다.

| 기능 | 상태 | 무엇을 차단하나 |
|---|---|---|
| 노트 삭제 + 연쇄 | ❌ | 지울 수 없는 서비스에 실제 회의를 넣을 수 없다 |
| 항목 편집 | ❌ | 정정 경로 없이는 AI 추출물을 신뢰할 수 없다 |
| 공유 챗봇 정합 결함 | 🔧 | 핵심 경로가 결함 상태다 |
| 녹음 동의 안내·보관 정책 표시 | ❌ | 법적 차단. 동의 없이 녹음하지 않는다 — 동작 요구는 [a1-transcription](a1-transcription/README.md)이 소유 |
| 계측 | ❌ | 없으면 무엇도 배우지 못한다 |
| 이메일 초대 | 🔧 | 미가입자를 부를 수 없다 |

### 검증 필요 — 가치가 있다고 믿지만 근거가 없다

**"우리가 주고 싶은 것"과 "사용자가 원하는 것"이 갈릴 수 있는 자리다.** 그래서 만들되 계측을 함께 붙이고 안 쓰이면 뺀다.

| 기능 | 무엇이 미검증인가 | 어떻게 판정하나 |
|---|---|---|
| 개요 | 불참자가 실제로 읽는가 | 열람률·근거 펼침률 ([근거](../../ledger/decisions.md#개요-불릿)) |
| 회의 중 실시간 표시 | 확인 부담을 넘는 가치가 있는가 | 확정까지 시간·클릭 수 · 인터뷰 |
| 안건 자동 생성 | 확인 비용이 작성 비용보다 작은가 | 브리핑 열람·채택률 ([근거](../../ledger/decisions.md#안건-연기)) |
| 용어 설명 | 회의 중에 화면을 보는가 | 인터뷰 |
| 개인 챗봇 워크스페이스 검색 | 이력 질의로 쓰이는가 | 질의 로그 |

### 보류 — 트리거와 함께

**보류에는 조건이 있다. "안 한다"가 아니다.** 조건을 안 적으면 보류가 아니라 방치가 된다.

| 기능 | 재진입 트리거 |
|---|---|
| Slack 연동 | "왜 필요한가"에 사용자 근거가 생길 때 ([근거](../../ledger/decisions.md#slack-백로그)) |
| 도구 카탈로그 API | 연동 혼란이 실제로 관측될 때 ([근거](../../ledger/decisions.md#도구-카탈로그)) |
| 전사 검색·점프 | 60분 넘는 회의가 실사용에서 다수가 될 때 |
| 온라인 회의 봇 | 오프라인 코어가 검증된 뒤 |
| ~~임베딩·그래프 검색~~ **보류 해제 (2026-08-11)** | 보류가 대체됐다 — 인출은 하이브리드 1차와 그래프 탐색의 2단으로 확정([근거](../../ledger/decisions.md#인출-2단) · [지식그래프 정본화](../../ledger/decisions.md#지식그래프-정본)). Neo4j 이행 시점만 roadmap 소관으로 남는다 |
| 자율 Agent | 원칙 7의 트리거를 정의한 뒤 |
| STT 자체 서빙 | 외부 API 비용이 감당 불가 수준일 때만 ([근거](../../ledger/decisions.md#stt-외부-api)) |

## 버리는 것 총괄

**범위는 넣은 것이 아니라 뺀 것으로 정의된다.** 버리는 것은 **지금 방향에서 제외**다. "나중에"가 아니다. 보류 칸과 달리 재진입 트리거가 없다.

기능 하나에 속하는 항목은 각 파일의 "제외" 절에 둔다. 전사 열람 경험 고도화는 [a1-transcription](a1-transcription/README.md), 안건을 사용자 입력으로 받는 설계와 회고의 감정적 발언 개입은 [a7-meeting-assist](a7-meeting-assist/README.md), 쓰기 provider 확장과 승인 게이트를 차별화로 내세우기는 [a8-external-tools](a8-external-tools/README.md)에 있다. 여기는 **기능을 가로지르는 항목**만 남긴다.

**주제 이탈 감지.** 조사가 전제를 반증했다. 스탠드업 시간의 24%만 명목상 3질문에 쓰이고 **35%는 3질문 밖의 문제 상세화·해법 논의에 쓰이는데, 바로 그것이 참여자 긍정적 태도의 주된 원천**이었다(Stray, Sjøberg & Dybå 2016 — 소프트웨어 기업 3곳의 일일 스탠드업 관찰 연구). 이탈을 끊으면 회의의 좋은 부분을 끊는다. 개입은 충돌에만 한다([근거](../../ledger/decisions.md#개입-충돌-한정)).

**대기업 세그먼트.** 우리 가치가 작동하지 않는 구조다. 한국 대기업 팀 회의에서 참석자의 약 **69%가 실질적으로 발언하지 않고**(침묵형 39.0% + 동조형 17.1% + 무임승차형 12.8%), **결론의 75.6%가 상사 의견대로** 난다. 발언이 없으면 전사와 발언자를 잇는 가치가 없다. 결론이 회의 전에 이미 정해져 있으면 "결정 근거 축적"의 대상 자체가 없다([근거](../../ledger/decisions.md#대기업-제외)). ⚠️ **출처는 대한상의·잡코리아 2017년 조사이고 9년이 지났다.** 인용할 때 시점을 반드시 병기한다.

## 구 FR 번호 대응표

이전 정본(`definition/scope.md`, 그 이전은 이관 전 기능 요구 문서 `functional-requirements.md`)은 범위를 FR 번호로 셌다. **FR 번호는 영구 불변**이고 다른 저장소와 `legacy/`가 이 번호로 참조하므로 대응표를 지우지 않는다. 폐기된 번호도 재사용하지 않는다.

| 구 FR | 이름 | 새 파일 |
|---|---|---|
| FR-1 | 인증·워크스페이스 | [a0-workspace](a0-workspace/README.md) |
| FR-2 | 회의 녹음·실시간 전사 | [a1-transcription/](a1-transcription/README.md) |
| FR-3 | 회의 종료·요약 | [a3-summary](a3-summary/README.md) |
| — | 발화 분류 (**신규 — 구 FR 없음**) | [a4-classification](a4-classification/README.md) |
| FR-4 | 공유 챗봇 | [a6-chatbots](a6-chatbots/README.md) |
| FR-5 | 개인 챗봇 | [a6-chatbots](a6-chatbots/README.md) |
| FR-6 | 도구 연동·승인 실행 | [a8-external-tools](a8-external-tools/README.md) (쓰기 절) |
| FR-7 | 초대·알림 | [a0-workspace](a0-workspace/README.md) |
| FR-8 | 프로젝트 기억 | [a5-memory/README.md](a5-memory/README.md) |
| FR-9 | 실행 결과 추적 (구명 "실행 환류") | [a9-feedback-loop](a9-feedback-loop/README.md) |
| FR-10 | 회의 중 맥락 지원 | [a7-meeting-assist/README.md](a7-meeting-assist/README.md) |
| FR-11 | 외부 자료 연결 (구명 "외부 맥락 수집") | [a8-external-tools](a8-external-tools/README.md) (읽기 절) |

## 미확인

- **네 칸에 배치되지 않은 기능** — [a8-external-tools](a8-external-tools/README.md)·[a9-feedback-loop](a9-feedback-loop/README.md)는 우선순위 네 칸 어디에도 없다. 배치는 투자 판단이므로 사람이 정한다. 정해지기 전까지 "어느 칸에 있는지가 얼마를 쓸지를 정한다"는 규칙이 이 둘에는 작동하지 않는다.
- 대기업 제외 근거 수치의 현재성 — 2017년 조사다. 9년이 지났고 갱신 데이터를 찾지 못했다. 갱신 조사를 찾으면 교체한다.
- 미작성 기능의 동작 요구 작성 순서 — 정하지 않았다. 각 기능의 설계 확정이 트리거다.
- 이 계층과 향후 Feature Spec(현재 구현 서술)의 경계 운용 — 구현이 요구와 어긋날 때 어느 문서가 어긋남을 기록할지 정하지 않았다.
