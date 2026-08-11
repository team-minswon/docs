# INDEX — pm/2-product/feature-specs/

**FR과 코드 사이의 층.** FR이 "무엇을 만드는가"의 좌표계라면, 여기는 그 기능이 *누구의 어떤 문제를 푸는지*와 *어떻게 동작하는지*를 담는다. 작성 규격·상세화 기준: [README.md](README.md)

| 파일 | FR | 담는 것 | 이럴 때 읽는다 |
|---|---|---|---|
| [README.md](README.md) | — | **작성 규격** · 상세화 기준 · 우선순위 4단계 정의 | 명세를 쓰기 전에 **반드시** |
| [01-workspace-and-notes.md](01-workspace-and-notes.md) | FR-1 · FR-7 | 계정·워크스페이스·계층 · **노트 삭제 + 연쇄 범위** · 이메일 초대 | 데이터 소유 경계를 판단할 때 |
| [02-recording-transcription.md](02-recording-transcription.md) | FR-2 | 조작권 · 전사 스트림 · auto-follow · 쉬는 시간 · 화자 분리(❌) | 녹음·전사 동작 규칙 |
| [03-analysis-summary.md](03-analysis-summary.md) | FR-3 | 종료 · 분석 잡 · 요약 3종 · **Action Item 편집(❌ 베타 차단)** · 아카이브 | 회의 종료 후 흐름 |
| [04-chatbots.md](04-chatbots.md) | FR-4 · FR-5 | 공유·개인 챗봇 대조 · ACTIVE 게이트 · 입력 잠금 · **chatKind 결함(🔧)** | 대화 표면 규칙 |
| [05-integrations-approval.md](05-integrations-approval.md) | FR-6 | 연동 · 조회/쓰기 · 승인·기록 · 명의 트레이드오프 · **Slack 제외(❌)** | 외부 도구 실행 |
| [06-project-memory.md](06-project-memory.md) | FR-8 · FR-9 | **Action Item 구조화·확정·프로젝트 재열람 · 베타 계측** — 제품의 본체 | **프로젝트 기억을 다룰 때 필수** |
| [07-meeting-assist.md](07-meeting-assist.md) | FR-10 | **실시간 정리 · 자율 준비(끼어들지 않는 Agent) · 선택적 개입 3조건** — 차별화의 실체 | **제품 방향을 이해할 때** · 회의 중 표면을 설계할 때 |

## 아직 없는 것

| 예정 파일 | FR | 언제 쓰나 |
|---|---|---|
| `08-external-context.md` | FR-11 외부 맥락 수집 | 착수 시. **대상 도구 우선순위를 설문 결과로 정하기로 했으므로** 지금 쓰면 추측이 정본이 된다 |

---

> **인덱스 갱신 의무** — 이 폴더의 문서를 추가·이동·삭제·개명하면 **같은 커밋에서** 위 표를 고친다. 상위 폴더 INDEX의 항목 수·설명도 함께 본다. 규칙: [AGENTS.md](../../../../AGENTS.md)
