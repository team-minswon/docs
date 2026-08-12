import type { SidebarsConfig } from '@docusaurus/plugin-content-docs';
import { readdirSync } from 'node:fs';
import path from 'node:path';

/**
 * 네비게이션 항목마다 사이드바를 하나씩 둔다.
 * 문서 자체는 prebuild(scripts/sync-content.mjs)가 저장소 루트에서 복사해 온다.
 * 폴더의 README.md 는 복사 과정에서 index.md 로 바뀌므로 id 는 `<폴더>/index`.
 */

type SidebarItem = Extract<SidebarsConfig[string], readonly unknown[]>[number];

/**
 * 아키텍처 문서 하나 = 항목 하나.
 * 얼려둔 지난 판(`YYYY-MM-DD.md`)이 있으면 그 아래로 접어 넣는다. 없으면 그냥 문서 하나다.
 * 목록은 동기화된 `docs/` 를 그대로 읽는다 — 판을 늘려도 이 파일은 안 건드린다.
 */
function archDoc(name: string, label: string): SidebarItem {
  const id = `architecture/${name}/index`;
  const dates = readdirSync(path.join(__dirname, 'docs/architecture', name))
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
        {
          type: 'category',
          label: '확장 · 1만/10만',
          collapsed: true,
          link: { type: 'doc', id: 'architecture/scaling/index' },
          items: [
            { type: 'doc', id: 'architecture/scaling/user-flow', label: '사용자 흐름 · 회의 전·중·후' },
            { type: 'doc', id: 'architecture/scaling/information-architecture', label: 'IA · 정보 구조' },
            { type: 'doc', id: 'architecture/scaling/application-architecture', label: 'AA · 애플리케이션' },
            { type: 'doc', id: 'architecture/scaling/data-architecture', label: 'DA · 데이터' },
            { type: 'doc', id: 'architecture/scaling/erd', label: 'ERD · 테이블' },
            { type: 'doc', id: 'architecture/scaling/system-architecture', label: 'SA · 시스템' },
            { type: 'doc', id: 'architecture/scaling/cloud-architecture', label: 'CA · 클라우드' },
            { type: 'doc', id: 'architecture/scaling/ontology', label: '온톨로지 · 그래프' },
            { type: 'doc', id: 'architecture/scaling/realtime', label: '실시간 경로 · 에이전트' },
          ],
        },
        archDoc('erd', 'ERD · 테이블'),
      ],
    },
    { type: 'doc', id: 'diagrams', label: '다이어그램 색인' },
    { type: 'doc', id: 'domain/domain-model', label: '도메인 모델' },
  ],

  contracts: [
    {
      type: 'category',
      label: '계약 (contracts)',
      collapsed: false,
      link: { type: 'doc', id: 'contracts/index' },
      items: [{ type: 'doc', id: 'contracts/agent-chat-flow', label: '채팅 SSE 흐름' }],
    },
    {
      type: 'category',
      label: '인터페이스 규약',
      collapsed: false,
      link: { type: 'doc', id: 'interfaces/index' },
      items: [
        { type: 'doc', id: 'interfaces/common-conventions', label: '공통 규약' },
        { type: 'doc', id: 'interfaces/server-web', label: 'server ↔ web' },
        { type: 'doc', id: 'interfaces/server-ai', label: 'server ↔ ai' },
        { type: 'doc', id: 'interfaces/api-registry', label: 'API 레지스트리' },
      ],
    },
  ],

  adr: [
    {
      type: 'category',
      label: '설계 결정 (ADR)',
      collapsed: false,
      link: { type: 'doc', id: 'adr/index' },
      items: [
        { type: 'doc', id: 'adr/0001-analysis-execution-engine', label: '0001 · 분석 실행 엔진' },
        { type: 'doc', id: 'adr/0002-observability-langfuse', label: '0002 · 관측은 Langfuse' },
        { type: 'doc', id: 'adr/0003-embedding-in-mvp', label: '0003 · 임베딩을 MVP에' },
        { type: 'doc', id: 'adr/0004-prod-deployment-ec2-ssm', label: '0004 · EC2 + SSM 배포' },
        { type: 'doc', id: 'adr/0005-checkpoint-connection-stability', label: '0005 · checkpoint 커넥션' },
        { type: 'doc', id: 'adr/0006-no-analysis-concurrency-cap', label: '0006 · 동시 실행 상한 없음' },
        { type: 'doc', id: 'adr/0007-responses-api-without-server-state', label: '0007 · Responses API 무상태' },
        { type: 'doc', id: 'adr/0008-freeze-meeting-context', label: '0008 · 맥락을 얼린다 (proposed)' },
      ],
    },
  ],
};

export default sidebars;
