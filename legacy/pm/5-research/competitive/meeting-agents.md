# 경쟁 분석 — 미팅 에이전트/워크플로

조사일: 2026-07-25

## Fellow.app

- **핵심**: 회의 관리(아젠다·1:1) + AI 노트, 봇/무봇 선택, 92개 언어, Ask Fellow — 과거 회의에서 **결정·Action Item 검색**("Meeting Memory Search")
- **2025–26**: AskFellow 에이전트가 문서 생성·이메일 후속·CRM 갱신 자동화. 50+ 연동(Jira, Linear, Asana, Notion 등)
- **가격**: Free · Team $7 · Business $15 · Enterprise $25
- **Action Item→외부 도구**: **Jira 양방향 동기화**(Action Item→이슈, 제목·담당자·기한, 완료 전환). 사용자가 액션에서 이슈를 만드는 **반자동형 — 승인 개념과 가장 가까움**
- **결정 이력**: "결정 검색"은 있으나 **변경 이력·영향 추적 없음**
- 출처: [Jira 연동](https://fellow.ai/integrations/jira) · [가격](https://get-alfred.ai/blog/fellow-pricing)

## Spinach.ai

- **핵심**: "AI Scrum Master" — 스탠드업·스프린트 특화, 100+ 언어
- **Action Item→외부 도구**: 회의 중 언급된 Jira 티켓 자동 링크, **티켓 없는 논의는 새 티켓 '제안'(suggest)** — 제안→확정 흐름이 승인 기반에 근접. Trello·Asana·ClickUp·Linear 지원
- **가격**: Free(무제한 녹음·전사) · Pro $2.90/회의시간(종량제) · Business $19/유저/월
- **결정 이력**: 없음
- 출처: [spinach.ai/pricing](https://www.spinach.ai/pricing)

## Circleback

- **핵심**: 고정밀 노트 + **automations** — 회의 내용을 Slack·HubSpot·Salesforce·Notion·**Linear**·monday에 자동 라우팅. 봇 없는 캡처 지원, Action Item 담당자 제안·완료 추적
- **가격**: Individual $20.83~25 · Team $25~30 (고가 포지셔닝)
- **Action Item→외부 도구**: 자동 실행형 automations — **승인 게이트 없음**
- **결정 이력**: AI 검색으로 과거 결정 표면화 가능, 구조화 이력 없음
- 출처: [circleback.ai](https://circleback.ai/blog/which-tool-ai-meeting-notes)

## Read.ai

- **핵심**: 노트 + 참여도/발화 분석(engagement metrics)
- **가격**: Free(월 5회) · Pro $19.75 · Enterprise $29.75 · Enterprise+ $39.75
- 무단 봇 참여 평판 이슈. 결정 이력 없음
- 출처: [가격](https://meetgeek.ai/blog/read-ai-pricing)

## Acta.ai

- 회의 노트 + 과거 결정 Q&A. 약 $70/월부터 고가. 시장 존재감 미미 — 위협도 낮음
- 출처: [acta.ai/pricing](https://acta.ai/pricing)

## 소결

- 실행 계층의 스펙트럼: **자동 push**(Fireflies·Circleback) < **제안**(Spinach) < **반자동/양방향**(Fellow) — **완전한 승인 워크플로 + GitHub/Linear는 공백**
- "결정 검색"까지는 도달(Fellow·Acta), "결정 변경 이력·영향 추적"은 어디에도 없음
