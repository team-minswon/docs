export type DiagramView =
  | 'information'
  | 'application'
  | 'runtime'
  | 'deployment'
  | 'flow'
  | 'state'
  | 'sequence';

export type DiagramCapability =
  | 'collapse'
  | 'boundaries'
  | 'technologies'
  | 'lanes'
  | 'flow-direction'
  | 'deployment-boundaries'
  | 'transitions'
  | 'participants';

export interface DiagramPresentation {
  view: DiagramView;
  variant: string;
  capabilities: readonly DiagramCapability[];
}

export const diagramPresentations = {
  'ia.01': { view: 'information', variant: 'central-tree', capabilities: ['flow-direction'] },
  'ia.02': { view: 'flow', variant: 'navigation', capabilities: ['flow-direction'] },

  'aa.overview': { view: 'application', variant: 'overview', capabilities: ['boundaries', 'technologies', 'flow-direction'] },
  'aa.01': { view: 'application', variant: 'landscape', capabilities: ['boundaries', 'technologies'] },
  'aa.02': { view: 'application', variant: 'component', capabilities: ['boundaries', 'technologies'] },
  'aa.03': { view: 'application', variant: 'component', capabilities: ['boundaries', 'technologies'] },
  'aa.04': { view: 'application', variant: 'dependency', capabilities: ['technologies', 'flow-direction'] },

  'sa.overview': { view: 'runtime', variant: 'overview', capabilities: ['lanes', 'technologies', 'flow-direction'] },
  'sa.01': { view: 'runtime', variant: 'topology', capabilities: ['lanes', 'technologies'] },
  'sa.02': { view: 'runtime', variant: 'request-flow', capabilities: ['lanes', 'flow-direction'] },
  'sa.03': { view: 'runtime', variant: 'data-flow', capabilities: ['lanes', 'flow-direction'] },
  'sa.04': { view: 'runtime', variant: 'event-flow', capabilities: ['lanes', 'flow-direction'] },

  'ca.overview': { view: 'deployment', variant: 'overview', capabilities: ['deployment-boundaries', 'technologies', 'flow-direction'] },
  'ca.01': { view: 'deployment', variant: 'nested', capabilities: ['deployment-boundaries', 'technologies'] },
  'ca.02': { view: 'deployment', variant: 'nested', capabilities: ['deployment-boundaries', 'technologies'] },
  'ca.03': { view: 'deployment', variant: 'nested', capabilities: ['deployment-boundaries', 'technologies'] },
  'ca.04': { view: 'flow', variant: 'pipeline', capabilities: ['flow-direction', 'technologies'] },
  'ca.05': { view: 'flow', variant: 'incident', capabilities: ['flow-direction'] },
  'ca.06': { view: 'deployment', variant: 'nested', capabilities: ['deployment-boundaries', 'technologies'] },
  'ca.07': { view: 'deployment', variant: 'nested', capabilities: ['deployment-boundaries', 'technologies'] },
  'ca.08': { view: 'deployment', variant: 'nested', capabilities: ['deployment-boundaries', 'technologies'] },

  'meeting.01': { view: 'state', variant: 'lifecycle', capabilities: ['transitions'] },
  'meeting.02': { view: 'sequence', variant: 'interaction', capabilities: ['participants'] },
  'meeting.03': { view: 'flow', variant: 'decision', capabilities: ['flow-direction'] },
  'meeting.04': { view: 'sequence', variant: 'interaction', capabilities: ['participants'] },
  'meeting.05': { view: 'flow', variant: 'decision', capabilities: ['flow-direction'] },
  'agent.overview': { view: 'state', variant: 'full-runtime', capabilities: ['boundaries', 'transitions'] },
  'agent.01': { view: 'state', variant: 'profile-routing', capabilities: ['transitions'] },
  'agent.02': { view: 'state', variant: 'conditional-routing', capabilities: ['transitions'] },
  'agent.03': { view: 'state', variant: 'provider-loop', capabilities: ['transitions'] },
  'agent.04': { view: 'state', variant: 'interrupt-resume', capabilities: ['transitions'] },
  'agent.05': { view: 'state', variant: 'state-reuse', capabilities: ['transitions'] },
  'agent.06': { view: 'state', variant: 'parallel-analysis', capabilities: ['transitions'] },
  'agent.07': { view: 'state', variant: 'singleflight', capabilities: ['transitions'] },
} as const satisfies Readonly<Record<string, DiagramPresentation>>;

export type PresentedDiagramId = keyof typeof diagramPresentations;

export function presentationFor(diagramId: string): DiagramPresentation {
  const presentation = diagramPresentations[diagramId as PresentedDiagramId];
  if (!presentation) {
    throw new Error(`그래프 ${diagramId}의 프레젠테이션 명세가 없습니다.`);
  }
  return presentation;
}
