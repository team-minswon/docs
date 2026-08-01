# 인사이트: 베타 테스트 진입을 막는 기능 공백 — 노트 삭제 API 부재 확인

- 날짜: 2026-07-31
- 출처: 팀 논의 + 코드 확인
- 기록자:

## 관찰 (사실만)

논의 원문:

> 실사용자를 모집해서 베타로 서비스를 제공해보고 피드백을 받아보는 것도 목표를 재설정하거나 보완하는데 도움이 된다. → 지금 베타 테스트 받을 수준인가? 우리의 프로젝트가 **(Blocking)**
> - 이를 위해서 지금 노트 삭제 기능은 무조건 넣어야 한다. → 삭제만 넣으면 되는 건가?
> - Action Item은 편집 가능해야되요. 각각, 전체 전부,
>   - Note → 액션 아이템을 → Project 레벨로 승격 가능하게
>   - Project → 수정, 삭제
>   - Graph Rag 에서 삭제

**코드 확인 (2026-07-31, heymoa-server):**

`src/main/kotlin/com/heymoa/note/presentation/api/NoteController.kt`의 엔드포인트 4개 —

| 행 | 매핑 |
|---|---|
| 34 | `@PostMapping("/v1/projects/{projectId}/notes")` |
| 48 | `@GetMapping("/v1/projects/{projectId}/notes")` |
| 61 | `@GetMapping("/v1/notes/{noteId}")` |
| 73 | `@PatchMapping("/v1/notes/{noteId}")` |

DELETE 매핑 없음. 저장소 전체의 `@DeleteMapping`은 3곳뿐이며 note 대상은 없다 — `IntegrationController.kt:92`(연동 해제), `WorkspaceInvitationController.kt:63`(초대 취소), `ProjectController.kt:97`(프로젝트 삭제). Action Item 수정·삭제 엔드포인트도 확인되지 않았다.

현행 [FR-1](../../2-product/functional-requirements.md)의 문구:

> workspace > project > note CRUD. 초대는 워크스페이스 단위, 역할 ADMIN/MEMBER. — 상태 ✅

## 해석

**FR-1이 CRUD 완료(✅)로 표시되어 있으나 D가 없다.** 문서화된 의도와 구현이 다르고, 사용자가 생성한 회의 녹음·전사 데이터를 지울 수 없다는 점에서 데이터 경계를 넘는다. [open-issues 등재 규격](../../2-product/open-issues.md) 4요소를 모두 충족하므로 등재했다.

베타 노출 전 필수다. 외부 팀이 자기 회의 데이터를 삭제할 수 없는 상태로 실사용자를 받으면, 피드백 수집보다 데이터 처리 요구가 먼저 들어온다.

논의의 **"삭제만 넣으면 되는 건가?"는 열린 질문으로 남는다.** 연쇄 삭제 범위가 정의되어 있지 않다 — 전사 세그먼트, 요약 3종, 공유 챗봇 기록(원칙 4가 "회의 기록의 일부"로 규정), Graph RAG 노드가 각각 어떻게 되는지. 특히 원칙 4는 공유 챗봇 기록을 "이후 읽기 전용 아카이브"로 규정하므로, 노트 삭제와 그 아카이브의 관계는 원칙 해석이 필요하다.

Action Item 편집·Project 레벨 승격은 FR-3(요약 3종)에도 FR-8(프로젝트 기억)에도 자리가 없다. Graph RAG 삭제는 FR-8이 아직 📋 미착수 상태라 시점 판단이 선행한다.

## 제안 반영

| 층위 | 문서 | 제안 변경 |
|---|---|---|
| product | [2-product/functional-requirements.md](../../2-product/functional-requirements.md) | FR-1 상태 정정 (CRUD → 삭제 미구현 명시). Action Item 편집·승격·삭제를 FR-3 확장 또는 신규 FR로 |
| product | [2-product/open-issues.md](../../2-product/open-issues.md) | 노트 삭제 부재 **등재 완료** (2026-07-31) |
| product | [2-product/release-gates.md](../../2-product/release-gates.md) | 베타 진입 조건 신설 여부 — 현재 게이트는 MVP 단계 기준이고 외부 사용자 노출 기준이 없음 |
| product | [2-product/domain-model.md](../../2-product/domain-model.md) | 노트 삭제 시 연쇄 범위 정의 (전사·요약·공유 챗봇 아카이브·Graph RAG) |
| backlog | [6-sprints/expansion-backlog.md](../expansion-backlog.md) | Graph RAG 삭제 — FR-8 착수 시점에 연동 |

## 상태

- [ ] 스프린트 리뷰에서 논의
- [x] open-issues 등재 (환류를 기다리지 않음 — [insight-loop](../../0-operations/insight-loop.md) 규칙)
- [ ] 문서 반영 완료 (링크: )
