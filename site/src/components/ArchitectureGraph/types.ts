import type { ArchitectureDiagram, GraphViewState } from '../../graphs/schema';

export interface GraphRendererProps {
  diagram: ArchitectureDiagram;
  state: GraphViewState;
  onSelect(nodeId: string | null): void;
  fitSignal: number;
  expandAllSignal?: number;
}
