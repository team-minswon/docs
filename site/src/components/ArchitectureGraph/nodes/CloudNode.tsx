import { nodeCopy } from '../../../graphs/node-copy';
import { iconForNode } from '../icons/registry';
import ArchitectureIcon from '../icons/ArchitectureIcon';
import styles from '../styles.module.css';
import NodeFrame from './NodeFrame';
import type { ArchitectureNodeFaceProps } from './types';

export default function CloudNode(props: ArchitectureNodeFaceProps) {
  const icon = iconForNode(props.node, 'deployment');
  const aws = icon.startsWith('aws-');
  if (!aws) return <NodeFrame {...props} shape={props.node.role === 'external' ? 'cloud' : 'external-service'} icon={icon} iconLabel={props.node.role === 'external' ? '외부 서비스' : '배포 주체'} />;

  const copy = nodeCopy(props.node.label);
  return (
    <div
      className={`${styles.viewNode} ${styles.awsIconNode} ${props.selected ? styles.selected : ''} ${props.dimmed ? styles.dimmed : ''}`}
      data-node-shape="aws-service"
    >
      <ArchitectureIcon name={icon} label="AWS 서비스" size={42} />
      <strong>{copy.title}</strong>
    </div>
  );
}
