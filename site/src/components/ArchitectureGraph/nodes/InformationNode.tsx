import { iconForNode } from '../icons/registry';
import NodeFrame from './NodeFrame';
import type { ArchitectureNodeFaceProps } from './types';
import styles from '../styles.module.css';

interface InformationNodeProps extends ArchitectureNodeFaceProps {
  expandable?: boolean;
  expanded?: boolean;
  hiddenCount?: number;
  descendantCount?: number;
  onToggle?(): void;
}

export default function InformationNode(props: InformationNodeProps) {
  const shape = props.node.label === 'Heymoa' ? 'hub'
    : props.node.role === 'page' ? 'screen'
    : props.node.role === 'component' ? 'component'
      : props.node.role === 'function' ? 'action' : 'branch';
  const label = props.node.label === 'Heymoa' ? '정보 구조 중심'
    : props.node.role === 'page' ? '페이지'
    : props.node.role === 'component' ? '컴포넌트'
      : props.node.role === 'function' ? '기능' : '정보 구조 항목';
  const marker = props.expandable ? (
    <button
      type="button"
      className={`${styles.foldButton} nodrag nopan`}
      aria-expanded={props.expanded}
      aria-label={`${props.node.label} 하위 ${props.descendantCount ?? 0}개 ${props.expanded ? '접기' : '펼치기'}`}
      onClick={(event) => {
        event.stopPropagation();
        props.onToggle?.();
      }}
    >
      <span aria-hidden="true">{props.expanded ? '−' : '+'}</span>
      {!props.expanded && props.hiddenCount ? <small>{props.hiddenCount}</small> : null}
    </button>
  ) : undefined;
  return <NodeFrame {...props} marker={marker} shape={shape} icon={iconForNode(props.node, 'information')} iconLabel={label} />;
}
