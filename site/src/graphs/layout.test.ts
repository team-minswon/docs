import { describe, expect, it } from 'vitest';
import type { TopologyDiagram } from './schema';
import { getDiagram } from './catalog';
import { isNodeDiagram } from './schema';
import { boundsOfPositionedDiagram, findEntryNodeId, layoutDiagram } from './layout';
import { boundaryLabelObstacle } from './overview-layout';

const diagram: TopologyDiagram = {
  id: 'layout.test', kind: 'topology', title: '배치', description: '배치', direction: 'RIGHT',
  layers: [], groups: [],
  nodes: [
    { id: 'a', label: 'A', role: 'service' },
    { id: 'b', label: 'B', role: 'data' },
  ],
  edges: [{ id: 'a-b', source: 'a', target: 'b' }],
};

describe('layoutDiagram', () => {
  it('유입 간선이 없는 노드를 진입점으로 고른다', () => {
    expect(findEntryNodeId(diagram.nodes, diagram.edges)).toBe('a');
  });
  it('오른쪽 방향 그래프에서 도착점을 오른쪽에 둔다', async () => {
    const result = await layoutDiagram(diagram, []);
    expect(result.nodes.find((node) => node.id === 'b')!.position.x)
      .toBeGreaterThan(result.nodes.find((node) => node.id === 'a')!.position.x);
    expect(result.edges[0].points?.length).toBeGreaterThanOrEqual(2);
  });

  it('숨긴 레이어의 노드와 연결을 제외한다', async () => {
    const layered = { ...diagram, layers: [{ id: 'service', label: '서비스' }], nodes: [
      { ...diagram.nodes[0], layer: 'service' }, diagram.nodes[1],
    ] };
    const result = await layoutDiagram(layered, []);
    expect(result.nodes.map((node) => node.id)).toEqual(['b']);
    expect(result.edges).toEqual([]);
  });

  it('그룹 경계가 소속 노드를 감싼다', async () => {
    const grouped = { ...diagram, groups: [{ id: 'runtime', label: '실행 단위' }], nodes: diagram.nodes.map((node) => ({ ...node, group: 'runtime' })) };
    const result = await layoutDiagram(grouped, []);
    const group = result.groups[0];
    expect(group.position.x).toBeLessThan(Math.min(...result.nodes.map((node) => node.position.x)));
    expect(group.width).toBeGreaterThan(190);
  });

  it('중첩 배포 경계에서 부모가 자식 경계를 완전히 감싼다', async () => {
    const nested = {
      ...diagram,
      groups: [
        { id: 'aws', label: 'AWS' },
        { id: 'vpc', label: 'VPC', parent: 'aws' },
      ],
      nodes: diagram.nodes.map((node) => ({ ...node, group: 'vpc' })),
    };
    const result = await layoutDiagram(nested, [], 'deployment');
    const parent = result.groups.find((group) => group.id === 'aws')!;
    const child = result.groups.find((group) => group.id === 'vpc')!;
    expect(parent.position.x).toBeLessThan(child.position.x);
    expect(parent.position.y).toBeLessThan(child.position.y);
    expect(parent.position.x + parent.width).toBeGreaterThan(child.position.x + child.width);
    expect(parent.position.y + parent.height).toBeGreaterThan(child.position.y + child.height);
  });

  it('같은 부모를 둔 배포 경계를 서로 겹치지 않게 놓는다', async () => {
    const siblingBoundaries = {
      ...diagram,
      groups: [
        { id: 'vpc', label: 'VPC' },
        { id: 'az-a', label: '가용 영역 A', parent: 'vpc' },
        { id: 'az-b', label: '가용 영역 B', parent: 'vpc' },
      ],
      nodes: [
        { ...diagram.nodes[0], group: 'az-a' },
        { ...diagram.nodes[1], group: 'az-b' },
      ],
    };
    const result = await layoutDiagram(siblingBoundaries, [], 'deployment');
    const a = result.groups.find((group) => group.id === 'az-a')!;
    const b = result.groups.find((group) => group.id === 'az-b')!;
    const overlaps = a.position.x < b.position.x + b.width
      && a.position.x + a.width > b.position.x
      && a.position.y < b.position.y + b.height
      && a.position.y + a.height > b.position.y;
    expect(overlaps).toBe(false);
  });

  it('전체 보기 경계에 노드와 그룹을 모두 포함한다', () => {
    expect(boundsOfPositionedDiagram({
      nodes: [{ ...diagram.nodes[0], position: { x: 100, y: 80 }, width: 190, height: 76 }],
      edges: [],
      groups: [{ id: 'g', label: 'G', position: { x: 20, y: 10 }, width: 420, height: 300, depth: 0 }],
    })).toEqual({ x: 20, y: 10, width: 420, height: 300 });
  });

  it('deployment는 원본이 DOWN이어도 데스크톱에서 가로로 펼친다', async () => {
    const result = await layoutDiagram({ ...diagram, direction: 'DOWN' }, [], 'deployment');
    expect(result.nodes.find((node) => node.id === 'b')!.position.x)
      .toBeGreaterThan(result.nodes.find((node) => node.id === 'a')!.position.x);
  });

  it('state 셀은 일반 아키텍처 셀보다 낮고 좁다', async () => {
    const [state, application] = await Promise.all([
      layoutDiagram(diagram, [], 'state'),
      layoutDiagram(diagram, [], 'application'),
    ]);
    expect(state.nodes[0].height).toBeLessThan(application.nodes[0].height);
    expect(state.nodes[0].width).toBeLessThan(application.nodes[0].width);
  });

  it('긴 회의 상태 흐름은 두 행으로 접어 전체 보기 축소를 줄인다', async () => {
    const lifecycle = {
      ...diagram,
      id: 'meeting.01',
      nodes: Array.from({ length: 11 }, (_, index) => ({ id: `s${index}`, label: `S${index}`, role: 'state' as const })),
      edges: Array.from({ length: 10 }, (_, index) => ({ id: `e${index}`, source: `s${index}`, target: `s${index + 1}` })),
    };
    const result = await layoutDiagram(lifecycle, [], 'state');
    expect(new Set(result.nodes.map((node) => node.position.y)).size).toBe(2);
    expect(Math.max(...result.nodes.map((node) => node.position.x))).toBeLessThan(6 * 210);
  });

  it('provider handoff 확대도는 두 행으로 접어 읽을 수 있는 폭을 유지한다', async () => {
    const provider = getDiagram('agent.03');
    expect(provider && isNodeDiagram(provider)).toBe(true);
    if (!provider || !isNodeDiagram(provider)) return;

    const result = await layoutDiagram(provider, ['state'], 'state');
    const bounds = boundsOfPositionedDiagram(result);
    expect(new Set(result.nodes.map((node) => node.position.y)).size).toBeGreaterThan(2);
    expect(bounds.width).toBeLessThan(1800);
    expect(bounds.height).toBeGreaterThan(220);
  });
});

describe('전체 구성도 compact layout', () => {
  it('AI 전체도는 중앙 spine과 좌우 Agent, 하단 분석 영역으로 읽게 배치한다', async () => {
    const overview = getDiagram('agent.overview');
    expect(overview && isNodeDiagram(overview)).toBe(true);
    if (!overview || !isNodeDiagram(overview)) return;

    const positioned = await layoutDiagram(overview, overview.layers.map((layer) => layer.id), 'state');
    const nodes = new Map(positioned.nodes.map((node) => [node.id, node]));
    const groups = new Map(positioned.groups.map((group) => [group.id, group]));
    const bounds = boundsOfPositionedDiagram(positioned);

    const centerX = (id: string) => nodes.get(id)!.position.x + nodes.get(id)!.width / 2;
    const linear = groups.get('linear-agent')!;
    const github = groups.get('github-agent')!;
    const chat = groups.get('chat-flow')!;
    const analysis = groups.get('analysis-flow')!;

    expect(centerX('chat-request')).toBe(centerX('profile-route'));
    expect(centerX('profile-route')).toBe(centerX('orchestrate'));
    expect(linear.position.x + linear.width).toBeLessThan(nodes.get('orchestrate')!.position.x);
    expect(github.position.x).toBeGreaterThan(nodes.get('orchestrate')!.position.x + nodes.get('orchestrate')!.width);
    expect(nodes.get('linear-prep')!.position.y - linear.position.y).toBeGreaterThanOrEqual(44);
    expect(nodes.get('github-prep')!.position.y - github.position.y).toBeGreaterThanOrEqual(44);
    expect(analysis.position.y - (chat.position.y + chat.height)).toBeGreaterThanOrEqual(48);
    expect(bounds.width).toBeLessThanOrEqual(1800);
    expect(bounds.height).toBeLessThanOrEqual(1000);
  });

  it.each([
    ['aa.overview', 'application'],
    ['sa.overview', 'runtime'],
    ['ca.overview', 'deployment'],
  ] as const)('%s의 연결선이 area 제목을 통과하지 않는다', async (id, view) => {
    const overview = getDiagram(id);
    expect(overview && isNodeDiagram(overview)).toBe(true);
    if (!overview || !isNodeDiagram(overview)) return;

    const positioned = await layoutDiagram(overview, overview.layers.map((layer) => layer.id), view);
    const obstacles = positioned.groups.map(boundaryLabelObstacle);
    const crossings = positioned.edges.flatMap((edge) => (edge.points ?? []).slice(1).flatMap((point, index) => {
      const previous = edge.points![index];
      return obstacles.filter((obstacle) => {
        if (previous.x === point.x) return previous.x > obstacle.position.x
          && previous.x < obstacle.position.x + obstacle.width
          && Math.max(previous.y, point.y) > obstacle.position.y
          && Math.min(previous.y, point.y) < obstacle.position.y + obstacle.height;
        if (previous.y === point.y) return previous.y > obstacle.position.y
          && previous.y < obstacle.position.y + obstacle.height
          && Math.max(previous.x, point.x) > obstacle.position.x
          && Math.min(previous.x, point.x) < obstacle.position.x + obstacle.width;
        return false;
      }).map((obstacle) => [edge.id, obstacle.id] as const);
    }));

    expect(crossings).toEqual([]);
  }, 15_000);

  it('AA의 provider island를 소비 도메인 주변에서 내부 경계와 분리한다', async () => {
    const overview = getDiagram('aa.overview');
    expect(overview && isNodeDiagram(overview)).toBe(true);
    if (!overview || !isNodeDiagram(overview)) return;

    const positioned = await layoutDiagram(overview, overview.layers.map((layer) => layer.id), 'application');
    const owned = positioned.groups.find((group) => group.id === 'heymoa-owned');
    expect(owned).toBeDefined();
    if (!owned) return;

    const islands = ['identity-area', 'ai-tools-area', 'speech-area', 'observability-area']
      .map((id) => positioned.groups.find((group) => group.id === id));
    expect(islands.every(Boolean)).toBe(true);
    if (islands.some((island) => !island)) return;

    const gap = (a: NonNullable<(typeof islands)[number]>, b: NonNullable<(typeof islands)[number]>) => Math.max(
      a.position.x - (b.position.x + b.width),
      b.position.x - (a.position.x + a.width),
      a.position.y - (b.position.y + b.height),
      b.position.y - (a.position.y + a.height),
    );
    const providerIslands = islands.filter((island): island is NonNullable<typeof island> => Boolean(island));
    for (const island of providerIslands) {
      expect(gap(island, owned), island.id).toBeGreaterThanOrEqual(24);
    }
    for (let index = 0; index < providerIslands.length; index += 1) {
      for (let other = index + 1; other < providerIslands.length; other += 1) {
        expect(
          gap(providerIslands[index], providerIslands[other]),
          `${providerIslands[index].id} / ${providerIslands[other].id}`,
        ).toBeGreaterThanOrEqual(24);
      }
    }
  });

  it.each([
    ['aa.overview', 'application', 1900, 1000],
    ['sa.overview', 'runtime', 1900, 1000],
    ['ca.overview', 'deployment', 2300, 1100],
  ] as const)('%s를 16:9 canvas에서 읽을 수 있는 범위에 배치한다', async (id, view, maxWidth, maxHeight) => {
    const overview = getDiagram(id);
    expect(overview && isNodeDiagram(overview)).toBe(true);
    if (!overview || !isNodeDiagram(overview)) return;

    const positioned = await layoutDiagram(overview, overview.layers.map((layer) => layer.id), view);
    const bounds = boundsOfPositionedDiagram(positioned);

    expect(bounds.width).toBeLessThanOrEqual(maxWidth);
    expect(bounds.height).toBeLessThanOrEqual(maxHeight);
    expect(bounds.width / bounds.height).toBeGreaterThan(1.35);
    expect(positioned.nodes).toHaveLength(overview.nodes.length);
    expect(positioned.edges.every((edge) => (edge.points?.length ?? 0) >= 3)).toBe(true);
    expect(positioned.groups).toHaveLength(overview.groups.length);
  }, 15_000);

  it('SA의 동일 계층 area는 서로 겹치지 않는다', async () => {
    const overview = getDiagram('sa.overview');
    expect(overview && isNodeDiagram(overview)).toBe(true);
    if (!overview || !isNodeDiagram(overview)) return;

    const positioned = await layoutDiagram(overview, overview.layers.map((layer) => layer.id), 'runtime');
    const groups = new Map(positioned.groups.map((group) => [group.id, group]));
    const overlaps = (left: NonNullable<ReturnType<typeof groups.get>>, right: NonNullable<ReturnType<typeof groups.get>>) => (
      left.position.x < right.position.x + right.width
      && left.position.x + left.width > right.position.x
      && left.position.y < right.position.y + right.height
      && left.position.y + left.height > right.position.y
    );
    const siblings = overview.groups.flatMap((group, index) => overview.groups.slice(index + 1)
      .filter((candidate) => (candidate.parent ?? null) === (group.parent ?? null))
      .map((candidate) => [group.id, candidate.id] as const));

    expect(siblings.filter(([leftId, rightId]) => overlaps(groups.get(leftId)!, groups.get(rightId)!))).toEqual([]);
  });

  it('SA의 provider island는 HeyMoa와 서로에게서 24px 이상 떨어진다', async () => {
    const overview = getDiagram('sa.overview');
    expect(overview && isNodeDiagram(overview)).toBe(true);
    if (!overview || !isNodeDiagram(overview)) return;

    const positioned = await layoutDiagram(overview, overview.layers.map((layer) => layer.id), 'runtime');
    const groups = new Map(positioned.groups.map((group) => [group.id, group]));
    const islandIds = ['speech-area', 'tools-area', 'identity-area', 'ops-area'];
    const pairs = islandIds.flatMap((id, index) => [
      ['heymoa-system', id] as const,
      ...islandIds.slice(index + 1).map((otherId) => [id, otherId] as const),
    ]);
    const logicalGap = (leftId: string, rightId: string) => {
      const left = groups.get(leftId)!;
      const right = groups.get(rightId)!;
      const horizontal = Math.max(left.position.x - right.position.x - right.width, right.position.x - left.position.x - left.width, 0);
      const vertical = Math.max(left.position.y - right.position.y - right.height, right.position.y - left.position.y - left.height, 0);
      return Math.max(horizontal, vertical);
    };

    expect(pairs.filter(([leftId, rightId]) => logicalGap(leftId, rightId) < 24)).toEqual([]);
  });

  it('CA의 subnet 경계와 연결선이 다른 구성 요소를 침범하지 않는다', async () => {
    const overview = getDiagram('ca.overview');
    expect(overview && isNodeDiagram(overview)).toBe(true);
    if (!overview || !isNodeDiagram(overview)) return;

    const positioned = await layoutDiagram(overview, overview.layers.map((layer) => layer.id), 'deployment');
    const groups = new Map(positioned.groups.map((group) => [group.id, group]));
    const groupPairs = overview.groups.flatMap((group, index) => overview.groups.slice(index + 1)
      .filter((candidate) => (candidate.parent ?? null) === (group.parent ?? null))
      .map((candidate) => [group.id, candidate.id] as const));
    const boundaryOverlaps = groupPairs.filter(([leftId, rightId]) => {
      const left = groups.get(leftId)!;
      const right = groups.get(rightId)!;
      return left.position.x < right.position.x + right.width
        && left.position.x + left.width > right.position.x
        && left.position.y < right.position.y + right.height
        && left.position.y + left.height > right.position.y;
    });

    const edgeNodeCrossings = positioned.edges.flatMap((edge) => {
      const points = edge.points ?? [];
      return positioned.nodes
        .filter((node) => node.id !== edge.source && node.id !== edge.target)
        .filter((node) => points.slice(1).some((point, index) => {
          const previous = points[index];
          const left = node.position.x + 4;
          const right = node.position.x + node.width - 4;
          const top = node.position.y + 4;
          const bottom = node.position.y + node.height - 4;
          if (previous.x === point.x) {
            return previous.x > left && previous.x < right
              && Math.max(previous.y, point.y) > top && Math.min(previous.y, point.y) < bottom;
          }
          if (previous.y === point.y) {
            return previous.y > top && previous.y < bottom
              && Math.max(previous.x, point.x) > left && Math.min(previous.x, point.x) < right;
          }
          return false;
        }))
        .map((node) => [edge.id, node.id] as const);
    });

    expect(boundaryOverlaps).toEqual([]);
    expect(edgeNodeCrossings).toEqual([]);

    const observability = groups.get('observability-providers')!;
    const runtime = groups.get('runtime-control')!;
    const centerY = (group: typeof observability) => group.position.y + group.height / 2;
    expect(Math.abs(centerY(observability) - centerY(runtime))).toBeLessThanOrEqual(250);
  }, 15_000);

  it('CA Gateway를 처리 높이에 맞춰 VPC 경계에 mount하고 client 축을 Region 밖에 둔다', async () => {
    const overview = getDiagram('ca.overview');
    expect(overview && isNodeDiagram(overview)).toBe(true);
    if (!overview || !isNodeDiagram(overview)) return;

    const positioned = await layoutDiagram(overview, overview.layers.map((layer) => layer.id), 'deployment');
    const nodes = new Map(positioned.nodes.map((node) => [node.id, node]));
    const groups = new Map(positioned.groups.map((group) => [group.id, group]));
    const contains = (groupId: string, nodeId: string) => {
      const group = groups.get(groupId)!;
      const node = nodes.get(nodeId)!;
      return node.position.x >= group.position.x
        && node.position.y >= group.position.y
        && node.position.x + node.width <= group.position.x + group.width
        && node.position.y + node.height <= group.position.y + group.height;
    };
    const centerX = (nodeId: string) => {
      const node = nodes.get(nodeId)!;
      return node.position.x + node.width / 2;
    };
    const centerY = (nodeId: string) => {
      const node = nodes.get(nodeId)!;
      return node.position.y + node.height / 2;
    };
    const overlaps = (nodeId: string, groupId: string) => {
      const node = nodes.get(nodeId)!;
      const group = groups.get(groupId)!;
      return node.position.x < group.position.x + group.width
        && node.position.x + node.width > group.position.x
        && node.position.y < group.position.y + group.height
        && node.position.y + node.height > group.position.y;
    };

    const compactAwsNodes = positioned.nodes.filter((node) => node.role !== 'external' && node.role !== 'person');
    expect(compactAwsNodes.every((node) => node.width === 44)).toBe(true);
    expect(positioned.nodes.filter((node) => node.role === 'external' || node.role === 'person').every((node) => node.width === 128)).toBe(true);
    expect(Math.abs(centerX('igw') - groups.get('vpc')!.position.x)).toBeLessThanOrEqual(2);
    expect(Math.abs(centerX('s3-endpoint') - groups.get('vpc')!.position.x)).toBeLessThanOrEqual(2);
    expect(centerY('s3-endpoint') - centerY('igw')).toBeGreaterThanOrEqual(160);
    expect(['user', 'vercel', 'cloudflare'].filter((id) => overlaps(id, 'region'))).toEqual([]);
    const gatewayNodeOverlaps = ['igw', 's3-endpoint'].flatMap((gatewayId) => positioned.nodes
      .filter((node) => node.id !== gatewayId)
      .filter((node) => {
        const gateway = nodes.get(gatewayId)!;
        return gateway.position.x < node.position.x + node.width
          && gateway.position.x + gateway.width > node.position.x
          && gateway.position.y < node.position.y + node.height
          && gateway.position.y + gateway.height > node.position.y;
      })
      .map((node) => [gatewayId, node.id] as const));
    expect(gatewayNodeOverlaps).toEqual([]);
    const frontendRight = Math.max(...['vercel', 'cloudflare'].map((id) => nodes.get(id)!.position.x + nodes.get(id)!.width));
    expect(groups.get('vpc')!.position.x - frontendRight).toBeGreaterThanOrEqual(120);
    expect(nodes.get('vercel')!.position.x - (nodes.get('user')!.position.x + nodes.get('user')!.width)).toBeGreaterThanOrEqual(80);
    const awsIconNodeIds = new Set(positioned.nodes
      .filter((node) => node.role !== 'external' && node.role !== 'person')
      .map((node) => node.id));
    const iconPortMismatches = positioned.edges.flatMap((edge) => {
      const points = edge.points ?? [];
      if (points.length < 2) return [[edge.id, 'missing-points']] as [string, string][];
      const mismatches: [string, string][] = [];
      for (const [nodeId, point, endpoint] of [
        [edge.source, points[0], 'source'],
        [edge.target, points.at(-1)!, 'target'],
      ] as const) {
        if (!awsIconNodeIds.has(nodeId)) continue;
        const node = nodes.get(nodeId)!;
        const iconLeft = node.position.x + node.width / 2 - 22;
        const iconRight = node.position.x + node.width / 2 + 22;
        const iconTop = node.position.y;
        const iconBottom = node.position.y + 44;
        const onVerticalSide = (point.x === iconLeft || point.x === iconRight)
          && point.y >= iconTop && point.y <= iconBottom;
        const onHorizontalSide = (point.y === iconTop || point.y === iconBottom)
          && point.x >= iconLeft && point.x <= iconRight;
        if (!onVerticalSide && !onHorizontalSide) mismatches.push([edge.id, endpoint]);
      }
      return mismatches;
    });
    expect(iconPortMismatches).toEqual([]);
    expect(contains('public-a', 'nat-a')).toBe(true);
    expect(contains('public-b', 'nat-b')).toBe(true);
    expect(contains('vpc', 'igw')).toBe(false);
    expect(contains('vpc', 's3-endpoint')).toBe(false);
    expect(contains('region', 'igw')).toBe(true);
    expect(contains('region', 's3-endpoint')).toBe(true);
    const googleRoute = positioned.edges.find((edge) => edge.id === 'ca-nat-a-google')?.points ?? [];
    const googleBacktracks = googleRoute.slice(2).filter((point, index) => {
      const first = googleRoute[index];
      const middle = googleRoute[index + 1];
      const verticalReversal = first.x === middle.x && middle.x === point.x
        && (middle.y - first.y) * (point.y - middle.y) < 0;
      const horizontalReversal = first.y === middle.y && middle.y === point.y
        && (middle.x - first.x) * (point.x - middle.x) < 0;
      return verticalReversal || horizontalReversal;
    });
    expect(googleBacktracks).toEqual([]);
    expect(overview.edges.filter((edge) => [edge.source, edge.target].includes('alb')
      && [edge.source, edge.target].some((id) => id === 'nat-a' || id === 'nat-b'))).toHaveLength(0);
  }, 15_000);
});
