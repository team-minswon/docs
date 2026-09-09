# site — tech.heymoa.app

저장소 루트의 문서를 [Docusaurus](https://docusaurus.io/)로 내보내는 껍데기다.
**문서 원본은 여기 없다.** `../architecture`·`../flows`·`../adr` 이 원본이고,
`scripts/sync-content.mjs` 가 `start`·`build` 앞에서 `site/docs/` 로 복사한다.

싣는 폴더는 `scripts/sync-content.mjs` 의 `DIRS` 한 줄이 정한다. 저장소에는 `product/`·`contracts/`·
`projects/` 도 있지만 **싣지 않는다** — 이 사이트는 기술 문서다. 그래서 실린 문서가 그 폴더로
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
| `/flows/*` | `../flows/` | 같은 방식 |
| `/adr/0001-…` | `../adr/` | 같은 방식. `adr-template.md` 는 `{…}` 자리표시자가 MDX 를 깨서 건너뛴다 |
| `/adr/` (색인) | — | `../adr/*.md` 의 제목·상태·작성일을 읽어 표를 생성 |

폴더 안의 `README.md`는 현재 문서다. `YYYY-MM-DD.md`는 해당 날짜의 상태를 보존한 기록이다.
이전 기록에는 현재 문서로 가는 안내를 붙인다. 당시 내용을 보존해야 하므로 끊어진 링크도 고치지 않는다.
사이드바의 이전 기록 목록은 파일에서 자동으로 만든다. 기록이 늘어나도 설정을 수정할 필요가 없다.

`last_update` 는 **원본 파일의 마지막 커밋**에서 가져온다. 얕은 클론(`--depth 1`)에서는
git 이 에러 없이 tip 커밋을 돌려줘 모든 문서가 같은 날짜가 되므로, 동기화 단계에서 세운다 —
CI 라면 `fetch-depth: 0` 으로 받아야 한다.

## 배포 — Cloudflare Pages

| 항목 | 값 |
|---|---|
| Root directory | `site` |
| Build command | `pnpm build` |
| Output directory | `build` |
| 환경변수 | `NODE_VERSION=22` |

저장소가 private 이어도 된다 — Cloudflare 가 GitHub App 으로 읽는다.
GitHub Pages 로 올리지 않으므로 `docusaurus deploy` 관련 설정은 두지 않는다.

## 직접 손대는 것

| 파일 | 무엇 |
|---|---|
| `docusaurus.config.ts` | 네비게이션 · 푸터 · mermaid 옵션 · 글꼴 로딩 |
| `sidebars.ts` | 사이드바 구성 |
| `src/pages/index.tsx` | 홈 |
| `src/css/custom.css` | 글꼴 · 강조색 · 한국어 줄바꿈. 그 외는 Docusaurus 기본값을 쓴다 |
| `diagrams/*.drawio` | 그림 원본. draw.io 로 열어 직접 고칠 수 있다 |
| `scripts/diagram/*.mjs` | 다이어그램 배치 명세. 좌표를 손으로 적고 그룹 크기·간선 부착면만 계산한다 |
| `scripts/graph.mjs` | `.drawio` 에서 노드·간선·포함 관계를 뽑는다. 뷰어가 읽는 `*.graph.json` 이 여기서 나온다 |
| `src/components/Diagram/` | 그림 뷰어 — 확대·축소 · 전체화면 · 요소를 누르면 연결된 것만 남는다 |

뷰어에서 **휠은 페이지를 굴린다.** 그림 위에서 휠이 확대로 바뀌면 문서를 읽어 내려가다
커서가 그림에 닿는 순간 스크롤이 멈춘다. 확대는 버튼으로 하고, 휠 확대는 ⌘/Ctrl 을 누른
동안에만 쓴다. 전체화면은 Fullscreen API 를 먼저 쓰고, 막히면 화면을 덮는 방식으로 물러난다.

### 다이어그램을 고치는 순서

원본은 `diagrams/*.drawio` 다. **draw.io 로 열어 고치고 저장하면 끝이다** — `pnpm start`
와 `pnpm build` 가 고친 것만 다시 뽑아 반영한다. 손으로 고친 파일은 `build-diagrams` 가
건너뛰므로 명세를 다시 돌려도 지워지지 않는다. 자세한 건 [`diagrams/README.md`](diagrams/README.md).

```bash
pnpm build-diagrams    # 명세(scripts/diagram/) → diagrams/*.drawio
pnpm export-diagrams   # *.drawio → static/diagrams/*.{svg,graph.json}  (draw.io 데스크톱 필요)
pnpm check-diagrams    # 문서가 부르는 id, 그리고 그래프가 그림과 맞는지
pnpm diagrams          # 위의 둘. prestart · prebuild 가 이걸 부른다
```

CI 에는 draw.io 가 없다 — `--optional` 로 조용히 건너뛰고 커밋된 산출물을 쓴다.
그래서 `static/diagrams/` 의 `*.svg` 와 `*.graph.json` 을 **둘 다 커밋한다.**

그림과 연결 관계는 같은 `.drawio` 하나에서 **나란히** 뽑는다. draw.io 가 셀마다 붙여 주는
`data-cell-id` 가 둘을 잇고, `check-diagrams` 가 그래프의 셀이 그림에 실제로 있는지 대조한다.
그래서 둘이 어긋난 채로는 빌드가 지나가지 못한다.
