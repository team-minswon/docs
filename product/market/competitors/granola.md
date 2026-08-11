# Granola

조사일: 2026-08-11

Granola는 회의 봇 없이 사용자의 메모와 기기 오디오를 결합하고, 폴더 단위 질의와 반복 프롬프트로 여러 회의를 활용한다. 구조화 확인 절차 없이도 회의 간 기억을 되찾게 한다는 점에서 HeyMoa의 확인 비용을 직접 압박한다.[^chat]

## 확인된 경쟁 동작

사용자는 한 회의, 선택한 회의, 폴더, 전체 회의를 대상으로 질문할 수 있고 답에서 근거 노트로 이동할 수 있다. 회의 전에는 관련 과거 노트로 준비하고, 회의 중에는 놓친 내용을 물으며, 회의 뒤에는 여러 회의의 주제·결정·할 일을 종합할 수 있다. Basic은 최근 30일, Business와 Enterprise는 전체 기록을 질의 범위로 쓴다.[^chat]

공유·비공개 공간과 폴더는 팀의 회의 기억을 나눈다. 폴더에는 새 노트를 예측해 배치할 수 있고, 결과를 Slack·HubSpot·Attio·Zapier로 자동 게시할 수 있다. Recipes는 결정·할 일·후속 문서 같은 반복 분석을 한 회의나 여러 회의에 재사용한다. 외부 에이전트가 회의 노트·행동·결정을 읽는 MCP 연결도 제공한다.[^folders] [^recipes] [^mcp]

## 참고할 강점과 패턴

잘하는 점은 범위를 먼저 고르게 해 문답의 맥락을 제어하고, 출처를 유지하면서도 별도 정리 노동을 줄인 것이다. 폴더 추천과 재사용 프롬프트는 사용자가 매번 프로젝트 구조를 관리하지 않아도 되는 패턴이다.

## 한계와 차별화 기회

공개 문서에서는 결정 후보의 확정·기각·대체, 상충 결정 해소, 외부 업무의 상태 회수를 확인하지 못했다. Slack이나 CRM으로 결과를 보내는 것은 확인되지만 외부 실행의 완료 결과가 프로젝트 기억을 갱신하는지는 미확인이다. HeyMoa는 사람이 확인한 현재 상태가 낮은 마찰 검색보다 실제로 더 나은지를 증명해야 한다.

## 판단을 뒤집을 신호

Granola가 결정의 현재 상태와 변경 이력, 외부 업무 결과를 자동으로 유지하면서 별도 검토 부담까지 낮추면 HeyMoa의 명시적 확정 단계를 재검토한다.

## 미확인

- 한국어와 한 공간의 다화자 회의 품질
- 회의 간 답변이 최신 결정과 폐기된 결정을 구분하는지
- 외부 자동 게시의 승인·중복 방지·결과 회수 방식

## 참고문헌

[^chat]: Granola, 「Chatting with your meetings」, 공식 도움말, 2026-08-11 확인, https://docs.granola.ai/help-center/getting-more-from-your-notes/chatting-with-your-meetings.
[^folders]: Granola, 「Spaces and folders」, 공식 도움말, 2026-08-11 확인, https://docs.granola.ai/help-center/sharing/folders/spaces-and-folders.
[^recipes]: Granola, 「Recipes」, 공식 도움말, 2026-08-11 확인, https://docs.granola.ai/help-center/getting-more-from-your-notes/recipes.
[^mcp]: Granola, 「MCP」, 공식 도움말, 2026-08-11 확인, https://docs.granola.ai/help-center/sharing/integrations/mcp.
