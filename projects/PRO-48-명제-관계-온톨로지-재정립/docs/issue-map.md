# 이슈 지도

> 레인과 Linear 이슈의 대응, 이슈 사이 순서를 적는다. 상태·담당·일정은 [Linear 프로젝트](https://linear.app/minswon/project/pro-48-명제관계-온톨로지와-ai-workflow-품질-고도화-c91ebaa34884)가 정본이다. Linear에서는 레인 하나가 마일스톤 하나다.

갱신: 2026-10-03 — 09-14의 8개 레인 지도([기록](history/lane-map-2026-09-14.md))를 실제로 생긴 이슈에 맞춰 여섯 레인으로 다시 묶었다

## 레인 구조

```mermaid
flowchart TB
    subgraph L1["① 실시간 명제·관계"]
        A600["APP-600 운영 안정화<br/>└ APP-736 과잉 생성 · 재처리"]
        A773["APP-773 추출 · 정밀 판정 2단계"]
        A775["APP-775 관계 판정 분리 · 작업 원장"]
        A824["APP-824 소급 판정 · 겹침 처리"]
        A823["APP-823 같은 쌍 중복 관계"]
        A753["APP-753 실시간 품질 평가기"]
    end
    subgraph L2["② 회의 뒤 분석"]
        A774["APP-774 LangGraph 전환<br/>└ APP-780 뼈대 · APP-781 호출 품질 · APP-815"]
        A601["APP-601 관계 단일 어휘 · 다듬기"]
        A603["APP-603 안건 단위 요약"]
    end
    subgraph L3["③ 프로젝트 분석"]
        A604["APP-604 변경 판정 · 개념 요약 · 회의 사이 연결<br/>└ APP-827 할 일 정리"]
    end
    subgraph L4["④ 에이전트 채팅"]
        A605["APP-605 탐색 구조 · 검색 · 웹 · Guardrail<br/>└ APP-764 · 829 · 830 · 834 · 836 · 837"]
    end
    subgraph L5["server · web 반영"]
        A606["APP-606 server 반영"]
        A822["APP-822 탐색 agent용 서버 조회"]
        A607["APP-607 web 반영"]
    end

    A773 --> A604
    A603 --> A774
    A601 --> A823
    A601 --> A827["APP-827"]
    A600 --> A606
    A601 --> A606
    A603 --> A606
    A604 --> A606
    A605 --> A606
    A606 --> A607
    A606 --> A816["APP-816 관계 원장 server 이전"]
    A753 -.->|"켜 둘지 판정"| A775
    A822 -.-> A605
```

실선은 Linear의 blocks 관계다. 점선은 판단 근거로 쓰는 관계다.

**고치는 순서는 앞 레인부터다.** 요약 문제의 약 70%가 실시간 명제에서 왔다(APP-773). ①의 정밀 판정(APP-773)이 ③ 프로젝트 분석(APP-604)을 막는 이유다. server·web 반영은 AI 쪽 형태가 확정된 뒤에 시작한다.

**지금 가장 급한 것은 ①의 평가기(APP-753)다.** 관계 스위치는 코드 기본값이 켬인데(APP-774의 #222) 관계가 맞는지 잴 자가 없다. 켠 직후 소급 판정 사고(APP-824)가 나 운영에서는 시크릿으로 껐다. 소급·겹침 수정은 #227 로 코드에 들어갔다. 10-06 14:16 KST 기준 최근 48시간 운영 지표에는 판정한 도착 459건이 있어 그때는 운영에서 돌고 있었다([APP-824 spec](../spec/APP-824/spec.md)). 다시 켠 시점과 결정은 미확인이다.

## 레인 → 이슈

### ① 실시간 명제·관계

| 이슈 | 대상 | 무엇이 달라지나 | 선행 |
|---|---|---|---|
| [APP-600](https://linear.app/minswon/issue/APP-600) | ai | 실패한 배치를 다시 처리하고 명제 과잉 생성을 줄인다(부모) | — |
| [APP-736](https://linear.app/minswon/issue/APP-736) | ai | 답변 규칙 · Jev 필터 · 시도 로그 재처리(APP-600 하위) | — |
| [APP-773](https://linear.app/minswon/issue/APP-773) | ai | 추출 뒤 정밀 판정이 없는 결정·진행 잡음·대체 주어를 거른다 | — |
| [APP-775](https://linear.app/minswon/issue/APP-775) | ai | 관계 판정을 분류 바퀴에서 떼고 heymoa-ai DB 작업 원장에 쌓는다 | — |
| [APP-784](https://linear.app/minswon/issue/APP-784) | ai | 끝점 하나가 닫힌 관계에서 끝점 반응이 실패하지 않는다 | — |
| [APP-824](https://linear.app/minswon/issue/APP-824) | ai | 진행 중 회의만 판정하고, 두 태스크가 같은 회의를 겹쳐 처리하지 않는다 | — |
| [APP-823](https://linear.app/minswon/issue/APP-823) | ai | 같은 명제 쌍에 관계가 하나만 남는다(APP-922 가 흡수) | APP-601 |
| [APP-753](https://linear.app/minswon/issue/APP-753) | ai | 간선 정확도 · 놓친 관계 · 명제 · 종류를 잰다 | — |
| [APP-689](https://linear.app/minswon/issue/APP-689) | ai | 할 일 본문이 「발화자는 …」으로 저장되지 않는다 | — |
| [APP-737](https://linear.app/minswon/issue/APP-737) | ai | (APP-766이 흡수, APP-774 #222가 관계를 켰다) | — |

### ② 회의 뒤 분석

| 이슈 | 대상 | 무엇이 달라지나 | 선행 |
|---|---|---|---|
| [APP-774](https://linear.app/minswon/issue/APP-774) | ai | 관계·평가·요약을 LangGraph 그래프 하나로 병렬 실행한다(부모) | APP-603 |
| [APP-780](https://linear.app/minswon/issue/APP-780) | ai | 옛 요약 경로를 지우고 실패 규칙을 하나로 모은다(구조 몫) | — |
| [APP-781](https://linear.app/minswon/issue/APP-781) | ai | 항목 단위 실패 · 평가 루브릭 · 호출 일곱 프롬프트 재작성(내용 몫) | — |
| [APP-815](https://linear.app/minswon/issue/APP-815) | ai | 회의 뒤 관계가 실시간 원장을 이어받는다(APP-601이 흡수) | — |
| [APP-601](https://linear.app/minswon/issue/APP-601) | ai | 관계 어휘 하나, 덩어리별 다듬기 | — |
| [APP-603](https://linear.app/minswon/issue/APP-603) | ai | 요약을 안건 경계 → 안건별 해석 → 결정 종합으로 만든다 | — |

### ③ 프로젝트 분석

| 이슈 | 대상 | 무엇이 달라지나 | 선행 |
|---|---|---|---|
| [APP-604](https://linear.app/minswon/issue/APP-604) | ai | 변경 판정 · 개념 요약 · 회의 사이 연결이 같은 승인 근거를 따른다(부모) | APP-773 |
| [APP-827](https://linear.app/minswon/issue/APP-827) | ai | 할 일을 「누가 · 언제까지 · 무엇을」과 이전 회의 연결로 한 번에 정리한다 | APP-601 |
| [APP-817](https://linear.app/minswon/issue/APP-817) | ai | 승인 지식을 20개씩 나눠 읽어 프로젝트 대비가 빠지지 않는다 | — |
| [APP-820](https://linear.app/minswon/issue/APP-820) | ai | 개념 요약은 어긋난 인용만 버린다 | — |
| [APP-835](https://linear.app/minswon/issue/APP-835) | server | 승인 지식이 연달아 바뀌어도 개념 요약을 한 번만 다시 만든다 | — |

### ④ 에이전트 채팅

| 이슈 | 대상 | 무엇이 달라지나 | 선행 |
|---|---|---|---|
| [APP-605](https://linear.app/minswon/issue/APP-605) | ai | 탐색 구조 · 한국어 검색 · 웹 · Guardrail(부모) | — |
| [APP-764](https://linear.app/minswon/issue/APP-764) | ai | 얇은 오케스트레이터와 회의·승인 지식 탐색 agent | — |
| [APP-829](https://linear.app/minswon/issue/APP-829) | ai | 계획 문장을 진행 줄로 보내고, 승인 버전 충돌 뒤 다시 읽는다 | — |
| [APP-830](https://linear.app/minswon/issue/APP-830) | ai | 범위 밖 출처 회의의 제목을 밝힌다 | — |
| [APP-834](https://linear.app/minswon/issue/APP-834) | ai | 못 찾음 · 여러 걸음 · 승인 거절 같은 실패 경로 예시를 지시문에 넣는다 | — |
| [APP-836](https://linear.app/minswon/issue/APP-836) | ai | 저장되는 답과 흘린 토큰이 같다 | — |
| [APP-837](https://linear.app/minswon/issue/APP-837) | ai | 도구 호출이 글보다 먼저 온 승인 턴에서도 같다 | — |
| [APP-690](https://linear.app/minswon/issue/APP-690) | ai | 프로젝트 범위 채팅이 할 일 담당자를 안다 | APP-691 |

### 운영·성능

여러 레인이 같이 쓰는 실행 기반과 관측이다. 부모 이슈 없이 마일스톤으로만 묶는다.

| 이슈 | 대상 | 무엇이 달라지나 |
|---|---|---|
| [APP-766](https://linear.app/minswon/issue/APP-766) | ai | 모델 호출 중 DB 연결을 쥐지 않는다(실행 임대) |
| [APP-761](https://linear.app/minswon/issue/APP-761) | ai | 실시간 배치 대기를 줄이고 몰릴 때 태스크를 늘린다(APP-762·763 흡수) |
| [APP-769](https://linear.app/minswon/issue/APP-769) | ai | 같은 조건을 두 번 보는 검증과 부풀려진 테스트를 정리한다 |
| [APP-812](https://linear.app/minswon/issue/APP-812) · [APP-821](https://linear.app/minswon/issue/APP-821) | ai | 트레이스가 Grafana 수신 한도에 걸려 버려지지 않는다 |
| [APP-818](https://linear.app/minswon/issue/APP-818) | ai | 배포 교체 중 없는 칼럼을 읽지 않는다 |
| [APP-819](https://linear.app/minswon/issue/APP-819) | ai | 정상 종료를 ERROR로 남기지 않는다(APP-711 #190 이 이미 고쳐 둬 코드 변경 없이 닫음) |

### server · web 반영

| 이슈 | 대상 | 무엇이 달라지나 | 선행 |
|---|---|---|---|
| [APP-606](https://linear.app/minswon/issue/APP-606) | server | AI가 확정한 분석·근거·scope를 저장·조회·승인까지 잇는다(부모) | APP-600 · 601 · 603 · 604 · 605 |
| [APP-822](https://linear.app/minswon/issue/APP-822) | server | 탐색 agent가 근거 좌표(분석 항목 id · 전사 줄 순번 · 노트 목록 페이징)를 받는다 | — |
| [APP-691](https://linear.app/minswon/issue/APP-691) | server | 프로젝트 지식 목록을 종류로 거른다 | — |
| [APP-816](https://linear.app/minswon/issue/APP-816) | ai | 관계 원장을 server로 옮긴다. 회의 중 관계를 화면에 보여 줄 때만(APP-922 가 흡수) | APP-606 |
| [APP-607](https://linear.app/minswon/issue/APP-607) | web | 분석 결과·읽기 과정을 근거까지 확인하고 검토한다 | APP-606 |

## 취소한 이슈

09-14에 레인 안의 소주제를 이슈로 따로 만들었다가, 레인 이슈 하나로 합치며 취소했다: APP-602(회의 평가 레인), APP-608~619. 레인 사이 통합 평가(APP-619)를 맡을 곳이 없어진 문제는 [PRD 열린 결정](../prd.md#열린-결정)에 남겼다.

## 브랜치

| 레포 | 브랜치 | 쓰임 |
|---|---|---|
| heymoa-ai | `dev` | 레인 대부분이 직접 들어간다 |
| heymoa-ai | `feat/app-605/agent-lane` | ④ 에이전트 채팅의 부모 브랜치. 하위 이슈는 여기로 squash 병합한다 |
| docs | `docs/pro-48/project-registration` | 이 폴더를 main에 올리는 브랜치. 레인별 spec 브랜치(`docs/app-60x/…`)의 최신본을 모았다 |
