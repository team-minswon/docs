import { Handle, Position, type NodeProps, type Node } from '@xyflow/react';
import { nodeCopy } from '../../graphs/node-copy';
import type { NodeRole } from '../../graphs/schema';
import type { ResolvedPort } from '../../graphs/edge-ports';
import type { DiagramView } from '../../graphs/view';
import ApplicationNode from './nodes/ApplicationNode';
import CloudNode from './nodes/CloudNode';
import InformationNode from './nodes/InformationNode';
import SystemNode from './nodes/SystemNode';
import FlowNode from './nodes/FlowNode';
import StateNode from './nodes/StateNode';
import styles from './styles.module.css';

type DiagramNodeData = { id: string; label: string; detail?: string; role: NodeRole; view: DiagramView; dimmed: boolean; selected: boolean; branching: boolean; terminal: boolean; iconAnchored: boolean; ports: ResolvedPort[] };
type DiagramFlowNode = Node<DiagramNodeData, 'architecture'>;

export default function DiagramNode({ data }: NodeProps<DiagramFlowNode>) {
  const copy = nodeCopy(data.label, data.detail);
  const node = { id: data.id, label: data.label, detail: data.detail, role: data.role };
  const usesAwsIconHandles = data.iconAnchored;
  const face = data.view === 'information' ? <InformationNode node={node} selected={data.selected} dimmed={data.dimmed} />
    : data.view === 'application' ? <ApplicationNode node={node} selected={data.selected} dimmed={data.dimmed} />
      : data.view === 'runtime' ? <SystemNode node={node} selected={data.selected} dimmed={data.dimmed} />
        : data.view === 'deployment' ? <CloudNode node={node} selected={data.selected} dimmed={data.dimmed} />
          : data.view === 'flow' ? <FlowNode node={node} selected={data.selected} dimmed={data.dimmed} branching={data.branching} terminal={data.terminal} />
            : data.view === 'state' ? <StateNode node={node} selected={data.selected} dimmed={data.dimmed} /> : null;
  const position = (side: ResolvedPort['side']) => side === 'left' ? Position.Left
    : side === 'right' ? Position.Right : side === 'top' ? Position.Top : Position.Bottom;
  const portStyle = (port: ResolvedPort) => port.side === 'left' || port.side === 'right'
    ? { top: usesAwsIconHandles ? `${port.offset * 44}px` : `${port.offset * 100}%` }
    : { left: usesAwsIconHandles ? `${port.offset * 44}px` : `${port.offset * 100}%` };
  return (
    <div
      className={`${styles.nodeHandleFrame} ${usesAwsIconHandles ? styles.awsHandleFrame : ''}`}
      data-handle-anchor={usesAwsIconHandles ? 'aws-icon' : 'node-box'}
    >
      {(data.ports ?? []).filter((port) => port.endpoint === 'target').map((port) => (
        <Handle key={port.handleId} id={port.handleId} type="target" position={position(port.side)} style={portStyle(port)} className={styles.handle} />
      ))}
      {face
        ? face
        : <div className={`${styles.node} ${styles[`role-${data.role}`]} ${data.dimmed ? styles.dimmed : ''} ${data.selected ? styles.selected : ''}`}>
          <span className={styles.nodeLabel}>{copy.title}</span>
        </div>}
      {(data.ports ?? []).filter((port) => port.endpoint === 'source').map((port) => (
        <Handle key={port.handleId} id={port.handleId} type="source" position={position(port.side)} style={portStyle(port)} className={styles.handle} />
      ))}
    </div>
  );
}
