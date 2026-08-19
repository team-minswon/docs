import type { ReactNode } from 'react';
import { nodeCopy } from '../../../graphs/node-copy';
import ArchitectureIcon from '../icons/ArchitectureIcon';
import type { IconName } from '../icons/registry';
import TechnologyIcon, { technologiesInText } from '../TechnologyIcon';
import styles from '../styles.module.css';
import type { ArchitectureNodeFaceProps } from './types';

export default function NodeFrame({
  node,
  selected = false,
  dimmed = false,
  shape,
  icon,
  iconLabel,
  marker,
}: ArchitectureNodeFaceProps & {
  shape: string;
  icon?: IconName;
  iconLabel: string;
  marker?: ReactNode;
}) {
  const copy = nodeCopy(node.label, node.detail);
  const technologies = technologiesInText(`${node.label} ${node.detail ?? ''}`);
  return (
    <div
      className={`${styles.viewNode} ${styles[`shape-${shape}`]} ${selected ? styles.selected : ''} ${dimmed ? styles.dimmed : ''}`}
      data-node-shape={shape}
    >
      {marker}
      {icon ? <ArchitectureIcon name={icon} label={iconLabel} /> : null}
      <span className={styles.viewNodeCopy}>
        <strong>{copy.title}</strong>
        {technologies.length ? (
          <span className={styles.technologyList} aria-label="사용 기술">
            {technologies.map((technology) => <TechnologyIcon key={technology} technology={technology} />)}
          </span>
        ) : null}
      </span>
    </div>
  );
}
