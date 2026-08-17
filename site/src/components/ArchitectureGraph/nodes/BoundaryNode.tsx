import type { Node, NodeProps } from '@xyflow/react';
import BoundaryLabel from '../BoundaryLabel';
import styles from '../styles.module.css';

type BoundaryData = { label: string; labelSide?: 'start' | 'end'; labelOffsetY?: number };
type BoundaryFlowNode = Node<BoundaryData, 'boundary'>;

export default function BoundaryNode({ data }: NodeProps<BoundaryFlowNode>) {
  return (
    <div className={`${styles.boundarySurface} ${data.labelSide === 'end' ? styles.boundarySurfaceEnd : ''}`}>
      <BoundaryLabel label={data.label} offsetY={data.labelOffsetY} />
    </div>
  );
}
