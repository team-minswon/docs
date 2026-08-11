# INDEX — pm/4-user-stories/

에픽 아래에 스토리와 인수 조건(Given/When/Then)을 둔다. 각 에픽은 FR과 1:1로 대응한다. **구현을 마친 스토리도 회귀 기준으로 유지**한다.

형식: `US-{에픽}.{번호}` — 번호 영구 불변. 페르소나 정의는 [1-vision/target-users.md](../1-vision/target-users.md).

| 파일 | 에픽 | FR | 상태 |
|---|---|---|---|
| [README.md](README.md) | — | 에픽 전체 표 + 작성 규칙 | 진입점 |
| [e1-onboarding-workspace.md](e1-onboarding-workspace.md) | E1 온보딩·워크스페이스 | FR-1 | ✅ |
| [e2-recording-transcription.md](e2-recording-transcription.md) | E2 회의 녹음·실시간 전사 | FR-2 | ✅ (일부 📋) |
| [e3-summary-archive.md](e3-summary-archive.md) | E3 요약·회의 아카이브 | FR-3 | ✅ |
| [e4-shared-chatbot.md](e4-shared-chatbot.md) | E4 공유 챗봇 | FR-4 | ✅→🔧 |
| [e5-personal-chatbot.md](e5-personal-chatbot.md) | E5 개인 챗봇 | FR-5 | ✅ |
| [e6-integrations-approval.md](e6-integrations-approval.md) | E6 도구 연동·승인 실행 | FR-6 | ✅ (일부 📋) |
| [e7-notifications.md](e7-notifications.md) | E7 초대·알림 | FR-7 | ✅→🔧 |
| [e8-project-memory.md](e8-project-memory.md) | E8 프로젝트 기억 | FR-8·9 | 📋 MVP 3~5 |
| [e9-pre-meeting-brief.md](e9-pre-meeting-brief.md) | E9 회의 전 브리핑 | FR-10 | 📋 MVP 3 |

---

> **인덱스 갱신 의무** — 이 폴더의 문서를 추가·이동·삭제·개명하면 **같은 커밋에서** 위 표를 고친다. 상위 폴더 INDEX의 항목 수·설명도 함께 본다. 규칙: [AGENTS.md](../../../AGENTS.md)
