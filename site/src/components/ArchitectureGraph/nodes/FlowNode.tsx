import { iconForNode } from '../icons/registry';
import NodeFrame from './NodeFrame';
import type { ArchitectureNodeFaceProps } from './types';

export default function FlowNode({ branching, terminal, ...props }: ArchitectureNodeFaceProps & {
  branching: boolean;
  terminal: boolean;
}) {
  const shape = branching ? 'decision' : terminal ? 'outcome' : 'process';
  const label = branching ? '분기 조건' : terminal ? '결과' : '처리 단계';
  return <NodeFrame {...props} shape={shape} icon={iconForNode(props.node, 'flow')} iconLabel={label} />;
}
