import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import type { NodeRole } from '../../graphs/schema';
import type { ResolvedPort } from '../../graphs/edge-ports';
import InformationNode from './nodes/InformationNode';
import styles from './styles.module.css';

export type InformationFlowNodeData = {
  id: string;
  label: string;
  detail?: string;
  role: NodeRole;
  selected: boolean;
  dimmed: boolean;
  expandable: boolean;
  expanded: boolean;
  hiddenCount: number;
  descendantCount: number;
  onToggle(nodeId: string): void;
  ports?: ResolvedPort[];
};

type InformationNodeType = Node<InformationFlowNodeData, 'information'>;

export default function InformationFlowNode({ data }: NodeProps<InformationNodeType>) {
  const position = (side: ResolvedPort['side']) => side === 'left' ? Position.Left
    : side === 'right' ? Position.Right : side === 'top' ? Position.Top : Position.Bottom;
  const portStyle = (port: ResolvedPort) => port.side === 'left' || port.side === 'right'
    ? { top: `${port.offset * 100}%` }
    : { left: `${port.offset * 100}%` };
  return (
    <div className={styles.informationNodeFrame}>
      {(data.ports ?? []).filter((port) => port.endpoint === 'target').map((port) => (
        <Handle key={port.handleId} id={port.handleId} type="target" position={position(port.side)} style={portStyle(port)} className={styles.handle} />
      ))}
      <InformationNode
        node={{ id: data.id, label: data.label, detail: data.detail, role: data.role }}
        selected={data.selected}
        dimmed={data.dimmed}
        expandable={data.expandable}
        expanded={data.expanded}
        hiddenCount={data.hiddenCount}
        descendantCount={data.descendantCount}
        onToggle={() => data.onToggle(data.id)}
      />
      {(data.ports ?? []).filter((port) => port.endpoint === 'source').map((port) => (
        <Handle key={port.handleId} id={port.handleId} type="source" position={position(port.side)} style={portStyle(port)} className={styles.handle} />
      ))}
    </div>
  );
}
