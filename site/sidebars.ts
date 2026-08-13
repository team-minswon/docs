import type { SidebarsConfig } from '@docusaurus/plugin-content-docs';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

/**
 * 네비게이션 항목마다 사이드바를 하나씩 둔다.
 * 문서 자체는 prebuild(scripts/sync-content.mjs)가 저장소 루트에서 복사해 온다.
 * 폴더의 README.md 는 복사 과정에서 index.md 로 바뀌므로 id 는 `<폴더>/index`.
 */

type SidebarItem = Extract<SidebarsConfig[string], readonly unknown[]>[number];

const DOCS = path.join(__dirname, 'docs');

/**
 * 아키텍처 문서 하나 = 항목 하나.
 * 얼려둔 지난 판(`YYYY-MM-DD.md`)이 있으면 그 아래로 접어 넣는다. 없으면 그냥 문서 하나다.
 * 목록은 동기화된 `docs/` 를 그대로 읽는다 — 판을 늘려도 이 파일은 안 건드린다.
 */
function archDoc(name: string, label: string): SidebarItem {
  const id = `architecture/${name}/index`;
  const dates = readdirSync(path.join(DOCS, 'architecture', name))
    .map((f) => f.match(/^(\d{4}-\d{2}-\d{2})\.md$/)?.[1])
    .filter((d): d is string => Boolean(d))
    .sort()
    .reverse();

  if (!dates.length) return { type: 'doc', id, label };

  return {
    type: 'category',
    label,
    collapsed: true,
    link: { type: 'doc', id },
    items: [
      { type: 'html', value: '지난 판', className: 'sidebar-caption', defaultStyle: true },
      ...dates.map((d) => ({ type: 'doc' as const, id: `architecture/${name}/${d}`, label: d })),
    ],
  };
}

/**
 * ADR 은 번호가 곧 식별자다. 라벨은 `0007 · <제목>`.
 * 목록도 제목도 파일에서 읽는다 — ADR 을 하나 더 쓰면 이 파일은 안 건드린다.
 */
function adrDocs(): SidebarItem[] {
  const dir = path.join(DOCS, 'adr');
  return readdirSync(dir)
    .filter((f) => /^\d{4}-.+\.md$/.test(f))
    .sort()
    .map((f) => {
      const title = readFileSync(path.join(dir, f), 'utf8').match(/^#\s+(.+)$/m)?.[1]?.trim();
      return {
        type: 'doc' as const,
        id: `adr/${f.replace(/\.md$/, '')}`,
        label: `${f.slice(0, 4)} · ${title ?? f}`,
      };
    });
}

const sidebars: SidebarsConfig = {
  architecture: [
    {
      type: 'category',
      label: '아키텍처',
      collapsed: false,
      link: { type: 'doc', id: 'architecture/index' },
      items: [
        archDoc('user-flow', '사용자 흐름 · 회의 전·중·후'),
        archDoc('information-architecture', 'IA · 정보 구조'),
        archDoc('application-architecture', 'AA · 애플리케이션'),
        archDoc('system-architecture', 'SA · 시스템'),
        archDoc('cloud-architecture', 'CA · 클라우드'),
        archDoc('data-architecture', 'DA · 데이터'),
        archDoc('erd', 'ERD · 테이블'),
      ],
    },
    { type: 'doc', id: 'diagrams', label: '다이어그램 색인' },
  ],

  adr: [
    {
      type: 'category',
      label: '설계 결정 (ADR)',
      collapsed: false,
      link: { type: 'doc', id: 'adr/index' },
      items: adrDocs(),
    },
  ],
};

export default sidebars;
