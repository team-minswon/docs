/**
 * 문서가 부르는 `<Diagram id="…" />` 가 실제 그림과 맞는지 확인한다.
 *
 * 오타 하나면 페이지에 빈 자리가 남는데 빌드는 통과한다. 그래서 셋을 본다 —
 * 없는 id 를 부르지 않는지, 같은 그림을 두 곳에서 쓰지 않는지,
 * 만들어 놓고 아무도 안 쓰는 그림이 없는지.
 *
 * 그리고 **파일 안도 본다.** 예전에는 파일 이름만 봐서, 0바이트 SVG 나 그래프가
 * 빠진 그림이 그대로 통과했다. 그러면 페이지에서 클릭·강조가 에러 없이 죽는다.
 * draw.io 는 CI 에 없어 산출물을 커밋하므로, 여기가 그걸 볼 마지막 자리다.
 */
import { realpathSync } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const REF = /<Diagram\b[^>]*?\bid=["']([^"']+)["']/g;

/**
 * 그림 한 장의 산출물이 성한지 본다.
 *
 * SVG 와 그래프는 같은 `.drawio` 에서 나란히 뽑히므로, 그래프가 가리키는 셀은
 * 반드시 그림에도 있어야 한다. 하나라도 어긋나면 둘 중 하나가 낡은 것이다.
 */
export function checkArtifact(id, svg, graphText) {
  const issues = [];
  if (!svg || !svg.includes("<svg")) {
    issues.push({ code: "empty-svg", id });
    return issues;
  }
  let graph;
  try {
    graph = JSON.parse(graphText ?? "");
  } catch {
    issues.push({ code: "missing-graph", id });
    return issues;
  }
  const nodes = Object.keys(graph.labels ?? {});
  const edges = graph.edges ?? [];
  if (!nodes.length) issues.push({ code: "empty-graph", id });

  const drawn = new Set([...svg.matchAll(/data-cell-id="([^"]*)"/g)].map(([, cell]) => cell));
  const missing = [...nodes, ...edges.map((e) => e.id)].filter((cell) => !drawn.has(cell));
  if (missing.length) {
    issues.push({ code: "graph-out-of-sync", id, missing: missing.slice(0, 5) });
  }
  return issues;
}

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
  const dir = path.join(site, "static", "diagrams");
  const names = await readdir(dir);
  const available = new Set(
    names.filter((f) => f.endsWith(".svg")).map((f) => f.replace(/\.svg$/, "")),
  );
  const issues = validate(files, available);
  for (const gid of available) {
    const [svg, graph] = await Promise.all([
      readFile(path.join(dir, `${gid}.svg`), "utf8").catch(() => ""),
      readFile(path.join(dir, `${gid}.graph.json`), "utf8").catch(() => null),
    ]);
    issues.push(...checkArtifact(gid, svg, graph));
  }
  if (issues.length) {
    console.error(issues);
    process.exitCode = 1;
    return;
  }
  console.log(
    `다이어그램 검사 — 문서 ${files.length}개 · 그림 ${available.size}장, 문서와 연결되고 그래프가 그림과 맞는다`,
  );
}

// realpath 로 비교한다. pnpm 이나 worktree 가 심볼릭 링크로 부르면 경로가 안 맞아
// "검사 통과" 가 아니라 "검사 안 함" 이 된다.
if (realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
