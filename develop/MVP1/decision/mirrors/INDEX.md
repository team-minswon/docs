# Repository mirror

> 갱신일 2026-07-28

이 디렉터리는 생성물이다. `current/` 본문을 직접 수정하지 않는다.

- [catalog.json](catalog.json): 전역 APP 계층과 문서
- [latest.json](latest.json): Git/Linear checkpoint

## 저장소

| service | issues | files | source SHA |
|---|---:|---:|---|
| ai | 30 | 74 | `dffa8de222475ae8c7ad013e6ac6b595473c10c2` |
| server | 23 | 46 | `590643d7790168d857c73932da0f137d340f07c7` |
| web | 26 | 71 | `bfd2efa3bc379d1541786c6b8588df80607c72de` |

## APP 계층

- `APP-102` 오프라인 회의 중심 MVP (기획 v2): [ai/goal-prompt.md](current/ai/APP-102/goal-prompt.md), [ai/report.md](current/ai/APP-102/report.md), [ai/spec.md](current/ai/APP-102/spec.md)
  - `APP-104` 연동 워크스페이스 스코프 재작업 (개인 OAuth → 워크스페이스 자산): [server/plan.md](current/server/APP-104/plan.md), [server/spec.md](current/server/APP-104/spec.md)
  - `APP-105` 노트 공유 챗봇 — 도메인 + 입력 잠금 + SSE 중계: [server/plan.md](current/server/APP-105/plan.md), [server/spec.md](current/server/APP-105/spec.md)
  - `APP-106` 개인 챗봇 — 활성 세션 + 컨텍스트 스코프: [server/plan.md](current/server/APP-106/plan.md), [server/spec.md](current/server/APP-106/spec.md)
  - `APP-107` 도구 승인 중계 — SSE 승인 이벤트 + 승인 응답 API: [server/plan.md](current/server/APP-107/plan.md), [server/spec.md](current/server/APP-107/spec.md)
  - `APP-108` agent 도구 레지스트리 + 노트 검색 도구 3종: [ai/decisions.md](current/ai/APP-108/decisions.md), [ai/spec.md](current/ai/APP-108/spec.md)
  - `APP-110` 계약 반영 — openapi3.yml 갱신 + orval + MSW 상태 목: [web/codex-review-app-110.md](current/web/APP-110/codex-review-app-110.md), [web/generated-api-map.md](current/web/APP-110/generated-api-map.md), [web/linear-rearrangement-2026-07-23.md](current/web/APP-110/linear-rearrangement-2026-07-23.md), [web/plan-web-contract-sync-and-v4.md](current/web/APP-110/plan-web-contract-sync-and-v4.md), [web/plan.md](current/web/APP-110/plan.md), [web/spec-web-contract-sync-and-v4.md](current/web/APP-110/spec-web-contract-sync-and-v4.md), [web/spec.md](current/web/APP-110/spec.md)
  - `APP-111` 회의 종료 + 분석 결과 UI (전사/요약 탭): [web/codex-review-app-111.md](current/web/APP-111/codex-review-app-111.md), [web/plan.md](current/web/APP-111/plan.md), [web/spec.md](current/web/APP-111/spec.md)
  - `APP-112` 공유 챗봇 UI — ACTIVE 게이트·입력 잠금·아카이브 타임라인: [web/codex-review-app-112.md](current/web/APP-112/codex-review-app-112.md), [web/plan.md](current/web/APP-112/plan.md), [web/spec.md](current/web/APP-112/spec.md)
  - `APP-113` 개인 챗봇 UI — 글로벌 플로팅·스코프·SSE 스트리밍: [web/codex-review-app-113.md](current/web/APP-113/codex-review-app-113.md), [web/plan.md](current/web/APP-113/plan.md), [web/spec.md](current/web/APP-113/spec.md)
  - `APP-114` 도구 승인 UX — 승인 카드·관전자 대기 표시: [web/codex-review-app-114.md](current/web/APP-114/codex-review-app-114.md), [web/plan.md](current/web/APP-114/plan.md), [web/spec.md](current/web/APP-114/spec.md)
  - `APP-115` 워크스페이스 연동 설정 UI (ADMIN 연결/해제): [web/codex-review-app-115.md](current/web/APP-115/codex-review-app-115.md), [web/plan.md](current/web/APP-115/plan.md), [web/spec.md](current/web/APP-115/spec.md)
  - `APP-116` 알림 벨 (초대 수락/거절 인라인): [web/codex-review-app-116.md](current/web/APP-116/codex-review-app-116.md), [web/plan.md](current/web/APP-116/plan.md), [web/spec.md](current/web/APP-116/spec.md)
  - `APP-117` 설정 멤버 탭 (멤버 목록 + 초대 관리): [web/codex-review-app-117.md](current/web/APP-117/codex-review-app-117.md), [web/plan.md](current/web/APP-117/plan.md), [web/spec.md](current/web/APP-117/spec.md)
  - `APP-120` 회의 상태 머신 재작업 — PAUSED + 시작자 단독 조작권: [server/plan.md](current/server/APP-120/plan.md), [server/spec.md](current/server/APP-120/spec.md)
  - `APP-121` AI 내부 조회 API — 워크스페이스 노트 목록 + 노트 컨텍스트: [server/plan.md](current/server/APP-121/plan.md), [server/spec.md](current/server/APP-121/spec.md)
  - `APP-122` internal API 인증 경계 — 공유 시크릿 검증 (전 /internal/* 경로): [server/plan.md](current/server/APP-122/plan.md), [server/spec.md](current/server/APP-122/spec.md)
  - `APP-129` 프롬프트·평가 Langfuse 이관: [ai/plan.md](current/ai/APP-129/plan.md)
    - `APP-131` 평가 Langfuse 데이터셋·스코어 이관: [ai/artifact.html](current/ai/APP-131/artifact.html), [ai/decisions.md](current/ai/APP-131/decisions.md), [ai/plan.md](current/ai/APP-131/plan.md), [ai/spec.md](current/ai/APP-131/spec.md)
    - `APP-132` trace ↔ 프롬프트 버전 링크: [ai/artifact.html](current/ai/APP-132/artifact.html), [ai/decisions.md](current/ai/APP-132/decisions.md), [ai/plan.md](current/ai/APP-132/plan.md)
  - `APP-144` API 맥락 맵 + shadcn 매핑표: [web/api-surface.md](current/web/APP-144/api-surface.md), [web/codex-review-app-144.md](current/web/APP-144/codex-review-app-144.md), [web/plan.md](current/web/APP-144/plan.md), [web/spec.md](current/web/APP-144/spec.md)
  - `APP-145` mvp.pen v4 계약 정합성 감사 (에이전트 6개 병렬): [web/codex-review-app-145.md](current/web/APP-145/codex-review-app-145.md), [web/design-decisions-v4.md](current/web/APP-145/design-decisions-v4.md), [web/integrations-notifications-members.md](current/web/APP-145/integrations-notifications-members.md), [web/meeting-end-summary.md](current/web/APP-145/meeting-end-summary.md), [web/note-hub-side-panel.md](current/web/APP-145/note-hub-side-panel.md), [web/personal-chat.md](current/web/APP-145/personal-chat.md), [web/plan.md](current/web/APP-145/plan.md), [web/shared-chat.md](current/web/APP-145/shared-chat.md), [web/spec.md](current/web/APP-145/spec.md), [web/tool-approval.md](current/web/APP-145/tool-approval.md)
  - `APP-152` mvp.pen v5 — 전체 화면 재디자인: [web/design-decisions.md](current/web/APP-152/design-decisions.md), [web/plan.md](current/web/APP-152/plan.md), [web/spec.md](current/web/APP-152/spec.md), [web/v5-spec-notes.md](current/web/APP-152/v5-spec-notes.md)
  - `APP-153` 디자인 토큰·공용 셸 정합 (DESIGN.md 제품편): [web/plan.md](current/web/APP-153/plan.md), [web/spec.md](current/web/APP-153/spec.md)
  - `APP-154` 워크스페이스 셸 — 좌측 사이드바 재구성: [web/plan.md](current/web/APP-154/plan.md), [web/spec.md](current/web/APP-154/spec.md)
  - `APP-155` 노트 상세 재디자인: [web/plan.md](current/web/APP-155/plan.md), [web/spec.md](current/web/APP-155/spec.md)
  - `APP-156` 챗봇 2종 재구성 + MSW 응답 풀: [web/plan.md](current/web/APP-156/plan.md), [web/spec.md](current/web/APP-156/spec.md)
  - `APP-157` 알림 표면 재배치: [web/plan.md](current/web/APP-157/plan.md), [web/spec.md](current/web/APP-157/spec.md)
  - `APP-162` 노트 허브 목록 행 flat 재구성 + 필터 칩: [web/plan.md](current/web/APP-162/plan.md), [web/spec.md](current/web/APP-162/spec.md)
  - `APP-76` agent 채팅 루프 — SSE · checkpointer · profile · 이벤트 매핑: [ai/decisions.md](current/ai/APP-76/decisions.md), [ai/plan.md](current/ai/APP-76/plan.md), [ai/spec.md](current/ai/APP-76/spec.md)
  - `APP-78` 전사 임베딩 적재 (pgvector): [ai/decisions.md](current/ai/APP-78/decisions.md), [ai/spec.md](current/ai/APP-78/spec.md)
  - `APP-79` 쓰기 도구 승인 흐름 + 외부 도구 실행 (Linear·GitHub): [ai/decisions.md](current/ai/APP-79/decisions.md), [ai/spec.md](current/ai/APP-79/spec.md)
    - `APP-247` 외부 도구가 대상(팀·프로젝트·레포)을 조회할 수 없다: [ai/plan.md](current/ai/APP-247/plan.md), [ai/spec.md](current/ai/APP-247/spec.md)
- `APP-135` harness v2 — commit 전 리뷰 skill · merge 전 애니메이션 아티팩트 skill: [ai/dogfood.md](current/ai/APP-135/dogfood.md), [ai/plan.md](current/ai/APP-135/plan.md), [ai/spec.md](current/ai/APP-135/spec.md)
- `APP-140` 규약 검사를 로컬 hook으로 앞당김: [ai/artifact.html](current/ai/APP-140/artifact.html), [ai/decisions.md](current/ai/APP-140/decisions.md), [ai/plan.md](current/ai/APP-140/plan.md)
- `APP-141` 이슈 생성 워크플로우 skill 정의: [ai/plan.md](current/ai/APP-141/plan.md), [ai/spec.md](current/ai/APP-141/spec.md)
- `APP-146` 문서화 테스트 결과 OpenAPI 스펙 품질 교정 (bare object 제거 + AppError 추출): [server/spec.md](current/server/APP-146/spec.md)
- `APP-149` 실물 임베딩 기반 검색 품질 eval 테스트: [ai/plan.md](current/ai/APP-149/plan.md)
- `APP-150` ragas 기반 생성 품질(faithfulness·answer relevancy) eval 도입: [ai/artifact.html](current/ai/APP-150/artifact.html), [ai/decisions.md](current/ai/APP-150/decisions.md), [ai/plan.md](current/ai/APP-150/plan.md), [ai/spec.md](current/ai/APP-150/spec.md)
- `APP-151` 하네스 자기개선 루프 1단계 — 세션 재할당 워커와 codex 리뷰 findings 원장: [ai/artifact.html](current/ai/APP-151/artifact.html), [ai/plan.md](current/ai/APP-151/plan.md), [ai/spec.md](current/ai/APP-151/spec.md)
- `APP-161` 분석 callbackUrl 경로·analysisId를 계약과 일치 검증: [ai/artifact.html](current/ai/APP-161/artifact.html), [ai/decisions.md](current/ai/APP-161/decisions.md), [ai/plan.md](current/ai/APP-161/plan.md), [ai/spec.md](current/ai/APP-161/spec.md)
- `APP-163` 하네스 work 전후를 세션 skill로 이관해 LINEAR_API_KEY 의존 제거: [ai/plan.md](current/ai/APP-163/plan.md)
- `APP-165` work 루프의 이슈 선점 — 동시 실행 시 중복 처리 방지: [ai/artifact.html](current/ai/APP-165/artifact.html), [ai/decisions.md](current/ai/APP-165/decisions.md), [ai/plan.md](current/ai/APP-165/plan.md), [ai/spec.md](current/ai/APP-165/spec.md)
- `APP-166` heymoa-server 커버리지 갭 테스트 보강 (kover 도입 + 핵심 분기): [server/codex-review-app-166.md](current/server/APP-166/codex-review-app-166.md), [server/plan.md](current/server/APP-166/plan.md), [server/spec.md](current/server/APP-166/spec.md)
- `APP-168` harness-workflow-engineer 직군과 워크플로 skill 4종, 하네스 v003 승격: [ai/artifact.html](current/ai/APP-168/artifact.html), [ai/decisions.md](current/ai/APP-168/decisions.md), [ai/plan.md](current/ai/APP-168/plan.md), [ai/spec.md](current/ai/APP-168/spec.md)
- `APP-170` 채팅 SSE keepalive comment 발행 (승인 대기 중 스트림 유지): [ai/artifact.html](current/ai/APP-170/artifact.html), [ai/decisions.md](current/ai/APP-170/decisions.md), [ai/plan.md](current/ai/APP-170/plan.md)
- `APP-171` 계약 파일명 갱신과 정합 테스트 복구: [ai/artifact.html](current/ai/APP-171/artifact.html), [ai/decisions.md](current/ai/APP-171/decisions.md), [ai/plan.md](current/ai/APP-171/plan.md)
- `APP-178` 규약 hook이 하네스 원장 커밋과 통합 브랜치를 막는 문제: [ai/artifact.html](current/ai/APP-178/artifact.html), [ai/decisions.md](current/ai/APP-178/decisions.md), [ai/plan.md](current/ai/APP-178/plan.md), [ai/spec.md](current/ai/APP-178/spec.md)
- `APP-191` heymoa-web 런타임 견고성 (DataBoundary·suspense 전환) + AGENTS.md 컨벤션 정비: [web/plan.md](current/web/APP-191/plan.md), [web/spec.md](current/web/APP-191/spec.md)
- `APP-192` heymoa-ai prod 배포 구성과 CD 파이프라인: [ai/spec.md](current/ai/APP-192/spec.md)
- `APP-195` 분석 요청 세그먼트 검증의 행 단위 완화: [ai/artifact.html](current/ai/APP-195/artifact.html), [ai/spec.md](current/ai/APP-195/spec.md)
- `APP-199` 최초 응답 시간 메트릭 (분석 첫 섹션·채팅 첫 토큰): [ai/spec.md](current/ai/APP-199/spec.md)
- `APP-200` heymoa-web 에이전트 하네스 구축 — AGENTS.md 분할 + rule/skill/hook: [web/spec.md](current/web/APP-200/spec.md)
- `APP-203` SSE 스트리밍 품질의 시나리오 기반 회귀 테스트: [ai/artifact.html](current/ai/APP-203/artifact.html), [ai/spec.md](current/ai/APP-203/spec.md)
- `APP-205` 인증 만료 시 token refresh 무한 루프 — 세션 게이트 + 전역 재시도 정책: [web/plan.md](current/web/APP-205/plan.md), [web/spec.md](current/web/APP-205/spec.md)
- `APP-206` heymoa-server CloudWatch 도입 — 로그 감량 후 측정·수집: [server/plan.md](current/server/APP-206/plan.md)
- `APP-207` 챗봇 패널 스크롤 안 됨 — ScrollArea에 min-h-0 누락: [web/plan.md](current/web/APP-207/plan.md)
- `APP-208` 노트 full 화면에서 사이드바 프로젝트 선택이 안 먹힘: [web/plan.md](current/web/APP-208/plan.md)
- `APP-209` v5 SPEC 드리프트 — radius 스케일·상단바 64·트레이 464·폐기된 그림자 복귀: [web/spec.md](current/web/APP-209/spec.md)
- `APP-21` Project 도메인 및 CRUD API 구현: [server/plan.md](current/server/APP-21/plan.md), [server/spec.md](current/server/APP-21/spec.md)
- `APP-213` mvp.pen v1 재구성 — 전 페이지·모달·예외 상황을 현재 상태 하나로: [web/spec.md](current/web/APP-213/spec.md)
- `APP-217` 프로덕션에서 분석 디스패치가 100% 실패한다 — heymoa-ai가 400 "body: Field required"를 돌려준다: [server/plan.md](current/server/APP-217/plan.md), [server/spec.md](current/server/APP-217/spec.md)
- `APP-218` 회의 PAUSED 상태 폐기 — 계약·API·도메인에서 제거: [server/codex-review-app-218.md](current/server/APP-218/codex-review-app-218.md), [server/plan.md](current/server/APP-218/plan.md), [server/spec.md](current/server/APP-218/spec.md)
- `APP-219` 회의 중지·재개 UI 제거 + mvp.pen 반영: [web/codex-review-app-219.md](current/web/APP-219/codex-review-app-219.md), [web/plan.md](current/web/APP-219/plan.md), [web/spec.md](current/web/APP-219/spec.md)
- `APP-229` 챗봇 응답이 토큰 단위로 안 흐르고 통째로 나온다 — nginx가 SSE를 버퍼링한다: [server/plan.md](current/server/APP-229/plan.md), [server/spec.md](current/server/APP-229/spec.md)
- `APP-236` 채팅 지연 줄이기 — reasoning_effort 노출과 전사 주입 축소: [ai/spec.md](current/ai/APP-236/spec.md)
- `APP-33` Note 실시간 전사 MVP 기반 구축 (Fake STT·Audio Archive): [server/plan.md](current/server/APP-33/plan.md), [server/spec.md](current/server/APP-33/spec.md)
- `APP-34` 워크스페이스 추가 생성 API 구현: [server/plan.md](current/server/APP-34/plan.md), [server/spec.md](current/server/APP-34/spec.md)
- `APP-35` 워크스페이스 상세 조회 API 구현: [server/plan.md](current/server/APP-35/plan.md), [server/spec.md](current/server/APP-35/spec.md)
- `APP-52` 워크스페이스·실시간 전사 UI/UX 및 라우팅 안정성 개선: [web/frontend-architecture.md](current/web/APP-52/frontend-architecture.md)
- `APP-63` 멤버 초대 구현 계획: [server/plan.md](current/server/APP-63/plan.md), [server/spec.md](current/server/APP-63/spec.md)
- `APP-67` 회의 종료 + 분석 잡 생성 + AI 디스패치: [server/plan.md](current/server/APP-67/plan.md), [server/spec.md](current/server/APP-67/spec.md)
- `APP-68` Linear/GitHub OAuth 연동 + 토큰 보관: [server/plan.md](current/server/APP-68/plan.md), [server/spec.md](current/server/APP-68/spec.md)
- `APP-72` 분석 callback 수신 + 결과 영속화 + 알림: [server/plan.md](current/server/APP-72/plan.md), [server/spec.md](current/server/APP-72/spec.md)
- `APP-73` 분석 잡 워치독 (타임아웃 + 재시도): [server/plan.md](current/server/APP-73/plan.md), [server/spec.md](current/server/APP-73/spec.md)
- `APP-74` agent 채팅 세션 + SSE 중계: [server/plan.md](current/server/APP-74/plan.md), [server/spec.md](current/server/APP-74/spec.md)
- `APP-96` LangGraph 전사 분석 파이프라인 (overview / action items / insights): [ai/plan.md](current/ai/APP-96/plan.md), [ai/spec.md](current/ai/APP-96/spec.md)
- `APP-98` 내부 API 기반 정리 (에러 계약 · 관측성 · 설정): [ai/plan.md](current/ai/APP-98/plan.md), [ai/spec.md](current/ai/APP-98/spec.md)
  - `APP-123` 배포 후 로그·트레이스 관측성: [ai/plan.md](current/ai/APP-123/plan.md), [ai/spec.md](current/ai/APP-123/spec.md)

조회 예: `python3 pm/tools/hermes/repository-mirror/metadata.py query --catalog develop/MVP1/decision/mirrors/catalog.json --owner APP-110`
