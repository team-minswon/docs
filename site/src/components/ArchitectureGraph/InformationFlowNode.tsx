import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import type { NodeRole } from '../../graphs/schema';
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
};

type InformationNodeType = Node<InformationFlowNodeData, 'information'>;

export default function InformationFlowNode({ data }: NodeProps<InformationNodeType>) {
  return (
    <div className={styles.informationNodeFrame}>
      <Handle id="target-left" type="target" position={Position.Left} className={styles.handle} />
      <Handle id="source-left" type="source" position={Position.Left} className={styles.handle} />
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
      <Handle id="target-right" type="target" position={Position.Right} className={styles.handle} />
      <Handle id="source-right" type="source" position={Position.Right} className={styles.handle} />
    </div>
  );
}
