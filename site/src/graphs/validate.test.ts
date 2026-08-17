import { describe, expect, it } from 'vitest';
import type { TopologyDiagram } from './schema';
import { validateDiagram } from './validate';
import { getAllDiagrams } from './catalog';

const valid: TopologyDiagram = {
  id: 'test.valid',
  kind: 'topology',
  title: '정상 그래프',
  description: '검증용',
  direction: 'RIGHT',
  layers: [{ id: 'app', label: '애플리케이션' }],
  groups: [],
  nodes: [
    { id: 'a', label: 'A', role: 'service', layer: 'app' },
    { id: 'b', label: 'B', role: 'data', layer: 'app' },
  ],
  edges: [{ id: 'a-b', source: 'a', target: 'b', label: '호출' }],
};

describe('validateDiagram', () => {
  it('정상 그래프를 허용한다', () => {
    expect(validateDiagram(valid)).toEqual([]);
  });

  it('중복 노드와 없는 끝점을 함께 보고한다', () => {
    const broken: TopologyDiagram = {
      ...valid,
      nodes: [...valid.nodes, { ...valid.nodes[0] }],
      edges: [{ id: 'missing', source: 'a', target: 'ghost' }],
    };

    expect(validateDiagram(broken).map((issue) => issue.code)).toEqual([
      'duplicate-node',
      'missing-target',
    ]);
  });

  it('등록되지 않은 레이어와 그룹을 거부한다', () => {
    const broken: TopologyDiagram = {
      ...valid,
      nodes: [{ id: 'a', label: 'A', role: 'service', layer: 'ghost', group: 'outside' }],
      edges: [],
    };

    expect(validateDiagram(broken).map((issue) => issue.code)).toEqual([
      'missing-layer',
      'missing-group',
    ]);
  });

  it('경계 순환과 등록되지 않은 경계 및 port를 거부한다', () => {
    const broken = {
      ...valid,
      groups: [
        { id: 'vpc', label: 'VPC', kind: 'vpc', parent: 'az-a' },
        { id: 'az-a', label: '가용 영역 A', kind: 'az', parent: 'vpc' },
      ],
      nodes: [
        {
          id: 'api', label: 'API', role: 'service', boundary: 'missing',
          ports: [{ id: 'out', side: 'right', direction: 'out' }],
        },
        {
          id: 'db', label: 'PostgreSQL', role: 'data',
          ports: [{ id: 'in', side: 'left', direction: 'in' }],
        },
      ],
      edges: [{
        id: 'api-db', source: 'api', sourcePort: 'missing',
        target: 'db', targetPort: 'in', kind: 'data',
      }],
    } as unknown as TopologyDiagram;

    expect(validateDiagram(broken).map((issue) => issue.code)).toEqual([
      'boundary-cycle',
      'boundary-cycle',
      'missing-boundary',
      'missing-source-port',
    ]);
  });
});

describe('현재 그래프 카탈로그', () => {
  const expectedIds = [
    'ia.01', 'ia.02',
    'aa.overview', 'aa.01', 'aa.02', 'aa.03', 'aa.04',
    'sa.overview', 'sa.01', 'sa.02', 'sa.03', 'sa.04',
    'ca.overview', 'ca.01', 'ca.02', 'ca.03', 'ca.04', 'ca.05', 'ca.06', 'ca.07', 'ca.08',
    'meeting.01', 'meeting.02', 'meeting.03', 'meeting.04', 'meeting.05',
    'agent.overview', 'agent.01', 'agent.02', 'agent.03', 'agent.04', 'agent.05', 'agent.06', 'agent.07',
  ];

  it('34개 그래프가 모두 무결하다', () => {
    const diagrams = getAllDiagrams();
    expect(diagrams).toHaveLength(34);
    expect(diagrams.map((diagram) => diagram.id).sort()).toEqual([...expectedIds].sort());
    expect(diagrams.flatMap(validateDiagram)).toEqual([]);
  });

  it('AI 전체도는 provider Agent를 접지 않고 routing과 병렬 분석을 함께 보여준다', () => {
    const diagram = getAllDiagrams().find((candidate) => candidate.id === 'agent.overview');
    expect(diagram?.kind).toBe('state');
    if (!diagram || diagram.kind !== 'state') return;

    expect(diagram.groups.map(({ id, parent }) => ({ id, parent }))).toEqual([
      { id: 'chat-flow', parent: undefined },
      { id: 'linear-agent', parent: 'chat-flow' },
      { id: 'github-agent', parent: 'chat-flow' },
      { id: 'analysis-flow', parent: undefined },
    ]);
    expect(diagram.nodes.map(({ id }) => id)).toEqual(expect.arrayContaining([
      'profile-route', 'orchestrate', 'direct-tools', 'refusal',
      'linear-prep', 'linear-model', 'linear-approval', 'linear-tools', 'linear-finish', 'linear-stop', 'linear-collect',
      'github-prep', 'github-model', 'github-approval', 'github-tools', 'github-finish', 'github-stop', 'github-collect',
      'singleflight', 'archive', 'section-overview', 'section-actions', 'section-decisions', 'merge', 'index',
    ]));
    expect(diagram.nodes.some(({ id }) => id === 'provider-agent' || id.startsWith('handoff_'))).toBe(false);
    expect(diagram.edges).toEqual(expect.arrayContaining([
      expect.objectContaining({ source: 'orchestrate', target: 'linear-prep' }),
      expect.objectContaining({ source: 'linear-collect', target: 'orchestrate' }),
      expect.objectContaining({ source: 'orchestrate', target: 'github-prep' }),
      expect.objectContaining({ source: 'github-collect', target: 'orchestrate' }),
      expect.objectContaining({ source: 'analysis-start', target: 'section-overview' }),
      expect.objectContaining({ source: 'analysis-start', target: 'section-actions' }),
      expect.objectContaining({ source: 'analysis-start', target: 'section-decisions' }),
    ]));
    const secondaryIds = [
      'overview-direct-orchestrate', 'overview-refusal-orchestrate',
      'overview-linear-model-stop', 'overview-linear-model-approval', 'overview-linear-model-tools',
      'overview-linear-approval-tools', 'overview-linear-tools-model', 'overview-linear-tools-stop',
      'overview-linear-stop-collect', 'overview-linear-collect-orchestrate',
      'overview-github-model-stop', 'overview-github-model-approval', 'overview-github-model-tools',
      'overview-github-approval-tools', 'overview-github-tools-model', 'overview-github-tools-stop',
      'overview-github-stop-collect', 'overview-github-collect-orchestrate',
    ];
    expect(diagram.edges.filter(({ overviewVisibility }) => overviewVisibility === 'secondary').map(({ id }) => id).sort())
      .toEqual([...secondaryIds].sort());
    expect(diagram.edges.filter(({ overviewVisibility }) => overviewVisibility === 'primary').map(({ id }) => id))
      .toEqual(expect.arrayContaining([
        'overview-chat-request-route', 'overview-meeting-orchestrate',
        'overview-orchestrate-linear', 'overview-linear-prep-model', 'overview-linear-finish-collect',
        'overview-orchestrate-github', 'overview-github-prep-model', 'overview-github-finish-collect',
        'overview-analysis-start-overview', 'overview-analysis-start-actions', 'overview-analysis-start-decisions',
      ]));
  });

  it('AA 전체 구성도에 내부 모듈·저장소·외부 연동을 개별 노드로 표시한다', () => {
    const diagram = getAllDiagrams().find((candidate) => candidate.id === 'aa.overview');
    expect(diagram?.kind).toBe('topology');
    if (!diagram || diagram.kind !== 'topology') return;

    expect(diagram.nodes.map(({ id }) => id)).toEqual(expect.arrayContaining([
      'web', 'auth', 'workspace', 'integration', 'agentchat', 'analysis', 'note', 'transcription', 'agentcontext',
      'agent-runtime', 'context', 'meeting-analysis', 'tool-execution',
      'postgres-heymoa', 'postgres-ai', 'redis', 's3', 'sqs', 'neo',
      'google-oauth', 'ses', 'soniox', 'pyannote', 'openai', 'linear', 'github', 'grafana', 'langfuse',
    ]));
    expect(diagram.nodes.some(({ id }) => id === 'external-provider')).toBe(false);
    expect(diagram.nodes.some(({ id }) => id === 'storage')).toBe(false);
    expect(diagram.nodes.map(({ label }) => label).join(' ')).not.toMatch(/· (?:Spring Boot|FastAPI|LangGraph)/);
    expect(diagram.groups).toContainEqual(expect.objectContaining({
      id: 'langgraph-area', parent: 'ai-area', label: expect.stringContaining('LangGraph'),
    }));
    expect(diagram.groups).toContainEqual(expect.objectContaining({ id: 'server-area', parent: 'heymoa-owned' }));
    expect(diagram.groups.some(({ id }) => id === 'external-area')).toBe(false);
    for (const id of ['identity-area', 'ai-tools-area', 'speech-area', 'observability-area']) {
      expect(diagram.groups.find((group) => group.id === id)?.parent).toBeUndefined();
    }
    expect(diagram.edges.every(({ overviewVisibility }) => (
      overviewVisibility === 'primary' || overviewVisibility === 'secondary'
    ))).toBe(true);
  });

  it('SA 전체 구성도에 기존 네 그래프의 실행·실패·관측 구성요소가 모두 있다', () => {
    const diagram = getAllDiagrams().find((candidate) => candidate.id === 'sa.overview');
    expect(diagram?.kind).toBe('topology');
    if (!diagram || diagram.kind !== 'topology') return;

    expect(diagram.nodes.map(({ id }) => id)).toEqual([
      'user', 'web', 'alb', 'api', 'realtime', 'ai', 'watchdog',
      'end-queue', 'audio-assembly', 'assembly-queue', 'analysis-queue', 'dlq',
      'postgres', 'redis', 's3', 'soniox', 'pyannote', 'openai',
      'linear', 'github', 'google-oauth', 'ses', 'grafana', 'langfuse', 'cloudwatch',
    ]);
    expect(diagram.nodes.find(({ id }) => id === 'audio-assembly')?.label).toBe('audio-assembly · AWS Lambda');
    expect(diagram.nodes.map(({ label }) => label).join(' ')).not.toMatch(/· (?:Spring Boot|FastAPI|LangGraph)/);
    expect(diagram.groups.map(({ id }) => id)).not.toContain('external-apis');
    expect(diagram.groups.filter(({ id }) => [
      'speech-area', 'tools-area', 'identity-area', 'ops-area',
    ].includes(id)).map(({ id, parent }) => ({ id, parent }))).toEqual([
      { id: 'speech-area', parent: undefined },
      { id: 'tools-area', parent: undefined },
      { id: 'identity-area', parent: undefined },
      { id: 'ops-area', parent: undefined },
    ]);
    expect(diagram.groups.map(({ id }) => id)).toContain('langgraph-runtime');
    expect(diagram.groups).toContainEqual(expect.objectContaining({ id: 'server-area', parent: 'heymoa-system' }));
    expect(diagram.edges.every(({ overviewVisibility }) => (
      overviewVisibility === 'primary' || overviewVisibility === 'secondary'
    ))).toBe(true);
    expect(new Set(diagram.edges.map(({ kind }) => kind))).toEqual(new Set([
      'request', 'stream', 'event', 'data',
    ]));
  });

  it('CA 전체 구성도에서 AZ별 배치와 이중화·관측 관계를 보존한다', () => {
    const diagram = getAllDiagrams().find((candidate) => candidate.id === 'ca.overview');
    expect(diagram?.kind).toBe('topology');
    if (!diagram || diagram.kind !== 'topology') return;

    expect(diagram.groups.map(({ id, parent }) => ({ id, parent }))).toEqual([
      { id: 'region', parent: undefined },
      { id: 'vpc', parent: 'region' },
      { id: 'az-a', parent: 'vpc' },
      { id: 'public-a', parent: 'az-a' },
      { id: 'app-a', parent: 'az-a' },
      { id: 'data-a', parent: 'az-a' },
      { id: 'az-b', parent: 'vpc' },
      { id: 'public-b', parent: 'az-b' },
      { id: 'app-b', parent: 'az-b' },
      { id: 'data-b', parent: 'az-b' },
      { id: 'regional-services', parent: 'region' },
      { id: 'async-processing', parent: 'regional-services' },
      { id: 'delivery-control', parent: 'regional-services' },
      { id: 'runtime-control', parent: 'regional-services' },
      { id: 'identity-provider', parent: undefined },
      { id: 'speech-providers', parent: undefined },
      { id: 'ai-tool-providers', parent: undefined },
      { id: 'observability-providers', parent: undefined },
    ]);
    expect(diagram.nodes.map(({ id }) => id)).toEqual(expect.arrayContaining([
      'alb', 'nat-a', 'nat-b',
      'api-a', 'realtime-a', 'ai-a', 'api-b', 'realtime-b', 'ai-b',
      'rds-writer', 'rds-standby', 'redis-a', 'redis-b',
      's3-endpoint', 's3', 'sqs', 'audio-assembly', 'ecs', 'ecr', 'acm', 'secrets',
      'cloudwatch', 'iam', 'ssm', 'ses', 'grafana', 'langfuse',
    ]));
    expect(diagram.title).toContain('목표');
    expect(diagram.edges.every((edge) => edge.overviewVisibility === 'primary' || edge.overviewVisibility === 'secondary')).toBe(true);
    expect(diagram.edges.filter((edge) => edge.overviewVisibility === 'primary')
      .every((edge) => ['inbound', 'async', 'data', 'outbound', 'control'].includes(edge.overviewLane ?? ''))).toBe(true);
    expect(diagram.nodes.find((node) => node.id === 'google-oauth')?.boundary).toBe('identity-provider');
    expect(diagram.nodes.find((node) => node.id === 'soniox')?.boundary).toBe('speech-providers');
    expect(diagram.nodes.find((node) => node.id === 'openai')?.boundary).toBe('ai-tool-providers');
    expect(diagram.nodes.find((node) => node.id === 'grafana')?.boundary).toBe('observability-providers');
    expect(diagram.nodes.find((node) => node.id === 'igw')?.boundaryMount).toBe('left');
    expect(diagram.edges.filter((edge) => (
      [edge.source, edge.target].includes('alb')
      && [edge.source, edge.target].some((id) => id === 'nat-a' || id === 'nat-b')
    ))).toEqual([]);
    expect(diagram.edges.filter((edge) => edge.target === 'nat-a' || edge.target === 'nat-b')
      .every((edge) => ['api-a', 'api-b', 'realtime-a', 'realtime-b', 'ai-a', 'ai-b'].includes(edge.source))).toBe(true);
    expect(diagram.edges.filter((edge) => edge.source === 'nat-a' || edge.source === 'nat-b')
      .every((edge) => ['google-oauth', 'soniox', 'pyannote', 'openai', 'linear', 'github', 'ses'].includes(edge.target))).toBe(true);
    expect(diagram.edges).toEqual(expect.arrayContaining([
      expect.objectContaining({ source: 'igw', target: 'alb' }),
      expect.objectContaining({ source: 'alb', target: 'api-a' }),
      expect.objectContaining({ source: 'ai-a', target: 'nat-a' }),
      expect.objectContaining({ source: 'api-a', target: 'sqs', kind: 'event' }),
      expect.objectContaining({ source: 'sqs', target: 'audio-assembly', kind: 'event' }),
      expect.objectContaining({ source: 'audio-assembly', target: 's3', kind: 'data' }),
      expect.objectContaining({ source: 'sqs', target: 'ai-a', kind: 'event' }),
      expect.objectContaining({ source: 'github-actions', target: 'iam', kind: 'dependency', overviewVisibility: 'primary', overviewLane: 'control' }),
      expect.objectContaining({ source: 'github-actions', target: 'ecr', kind: 'event' }),
      expect.objectContaining({ source: 'github-actions', target: 'ecs', kind: 'event' }),
      expect.objectContaining({ source: 'ecr', target: 'ecs', kind: 'dependency' }),
    ]));
    expect(diagram.edges).toContainEqual(expect.objectContaining({
      source: 'rds-writer', target: 'rds-standby', label: 'synchronous replication',
    }));
  });

  it('주변 대화가 필요한 표시 문구를 허용하지 않는다', () => {
    const visibleCopy = JSON.stringify(getAllDiagrams());
    expect(visibleCopy).not.toMatch(/드레이닝 (?:길게|짧게)|스트림을 길게 문다|한 벌 더|[ⓐ-ⓩ]/);
    expect(visibleCopy).not.toMatch(/부른다|맡긴다|되묻(?:고|는|는다)|NAT 를 (?:안 )?지난다|프록시를 (?:안 )?지난다|무엇을 할 수 있나|누구와 말할 수 있나/);
    expect(visibleCopy).not.toMatch(/"label":"(?:CL|APPT|WK)"/);
  });

  it('빈 그래프가 없다', () => {
    for (const diagram of getAllDiagrams()) {
      if (diagram.kind === 'sequence') {
        expect(diagram.actors.length, diagram.id).toBeGreaterThan(1);
        expect(diagram.steps.length, diagram.id).toBeGreaterThan(0);
      } else {
        expect(diagram.nodes.length, diagram.id).toBeGreaterThan(1);
        expect(diagram.edges.length, diagram.id).toBeGreaterThan(0);
      }
    }
  });

  it('provider handoff의 바깥 graph와 내부 loop를 함께 보여준다', () => {
    const diagram = getAllDiagrams().find((candidate) => candidate.id === 'agent.03');
    expect(diagram?.kind).toBe('state');
    if (!diagram || diagram.kind !== 'state') return;

    expect(diagram.groups.map(({ id, parent }) => ({ id, parent }))).toEqual([
      { id: 'handoff', parent: undefined },
      { id: 'provider-loop', parent: 'handoff' },
    ]);
    expect(diagram.nodes.map((node) => node.id)).toEqual([
      'start', 'prep', 'model', 'approval', 'tools', 'finish', 'stop', 'collect', 'end',
    ]);
    expect(diagram.edges.map(({ source, target, label }) => ({ source, target, label }))).toEqual([
      { source: 'start', target: 'prep', label: undefined },
      { source: 'prep', target: 'model', label: 'provider 입력 준비' },
      { source: 'model', target: 'finish', label: '도구 호출 없음' },
      { source: 'model', target: 'stop', label: '같은 호출 반복' },
      { source: 'model', target: 'approval', label: '쓰기 포함' },
      { source: 'model', target: 'tools', label: '읽기만' },
      { source: 'approval', target: 'tools', label: '승인 결과 반영' },
      { source: 'tools', target: 'model', label: '계속 실행' },
      { source: 'tools', target: 'stop', label: '연속 실패·단계 상한' },
      { source: 'finish', target: 'collect', label: '완료 요약' },
      { source: 'stop', target: 'collect', label: '중단 사유와 실행 결과' },
      { source: 'collect', target: 'end', label: undefined },
    ]);
  });
});
