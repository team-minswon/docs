import { iconForNode } from '../icons/registry';
import NodeFrame from './NodeFrame';
import type { ArchitectureNodeFaceProps } from './types';

export default function StateNode(props: ArchitectureNodeFaceProps) {
  const boundary = props.node.id.startsWith('__boundary_');
  return (
    <NodeFrame
      {...props}
      shape={boundary ? 'state-boundary' : 'state-step'}
      icon={iconForNode(props.node, 'state')}
      iconLabel={boundary ? props.node.label : '상태'}
    />
  );
}
