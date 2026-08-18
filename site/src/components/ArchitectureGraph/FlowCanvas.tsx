import type { GraphRendererProps } from './types';
import TopologyCanvas from './TopologyCanvas';
import styles from './styles.module.css';

export default function FlowCanvas(props: GraphRendererProps) {
  return (
    <div className={`${styles.viewCanvas} ${styles.flowCanvas}`} data-architecture-view="flow">
      <TopologyCanvas {...props} view="flow" />
    </div>
  );
}
