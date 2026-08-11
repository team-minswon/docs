/**
 * 저장소 루트의 문서를 Docusaurus가 읽는 자리로 복사한다.
 *
 * 원본은 항상 루트다 (heymoa-ai 등이 `../docs/architecture/...` 로 참조한다).
 * site/docs 와 site/static/schema 는 생성물이므로 .gitignore 대상.
 *
 * - `README.md` → `index.md` 로 이름을 바꾸고, 문서 안의 `README.md` 링크도 같이 고친다
 *   (Docusaurus 문서 id 를 `architecture/index` 로 예측 가능하게 만들기 위함)
 * - `.yml` 계약 원본은 **사이트에 싣지 않는다.** 저장소에서 보는 파일이다.
 *   문서 28곳이 `[openapi3-server.yml](../contracts/openapi3-server.yml)` 로 가리키는데,
 *   저장소에서는 그 경로가 맞으므로(GitHub 에서 그대로 열린다) 원본은 그대로 두고
 *   복사할 때 **링크를 벗겨 코드 표기로** 바꾼다. 안 그러면 사이트에서 전부 404 다.
 * - `work/` 는 복사하지 않는다 — 저장소에는 남지만 사이트에는 싣지 않는다
 * - **버전 폴더**: `architecture/erd/` 처럼 `README.md` 를 가진 폴더는 버저닝된 문서다.
 *   `README.md` 가 현재 판, `YYYY-MM-DD.md` 가 그 날짜로 얼린 지난 판이다.
 *   현재 판 끝에 판 이력표를, 지난 판 머리에 "낡음" 띠를 **여기서 붙인다** (원본은 깨끗하게 둔다).
 */
import { cp, mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const REPO = path.dirname(SITE);
const OUT_DOCS = path.join(SITE, 'docs');

/** 사이트에 싣는 것만 명시한다. 새 섹션은 여기에 추가한다. */
const DIRS = ['architecture', 'contracts', 'interfaces', 'domain', 'adr', 'team'];
// 홈페이지는 site/src/pages/index.tsx 가 만든다.
// docs/README.md 는 GitHub 저장소용 README 로만 쓰고 사이트에는 싣지 않는다.
const ROOT_FILES = [];

/**
 * 원본 파일의 마지막 커밋 날짜·작성자. 아직 커밋 전이면 파일 수정시각으로 떨어진다.
 * site/docs 는 생성물이라 git 이력이 없으므로 **원본 경로**로 조회해야 한다.
 */
function lastChange(srcAbs) {
  try {
    const out = execFileSync(
      'git',
      ['log', '-1', '--format=%as%an', '--', srcAbs],
      { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
    ).trim();
    if (out) {
      const [date, author] = out.split('');
      return { date, author, tracked: true };
    }
  } catch {
    /* git 이 없거나 저장소가 아니면 아래로 */
  }
  return null;
}

async function lastChangeOrMtime(srcAbs) {
  const g = lastChange(srcAbs);
  if (g) return g;
  const s = await stat(srcAbs);
  return { date: s.mtime.toISOString().slice(0, 10), author: null, tracked: false };
}

/** frontmatter 에 last_update 를 끼워 넣는다 (이미 있으면 건드리지 않는다). */
function injectLastUpdate(text, { date, author }) {
  const block = author
    ? `last_update:\n  date: ${date}\n  author: ${author}\n`
    : `last_update:\n  date: ${date}\n`;

  if (text.startsWith('---\n')) {
    const end = text.indexOf('\n---\n', 4);
    if (end !== -1) {
      const fm = text.slice(4, end + 1);
      if (fm.includes('last_update:')) return text;
      return `---\n${fm}${block}---\n` + text.slice(end + 5);
    }
  }
  return `---\n${block}---\n\n` + text;
}

/** ```mermaid 블록을 찾아 (가장 가까운 앞 제목, 다이어그램 종류)를 뽑는다. */
function scanMermaid(text) {
  const lines = text.split('\n');
  const found = [];
  let heading = null;
  let inFence = false;
  let fenceKind = null;
  let firstLine = null;

  for (const raw of lines) {
    const line = raw.trimEnd();
    if (!inFence && /^#{1,4}\s/.test(line)) {
      heading = line.replace(/^#+\s*/, '').trim();
      continue;
    }
    if (!inFence && /^```\s*mermaid\s*$/.test(line)) {
      inFence = true;
      firstLine = null;
      continue;
    }
    if (inFence) {
      if (/^```\s*$/.test(line)) {
        found.push({ heading, kind: fenceKind ?? 'diagram' });
        inFence = false;
        fenceKind = null;
        continue;
      }
      if (firstLine === null && line.trim()) {
        firstLine = line.trim();
        fenceKind = (firstLine.match(/^[A-Za-z-]+/) ?? ['diagram'])[0];
      }
    }
  }
  return found;
}

/** `YYYY-MM-DD.md` 만 판으로 센다. 그 외 파일명은 평범한 하위 문서다. */
const VERSION_FILE = /^(\d{4}-\d{2}-\d{2})\.md$/;

/** 버전 폴더 경로 → 지난 판 날짜(최신순). main() 이 채운다. */
let VERSIONS = new Map();

/** `README.md` 를 가진 하위 폴더 → 지난 판 날짜 목록(최신순). 지난 판이 없으면 빈 배열. */
async function scanVersionFolders() {
  const map = new Map();
  for (const d of DIRS) {
    const dir = path.join(REPO, d);
    if (!existsSync(dir)) continue;
    for (const e of await readdir(dir, { withFileTypes: true })) {
      if (!e.isDirectory()) continue;
      const names = await readdir(path.join(dir, e.name));
      if (!names.includes('README.md')) continue;
      const dates = names
        .map((n) => n.match(VERSION_FILE)?.[1])
        .filter(Boolean)
        .sort()
        .reverse();
      map.set(`${d}/${e.name}`, dates);
    }
  }
  return map;
}

/** 첫 H1 바로 뒤에 끼운다. 제목 위에 넣으면 Docusaurus 가 제목을 못 잡는다. */
function insertAfterH1(text, block) {
  const i = text.indexOf('\n', text.indexOf('# '));
  if (i === -1) return block + text;
  return text.slice(0, i + 1) + '\n' + block + text.slice(i + 1);
}

/** 현재 판 문서 끝에 붙는 판 이력. 지난 판이 없으면 아무것도 붙이지 않는다. */
function versionHistory(folder, dates, currentDate) {
  if (!dates.length) return '';
  const rows = dates.map((d) => `- [${d}](/${folder}/${d})`).join('\n');
  return `\n\n## 판 이력\n\n이 문서는 날짜로 버저닝한다. 지금 보는 것이 **현재 판(${currentDate})** 이고, 아래는 얼려둔 지난 판이다.\n\n${rows}\n`;
}

async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else out.push(p);
  }
  return out;
}

/**
 * 저장소 기준 링크를 사이트 기준으로 바꾼다.
 * 1) 저장소 루트의 `README.md` → `/`        (홈은 site/src/pages/index.tsx 가 만든다)
 * 2) 폴더의 `README.md` → `index.md`        (문서 id 를 `<폴더>/index` 로 맞추기 위해)
 * 3) `[…](….yml)` → `` `…` ``   (계약 원본은 사이트에 없다 — 링크를 벗기고 이름만 남긴다)
 */
function rewriteLinks(text) {
  return text
    // 저장소 루트 README 는 사이트에 없다 → 홈으로 보낸다
    .replace(/\]\((?:\.\.\/)+README\.md\)/g, '](/)')
    .replace(/\]\(([^)\s]*?)README\.md((?:#[^)\s]*)?)\)/g, ']($1index.md$2)')
    // 계약 yml 은 저장소에서만 본다. 사이트에서는 링크를 벗기고 코드 표기로 남긴다.
    // 이미 코드 스팬인 링크 텍스트(`[\`x.yml\`](…)`)는 백틱이 겹치지 않게 그대로 쓴다.
    .replace(/\[([^\]]+)\]\([^)\s]*?[A-Za-z0-9._-]+\.ya?ml\)/g, (m, text) =>
      text.startsWith('`') ? text : `\`${text}\``,
    );
}

async function main() {
  await rm(OUT_DOCS, { recursive: true, force: true });
  await mkdir(OUT_DOCS, { recursive: true });

  VERSIONS = await scanVersionFolders();

  let md = 0;
  let asset = 0;
  let yml = 0;
  const diagrams = []; // 다이어그램 색인용

  const copyOne = async (src, relFromRepo) => {
    const isMd = src.endsWith('.md');
    const isYml = src.endsWith('.yml') || src.endsWith('.yaml');

    if (isYml) {
      // 계약 원본은 사이트에 싣지 않는다 (저장소에서 본다). 세는 것만 한다.
      yml += 1;
      return;
    }

    let rel = relFromRepo;
    if (isMd && path.basename(rel) === 'README.md') {
      rel = path.join(path.dirname(rel), 'index.md');
    }
    const dest = path.join(OUT_DOCS, rel);
    await mkdir(path.dirname(dest), { recursive: true });

    if (isMd) {
      let raw = await readFile(src, 'utf8');
      let changed = await lastChangeOrMtime(src);

      // 버전 폴더면 판 이력(현재 판) 또는 낡음 띠(지난 판)를 붙인다.
      const folder = path.dirname(relFromRepo);
      const versions = VERSIONS.get(folder);
      const frozen = versions && path.basename(relFromRepo).match(VERSION_FILE)?.[1];
      if (frozen) {
        // 얼린 판의 "마지막 업데이트"는 파일을 커밋한 날이 아니라 그 판의 날짜다.
        changed = { ...changed, date: frozen };
        raw = insertAfterH1(
          raw,
          `> ⚠︎ **지난 판 — ${frozen}.** 현재 판은 [여기](/${folder}/)다. 이 문서는 그때의 기록이고 고치지 않는다.\n`,
        );
      } else if (versions && path.basename(relFromRepo) === 'README.md') {
        raw += versionHistory(folder, versions, changed.date);
      }

      // 다이어그램 목록 수집 — 원본 파일의 변경일이 곧 다이어그램의 버전이다.
      // 지난 판은 세지 않는다. 색인은 지금 서 있는 그림만 담는다.
      const route =
        '/' +
        rel
          .replace(/\.md$/, '')
          .replace(/(^|\/)index$/, '$1')
          .replace(/^\.\//, '');
      for (const d of frozen ? [] : scanMermaid(raw)) {
        diagrams.push({ ...d, route, doc: relFromRepo, ...changed });
      }
      if (!frozen && /!\[[^\]]*\]\([^)]+\.(svg|png)\)/.test(raw)) {
        for (const m of raw.matchAll(/!\[([^\]]*)\]\(([^)]+\.(?:svg|png))\)/g)) {
          diagrams.push({
            heading: m[1] || path.basename(m[2]),
            kind: m[2].endsWith('.drawio.svg') ? 'draw.io' : 'image',
            route,
            doc: relFromRepo,
            ...changed,
          });
        }
      }

      await writeFile(dest, injectLastUpdate(rewriteLinks(raw), changed), 'utf8');
      md += 1;
    } else {
      await cp(src, dest);
      asset += 1;
    }
  };

  for (const f of ROOT_FILES) {
    const src = path.join(REPO, f);
    if (existsSync(src)) await copyOne(src, f);
  }

  for (const d of DIRS) {
    const dir = path.join(REPO, d);
    if (!existsSync(dir)) {
      console.warn(`  건너뜀 (없음): ${d}/`);
      continue;
    }
    for (const src of await walk(dir)) {
      if (path.basename(src) === '.DS_Store') continue;
      await copyOne(src, path.relative(REPO, src));
    }
  }

  await writeDiagramIndex(diagrams);

  console.log(
    `동기화 완료 — 문서 ${md} · 첨부 ${asset} · 다이어그램 ${diagrams.length} · 지난 판 ${[...VERSIONS.values()].flat().length} (계약 yml ${yml}개는 링크만 벗김)`,
  );
}

/**
 * 다이어그램 색인 페이지를 만든다.
 *
 * 다이어그램에 손으로 버전 번호를 붙이면 반드시 안 올린다.
 * 대신 **원본 문서의 마지막 커밋 날짜**를 버전으로 삼는다 — 틀릴 수가 없다.
 */
async function writeDiagramIndex(diagrams) {
  const KIND = {
    flowchart: '흐름도',
    graph: '흐름도',
    sequenceDiagram: '시퀀스',
    stateDiagram: '상태',
    'stateDiagram-v2': '상태',
    erDiagram: 'ER',
    classDiagram: '클래스',
    'draw.io': 'draw.io',
    image: '이미지',
  };

  const sorted = [...diagrams].sort(
    (a, b) => b.date.localeCompare(a.date) || a.doc.localeCompare(b.doc),
  );

  // 섹션 앵커는 계산하지 않는다 — Docusaurus 의 slug 규칙(github-slugger)과
  // 미세하게 어긋나면 조용히 깨진다. 페이지로만 링크하고 위치는 제목으로 알린다.
  const rows = sorted
    .map((d) => {
      const stale = d.tracked ? '' : ' ⚠︎';
      const where = d.heading ? d.heading.replace(/\|/g, '\\|') : '—';
      // 열이 많으면 좁은 열이 세로로 찌그러진다. 종류를 위치 앞에 붙여 3열로 둔다.
      return `| ${KIND[d.kind] ?? d.kind} · ${where} | [${d.doc}](${d.route}) | ${d.date}${stale} |`;
    })
    .join('\n');

  const byDoc = new Map();
  for (const d of sorted) byDoc.set(d.doc, (byDoc.get(d.doc) ?? 0) + 1);

  // 생성 페이지도 last_update 를 갖게 한다 (없으면 Docusaurus 가 git 을 뒤지고 경고한다).
  // author 까지 넣어야 한다 — showLastUpdateAuthor 가 켜져 있어서 date 만 있으면
  // 작성자를 찾으러 git 으로 내려갔다가 "추적되지 않는 파일" 경고를 뱉는다.
  const newest = sorted[0]?.date ?? new Date().toISOString().slice(0, 10);

  const body = `---
title: 다이어그램
description: 문서에 실린 다이어그램 전체와 마지막 변경일
last_update:
  date: ${newest}
  author: sync-content.mjs
---

# 다이어그램

이 페이지는 **빌드할 때 자동으로 생성된다** (\`site/scripts/sync-content.mjs\`). 직접 고치지 않는다.

다이어그램에 버전 번호를 손으로 붙이면 반드시 안 올라간다. 그래서 **원본 문서의 마지막 커밋 날짜를 버전으로 삼는다.** 그림이 바뀌면 문서가 바뀌고, 문서가 바뀌면 날짜가 바뀐다. 어긋날 수가 없다.

총 **${diagrams.length}개** · 문서 ${byDoc.size}곳

| 다이어그램 | 문서 | 마지막 변경 |
|---|---|---|
${rows}

${sorted.some((d) => !d.tracked) ? '⚠︎ 는 아직 커밋되지 않아 파일 수정시각을 쓴 항목이다.\n' : ''}
## 그리는 규칙

| 규칙 | 왜 |
|---|---|
| **기본은 mermaid** | 코드 펜스로 문서 안에 산다. GitHub 와 이 사이트 양쪽에서 렌더되고, git diff 로 변경이 보인다 |
| **mermaid 로 안 되는 것만 draw.io** | AWS 아이콘 구성도처럼 도형·아이콘이 본질인 경우 |
| **draw.io 는 \`.drawio.svg\` 로 저장** | 한 파일이 렌더 결과이자 편집 소스다. PNG 로 내보내면 편집 원본이 갈라진다 |
| **PNG 단독 금지** | 고칠 수 없는 그림은 반드시 낡는다 |
`;

  await writeFile(path.join(OUT_DOCS, 'diagrams.md'), body, 'utf8');
}


main().catch((e) => {
  console.error(e);
  process.exit(1);
});
