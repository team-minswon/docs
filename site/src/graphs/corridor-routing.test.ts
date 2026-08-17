import { describe, expect, it } from 'vitest';
import type { DiagramEdge } from './schema';
import { countCoincidentSegments, parallelizeExistingRoutes, selectParallelRoutes } from './corridor-routing';

const edges: DiagramEdge[] = [
  { id: 'first', source: 'source-a', target: 'target-a', overviewVisibility: 'primary' },
  { id: 'second', source: 'source-b', target: 'target-b', overviewVisibility: 'primary' },
  { id: 'third', source: 'source-c', target: 'target-c', overviewVisibility: 'primary' },
];

describe('selectParallelRoutes', () => {
  it('같은 corridor의 edge를 합치지 않고 8px 간격으로 놓는다', () => {
    const candidatesFor = () => [{
      points: [
        { x: 20, y: 80 },
        { x: 30, y: 80 },
        { x: 30, y: 104 },
        { x: 190, y: 104 },
        { x: 190, y: 80 },
        { x: 200, y: 80 },
      ],
      nodeCrossings: 0,
      labelCrossings: 0,
      length: 228,
    }];

    const routed = selectParallelRoutes(edges, candidatesFor, 8);
    const trunkY = routed.map((edge) => edge.points![2].y);

    expect(new Set(trunkY).size).toBe(edges.length);
    expect(trunkY.sort((a, b) => a - b)).toEqual([96, 104, 112]);
    expect(routed.every((edge, index) => edge.source === edges[index].source && edge.target === edges[index].target)).toBe(true);
  });

  it('node 또는 label을 통과하지 않는 후보를 평행 corridor보다 우선한다', () => {
    const candidatesFor = () => [
      {
        points: [{ x: 0, y: 10 }, { x: 100, y: 10 }],
        nodeCrossings: 1,
        labelCrossings: 0,
        length: 100,
      },
      {
        points: [{ x: 0, y: 40 }, { x: 100, y: 40 }],
        nodeCrossings: 0,
        labelCrossings: 0,
        length: 140,
      },
    ];

    const [routed] = selectParallelRoutes([edges[0]], candidatesFor, 8);

    expect(routed.points).toEqual([{ x: 0, y: 40 }, { x: 100, y: 40 }]);
  });

  it.each([
    ['직선', [{ x: 0, y: 10 }, { x: 100, y: 10 }]],
    ['첫 segment', [{ x: 0, y: 10 }, { x: 100, y: 10 }, { x: 100, y: 60 }]],
    ['마지막 segment', [{ x: 0, y: 60 }, { x: 0, y: 10 }, { x: 100, y: 10 }]],
  ] as const)('%s corridor를 옮겨도 첫·마지막 port point를 보존한다', (_name, points) => {
    const routed = parallelizeExistingRoutes([
      { id: 'one', source: 'a', target: 'b', points: [...points] },
      { id: 'two', source: 'c', target: 'd', points: [...points] },
    ], [], 8);

    for (const edge of routed) {
      expect(edge.points![0]).toEqual(points[0]);
      expect(edge.points!.at(-1)).toEqual(points.at(-1));
      expect(edge.points!.every((point, index) => index === 0
        || point.x === edge.points![index - 1].x || point.y === edge.points![index - 1].y)).toBe(true);
    }
  });

  it('zero-crossing route가 track 이동 뒤 node 또는 label obstacle을 통과하지 않는다', () => {
    const candidatesFor = () => [{
      points: [{ x: 0, y: 10 }, { x: 100, y: 10 }],
      nodeCrossings: 0,
      labelCrossings: 0,
      length: 100,
    }];
    const obstacles = [
      { id: 'node', position: { x: 20, y: 5 }, width: 60, height: 2 },
      { id: 'label', position: { x: 20, y: 13 }, width: 60, height: 2 },
    ];

    const routed = selectParallelRoutes(edges.slice(0, 2), candidatesFor, 8, obstacles);

    expect(routed.map((edge) => edge.points)).toEqual([
      [{ x: 0, y: 10 }, { x: 100, y: 10 }],
      [{ x: 0, y: 10 }, { x: 100, y: 10 }],
    ]);
  });

  it('label crossing fallback은 실제 parallel benefit보다 우선한다', () => {
    const corridor = [{ x: 0, y: 10 }, { x: 10, y: 10 }, { x: 10, y: 14 }, { x: 90, y: 14 }, { x: 90, y: 10 }, { x: 100, y: 10 }];
    const clear = [{ x: 0, y: 10 }, { x: 10, y: 10 }, { x: 10, y: 40 }, { x: 90, y: 40 }, { x: 90, y: 10 }, { x: 100, y: 10 }];
    const candidatesFor = (edge: DiagramEdge) => edge.id === 'first' ? [{
      points: [{ x: 0, y: 10 }, { x: 10, y: 10 }, { x: 10, y: 10 }, { x: 90, y: 10 }, { x: 90, y: 10 }, { x: 100, y: 10 }],
      nodeCrossings: 0,
      labelCrossings: 0,
      length: 100,
    }] : [
      { points: corridor, nodeCrossings: 0, labelCrossings: 1, length: 120 },
      { points: clear, nodeCrossings: 0, labelCrossings: 0, length: 140 },
    ];

    const routed = selectParallelRoutes(edges.slice(0, 2), candidatesFor, 8);

    expect(routed[1].points).toEqual(clear);
  });

  it('crossing이 없는 parallel candidate는 더 짧은 분리 route보다 우선한다', () => {
    const parallel = [{ x: 0, y: 10 }, { x: 10, y: 10 }, { x: 10, y: 14 }, { x: 90, y: 14 }, { x: 90, y: 10 }, { x: 100, y: 10 }];
    const separate = [{ x: 0, y: 10 }, { x: 10, y: 10 }, { x: 10, y: 40 }, { x: 90, y: 40 }, { x: 90, y: 10 }, { x: 100, y: 10 }];
    const candidatesFor = (edge: DiagramEdge) => edge.id === 'first' ? [{
      points: [{ x: 0, y: 10 }, { x: 10, y: 10 }, { x: 10, y: 10 }, { x: 90, y: 10 }, { x: 90, y: 10 }, { x: 100, y: 10 }],
      nodeCrossings: 0,
      labelCrossings: 0,
      length: 100,
    }] : [
      { points: parallel, nodeCrossings: 0, labelCrossings: 0, length: 140 },
      { points: separate, nodeCrossings: 0, labelCrossings: 0, length: 100 },
    ];

    const routed = selectParallelRoutes(edges.slice(0, 2), candidatesFor, 8);

    expect(routed[1].points!.some((point) => point.y === 40)).toBe(false);
  });

  it('최장 segment가 달라도 겹치는 corridor segment를 분리한다', () => {
    const routed = parallelizeExistingRoutes([
      { id: 'upper', source: 'a', target: 'b', points: [{ x: 0, y: 0 }, { x: 120, y: 0 }, { x: 120, y: 60 }, { x: 20, y: 60 }] },
      { id: 'lower', source: 'c', target: 'd', points: [{ x: 0, y: 100 }, { x: 140, y: 100 }, { x: 140, y: 60 }, { x: 40, y: 60 }] },
    ], [], 8);

    expect(countCoincidentSegments(routed)).toBe(0);
  });

  it('서로 14px 떨어진 shared corridor도 공통 중심선에서 8px track으로 정규화한다', () => {
    const original = [
      { id: 'upper', source: 'a', target: 'b', points: [{ x: 0, y: 100 }, { x: 100, y: 100 }] },
      { id: 'lower', source: 'c', target: 'd', points: [{ x: 0, y: 114 }, { x: 100, y: 114 }] },
    ];

    const routed = parallelizeExistingRoutes(original, [], 8);
    const trackY = routed.map((edge) => edge.points!.slice(1).map((point, index) => ({
      from: edge.points![index], to: point,
    })).find((segment) => segment.from.y === segment.to.y
      && Math.abs(segment.to.x - segment.from.x) >= 48)!.from.y).sort((left, right) => left - right);

    expect(trackY).toEqual([103, 111]);
    expect(routed.map((edge) => edge.points![0])).toEqual(original.map((edge) => edge.points[0]));
    expect(routed.map((edge) => edge.points!.at(-1))).toEqual(original.map((edge) => edge.points.at(-1)));
  });

  it('수평과 수직 corridor를 연결하는 bridge도 두 중심선을 섞지 않는다', () => {
    const original = [
      { id: 'horizontal', source: 'h-source', target: 'h-target', points: [{ x: 0, y: 10 }, { x: 200, y: 10 }] },
      { id: 'bridge', source: 'b-source', target: 'b-target', points: [{ x: 0, y: 10 }, { x: 100, y: 10 }, { x: 100, y: 200 }] },
      { id: 'vertical', source: 'v-source', target: 'v-target', points: [{ x: 100, y: 0 }, { x: 100, y: 200 }] },
    ];
    const routed = parallelizeExistingRoutes(original, [], 8);
    const longSegments = (edge: NonNullable<(typeof routed)[number]>) => edge.points!.slice(1).map((to, index) => ({
      from: edge.points![index], to,
    })).filter((segment) => Math.abs(segment.to.x - segment.from.x) >= 48 || Math.abs(segment.to.y - segment.from.y) >= 48);
    const horizontalY = routed.slice(0, 2).map((edge) => longSegments(edge)
      .find((segment) => segment.from.y === segment.to.y)!.from.y).sort((left, right) => left - right);
    const verticalX = routed.slice(1).map((edge) => longSegments(edge)
      .find((segment) => segment.from.x === segment.to.x)!.from.x).sort((left, right) => left - right);

    expect(horizontalY).toEqual([6, 14]);
    expect(verticalX).toEqual([96, 104]);
    expect(routed.map((edge) => edge.points![0])).toEqual(original.map((edge) => edge.points[0]));
    expect(routed.map((edge) => edge.points!.at(-1))).toEqual(original.map((edge) => edge.points.at(-1)));

    const obstacle = { id: 'label', position: { x: 20, y: 5 }, width: 60, height: 2 };
    const safe = parallelizeExistingRoutes(original, [obstacle], 8);
    const crosses = safe.some((edge) => edge.points!.slice(1).some((to, index) => {
      const from = edge.points![index];
      return from.y === to.y && from.y > obstacle.position.y && from.y < obstacle.position.y + obstacle.height
        && Math.max(from.x, to.x) > obstacle.position.x && Math.min(from.x, to.x) < obstacle.position.x + obstacle.width;
    }));
    expect(crosses).toBe(false);
  });
});
