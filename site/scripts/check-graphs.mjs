import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const GRAPH = /<ArchitectureGraph\s+id=["']([^"']+)["']\s*\/>/g;
const MERMAID = /^```\s*mermaid\s*$/gm;
export const CATALOG_FILES = ['generated.ts', 'agent.ts', 'overviews.ts'];

export function scanGraphReferences(markdown) {
  return { ids: [...markdown.matchAll(GRAPH)].map((match) => match[1]), mermaidCount: [...markdown.matchAll(MERMAID)].length };
}

export function scanCatalogIds(source) {
  return new Set([...source.matchAll(/(?:["']id["']|\bid)\s*:\s*["']([a-z][a-z0-9-]*\.[a-z0-9.-]+)["']\s*,\s*(?:["']kind["']|\bkind)\s*:/g)].map((match) => match[1]));
}

export function validateGraphReferences(files, catalogIds) {
  const issues = [];
  const seen = new Map();
  for (const file of files) {
    const scan = scanGraphReferences(file.content);
    for (const id of scan.ids) {
      if (seen.has(id)) issues.push({ code: 'duplicate-reference', path: file.path, id });
      else seen.set(id, file.path);
      if (!catalogIds.has(id)) issues.push({ code: 'unknown-reference', path: file.path, id });
    }
    if (scan.mermaidCount) issues.push({ code: 'live-mermaid', path: file.path, count: scan.mermaidCount });
  }
  return issues;
}

async function main() {
  const site = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
  const repo = path.dirname(site);
  const docs = [
    'architecture/information-architecture',
    'architecture/application-architecture',
    'architecture/system-architecture',
    'architecture/cloud-architecture',
    'flows/meeting-lifecycle',
    'flows/ai-agent',
  ];
  const files = await Promise.all(docs.map(async (name) => ({ path: `${name}/README.md`, content: await readFile(path.join(repo, name, 'README.md'), 'utf8') })));
  const catalogText = (await Promise.all(CATALOG_FILES.map((file) => (
    readFile(path.join(site, 'src/graphs/catalog', file), 'utf8')
  )))).join('\n');
  const replaced = new Set(['chat.01', 'chat.02', 'chat.03', 'chat.04', 'live.01', 'live.02', 'live.03']);
  const ids = new Set([...scanCatalogIds(catalogText)].filter((id) => !replaced.has(id)));
  const issues = validateGraphReferences(files, ids);
  if (issues.length) { console.error(issues); process.exitCode = 1; }
  else console.log(`그래프 검사 — 현재 문서 ${files.length}개 · 참조 ${files.flatMap((file) => scanGraphReferences(file.content).ids).length}개 · Mermaid 0개`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
