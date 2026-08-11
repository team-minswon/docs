# 3-screens — 프론트엔드 화면 구성

> 파일 목록: [INDEX.md](INDEX.md) — 문서를 추가·이동·삭제하면 INDEX.md를 같은 커밋에서 갱신한다.

heymoa-web 화면을 제품 관점에서 정의하는 정본이다. 디자인 토큰·비주얼은 `heymoa-web/DESIGN.md`(ElevenLabs 에디토리얼), 렌더링·상태 경계는 `heymoa-web/docs/frontend-architecture.md`가 정본이다. **이 폴더에서는 각 화면이 해야 할 일과 수용 기준을 다룬다.**

## 화면 인벤토리

| # | 표면 | 문서 | 상태 |
|---|---|---|---|
| S1 | 로그인 (Google) | [workspace-shell.md](workspace-shell.md) | ✅ |
| S2 | 워크스페이스 셸 (사이드바) | [workspace-shell.md](workspace-shell.md) | ✅ |
| S3 | 노트 허브 (목록+필터 칩) | [workspace-shell.md](workspace-shell.md) | ✅ |
| S4 | 노트 상세 side 뷰 | [note-detail.md](note-detail.md) | ✅ |
| S5 | 노트 상세 full 뷰 (전사/요약 탭) | [note-detail.md](note-detail.md) | ✅ |
| S6 | 녹음 컨트롤 (시작자) | [note-detail.md](note-detail.md) | ✅ |
| S7 | 공유 챗봇 패널 | [chatbots.md](chatbots.md) | ✅ |
| S8 | 개인 챗봇 플로팅 | [chatbots.md](chatbots.md) | ✅ |
| S9 | 도구 승인 카드 | [approvals-and-integrations.md](approvals-and-integrations.md) | ✅ |
| S10 | 연동 설정 | [approvals-and-integrations.md](approvals-and-integrations.md) | ✅ |
| S11 | 멤버 탭 | [members-and-invites.md](members-and-invites.md) | ✅ |
| S12 | 알림 벨 | [members-and-invites.md](members-and-invites.md) | ✅ |
| S13 | /invite 랜딩 | [members-and-invites.md](members-and-invites.md) | 🔧 MVP 2 |
| S14 | 종료 후 확인 화면 (Action Item 확정) | [note-detail.md](note-detail.md) | **🔧 MVP 2** |
| S15 | 개입 제안 배너 | [future-surfaces.md](future-surfaces.md) | 📋 MVP 4 |
| S16 | 이력 질의 답변 뷰 (근거 링크) | [future-surfaces.md](future-surfaces.md) | 📋 MVP 3~4 |
| **S17** | **프로젝트 Action Item 목록** | [project-action-items.md](project-action-items.md) | **🔧 MVP 2** |

## 화면 이동 맵

```mermaid
flowchart LR
    S1[S1 로그인] --> S2[S2 워크스페이스 셸]
    S2 --> S3[S3 노트 허브]
    S3 -->|행 선택| S4[S4 노트 side]
    S4 -->|확장| S5[S5 노트 full]
    S5 --- S6[S6 녹음 컨트롤]
    S5 --- S7[S7 공유 챗봇]
    S2 -.글로벌.-> S8[S8 개인 챗봇]
    S7 & S8 --> S9[S9 승인 카드]
    S2 -->|설정| S10[S10 연동] & S11[S11 멤버]
    S2 -.상단.-> S12[S12 알림 벨]
    S12 -.초대 이메일.-> S13[S13 /invite]
    S5 -.MVP 3.-> S14[S14 확정 UI]
    S5 -.MVP 4.-> S15[S15 개입 배너]
    S8 -.MVP 3.-> S16[S16 이력 답변 뷰]
```

## 공통 UX 규칙 (frontend-architecture 요약)

- 화면당 "지금 입력 가능한 챗봇"은 항상 하나 — 회의 중엔 공유 챗봇, 종료 후엔 개인 챗봇(노트 스코프)이 주인공
- 스켈레톤은 사용자가 기다리는 단위(목록·전사·메타)별로. route 전체 스피너 금지
- mutation 중 관련 컨트롤 일괄 비활성 + 폭 보존 스피너
- 내부 구현 상태(세션 번호·폴링)를 사용자에게 노출하지 않는다
- 유저플로우: [4-user-flows 문서](user-flows.md)

## 갱신 규칙

- 새 화면은 인벤토리에 S번호 부여 후 해당 문서(또는 신규 파일)에 섹션 추가
- 디자인 산출물(mvp.pen)이 갱신되면 이 폴더의 수용 기준과 대조 (v5 기준: APP-152~157·162 반영)
