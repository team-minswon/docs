import type { GraphRendererProps } from './types';
import TopologyCanvas from './TopologyCanvas';
import styles from './styles.module.css';

export default function StateCanvas(props: GraphRendererProps) {
  return (
    <div className={`${styles.viewCanvas} ${styles.stateCanvas}`} data-architecture-view="state">
      <TopologyCanvas {...props} view="state" />
    </div>
  );
}
