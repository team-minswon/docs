# INDEX — develop/MVP1/web/

heymoa-web(Next.js 클라이언트)의 MVP1 구조 요약. **구현 상세는 이 폴더가 소유하지 않는다** — 기준 커밋 [`87e0834`](https://github.com/team-minswon/heymoa-web/commit/87e08347a31496c14fcd4f389b6841414b1c4ec6)(`dev`, 2026-07-24)의 영구 링크로 대체한다.

## 이 폴더의 파일

| 파일 | 내용 | 이럴 때 읽는다 |
|---|---|---|
| [README.md](README.md) | web의 책임·구성·입출력·인프라 의존성 + Mermaid 데이터 경로. 확인한 사실과 제안을 구분 | web이 무엇을 소유하고 server/ai에 어떻게 붙는지 알아야 할 때 |
| INDEX.md | 이 파일 | — |

## 구현 레포로 나가는 라우팅

아래는 모두 기준 커밋 고정 링크다. 최신 상태가 필요하면 `dev` 브랜치를 직접 본다.

| 찾는 것 | 링크 |
|---|---|
| 레포 작업 규약 (계약·목·오류 표시 경계·검증 체크리스트) | [`AGENTS.md`](https://github.com/team-minswon/heymoa-web/blob/87e08347a31496c14fcd4f389b6841414b1c4ec6/AGENTS.md) |
| 렌더링·상태·hydration·실시간 계층 결정 | [`docs/frontend-architecture.md`](https://github.com/team-minswon/heymoa-web/blob/87e08347a31496c14fcd4f389b6841414b1c4ec6/docs/frontend-architecture.md) |
| operation → 화면 → 실패 표시 매핑 (44 operation 전수) | [`docs/api-surface.md`](https://github.com/team-minswon/heymoa-web/blob/87e08347a31496c14fcd4f389b6841414b1c4ec6/docs/api-surface.md) |
| orval 생성물 지도 (태그 → 디렉터리 → 훅 이름) | [`docs/generated-api-map.md`](https://github.com/team-minswon/heymoa-web/blob/87e08347a31496c14fcd4f389b6841414b1c4ec6/docs/generated-api-map.md) |
| 디자인 시스템 · 제품 면/마케팅 면 분리 | [`DESIGN.md`](https://github.com/team-minswon/heymoa-web/blob/87e08347a31496c14fcd4f389b6841414b1c4ec6/DESIGN.md) |
| 계약 미러 (REST · 실시간) | [`openapi3.yml`](https://github.com/team-minswon/heymoa-web/blob/87e08347a31496c14fcd4f389b6841414b1c4ec6/openapi3.yml) · [`asyncapi.yml`](https://github.com/team-minswon/heymoa-web/blob/87e08347a31496c14fcd4f389b6841414b1c4ec6/asyncapi.yml) |
| SSR 전 토큰 갱신 (미들웨어) | [`proxy.ts`](https://github.com/team-minswon/heymoa-web/blob/87e08347a31496c14fcd4f389b6841414b1c4ec6/proxy.ts) |
| MVP1 이슈별 설계 스펙 · 실행 계획 | [`docs/superpowers/specs/`](https://github.com/team-minswon/heymoa-web/tree/87e08347a31496c14fcd4f389b6841414b1c4ec6/docs/superpowers/specs) · [`docs/superpowers/plans/`](https://github.com/team-minswon/heymoa-web/tree/87e08347a31496c14fcd4f389b6841414b1c4ec6/docs/superpowers/plans) |

## 이 저장소의 관련 문서

| 찾는 것 | 문서 |
|---|---|
| 교차 서비스 정본 (3-서비스 구조·인프라·공통 규약) | [../README.md](../README.md) |
| 계약 파일별 owner·sync 방향 | [contracts/README.md](../contracts/README.md) |
| MVP1에서 web이 만든 것 (이슈 단위) | [pm/6-sprints/mvp-1-baseline.md](../../../pm/6-sprints/mvp-1-baseline.md) |
| 알려진 불일치·미결 이슈 (APP-172 등) | [pm/2-product/open-issues.md](../../../pm/2-product/open-issues.md) |

---

> **인덱스 갱신 의무** — 이 폴더의 문서를 추가·이동·삭제·개명하면 **같은 커밋에서** 위 표를 고친다. 상위 폴더 INDEX의 항목 수·설명도 함께 본다. 규칙: [AGENTS.md](../../../../AGENTS.md)
