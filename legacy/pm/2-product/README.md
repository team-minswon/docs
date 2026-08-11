# 2-product — 제품 요구사항 (PRD)

> 파일 목록: [INDEX.md](INDEX.md) — 문서를 추가·이동·삭제하면 INDEX.md를 같은 커밋에서 갱신한다.

**정확히 무엇을 만드는가.** 기능·비기능 요구사항과 릴리스 경계의 정본.

| 문서 | 내용 | 갱신 트리거 |
|---|---|---|
| [system-context.md](system-context.md) | 서비스 구성·데이터 소유권·통신 원칙 | 아키텍처 결정 변경 시 |
| [domain-model.md](domain-model.md) | 계층·권한·상태 머신·챗봇 2종·승인 모델 | 도메인 규칙 변경 시 (계약 갱신과 동기) |
| [functional-requirements.md](functional-requirements.md) | FR-1~8 + 구현 상태 | **기능 추가/변경 시 항상** |
| [quality-requirements.md](quality-requirements.md) | 보안·신뢰성·성능·관측성·품질 평가 NFR | NFR 기준 변경 시 |
| [release-gates.md](release-gates.md) | MVP 단계별 진입/종료 게이트 | 각 MVP 단계 전환 시 |
| [open-issues.md](open-issues.md) | 미결·열린 이슈 원장 | **수시 — 발견 즉시 등재** |

## 규칙

- FR 번호는 영구 불변. 기능이 죽어도 번호를 재사용하지 않고 "폐기" 표기.
- 상태 표기: ✅ 구현 완료 · 🔧 진행 중 · 📋 계획 · ❌ 폐기.
- 계약(contracts/)과 어긋나면 이 문서가 의도, 계약이 현재 사실 — 차이는 open-issues에 등재.
- 새 기능 제안은 [feature-proposal 템플릿](../0-operations/templates/feature-proposal.md)으로 작성 후 여기에 병합.
