import { iconForNode } from '../icons/registry';
import NodeFrame from './NodeFrame';
import type { ArchitectureNodeFaceProps } from './types';

export default function ApplicationNode(props: ArchitectureNodeFaceProps) {
  const text = `${props.node.id} ${props.node.label}`;
  const shape = props.node.role === 'external' ? 'cloud'
    : /\bS3\b/i.test(text) ? 'object-storage'
      : /\bRedis\b/i.test(text) ? 'cache'
        : props.node.role === 'data' ? 'database'
          : props.node.role === 'queue' ? 'message-bus'
            : props.node.role === 'service' || props.node.role === 'web' || props.node.role === 'ai'
              ? 'application' : props.node.role === 'component' ? 'module' : 'domain';
  return <NodeFrame {...props} shape={shape} icon={iconForNode(props.node, 'application')} iconLabel="애플리케이션 구성요소" />;
}
