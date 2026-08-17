import { iconForNode } from '../icons/registry';
import NodeFrame from './NodeFrame';
import type { ArchitectureNodeFaceProps } from './types';

export default function SystemNode(props: ArchitectureNodeFaceProps) {
  const text = `${props.node.id} ${props.node.label}`;
  const shape = props.node.role === 'external' ? 'cloud'
    : /\bS3\b/i.test(text) ? 'object-storage'
      : /\bRedis\b/i.test(text) ? 'cache'
        : props.node.role === 'data' ? 'database'
          : props.node.role === 'queue' ? 'message-bus' : 'runtime';
  const label = props.node.role === 'external' ? '외부 서비스'
    : props.node.role === 'data' ? '데이터베이스'
    : props.node.role === 'queue' ? '메시지 큐' : '실행 구성요소';
  return <NodeFrame {...props} shape={shape} icon={iconForNode(props.node, 'runtime')} iconLabel={label} />;
}
