import type { ArchitectureDiagram } from '../schema';
import { agentDiagrams } from './agent';
import { diagrams as generatedDiagrams } from './generated';
import { overviewDiagrams } from './overviews';

const replacedDiagramIds = new Set([
  'chat.01', 'chat.02', 'chat.03', 'chat.04',
  'live.01', 'live.02', 'live.03',
]);

export const diagrams: readonly ArchitectureDiagram[] = [
  ...generatedDiagrams.filter((diagram) => !replacedDiagramIds.has(diagram.id)),
  ...agentDiagrams,
  ...overviewDiagrams,
];
