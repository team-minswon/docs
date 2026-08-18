# site — tech.heymoa.app

갱신: 2026-08-17

저장소 루트의 문서를 [Docusaurus](https://docusaurus.io/)로 내보내는 껍데기다.
**문서 원본은 여기 없다.** `../architecture` 와 `../adr` 이 원본이고,
`scripts/sync-content.mjs` 가 `start`·`build` 앞에서 `site/docs/` 로 복사한다.

싣는 폴더는 `scripts/sync-content.mjs` 의 `DIRS` 한 줄이 정한다. 저장소에는 `product/`·`contracts/`·
`projects/`·`legacy/` 도 있지만 **싣지 않는다** — 이 사이트는 기술 문서다. 그래서 실린 문서가 그 폴더로
링크하면 사이트에서 깨진다. 링크 대신 경로를 코드 스팬으로 적는다.

> `site/docs/` 는 **생성물이다.** 여기서 고치면 다음 빌드에 덮인다.
> 원본을 고쳐라.

## 실행

```bash
pnpm install
```

```bash
pnpm start
```

```bash
pnpm build
```

## 무엇이 어디서 오나

| 사이트 경로 | 원본 | 만드는 것 |
|---|---|---|
| `/` (개요) | `src/pages/index.tsx` | 손으로 쓴 홈. 저장소 `README.md` 와는 별개다 |
| `/architecture/*` | `../architecture/` | `sync-content.mjs` 가 복사 · `README.md` → `index.md` |
| `/adr/0001-…` | `../adr/` | 같은 방식. `adr-template.md` 는 `{…}` 자리표시자가 MDX 를 깨서 건너뛴다 |
| `/adr/` (색인) | — | `../adr/*.md` 의 제목·상태·작성일을 읽어 표를 생성 |
| `/diagrams` | — | 현재 문서의 `<ArchitectureGraph>`와 이미지를 훑어 목록을 생성 |
| `/blog/*` | `blog/` | **여기가 원본이다** (동기화 대상 아님) |

폴더 안의 `README.md`는 현재 문서다. `YYYY-MM-DD.md`는 해당 날짜의 상태를 보존한 기록이다.
이전 기록에는 현재 문서로 가는 안내를 붙인다. 당시 내용을 보존해야 하므로 끊어진 링크도 고치지 않는다.
사이드바의 이전 기록 목록은 파일에서 자동으로 만든다. 기록이 늘어나도 설정을 수정할 필요가 없다.

`last_update` 는 **원본 파일의 마지막 커밋**에서 가져온다. 얕은 클론(`--depth 1`)이면 날짜가 빠지고 경고가 뜬다 — 빌드는 통과한다.

## 배포 — Cloudflare Pages

| 항목 | 값 |
|---|---|
| Root directory | `site` |
| Build command | `pnpm build` |
| Output directory | `build` |
| 환경변수 | `NODE_VERSION=22` |

저장소가 private 이어도 된다 — Cloudflare 가 GitHub App 으로 읽는다.
`package.json` 의 `deploy` 스크립트는 Docusaurus 기본값(GitHub Pages)이라 **쓰지 않는다.**

## 직접 손대는 것

| 파일 | 무엇 |
|---|---|
| `docusaurus.config.ts` | 네비게이션 · 푸터 · mermaid 옵션 · 글꼴 로딩 |
| `sidebars.ts` | 사이드바 구성 |
| `src/pages/index.tsx` | 홈 |
| `src/css/custom.css` | 글꼴 · 강조색 · 한국어 줄바꿈. 그 외는 Docusaurus 기본값을 쓴다 |
| `src/components/ArchitectureGraph/` · `src/graphs/` | IA·AA·SA·CA 전용 렌더러 · 공식 AWS 아이콘 · 전체 보기 · 노드 포커스 · 검색 · 경로 강조 |
| `blog/` | 기술 블로그 글 |
