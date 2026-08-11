# INDEX — pm/tools/github/

GitHub와 각 repo는 **구현·검증 근거의 원본**이다. 조직 전체의 공통 규칙은 도구 통합이 아니라 하나의 추적 사슬(`APP-{번호}`)을 만드는 것이다.

| 파일 | 내용 | 이럴 때 읽는다 |
|---|---|---|
| [README.md](README.md) | GitHub·repo 운영 검토 — repo별 branch/PR/CI 현황 · Linear 연결 관행 · **구현 문서 위치** · 관찰된 문제 8건 · 최소 공통 Git 규칙 (조사 2026-07-22) | branch·PR·CI 규칙 확인, 설계 문서를 어디 둘지 판단 |
| [templates/pull-request.md](templates/pull-request.md) | 공통 PR 양식 — `변경 / 검증 / 참고`만 | PR을 올릴 때 |

## 핵심 규칙 요약

- branch: `<type>/app-<번호>/<ascii-slug>` · PR 제목: `[APP-번호] 제목` · commit: conventional commit
- 실행하지 않은 검증을 성공처럼 표시하지 않는다
- 계약 변경이면 관련 [contracts/](../../../develop/MVP2/contracts/INDEX.md) commit SHA를 PR과 Linear에 남긴다
- 기능별 설계·계획은 **소유 repo**에 두고, 교차 서비스 계약·운영 정책만 이 저장소에 둔다

---

> **인덱스 갱신 의무** — 이 폴더의 문서를 추가·이동·삭제·개명하면 **같은 커밋에서** 위 표를 고친다. 상위 폴더 INDEX의 항목 수·설명도 함께 본다. 규칙: [AGENTS.md](../../../../AGENTS.md)
