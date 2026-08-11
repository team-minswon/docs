# Fireflies.ai

조사일: 2026-08-11

Fireflies는 회의 전 브리핑, 회의 중 실시간 제안과 분류, 회의 후 외부 업무 생성을 연결한다. HeyMoa의 실시간 시각화·선제 지원·외부 실행 축과 동시에 겹치므로 2026년 새 감시 대상으로 선정했다.[^live-assist] [^prep]

## 확인된 경쟁 동작

Live Assist는 봇이나 데스크톱·Chrome의 봇 없는 캡처에서 실시간 전사와 노트를 보여 준다. 놓친 내용 따라잡기, 할 일, 동적으로 제안되는 주제, 시간 표시가 있는 구조화 노트를 회의 중 제공한다. Topic Tracker는 정한 키워드를 전사 전체에서 표시하고, 사용자 정의 AI Skill은 한 회의나 여러 회의의 요약·인사이트를 반복 실행할 수 있다.[^live-assist] [^topics] [^skills]

Meeting Prep은 반복 회의 한 시간 전에 이전 회의의 핵심 내용, 미완료 할 일, 결정을 이메일로 보낸다. 회의 후 Asana 연동은 할 일을 자동 생성·배정하고, Jira 연동은 담당자와 녹화 링크가 있는 이슈를 만든다. Jira 연결은 단방향이며 Fireflies에서 항목을 고쳐도 Jira 이슈는 갱신되지 않는다고 공식 문서가 명시한다.[^prep] [^asana] [^jira]

## 참고할 강점과 패턴

잘하는 점은 회의 단계마다 다른 개입을 제공하는 것이다. 이전 회의의 열린 일을 회의 전에 밀어 주고, 회의 중에는 주제와 할 일을 시각화하며, 회의 뒤에는 조건에 맞는 외부 업무를 만든다. 특히 단방향 연동의 한계를 명시한 문서는 HeyMoa가 결과 환류를 별도 책임으로 설계해야 함을 보여 준다.

## 한계와 차별화 기회

키워드 표시와 여러 회의 분석은 확인되지만 프로젝트의 현재 결정과 대체 이력을 관리한다는 근거는 없다. Asana·Jira 업무 생성은 강한 실행 기능이지만 결과 상태를 원 회의로 돌려주는 완결된 흐름은 확인하지 못했다. HeyMoa는 사람이 확정한 장기 상태와 양방향 결과 환류에 집중할 수 있다.

## 판단을 뒤집을 신호

Fireflies가 여러 회의의 결정을 현재 상태로 합치고, Jira·Asana의 변경 결과를 원 결정과 다음 회의 브리핑에 반영하면 실시간 지원과 실행 환류 양쪽의 차별화를 재판정한다.

## 미확인

- 한국어 실시간 주제 분류와 대면 다화자 품질
- 외부 업무 자동 생성 전 승인 단위와 중복 방지
- Asana를 포함한 각 연동의 결과 회수 여부
- 충돌하는 결정을 감지하거나 대체 관계로 유지하는지

## 참고문헌

[^live-assist]: Fireflies.ai, 「Live Assist: real-time notes and suggestions」, 공식 가이드, 2026-08-11 확인, https://guide.fireflies.ai/articles/6032274417-learn-about-fireflies-live-assist-get-real-time-suggestions-answers-and-notes-live-during-the-meeting.
[^prep]: Fireflies.ai, 「Meeting Prep: get briefed before every meeting」, 공식 가이드, 2026-07-22, 2026-08-11 확인, https://guide.fireflies.ai/articles/3878280311-meeting-prep-get-briefed-before-every-meeting.
[^topics]: Fireflies.ai, 「How to set up Topic Tracker」, 공식 가이드, 2026-08-11 확인, https://guide.fireflies.ai/articles/4873296231-How%2Bto%2BSet%2BUp%2BTopic%2BTracker%2Bon%2BFireflies.
[^skills]: Fireflies.ai, 「Build your own AI Skill」, 공식 가이드, 2026-08-11 확인, https://guide.fireflies.ai/articles/4941026890-build-your-own-ai-skill-to-automate-meeting-workflows-summaries-and-insights.
[^asana]: Fireflies.ai, 「How to integrate Asana with Fireflies」, 공식 가이드, 2026-08-11 확인, https://guide.fireflies.ai/articles/1901313269-how-to-integrate-asana-with-fireflies.
[^jira]: Fireflies.ai, 「How to integrate Jira with Fireflies」, 공식 가이드, 2026-08-11 확인, https://guide.fireflies.ai/articles/6214483081-how-to-integrate-jira-with-fireflies.
