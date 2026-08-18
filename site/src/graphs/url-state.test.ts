import { describe, expect, it } from 'vitest';
import type { TopologyDiagram } from './schema';
import { parseGraphState, serializeGraphState } from './url-state';

const diagram: TopologyDiagram = {
  id: 'test.url', kind: 'topology', title: 'URL', description: 'URL', direction: 'RIGHT',
  layers: [{ id: 'app', label: '앱' }, { id: 'data', label: '데이터' }], groups: [],
  nodes: [{ id: 'api', label: 'API', role: 'service', layer: 'app' }], edges: [],
};

describe('graph URL state', () => {
  it('알 수 없는 노드와 레이어를 버린다', () => {
    expect(parseGraphState('?g=test.url&node=ghost&scope=upstream&layers=app,ghost', diagram)).toEqual({
      selectedNodeId: null,
      scope: 'upstream',
      visibleLayers: ['app'],
    });
  });

  it('항상 같은 순서로 직렬화한다', () => {
    expect(serializeGraphState('test.url', {
      selectedNodeId: 'api', scope: 'downstream', visibleLayers: ['data', 'app'],
    })).toBe('g=test.url&node=api&scope=downstream&layers=app%2Cdata');
  });
});

