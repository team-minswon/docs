import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const RULES = [
  ['rhetorical-heading', /^>\s*\*\*[^*\n]+\?\*\*/gm],
  ['personified-diagram', /그림이\s+(?:말하는|답하는)|그림이[^.\n]*진다|답하는 질문/g],
  ['personified-document', /(?:문서|색)(?:가|는|이)[^.\n]*진다/g],
  ['reading-time-copy', /10초 안에 읽혀야/g],
  ['question-heading', /^#{1,6}\s+[^\n]*\?\s*$/gm],
  ['warning-symbol', /⚠️|❌|✅/gu],
  ['stock-emphasis', /\*\*(?:핵심은|주의:|왜 이렇게)[^*]*\*\*/g],
  ['generated-idiom', /지는 것이 없다|이 그림에서 읽어야 하는 것(?:\s+[가-힣]+)?/g],
  ['meta-document-intro', /이 문서(?:는|에서는)\s+/g],
  ['stock-current-structure', /^현재 구조는\s+/gm],
  ['stock-next-list', /다음과 같다[.:]?$/gm],
];

const OVERVIEW_RULES = {
  'application-architecture': {
    overview: 'aa.overview',
    details: ['aa.01', 'aa.02', 'aa.03', 'aa.04'],
  },
  'system-architecture': {
    overview: 'sa.overview',
    details: ['sa.01', 'sa.02', 'sa.03', 'sa.04'],
  },
  'cloud-architecture': {
    overview: 'ca.overview',
    details: ['ca.01', 'ca.02', 'ca.03', 'ca.04', 'ca.05', 'ca.06', 'ca.07', 'ca.08'],
  },
};

export function findStyleIssues(markdown) {
  return RULES.flatMap(([code, pattern]) => [...markdown.matchAll(pattern)].map((match) => ({
    code,
    line: markdown.slice(0, match.index).split('\n').length,
    text: match[0],
  })));
}

export function findOverviewIssues(name, markdown) {
  const rule = OVERVIEW_RULES[name];
  if (!rule) return [];
  const ids = [...markdown.matchAll(/<ArchitectureGraph\s+id=["']([^"']+)["']\s*\/>/g)].map((match) => match[1]);
  const issues = [];
  if (ids[0] !== rule.overview) {
    issues.push({ code: 'overview-first', line: 1, text: `${rule.overview} must be first` });
  }
  for (const id of rule.details) {
    if (!ids.includes(id)) issues.push({ code: 'missing-detail-graph', line: 1, text: id });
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
  const results = [];
  for (const dir of docs) {
    const relative = `${dir}/README.md`;
    const markdown = await readFile(path.join(repo, relative), 'utf8');
    const name = path.basename(dir);
    results.push(...findStyleIssues(markdown).map((issue) => ({ ...issue, path: relative })));
    results.push(...findOverviewIssues(name, markdown).map((issue) => ({ ...issue, path: relative })));
  }
  if (results.length) {
    for (const issue of results) console.error(`${issue.path}:${issue.line} ${issue.code} ${issue.text}`);
    process.exitCode = 1;
    return;
  }
  console.log(`문체 검사 — 현재 문서 ${docs.length}개`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
