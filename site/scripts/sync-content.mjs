/**
 * 저장소 루트의 문서를 Docusaurus 가 읽는 자리(`site/docs`)로 복사한다.
 * 원본은 항상 루트이고 `site/docs` 는 생성물이다.
 *
 * 복사하면서 하는 일 넷 — README.md → index.md, 이전 기록·과거 문서 안내 붙이기,
 * ADR 색인 생성.
 *
 * **바뀐 것만 쓴다.** 통째로 지우고 다시 쓰면 `pnpm start` 의 HMR 이 매번 전 페이지를
 * 새로 뜯는다. 내용이 같으면 건드리지 않고, 원본에서 없어진 것만 지운다.
 */
import {
  mkdir,
  readdir,
  readFile,
  rmdir,
  stat,
  unlink,
  writeFile,
} from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SITE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const REPO = path.dirname(SITE);
const OUT_DOCS = path.join(SITE, "docs");

/** 사이트에 싣는 것만 명시한다. 새 섹션은 여기에 추가한다. */
const DIRS = ["architecture", "flows", "adr"];

/** `adr-template.md` 의 `{…}` 자리표시자는 MDX 가 JSX 표현식으로 읽어 빌드를 깬다. */
const SKIP_FILES = new Set([".DS_Store", "adr-template.md"]);

/** `YYYY-MM-DD.md` 만 판으로 센다. 그 외 파일명은 평범한 하위 문서다. */
const VERSION_FILE = /^(\d{4}-\d{2}-\d{2})\.md$/;

/** 버전 폴더 경로 → 이전 기록 날짜(최신순). */
let VERSIONS = new Map();

/**
 * 얕은 클론에서 갱신일이 통째로 거짓말을 한다.
 *
 * `git log -1 -- <파일>` 은 shallow 저장소에서 **에러를 내지 않고** grafted tip 을
 * 돌려준다. 그러면 모든 문서의 `last_update` 가 "오늘" 로 같아지고, 그 날짜가 페이지마다
 * 그대로 노출된 채 빌드는 초록으로 끝난다. CI 기본값이 `fetch-depth: 1` 이라
 * 아무도 모르게 그렇게 된다 — 그래서 조용히 넘기지 않고 여기서 세운다.
 */
function isShallow() {
  return (
    execFileSync("git", ["rev-parse", "--is-shallow-repository"], {
      cwd: REPO,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim() === "true"
  );
}

function assertFullClone() {
  try {
    if (!isShallow()) return;
  } catch {
    return; // git 이 없거나 저장소가 아니면 어차피 mtime 으로 떨어진다
  }

  // Cloudflare Pages 는 커밋 하나만 받고 **깊이를 바꿀 설정이 없다** — `fetch-depth: 0` 은
  // Actions 얘기라 여기선 줄 데가 없다. 빌더에 origin 인증이 남아 있으면 스스로 되받는다.
  // 못 받으면 아래에서 원래대로 세운다 — 조용히 오늘 날짜를 찍느니 빌드를 깬다.
  try {
    execFileSync("git", ["fetch", "--unshallow", "--no-tags"], {
      cwd: REPO,
      stdio: "ignore",
    });
    if (!isShallow()) return;
  } catch {
    /* 아래에서 세운다 */
  }

  throw new Error(
    "얕은 클론이고 되받지도 못했다. 문서 갱신일이 전부 오늘로 찍힌다 — " +
      "GitHub Actions 면 fetch-depth: 0, Cloudflare Pages 면 빌드를 Actions 로 옮겨라.",
  );
}

/** site/docs 는 git 이력이 없다. 반드시 **원본 경로**로 조회해야 한다. */
function lastChange(srcAbs) {
  try {
    const out = execFileSync(
      "git",
      ["log", "-1", "--format=%as%x1f%an", "--", srcAbs],
      { cwd: REPO, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
    ).trim();
    if (out) {
      const [date, author] = out.split("\x1f");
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
  return {
    date: s.mtime.toISOString().slice(0, 10),
    author: null,
    tracked: false,
  };
}

function injectLastUpdate(text, { date, author }) {
  const block = author
    ? `last_update:\n  date: ${date}\n  author: ${JSON.stringify(author)}\n`
    : `last_update:\n  date: ${date}\n`;

  // `startsWith("---\n")` 로 보면 CRLF 파일을 놓쳐서 **두 번째 frontmatter 를 얹는다**.
  // 그러면 원본 frontmatter 가 본문으로 내려와 `title: …` 이 글자로 보인다.
  const fm = text.match(/^---\r?\n([\s\S]*?\r?\n)---\r?\n/);
  if (fm) {
    if (fm[1].includes("last_update:")) return text;
    return `---\n${fm[1]}${block}---\n` + text.slice(fm[0].length);
  }
  return `---\n${block}---\n\n` + text;
}

/** 하위 폴더 → 이전 기록 날짜 목록(최신순). */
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
  return text.replace(
    /\[([^\]]+)\]\((\.\.?\/[^)\s#]+)(?:#[^)\s]*)?\)/g,
    (m, label, rel) => {
      const target = path.resolve(dirAbs, rel);
      const exists =
        existsSync(target) &&
        (path.extname(target) !== "" ||
          existsSync(path.join(target, "README.md")));
      return exists ? m : label;
    },
  );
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
    .replace(/\]\((?:\.\.\/)+README\.md\)/g, "](/)")
    .replace(/\]\(([^)\s]*?)README\.md((?:#[^)\s]*)?)\)/g, "]($1index.md$2)");
}

async function main() {
  assertFullClone();
  await mkdir(OUT_DOCS, { recursive: true });

  VERSIONS = await scanVersionFolders();

  let md = 0;
  let asset = 0;
  let changed$ = 0;

  const copyOne = async (src, relFromRepo) => {
    const isMd = src.endsWith(".md");

    let rel = relFromRepo;
    if (isMd && path.basename(rel) === "README.md") {
      rel = path.join(path.dirname(rel), "index.md");
    }
    const dest = path.join(OUT_DOCS, rel);

    if (!isMd) {
      if (await writeIfChanged(dest, await readFile(src))) changed$ += 1;
      asset += 1;
      return;
    }

    let raw = await readFile(src, "utf8");
    let changed = await lastChangeOrMtime(src);

    const folder = path.dirname(relFromRepo);
    const versions = VERSIONS.get(folder);
    const frozen =
      versions && path.basename(relFromRepo).match(VERSION_FILE)?.[1];
    if (frozen) {
      // 얼린 판의 "마지막 업데이트"는 커밋한 날이 아니라 그 판의 날짜다.
      changed = { ...changed, date: frozen };
      raw = dropDeadLinks(raw, path.dirname(src));
    }

    if (
      await writeIfChanged(dest, injectLastUpdate(rewriteLinks(raw), changed))
    )
      changed$ += 1;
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

  const adr = await writeAdrIndex();
  if (adr.rewritten) changed$ += 1;
  const gone = await prune();

  console.log(
    `동기화 — 대상 ${md + asset} · 바뀜 ${changed$} · 지움 ${gone}` +
      ` (ADR ${adr.count} · 이전 기록 ${[...VERSIONS.values()].flat().length})`,
  );
}

/** 손으로 유지하는 목록은 ADR 이 하나 늘 때마다 낡는다. 그래서 파일에서 읽어 세운다. */
async function writeAdrIndex() {
  const dir = path.join(REPO, "adr");
  if (!existsSync(dir)) return { count: 0, rewritten: false };
  const rows = [];
  const cell = (v) => String(v).replace(/\|/g, "\\|");

  for (const name of (await readdir(dir)).sort()) {
    const no = name.match(/^(\d{4})-.*\.md$/)?.[1];
    if (!no) continue;
    const text = await readFile(path.join(dir, name), "utf8");
    rows.push({
      no,
      slug: name.replace(/\.md$/, ""),
      title: text.match(/^#\s+(.+)$/m)?.[1]?.trim() ?? name,
      status: text.match(/^-\s*상태:\s*(.+)$/m)?.[1]?.trim() ?? "—",
      date: text.match(/^-\s*작성일:\s*(.+)$/m)?.[1]?.trim() ?? "—",
    });
  }

  const newest =
    rows
      .map((r) => r.date)
      .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
      .sort()
      .at(-1) ?? new Date().toISOString().slice(0, 10);

  const body = `---
title: 설계 결정 (ADR)
description: 왜 그렇게 정했는지, 무엇을 대신 버렸는지
last_update:
  date: ${newest}
  author: sync-content.mjs
---

# 설계 결정 (ADR)

중요한 설계/운영 결정에 대한 맥락, 결정, 대안, 결과를 작성한다.

총 **${rows.length}건**

| # | 결정 | 상태 | 작성일 |
|---|---|---|---|
${rows.map((r) => `| ${r.no} | [${cell(r.title)}](/adr/${r.slug}) | ${cell(r.status)} | ${cell(r.date)} |`).join("\n")}
`;

  const rewritten = await writeIfChanged(
    path.join(OUT_DOCS, "adr", "index.md"),
    body,
  );
  return { count: rows.length, rewritten };
}


main().catch((e) => {
  console.error(e);
  process.exit(1);
});
