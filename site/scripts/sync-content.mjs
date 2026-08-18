/**
 * 저장소 루트의 문서를 Docusaurus 가 읽는 자리(`site/docs`)로 복사한다.
 * 원본은 항상 루트이고 `site/docs` 는 생성물이다.
 *
 * 복사하면서 하는 일 넷 — README.md → index.md, 이전 기록·과거 문서 안내 붙이기,
 * 다이어그램 색인 생성, ADR 색인 생성.
 *
 * **바뀐 것만 쓴다.** 통째로 지우고 다시 쓰면 `pnpm start` 의 HMR 이 매번 전 페이지를
 * 새로 뜯는다. 내용이 같으면 건드리지 않고, 원본에서 없어진 것만 지운다.
 */
import { mkdir, readdir, readFile, rmdir, stat, unlink, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const REPO = path.dirname(SITE);
const OUT_DOCS = path.join(SITE, 'docs');

/** 사이트에 싣는 것만 명시한다. 새 섹션은 여기에 추가한다. */
const DIRS = ['architecture', 'adr'];

/** `adr-template.md` 의 `{…}` 자리표시자는 MDX 가 JSX 표현식으로 읽어 빌드를 깬다. */
const SKIP_FILES = new Set(['.DS_Store', 'adr-template.md']);

/** `YYYY-MM-DD.md` 만 판으로 센다. 그 외 파일명은 평범한 하위 문서다. */
const VERSION_FILE = /^(\d{4}-\d{2}-\d{2})\.md$/;
const MOVED_CURRENT = new Map([
  ['architecture/agent-chat', '/architecture/ai-agent/'],
  ['architecture/in-meeting-agent', '/architecture/ai-agent/'],
]);

/** 버전 폴더 경로 → 이전 기록 날짜(최신순). */
let VERSIONS = new Map();

/** site/docs 는 git 이력이 없다. 반드시 **원본 경로**로 조회해야 한다. */
function lastChange(srcAbs) {
  try {
    const out = execFileSync(
      'git',
      ['log', '-1', '--format=%as%x1f%an', '--', srcAbs],
      { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
    ).trim();
    if (out) {
      const [date, author] = out.split('\x1f');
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

/** ```mermaid 블록마다 (가장 가까운 앞 제목, 다이어그램 종류)를 뽑는다. */
function scanDiagrams(text) {
  const found = [];
  let heading = null;
  let inFence = false;
  let fenceKind = null;
  let firstLine = null;

  for (const raw of text.split('\n')) {
    const line = raw.trimEnd();
    if (!inFence && /^#{1,4}\s/.test(line)) {
      heading = line.replace(/^#+\s*/, '').trim();
      continue;
    }
    if (!inFence) {
      const graph = line.match(/<ArchitectureGraph\s+id=["']([^"']+)["']\s*\/>/);
      if (graph) found.push({ heading, kind: 'interactive', id: graph[1] });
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
        // 숫자를 빼면 `stateDiagram-v2` 가 `stateDiagram-v` 로 잘린다.
        fenceKind = (firstLine.match(/^[A-Za-z][A-Za-z0-9-]*/) ?? ['diagram'])[0];
      }
    }
  }
  return found;
}

/** 하위 폴더 → 이전 기록 날짜 목록(최신순). 현재 문서가 redirect로 옮겨진 폴더도 포함한다. */
async function scanVersionFolders() {
  const map = new Map();
  for (const d of DIRS) {
    const dir = path.join(REPO, d);
    if (!existsSync(dir)) continue;
    for (const e of await readdir(dir, { withFileTypes: true })) {
      if (!e.isDirectory()) continue;
      const names = await readdir(path.join(dir, e.name));
      const dates = names
        .map((n) => n.match(VERSION_FILE)?.[1])
        .filter(Boolean)
        .sort()
        .reverse();
      if (dates.length) map.set(`${d}/${e.name}`, dates);
    }
  }
  return map;
}

/**
 * 얼린 판이 가리키던 문서가 지금은 없을 수 있다. **원본은 못 고친다** — 그때의 기록이므로.
 * 그래서 사본에서 링크만 벗기고 글자는 남긴다.
 */
function dropDeadLinks(text, dirAbs) {
  return text.replace(/\[([^\]]+)\]\((\.\.?\/[^)\s#]+)(?:#[^)\s]*)?\)/g, (m, label, rel) => {
    const target = path.resolve(dirAbs, rel);
    const exists = existsSync(target)
      && (path.extname(target) !== '' || existsSync(path.join(target, 'README.md')));
    return exists ? m : label;
  });
}

/** 제목 위에 넣으면 Docusaurus 가 제목을 못 잡는다. */
function insertAfterH1(text, block) {
  const i = text.indexOf('\n', text.indexOf('# '));
  if (i === -1) return block + text;
  return text.slice(0, i + 1) + '\n' + block + text.slice(i + 1);
}

function versionHistory(folder, dates, currentDate) {
  if (!dates.length) return '';
  const rows = dates.map((d) => `- [${d}](/${folder}/${d})`).join('\n');
  return `\n\n## 이전 기록\n\n현재 문서는 ${currentDate}에 갱신했다. 아래 문서는 당시 상태를 보존한 기록이다.\n\n${rows}\n`;
}

async function walk(dir) {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else out.push(p);
  }
  return out;
}

/** 이번 동기화가 만들어야 하는 파일. 여기 없는 것이 `site/docs` 에 남아 있으면 지운다. */
const WRITTEN = new Set();

/** 내용이 같으면 쓰지 않는다 — 파일 시각이 안 바뀌어야 HMR 이 그 페이지를 건너뛴다. */
async function writeIfChanged(dest, content) {
  WRITTEN.add(dest);
  if (existsSync(dest)) {
    const old = await readFile(dest);
    if (Buffer.compare(old, Buffer.from(content)) === 0) return false;
  }
  await mkdir(path.dirname(dest), { recursive: true });
  await writeFile(dest, content);
  return true;
}

/** 원본에서 사라진 문서가 사이트에 남으면 유령 페이지가 된다. */
async function prune() {
  let gone = 0;
  for (const f of await walk(OUT_DOCS)) {
    if (WRITTEN.has(f)) continue;
    await unlink(f);
    gone += 1;
  }
  await pruneEmptyDirs(OUT_DOCS);
  return gone;
}

/** 파일만 지우면 빈 폴더가 남는다. 폴더 구조가 바뀌면 그게 계속 쌓인다. */
async function pruneEmptyDirs(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const child = path.join(dir, entry.name);
    await pruneEmptyDirs(child);
    if ((await readdir(child)).length === 0) await rmdir(child);
  }
}

/** 폴더의 `README.md` → `index.md`. 문서 id 를 `<폴더>/index` 로 예측 가능하게 만든다. */
function rewriteLinks(text) {
  return text
    .replace(/\]\((?:\.\.\/)+README\.md\)/g, '](/)')
    .replace(/\]\(([^)\s]*?)README\.md((?:#[^)\s]*)?)\)/g, ']($1index.md$2)');
}

async function main() {
  await mkdir(OUT_DOCS, { recursive: true });

  VERSIONS = await scanVersionFolders();

  let md = 0;
  let asset = 0;
  let changed$ = 0;
  const diagrams = [];

  const copyOne = async (src, relFromRepo) => {
    const isMd = src.endsWith('.md');

    let rel = relFromRepo;
    if (isMd && path.basename(rel) === 'README.md') {
      rel = path.join(path.dirname(rel), 'index.md');
    }
    const dest = path.join(OUT_DOCS, rel);

    if (!isMd) {
      if (await writeIfChanged(dest, await readFile(src))) changed$ += 1;
      asset += 1;
      return;
    }

    let raw = await readFile(src, 'utf8');
    let changed = await lastChangeOrMtime(src);

    const folder = path.dirname(relFromRepo);
    const versions = VERSIONS.get(folder);
    const frozen = versions && path.basename(relFromRepo).match(VERSION_FILE)?.[1];
    if (frozen) {
      // 얼린 판의 "마지막 업데이트"는 커밋한 날이 아니라 그 판의 날짜다.
      changed = { ...changed, date: frozen };
      raw = dropDeadLinks(raw, path.dirname(src));
      const currentRoute = MOVED_CURRENT.get(folder) ?? `/${folder}/`;
      raw = insertAfterH1(
        raw,
        `> **${frozen} 기록.** [현재 문서](${currentRoute})와 내용이 다를 수 있다. 아래 내용은 당시 상태를 보존하며 수정하지 않는다.\n`,
      );
    } else if (versions && path.basename(relFromRepo) === 'README.md') {
      raw += versionHistory(folder, versions, changed.date);
    }

    // 색인은 현재 문서의 그림만 담는다. 이전 기록은 세지 않는다.
    const route =
      '/' + rel.replace(/\.md$/, '').replace(/(^|\/)index$/, '$1').replace(/^\.\//, '');
    for (const d of frozen ? [] : scanDiagrams(raw)) {
      diagrams.push({ ...d, route, doc: relFromRepo, ...changed });
    }
    if (!frozen) {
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

    if (await writeIfChanged(dest, injectLastUpdate(rewriteLinks(raw), changed))) changed$ += 1;
    md += 1;
  };

  for (const d of DIRS) {
    const dir = path.join(REPO, d);
    if (!existsSync(dir)) {
      console.warn(`  건너뜀 (없음): ${d}/`);
      continue;
    }
    for (const src of await walk(dir)) {
      if (SKIP_FILES.has(path.basename(src))) continue;
      await copyOne(src, path.relative(REPO, src));
    }
  }

  if (await writeDiagramIndex(diagrams)) changed$ += 1;
  const adr = await writeAdrIndex();
  if (adr.rewritten) changed$ += 1;
  const gone = await prune();

  console.log(
    `동기화 — 대상 ${md + asset} · 바뀜 ${changed$} · 지움 ${gone}` +
      ` (다이어그램 ${diagrams.length} · ADR ${adr.count} · 이전 기록 ${[...VERSIONS.values()].flat().length})`,
  );
}

/** 손으로 유지하는 목록은 ADR 이 하나 늘 때마다 낡는다. 그래서 파일에서 읽어 세운다. */
async function writeAdrIndex() {
  const dir = path.join(REPO, 'adr');
  const rows = [];

  for (const name of (await readdir(dir)).sort()) {
    const no = name.match(/^(\d{4})-.*\.md$/)?.[1];
    if (!no) continue;
    const text = await readFile(path.join(dir, name), 'utf8');
    rows.push({
      no,
      slug: name.replace(/\.md$/, ''),
      title: text.match(/^#\s+(.+)$/m)?.[1]?.trim() ?? name,
      status: text.match(/^-\s*상태:\s*(.+)$/m)?.[1]?.trim() ?? '—',
      date: text.match(/^-\s*작성일:\s*(.+)$/m)?.[1]?.trim() ?? '—',
    });
  }

  const newest = rows.map((r) => r.date).sort().at(-1) ?? new Date().toISOString().slice(0, 10);

  const body = `---
title: 설계 결정 (ADR)
description: 왜 그렇게 정했는지, 무엇을 대신 버렸는지
last_update:
  date: ${newest}
  author: sync-content.mjs
---

# 설계 결정 (ADR)

이 목록은 빌드할 때 자동으로 생성된다 (\`site/scripts/sync-content.mjs\`). 직접 고치지 않는다.

**결정은 고치지 않는다.** 확정된 ADR 의 본문은 불변이고, 바뀌면 새 문서를 쓰고 이전 것에 링크한다.
그래서 이 목록은 지금 옳은 것이 아니라 **그때 무엇을 왜 골랐는지**를 적어 둔 것이다.

총 **${rows.length}건**

| # | 결정 | 상태 | 작성일 |
|---|---|---|---|
${rows.map((r) => `| ${r.no} | [${r.title.replace(/\|/g, '\\|')}](/adr/${r.slug}) | ${r.status} | ${r.date} |`).join('\n')}

새 ADR 은 저장소의 \`adr/adr-template.md\` 를 복사해 다음 번호로 쓴다.
`;

  const rewritten = await writeIfChanged(path.join(OUT_DOCS, 'adr', 'index.md'), body);
  return { count: rows.length, rewritten };
}

/** 다이어그램의 버전은 **원본 문서의 마지막 커밋 날짜**다 — 손으로 붙이면 반드시 안 올린다. */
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
    interactive: '인터랙티브',
  };

  const sorted = [...diagrams].sort(
    (a, b) => b.date.localeCompare(a.date) || a.doc.localeCompare(b.doc),
  );

  // 섹션 앵커는 계산하지 않는다 — github-slugger 와 미세하게 어긋나면 조용히 깨진다.
  const rows = sorted
    .map((d) => {
      const stale = d.tracked ? '' : ' ⚠︎';
      const where = d.heading ? d.heading.replace(/\|/g, '\\|') : '—';
      return `| ${KIND[d.kind] ?? d.kind} · ${where} | [${d.doc}](${d.route}) | ${d.date}${stale} |`;
    })
    .join('\n');

  const byDoc = new Map();
  for (const d of sorted) byDoc.set(d.doc, (byDoc.get(d.doc) ?? 0) + 1);

  // author 까지 넣어야 한다 — showLastUpdateAuthor 가 켜져 있어 date 만 있으면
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

이 페이지는 빌드할 때 자동으로 생성된다 (\`site/scripts/sync-content.mjs\`). 직접 고치지 않는다.

다이어그램에 버전 번호를 손으로 붙이면 반드시 안 올라간다. 그래서 **원본 문서의 마지막 커밋 날짜를 버전으로 삼는다.** 그림이 바뀌면 문서가 바뀌고, 문서가 바뀌면 날짜가 바뀐다.

${
    diagrams.length
      ? `총 **${diagrams.length}개** · 문서 ${byDoc.size}곳

| 다이어그램 | 문서 | 마지막 변경 |
|---|---|---|
${rows}

${sorted.some((d) => !d.tracked) ? '⚠︎ 는 아직 커밋되지 않아 파일 수정시각을 쓴 항목이다.\n' : ''}`
      : '**아직 그림이 하나도 없다.** 문서에 mermaid 블록이나 이미지를 넣으면 여기 저절로 잡힌다.\n'
  }
## 그리는 규칙

| 규칙 | 왜 |
|---|---|
| **현재 문서는 전용 그래프 데이터 사용** | 타입 검증된 단일 정본을 React 컴포넌트가 검색·레이어와 함께 렌더링한다 |
| **Mermaid는 이전 기록에만 유지** | 날짜별 기록에 당시 원문을 남기되 현재 문서와 이중으로 관리하지 않는다 |
| **draw.io 는 \`.drawio.svg\` 로 저장** | 한 파일이 렌더 결과이자 편집 소스다. PNG 로 내보내면 편집 원본이 갈라진다 |
| **PNG 단독 금지** | 고칠 수 없는 그림은 반드시 낡는다 |
`;

  return writeIfChanged(path.join(OUT_DOCS, 'diagrams.md'), body);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
