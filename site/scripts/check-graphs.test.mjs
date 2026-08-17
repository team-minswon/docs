import { describe, expect, it } from 'vitest';
import { CATALOG_FILES, scanCatalogIds, scanGraphReferences, validateGraphReferences } from './check-graphs.mjs';

describe('그래프 문서 검사', () => {
  it('모든 카탈로그 소스 파일을 검사한다', () => {
    expect(CATALOG_FILES).toEqual(['generated.ts', 'agent.ts', 'overviews.ts']);
  });

  it('생성된 TypeScript 객체의 ID를 읽는다', () => {
    expect([...scanCatalogIds(`export const diagrams = [
      { "id": "sa.01", "kind": "topology", "edges": [{ "id": "sa.01.e1" }] },
      { "id": "ca.02", "kind": "state", "nodes": [] }
    ]`)]).toEqual(['sa.01', 'ca.02']);
  });
  it('직접 작성한 TypeScript 객체의 ID도 읽는다', () => {
    expect([...scanCatalogIds(`export const diagrams = [
      { id: 'agent.01', kind: 'state', nodes: [] },
      { id: 'agent.02', kind: 'state', nodes: [] }
    ]`)]).toEqual(['agent.01', 'agent.02']);
  });
  it('현재 문서의 컴포넌트 참조와 Mermaid 수를 센다', () => {
    expect(scanGraphReferences('<ArchitectureGraph id="sa.overview" />\n```mermaid\ngraph LR\n```')).toEqual({
      ids: ['sa.overview'], mermaidCount: 1,
    });
  });

  it('중복·미등록 참조와 현재 문서의 Mermaid를 보고한다', () => {
    const issues = validateGraphReferences([
      { path: 'a.md', content: '<ArchitectureGraph id="known" /><ArchitectureGraph id="known" />' },
      { path: 'b.md', content: '<ArchitectureGraph id="missing" />\n```mermaid\n```' },
    ], new Set(['known']));

    expect(issues.map((issue) => issue.code)).toEqual(['duplicate-reference', 'unknown-reference', 'live-mermaid']);
  });
});
