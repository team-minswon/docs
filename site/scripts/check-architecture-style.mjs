import { realpathSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const RULES = [
  ['rhetorical-heading', /^>\s*\*\*[^*\n]+\?\*\*/gm],
  ['personified-diagram', /그림이\s+(?:말하는|답하는)|그림이[^.\n]*진다|답하는 질문/g],
  ['personified-document', /문서(?:가|는|이)[^.\n]*진다/g],
  ['reading-time-copy', /10초 안에 읽혀야/g],
  ['question-heading', /^#{1,6}\s+[^\n]*\?\s*$/gm],
  ['warning-symbol', /⚠️|❌|✅/gu],
  ['stock-emphasis', /\*\*(?:핵심은|주의:|왜 이렇게)[^*]*\*\*/g],
  ['generated-idiom', /지는 것이 없다|이 그림에서 읽어야 하는 것(?:\s+[가-힣]+)?/g],
  ['meta-document-intro', /이 문서(?:는|에서는)\s+/g],
  ['stock-current-structure', /^현재 구조는\s+/gm],
  ['stock-next-list', /다음과 같다[.:]?$/gm],
];

/**
 * 각 아키텍처 문서는 **전체 구성 그림으로 시작**하고, 그 아래에 이어지는
 * 상세 그림을 이 목록대로 갖는다. 순서가 바뀌면 문서가 결론부터 읽히지 않는다.
 */
const OVERVIEW_RULES = {
  'information-architecture': { overview: 'ia-screens', details: [] },
  'application-architecture': { overview: 'aa-overview', details: [] },
  'system-architecture': {
    overview: 'sa-overview',
    details: ['sa-realtime', 'sa-postmeeting'],
  },
  'cloud-architecture': { overview: 'ca-current', details: [] },
  'ai-agent': { overview: 'agent-overview', details: [] },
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
  const ids = [...markdown.matchAll(/<Diagram\b[^>]*?\bid=["']([^"']+)["']/g)].map((match) => match[1]);
  const issues = [];
  if (ids[0] !== rule.overview) {
    issues.push({ code: 'overview-first', line: 1, text: `${rule.overview} must be first` });
  }
  for (const id of rule.details) {
    if (!ids.includes(id)) issues.push({ code: 'missing-detail-graph', line: 1, text: id });
  }
  // 순서까지 본다. 존재만 보면 상세 둘이 뒤바뀌어도 통과해서, 위 주석이 약속한
  // "결론부터 읽힌다" 가 지켜지지 않는다.
  const found = ids.filter((id) => rule.details.includes(id));
  if (found.length === rule.details.length && found.join() !== rule.details.join()) {
    issues.push({ code: 'detail-order', line: 1, text: `${rule.details.join(' → ')} 순서로 둔다` });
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

// realpath 로 비교한다. pnpm 이나 worktree 가 심볼릭 링크로 부르면 경로가 안 맞아
// "검사 통과" 가 아니라 "검사 안 함" 이 된다.
if (realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
