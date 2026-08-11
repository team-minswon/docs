# Google Meet · Gemini · Workspace

조사일: 2026-08-11

Google은 Meet의 회의 노트를 Docs와 Drive의 공유 지식으로 연결한다. 2026년에는 회의 중 결정 상태를 구분하고 Drive Projects를 지속 갱신되는 지식 기반으로 확장해, 회의 결과와 프로젝트 기억 양쪽에서 경쟁선을 높였다.[^customize] [^drive-projects]

## 확인된 경쟁 동작

`Take notes for me`는 회의 노트를 Docs로 만들고 공유한다. 2026년 4월 업데이트는 회의 중 Summary·Decisions·Next steps·Details를 나눠 보여 주고, 결정을 `Aligned`, `Needs further discussion`, `Disagreed`, `Shelved`로 분류한다. 결정 상태 기능은 처음에는 영어만 지원한다고 Google이 밝혔다.[^take-notes] [^customize]

Meet의 `Ask Gemini`는 회의 중 요약, 핵심 내용, 결정, 할 일을 묻거나 놓친 내용을 따라잡게 한다. 각 사용자의 대화는 비공개이며 자막, 권한이 있는 Workspace 자료, 웹을 맥락으로 쓸 수 있다. 출시 시점에는 영어만 지원했다.[^ask-meet]

Drive Projects는 공유 자료를 계속 최신 상태로 유지하는 지식 기반과 지속 대화 기록을 제공하며 Drive·Workspace·웹을 함께 검색한다. 권한은 기존 Workspace 접근 제어를 따른다. Meet 관리자는 노트·녹화·전사를 시작하기 전에 참석자의 명시적 동의를 요구하도록 설정할 수 있다.[^drive-projects] [^consent]

## 참고할 강점과 패턴

잘하는 점은 회의 산출물을 새 저장소에 복제하지 않고 기존 문서·권한·검색 흐름에 넣는 것이다. 결정마다 합의 여부를 구분하는 방식과 참석자 동의를 관리자 정책으로 강제하는 방식도 참고할 만하다.

## 한계와 차별화 기회

공식 문서에서 결정 상태가 여러 회의에 걸쳐 하나의 현재 상태로 유지되는지, 이전 결정을 무엇이 대체했는지, 외부 업무 실행 결과가 다음 회의로 돌아오는지는 확인하지 못했다. HeyMoa는 원 발화와 변경 이유를 가진 장기 상태, 한국어 대면 환경, 외부 결과 환류를 한 흐름으로 검증할 수 있다.

## 판단을 뒤집을 신호

Google이 Meet의 결정 상태를 Drive Projects의 장기 항목으로 유지하고, Workspace 밖 업무 실행과 결과 회수까지 연결하며 한국어를 지원하면 프로젝트 기억과 독립 배포 전략을 재판정한다.

## 미확인

- 한국어에서 결정 상태와 고급 노트 섹션의 제공 시점과 품질
- 여러 회의의 상충 결정을 합치거나 대체하는 규칙
- Workspace 밖 도구에 대한 승인된 쓰기와 결과 환류

## 참고문헌

[^take-notes]: Google, 「Take notes for me in Google Meet」, 공식 도움말, 2026-08-11 확인, https://support.google.com/meet/answer/14754931.
[^customize]: Google Workspace Updates, 「New ways to customize AI-generated meeting notes」, 공식 업데이트, 2026-04-30, 2026-08-11 확인, https://workspaceupdates.googleblog.com/2026/04/new-ways-to-customize-ai-generated-meeting-notes.html.
[^ask-meet]: Google Workspace Updates, 「Ask Gemini in Google Meet」, 공식 업데이트, 2025-09, 2026-08-11 확인, https://workspaceupdates.googleblog.com/2025/09/ask-gemini-in-google-meet.html.
[^drive-projects]: Google Workspace Updates, 「Ask Gemini in Drive now generally available」, 공식 업데이트, 2026-04, 2026-08-11 확인, https://workspaceupdates.googleblog.com/2026/04/ask-gemini-in-drive-now-generally-available.html.
[^consent]: Google Workspace Updates, 「Require explicit consent for AI notes, recordings and transcripts in Google Meet」, 공식 업데이트, 2026-04, 2026-08-11 확인, https://workspaceupdates.googleblog.com/2026/04/require-explicit-consent-for-take-notes-with-Gemini-recordings-and-transcripts-in-Google-Meet.html.
