# 4-user-stories — 유저 스토리

> 파일 목록: [INDEX.md](INDEX.md) — 문서를 추가·이동·삭제하면 INDEX.md를 같은 커밋에서 갱신한다.

에픽 → 스토리 → 인수 조건(Given/When/Then). FR 체계([functional-requirements.md](../2-product/functional-requirements.md))와 1:1 대응.

| 에픽 | 문서 | FR | 상태 |
|---|---|---|---|
| E1 온보딩·워크스페이스 | [e1-onboarding-workspace.md](e1-onboarding-workspace.md) | FR-1 | ✅ |
| E2 회의 녹음·실시간 전사 | [e2-recording-transcription.md](e2-recording-transcription.md) | FR-2 | ✅ (일부 📋) |
| E3 요약·회의 아카이브 | [e3-summary-archive.md](e3-summary-archive.md) | FR-3 | ✅ |
| E4 공유 챗봇 | [e4-shared-chatbot.md](e4-shared-chatbot.md) | FR-4 | ✅→🔧 |
| E5 개인 챗봇 | [e5-personal-chatbot.md](e5-personal-chatbot.md) | FR-5 | ✅ |
| E6 도구 연동·승인 실행 | [e6-integrations-approval.md](e6-integrations-approval.md) | FR-6 | ✅ (일부 📋) |
| E7 초대·알림 | [e7-notifications.md](e7-notifications.md) | FR-7 | ✅→🔧 |
| E8 프로젝트 기억 | [e8-project-memory.md](e8-project-memory.md) | FR-8·9 | 📋 |

페르소나: **진행자**(시작자) · **멤버**(뷰어) · **ADMIN** · **신규 합류자** — 정의: [target-users.md](../1-vision/target-users.md)

## 작성 규칙

- 형식: `US-{에픽}.{번호}` — 번호 영구 불변. "{페르소나}로서, {행동}하고 싶다. {이유}."
- 인수 조건은 Given/When/Then. 구현 완료 스토리도 회귀 기준으로 유지.
- 새 스토리는 스프린트 계획 시 해당 에픽 파일에 추가. 에픽이 새로 필요하면 E번호를 증가시키고 이 표에 등록.
- 스프린트 검증에서 발견된 UX 결함은 해당 스토리에 "검증 메모"로 부기.
