# Hermes PM 운영 문서

> 파일 목록: [INDEX.md](INDEX.md) — 문서를 추가·이동·삭제하면 INDEX.md를 같은 커밋에서 갱신한다.

Hermes `heymoa` 프로필을 Slack Gateway와 Orchestrator로 사용하고, 역할별 Profile에 분석을 위임해 일반 작업은 바로 처리하고 고위험 작업만 승인받기 위한 운영 기준이다.

## 핵심 원칙

- `docs`: 프로젝트·코드베이스 질문의 첫 출처. 제품·설계·계약·결정·계획·운영 지식
- 각 코드 저장소: 실제 구현 코드·테스트·현재 동작의 최종 검증
- Knowledge Graph: 코드 구조·관계·영향 범위 탐색 보조
- Notion: 회의 원문·논의 맥락·아직 docs에 승격되지 않은 결정 후보
- Linear: 담당자·상태·우선순위·기한·cycle
- Slack: 요청, 제안, 승인, 결과 확인
- Hermes: 원본을 소유하지 않고 연결·비교·실행

Hermes는 여러 원본을 읽고 일반 작성·수정을 수행할 수 있다. 삭제, 권한 변경, push, merge와 배포는 Proposal과 승인을 거치며 기존 내용을 자동으로 이동하거나 삭제하지 않는다.

## 문서

- [3인 팀 사용법](team-agent-usage.md): Slack 요청, 팀원별 SSH 키와 코딩 Agent 호출
- [3인 팀 MCP 접근 설계](../designs/2026-07-22-hermes-pm-team-mcp-access-design.md): 권한·승인·네트워크 경계
- [3인 팀 도입 계획](../plans/2026-07-22-hermes-pm-team-access-rollout.md): 홈서버 점검부터 APP-95 완료까지
- [운영 모델](operating-model.md): PM Agent, 회의 준비, 승인과 실패 처리
- [지식 그래프 운영](knowledge-graph/README.md): Codex one-shot, 03:00 cron 예시, 3회 pilot gate와 deterministic publication
- [Repository 동기화와 Issue spec mirror](repository-mirror/README.md): 세 구현 repo freshness 검증, exact-SHA plan, 명시적 비파괴 apply
- [전체 docs 인출 계약](knowledge-graph/retrieval-contract.md): docs-first source routing, main SHA 고정, official/provisional 구분
- [외부 자료 인사이트](../../5-research/insights/README.md): YouTube·웹·PDF·DOCX를 자료당 Markdown 한 장으로 저장
- [Hermes PM 연동·동기화 설계](../designs/2026-07-22-hermes-pm-sync-workflow-design.md)
- [Slack 운영](../slack/README.md): 채널, 스레드, 승인 형식과 Gateway 설정
- [Linear 운영](../linear/README.md): 이슈 형식, 상태 판단과 MCP 도구 범위
- [Notion 운영](../notion/README.md): 초기 구조, 회의록과 자동화 단계
- [GitHub·repo 운영](../github/README.md): 구현 근거와 읽기 전용 접근
- [Slack–Hermes 실행 계획](../plans/2026-07-21-slack-hermes-operations-implementation.md)
- [AI 개발 워크플로 설계](../designs/2026-07-21-ai-development-workflow-design.md)

## 현재 상태

2026-07-22 홈서버 확인 결과다.

| 항목 | 상태 |
|---|---|
| Hermes | v0.19.0, `heymoa` 프로필 Gateway 실행 중 |
| Profile | `heymoa`, `pm`, `repo`, `reviewer` 생성·Kanban 실행 검증 완료 |
| Kanban | `heymoa-ops` board와 역할별 Slack terminal 알림 검증 완료 |
| Slack | Socket Mode 연결 완료, 팀원 3명 allowlist 설정됨 |
| Slack 채널 제한 | `#heymoa-pm`만 무멘션 요청 허용, 다른 채널은 관찰·Alert 전용 |
| Linear | OAuth MCP 연결·조회 검증 완료 |
| Notion | OAuth MCP 연결 완료, 20개 도구 조회 검증 완료 |
| Notion 회의록 | `❇️ 회의록` DB와 기본 템플릿 연결 확인 |
| Google Calendar | 현재 범위에서 제외 |
| PM Skill | `heymoa` 프로필에 `heymoa-pm`과 Alert reader·named PM 위임 helper 설치됨 |
| Docs retrieval | canonical skill 작성, Hermes 설치·Slack 실사용 검증 전 |
| 홈서버 저장소 | `heymoa-web`, `heymoa-server`, `heymoa-ai` 존재 |
| 공통 `docs` | `/home/soma/Project/docs`의 `main`은 clean이지만 APP-93 문서 commit 전 상태 |
| Hermes 보정 | named Profile Kanban 알림 fix 로컬 commit `8c9e8b52d`, push하지 않음 |

## 적용 상태와 다음 순서

1. [x] `#heymoa-pm` 생성과 Hermes Bot 초대
2. [x] 팀원 3명·PM 채널 allowlist와 스레드 대화 적용
3. [x] Linear·Notion MCP 연결 검증
4. [x] `heymoa`, `pm`, `repo`, `reviewer` Profile과 `heymoa-ops` board 적용
5. [x] 무멘션 조회, Profile terminal 알림과 named PM Alert 위임 검증
6. [ ] 실제 회의록 한 건으로 수동 왕복 검증
7. [ ] 수동 실행 3회 성공 후 Cron 도입 여부 재검토
8. [ ] 팀원 3명 SSH one-shot PM 호출과 코딩 Agent 조회 검증
9. [ ] 지식 그래프 launcher dry-run과 수동 pilot 3회 증빙 후, 별도 승인으로 docs Git 발행·`#공지` notifier·cron 활성화 검토
10. [ ] `heymoa-docs-retrieval`을 Hermes에 설치하고 Slack 프로젝트 질문으로 docs-first 응답 검증
11. [ ] `heymoa-knowledge-capture`를 설치하고 공개 자료 한 건으로 docs PR 흐름 검증

Calendar 연결, 코드 변경, PR 생성·리뷰는 초기 범위에서 제외한다.

## 적용 상태 구분

이 폴더는 승인된 운영 설계를 기록한다. 문서에 적힌 MCP 제한, Slack 채널과 Cron은 실제 홈서버 설정을 변경한 뒤에만 적용된 것으로 간주한다.
