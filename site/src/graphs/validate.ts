import type { ArchitectureDiagram, GraphIssue } from './schema';
import { isNodeDiagram } from './schema';

export function validateDiagram(diagram: ArchitectureDiagram): GraphIssue[] {
  const issues: GraphIssue[] = [];
  if (!diagram.id.trim()) issues.push({ code: 'empty-id', message: '그래프 ID가 비었습니다.' });
  if (!diagram.title.trim()) issues.push({ code: 'empty-title', message: `${diagram.id}: 제목이 비었습니다.` });
  const layers = new Set(diagram.layers.map((layer) => layer.id));

  if (isNodeDiagram(diagram)) {
    const nodes = new Set<string>();
    const groups = new Map(diagram.groups.map((group) => [group.id, group]));
    for (const group of diagram.groups) {
      if (group.parent && !groups.has(group.parent)) {
        issues.push({ code: 'missing-parent-boundary', message: `${group.id}: 없는 상위 경계 ${group.parent}` });
        continue;
      }
      const visited = new Set<string>([group.id]);
      let parent = group.parent;
      while (parent) {
        if (visited.has(parent)) {
          issues.push({ code: 'boundary-cycle', message: `${group.id}: 경계 부모 관계가 순환합니다.` });
          break;
        }
        visited.add(parent);
        parent = groups.get(parent)?.parent;
      }
    }
    const nodeById = new Map(diagram.nodes.map((node) => [node.id, node]));
    for (const node of diagram.nodes) {
      if (nodes.has(node.id)) issues.push({ code: 'duplicate-node', message: `${diagram.id}: 중복 노드 ${node.id}` });
      nodes.add(node.id);
      if (node.layer && !layers.has(node.layer)) issues.push({ code: 'missing-layer', message: `${node.id}: 없는 레이어 ${node.layer}` });
      if (node.group && !groups.has(node.group)) issues.push({ code: 'missing-group', message: `${node.id}: 없는 그룹 ${node.group}` });
      if (node.boundary && !groups.has(node.boundary)) issues.push({ code: 'missing-boundary', message: `${node.id}: 없는 경계 ${node.boundary}` });
    }
    const edgeIds = new Set<string>();
    for (const edge of diagram.edges) {
      if (edgeIds.has(edge.id)) issues.push({ code: 'duplicate-edge', message: `${diagram.id}: 중복 간선 ${edge.id}` });
      edgeIds.add(edge.id);
      if (!nodes.has(edge.source)) issues.push({ code: 'missing-source', message: `${edge.id}: 없는 출발점 ${edge.source}` });
      if (!nodes.has(edge.target)) issues.push({ code: 'missing-target', message: `${edge.id}: 없는 도착점 ${edge.target}` });
      const sourcePort = nodeById.get(edge.source)?.ports?.find((port) => port.id === edge.sourcePort);
      const targetPort = nodeById.get(edge.target)?.ports?.find((port) => port.id === edge.targetPort);
      if (edge.sourcePort && !sourcePort) issues.push({ code: 'missing-source-port', message: `${edge.id}: 없는 출발 port ${edge.sourcePort}` });
      if (edge.targetPort && !targetPort) issues.push({ code: 'missing-target-port', message: `${edge.id}: 없는 도착 port ${edge.targetPort}` });
      if (sourcePort?.direction === 'in') issues.push({ code: 'invalid-source-port', message: `${edge.id}: 입력 port를 출발점으로 사용할 수 없습니다.` });
      if (targetPort?.direction === 'out') issues.push({ code: 'invalid-target-port', message: `${edge.id}: 출력 port를 도착점으로 사용할 수 없습니다.` });
    }
  } else {
    const actors = new Set(diagram.actors.map((actor) => actor.id));
    for (const step of diagram.steps) {
      if (step.type !== 'message') continue;
      if (!actors.has(step.source)) issues.push({ code: 'missing-source', message: `${step.id}: 없는 참여자 ${step.source}` });
      if (!actors.has(step.target)) issues.push({ code: 'missing-target', message: `${step.id}: 없는 참여자 ${step.target}` });
    }
  }
  return issues;
}
