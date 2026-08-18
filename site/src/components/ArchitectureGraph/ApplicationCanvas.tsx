import type { GraphRendererProps } from './types';
import TopologyCanvas from './TopologyCanvas';
import styles from './styles.module.css';

export default function ApplicationCanvas(props: GraphRendererProps) {
  return <div className={`${styles.viewCanvas} ${styles.applicationCanvas}`} data-architecture-view="application"><TopologyCanvas {...props} view="application" /></div>;
}
