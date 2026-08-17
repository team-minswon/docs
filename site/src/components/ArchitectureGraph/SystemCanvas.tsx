import type { GraphRendererProps } from './types';
import TopologyCanvas from './TopologyCanvas';
import styles from './styles.module.css';

export default function SystemCanvas(props: GraphRendererProps) {
  return <div className={`${styles.viewCanvas} ${styles.systemCanvas}`} data-architecture-view="runtime"><TopologyCanvas {...props} view="runtime" /></div>;
}
