import type { GraphRendererProps } from './types';
import TopologyCanvas from './TopologyCanvas';
import styles from './styles.module.css';

export default function CloudCanvas(props: GraphRendererProps) {
  return <div className={`${styles.viewCanvas} ${styles.cloudCanvas}`} data-architecture-view="deployment"><TopologyCanvas {...props} view="deployment" /></div>;
}
