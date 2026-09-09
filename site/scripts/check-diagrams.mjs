/**
 * 문서가 부르는 `<Diagram id="…" />` 가 실제 그림과 맞는지 확인한다.
 *
 * 오타 하나면 페이지에 빈 자리가 남는데 빌드는 통과한다. 그래서 셋을 본다 —
 * 없는 id 를 부르지 않는지, 같은 그림을 두 곳에서 쓰지 않는지,
 * 만들어 놓고 아무도 안 쓰는 그림이 없는지.
 */
import { realpathSync } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const REF = /<Diagram\b[^>]*?\bid=["']([^"']+)["']/g;

export function validate(files, available) {
  const issues = [];
  const seen = new Map();
  for (const file of files) {
    for (const [, id] of file.content.matchAll(REF)) {
      if (!available.has(id)) issues.push({ code: "unknown-diagram", path: file.path, id });
      else if (seen.has(id)) issues.push({ code: "duplicate-diagram", path: file.path, id, first: seen.get(id) });
      else seen.set(id, file.path);
    }
  }
  for (const id of available) {
    if (!seen.has(id)) issues.push({ code: "orphan-diagram", id });
  }
  return issues;
}

const DOCS = [
  "architecture/information-architecture",
  "architecture/application-architecture",
  "architecture/system-architecture",
  "architecture/cloud-architecture",
  "flows/meeting-lifecycle",
  "flows/ai-agent",
];

async function main() {
  const site = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
  const repo = path.dirname(site);
  // 현재 문서(README)와 날짜 기록을 함께 본다. 옛 판으로 내려간 그림도 여전히 쓰이는 그림이다.
  const files = (
    await Promise.all(
      DOCS.map(async (name) => {
        const dir = path.join(repo, name);
        const names = (await readdir(dir)).filter((f) => f.endsWith(".md"));
        return Promise.all(
          names.map(async (f) => ({
            path: `${name}/${f}`,
            content: await readFile(path.join(dir, f), "utf8"),
          })),
        );
      }),
    )
  ).flat();
  const svgs = await readdir(path.join(site, "static", "diagrams"));
  const available = new Set(
    svgs.filter((f) => f.endsWith(".svg")).map((f) => f.replace(/\.svg$/, "")),
  );
  const issues = validate(files, available);
  if (issues.length) {
    console.error(issues);
    process.exitCode = 1;
    return;
  }
  console.log(`다이어그램 검사 — 문서 ${files.length}개 · 그림 ${available.size}개 모두 연결됨`);
}

// realpath 로 비교한다. pnpm 이나 worktree 가 심볼릭 링크로 부르면 경로가 안 맞아
// "검사 통과" 가 아니라 "검사 안 함" 이 된다.
if (realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
