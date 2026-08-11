# INDEX — pm/3-screens/

heymoa-web 화면을 제품 관점에서 정의하는 **정본**이다. 이 폴더는 각 화면이 해야 할 일과 수용 기준을 다룬다. 디자인 토큰·비주얼은 `heymoa-web/DESIGN.md`, 렌더링·상태 경계는 `heymoa-web/docs/frontend-architecture.md`가 정본이다.

| 파일 | 표면 | 내용 | 상태 |
|---|---|---|---|
| [README.md](README.md) | — | 화면 인벤토리 S1~S17 전체 표 | 진입점 |
| [workspace-shell.md](workspace-shell.md) | S1~S3 | 로그인 · 워크스페이스 셸 · 노트 허브 | ✅ |
| [note-detail.md](note-detail.md) | S4~S6 · **S14** | 노트 상세 side/full 뷰 · 녹음 컨트롤 · **종료 후 확인** | ✅ / 🔧 |
| [project-action-items.md](project-action-items.md) | **S17** | **프로젝트 Action Item 목록** (회의를 가로지름) | 🔧 MVP 2 |
| [chatbots.md](chatbots.md) | S7~S8 | 공유 챗봇(노트 소속) · 개인 챗봇(스코프) | ✅ |
| [approvals-and-integrations.md](approvals-and-integrations.md) | S9~S10 | 도구 승인 카드 · 연동 설정 | ✅ |
| [members-and-invites.md](members-and-invites.md) | S11~S13 | 멤버 탭 · 알림 벨 · `/invite` 랜딩 | ✅ / 🔧 |
| [future-surfaces.md](future-surfaces.md) | S15~S16 | 미래 표면 — 개입 배너 · 이력 질의 뷰 | 📋 MVP 4 |
| [user-flows.md](user-flows.md) | — | **Job Story J1~J8 → Flow 1~3** (근거 기반) | — |

---

> **인덱스 갱신 의무** — 이 폴더의 문서를 추가·이동·삭제·개명하면 **같은 커밋에서** 위 표를 고친다. 상위 폴더 INDEX의 항목 수·설명도 함께 본다. 규칙: [AGENTS.md](../../../AGENTS.md)
