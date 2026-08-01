# 인사이트: 제품 정체성과 연동 방향 재검토 — 회의 중심인가 프로젝트 중심인가, 쓰기인가 읽기인가

- 날짜: 2026-07-31
- 출처: 팀 논의
- 기록자:

## 관찰 (사실만)

논의 원문:

> - **Linear와 Github 을 붙인 이유** → 이슈 생성 워크플로우 자동화가 정말로 필요한 부분일까?
>   - 이거보다는 개발자들의 이슈를 파악하는게 오히려 더 필요한거 아닌가?
>   - **Github Action, issue들을 보고 회의 밖의 맥락을 파악하는게 더 우선사항 아닌가요?**
>   - 그래서 오히려 Notion이나 Calandar 연동, 이메일 연동 더 필요한거 아닌가?
>   - 소규모 개발자들이 자주 사용하는 이슈를 다루는 서비스가 Linear이며, Github는 모든 개발자들이 사용하는 서비스이기 때문이다.
>   - 사실 노션, 구글 캘린더, 구글 드라이브 등의 편의 서비스를 연동 가능하게 하는 것이 더 좋은 방법일 것 같다.
> - Slack 연동이 필요한 이유
> - **회의 관리 Agent 서비스**
> - **프로젝트 관리 서비스**
>   - 프로젝트 전반의 이력, 할일 관리 서비스
>   - **된다면 회의 전사는 프로젝트 문서 관리의 부가 기능**
> - 개발자들을 위한 것 보다는
>   - **일반적인 사용자**: 웹서칭 / 기술 용어 사전 / Calandar / 내보내기와 연동, cli, skill, MCP Server
>   - **개발자 용으로**
> - As is To be : ~로서 왜 필요한지

현행 문서:

- [한 줄 정의](../../1-vision/vision-and-principles.md): "**프로젝트 회의**의 결정·변경·Action Item을 근거와 함께 축적하고… 승인된 업무를 실행하는 한국어 AI Project Agent"
- [원칙 1](../../1-vision/vision-and-principles.md): "승인 없는 외부 쓰기는 없다. **조회 도구는 자동**, 쓰기 도구는 입력자 본인의 승인 후에만"
- [FR-6](../../2-product/functional-requirements.md) ✅: 워크스페이스 연동(GitHub·Linear), 쓰기 승인 카드 — 구현 완료
- [FR-9](../../2-product/functional-requirements.md) 📋 MVP 5: "연동 확장: Jira·Google Calendar"
- [expansion-backlog](../expansion-backlog.md): "MCP 서버 노출 (회의·결정 데이터를 외부 AI에)" — MVP 5+, 아이디어
- [target-users.md](../../1-vision/target-users.md) 초기 세그먼트: SW마에스트로 팀 · 캡스톤/대학 팀 · 개발 스터디 · 동아리 운영진 · 사이드 프로젝트

## 해석

**세 가지 질문이 서로 다른 층위에서 열렸다.**

### 1. 정체성 — 회의 중심인가 프로젝트 중심인가 (최상위)

"프로젝트 관리 서비스… 된다면 회의 전사는 프로젝트 문서 관리의 **부가 기능**"은 현행 한 줄 정의를 뒤집는다. 현행 정의는 "프로젝트 회의"라는 절충어를 쓰지만 무게중심은 명백히 회의에 있다 — FR-2~5가 전부 회의 세션 단위이고, FR-8 프로젝트 기억조차 회의 발화에서 파생된다.

이 질문은 [비전·미션 재진술](2026-07-31-vision-mission-restatement.md)의 "비전 문장과 한 줄 정의의 상하 관계" 문제와 같은 뿌리다. **먼저 결정해야 나머지가 정렬된다** — 정체성이 프로젝트 중심으로 이동하면 M1(맥락 파악)이 핵심이 되고 회의 전사는 입력 채널 하나로 격하된다. 회의 중심을 유지하면 Notion·Drive 연동은 회의 맥락 보강 수단에 그친다.

경쟁 구도도 달라진다. 회의 중심이면 tiro·Clova Note와 겨루고, 프로젝트 중심이면 Notion·Linear와 겨룬다. [5-research/competitive/](../../5-research/README.md) 4종 딥리서치가 어느 쪽을 전제했는지 재확인이 필요하다.

### 2. 연동 방향 — 쓰기에서 읽기로

**이것은 원칙 위반이 아니라 원칙이 이미 허용한 영역의 미개발이다.** 원칙 1은 "조회 도구는 자동, 쓰기 도구는 승인 후에만"으로 읽기를 이미 무조건 허용한다. 그런데 FR-6은 쓰기 승인 UX(승인 카드·대기 표시·TOOL 메시지 영속화)에 집중했고, 읽기 활용은 FR-5의 "agentic 검색 도구 3종(노트 목록/컨텍스트 조회)" 수준에 머문다 — 그마저 **자사 데이터 조회**이지 외부 도구 읽기가 아니다.

"GitHub Action, issue를 보고 회의 밖 맥락을 파악"은 **외부 도구를 읽기 전용 맥락 소스로 쓰는 것**으로, 현행 FR에 대응이 없다. FR-6이 이미 ✅ 완료이므로 이는 매몰이 아니라 그 위에 읽기 층을 얹는 문제다 — OAuth·연동 관리 기반은 재사용된다.

Notion·Google Drive·이메일은 현행 FR 어디에도 없다. FR-9의 연동 확장 목록은 Jira·Google Calendar뿐이다.

### 3. 타깃 — 개발자용과 일반 사용자용의 분기

현행 [target-users.md](../../1-vision/target-users.md)의 초기 세그먼트는 **전부 개발자 집단**이다(SW마에스트로·캡스톤·개발 스터디·사이드 프로젝트). 논의는 "개발자들을 위한 것보다는 일반적인 사용자"로 무게를 옮기려 한다.

**논의 내부에 불일치가 있다.** 일반 사용자용 목록에 "기술 용어 사전"이 들어 있는데, 이는 오히려 개발자·전문 직군 향이다. 또 "내보내기와 연동, cli, skill, MCP Server"도 일반 사용자용으로 분류됐으나 CLI·MCP는 명백히 개발자 도구다. 분류 축이 정리되지 않은 상태다.

Linear·GitHub를 고른 근거("소규모 개발자들이 자주 쓰는 Linear, 모든 개발자가 쓰는 GitHub")는 개발자 타깃을 전제한다. 타깃이 일반 사용자로 이동하면 이 연동의 우선순위 근거 자체가 약해진다 — 논의가 스스로 던진 "Linear와 GitHub을 붙인 이유"라는 질문이 여기서 나온다.

### Slack 연동

논의에 "Slack 연동이 필요한 이유"라는 제목만 있고 내용이 비어 있다. 현행 FR-6에 "📋 MVP 2: Slack 연동(APP-174·175)"으로 이미 계획되어 있으므로, **MVP 2 착수 전에 근거를 채우거나 범위에서 빼는 판단이 필요하다.**

## 제안 반영

| 층위 | 문서 | 제안 변경 |
|---|---|---|
| vision | [1-vision/vision-and-principles.md](../../1-vision/vision-and-principles.md) | **정체성 결정** — 회의 중심 / 프로젝트 중심 택일 후 한 줄 정의 재작성. 나머지 판단의 선행 조건 |
| vision | [1-vision/target-users.md](../../1-vision/target-users.md) | 개발자 / 일반 사용자 분기 판단. 분류 축 정리 (기술 용어 사전·CLI·MCP의 귀속) |
| vision | [1-vision/differentiation.md](../../1-vision/differentiation.md) | 정체성에 따라 경쟁 구도 재설정 (tiro·Clova Note vs Notion·Linear) |
| product | [2-product/functional-requirements.md](../../2-product/functional-requirements.md) | 외부 도구 **읽기 전용 맥락 소스** FR 신설 여부. FR-9 연동 목록에 Notion·Drive·이메일 추가 여부. Slack(APP-174·175) 근거 확보 또는 범위 제외 |
| research | [5-research/competitive/](../../5-research/README.md) | 기존 딥리서치 4종이 전제한 경쟁 축 재확인 |
| backlog | [6-sprints/expansion-backlog.md](../expansion-backlog.md) | MCP 서버 노출 — 타깃 판단과 연동해 우선순위 재평가 |

## 상태

- [ ] 스프린트 리뷰에서 논의
- [ ] 문서 반영 완료 (링크: )
