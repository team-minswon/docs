import type { DiagramNode } from '../../../graphs/schema';

export interface ArchitectureNodeFaceProps {
  node: DiagramNode;
  selected?: boolean;
  dimmed?: boolean;
}
