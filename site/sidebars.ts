import type { SidebarsConfig } from '@docusaurus/plugin-content-docs';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';

/**
 * **네비게이션 항목마다 사이드바를 하나씩 둔다.** 섹션에 들어가면 그 섹션만 보인다 —
 * ADR 스무 장이 아키텍처를 읽는 동안 좌측을 차지하지 않는다.
 * 섹션 사이의 이동은 상단 네비게이션이 맡는다.
 *
 * 문서 자체는 prebuild(scripts/sync-content.mjs)가 저장소 루트에서 복사해 온다.
 * 폴더의 README.md 는 복사 과정에서 index.md 로 바뀌므로 id 는 `<폴더>/index`.
 */

type SidebarItem = Extract<SidebarsConfig[string], readonly unknown[]>[number];

const DOCS = path.join(__dirname, 'docs');

/**
 * 섹션 문서 하나 = 항목 하나.
 * 날짜별 기록(`YYYY-MM-DD.md`)이 있으면 그 아래로 접어 넣는다. 없으면 문서 하나만 표시한다.
 * 목록은 동기화된 `docs/`를 그대로 읽으므로 기록이 늘어나도 이 파일은 수정하지 않는다.
 *
 * **없는 폴더는 건너뛴다.** 아키텍처 본문을 다시 쓰는 중이라 폴더가 들락거린다.
 * 여기서 터뜨리면 문서 한 장 때문에 사이트 전체가 안 뜬다.
 */
function sectionDoc(
  dir: string,
  name: string,
  label: string,
  state: "현재" | "목표" | "코드 기준",
): SidebarItem | null {
  const abs = path.join(DOCS, dir, name);
  if (!existsSync(abs)) return null;

  const id = `${dir}/${name}/index`;
  const dates = readdirSync(abs)
    .map((f) => f.match(/^(\d{4}-\d{2}-\d{2})\.md$/)?.[1])
    .filter((d): d is string => Boolean(d))
    .sort()
    .reverse();

  return {
    type: "category",
    label,
    collapsed: true,
    items: [
      { type: "doc", id, label: state },
      ...dates.map((d) => ({
        type: "doc" as const,
        id: `${dir}/${name}/${d}`,
        label: `${d} 기록`,
      })),
    ],
  };
}

/**
 * ADR 라벨은 `0007 · dispatch-after-commit` — 제목이 아니라 **파일명 slug** 를 쓴다.
 *
 * ADR 제목은 서술문이라 핵심이 뒤에 있다. "외부로 나가는 식별자는 auto-increment 대신
 * TSID 를 쓴다" 를 사이드바 폭에 맞춰 자르면 정작 TSID 가 잘려 나간다. slug 는 이미 사람이
 * 핵심만 뽑아 지은 이름이라 짧으면서 안 잘린다. 전체 제목은 ADR 색인과 본문에서 보인다.
 *
 * 목록은 파일에서 읽는다 — ADR 을 하나 더 쓰면 이 파일은 안 건드린다.
 */
function adrDocs(): SidebarItem[] {
  return readdirSync(path.join(DOCS, 'adr'))
    .filter((f) => /^\d{4}-.+\.md$/.test(f))
    .sort()
    .map((f) => {
      const slug = f.replace(/\.md$/, '');
      return {
        type: 'doc' as const,
        id: `adr/${slug}`,
        label: `${slug.slice(0, 4)} · ${slug.slice(5)}`,
      };
    });
}

const sidebars: SidebarsConfig = {
  architecture: [
    { type: 'doc', id: 'architecture/index', label: '개요' },
    // 추상적인 것부터 구체적인 것으로. 읽는 순서가 곧 의존 순서다.
    sectionDoc('architecture', 'information-architecture', '정보 구조 (IA)', '목표'),
    sectionDoc('architecture', 'application-architecture', '애플리케이션 아키텍처 (AA)', '목표'),
    sectionDoc('architecture', 'system-architecture', '시스템 아키텍처 (SA)', '목표'),
    sectionDoc('architecture', 'cloud-architecture', '클라우드 아키텍처 (CA)', '현재'),
  ].filter((item): item is SidebarItem => item !== null),

  // 구조가 아니라 순서를 묻는 문서다. 같은 시스템을 다루지만 질문이 달라 따로 뒀다.
  flows: [
    { type: 'doc', id: 'flows/index', label: '개요' },
    sectionDoc('flows', 'meeting-lifecycle', '회의 처리 흐름', '목표'),
    sectionDoc('flows', 'data-deletion', '데이터 삭제', '코드 기준'),
    sectionDoc('flows', 'ai-agent', 'AI 실행 구조', '코드 기준'),
    sectionDoc('flows', 'ai-live', '회의 중 실시간 처리', '코드 기준'),
    sectionDoc('flows', 'ai-chat', '에이전트 채팅', '코드 기준'),
    sectionDoc('flows', 'ai-analysis', '회의 뒤 분석', '코드 기준'),
    sectionDoc('flows', 'ai-evaluation', 'AI 평가 방법론과 실험', '코드 기준'),
  ].filter((item): item is SidebarItem => item !== null),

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
