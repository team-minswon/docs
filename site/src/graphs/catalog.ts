import { diagrams } from './catalog/index';
import type { ArchitectureDiagram } from './schema';

const byId = new Map<string, ArchitectureDiagram>(diagrams.map((diagram) => [diagram.id, diagram]));

export function getDiagram(id: string): ArchitectureDiagram | undefined {
  return byId.get(id);
}

export function getAllDiagrams(): readonly ArchitectureDiagram[] {
  return diagrams;
}

export const diagramIds = new Set(diagrams.map((diagram) => diagram.id));
