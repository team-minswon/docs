import type { ArchitectureDiagram } from './schema';
import { presentationFor, type DiagramView } from './presentation';

export type { DiagramView } from './presentation';

export function resolveDiagramView(
  diagramId: string,
  _kind: ArchitectureDiagram['kind'],
): DiagramView {
  return presentationFor(diagramId).view;
}
