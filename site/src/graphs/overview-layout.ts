import type { DiagramEdge, DiagramNode, PortSide, StateDiagram, TopologyDiagram } from './schema';
import type { PositionedEdge, PositionedGroup, PositionedNode } from './layout';
import { selectParallelRoutes, separateCoincidentRoutes, type Point, type RouteObstacle, type RoutedCandidate } from './corridor-routing';
import { assignEdgePorts, attachEdgePorts } from './edge-ports';

type Placement = Point & { width?: number; height?: number };

function grid(ids: readonly string[], x: number, y: number, columns: number, dx: number, dy: number) {
  return Object.fromEntries(ids.map((id, index) => [id, {
    x: x + (index % columns) * dx,
    y: y + Math.floor(index / columns) * dy,
  }])) as Record<string, Placement>;
}

const AA: Record<string, Placement> = {
  web: { x: 10, y: 270 },
  ...grid(['auth', 'workspace', 'integration', 'agentchat', 'analysis', 'note', 'transcription', 'agentcontext'], 250, 100, 2, 175, 74),
  auth: { x: 250, y: 100 },
  workspace: { x: 425, y: 100 },
  'server-telemetry': { x: 425, y: 382 },
  'agent-runtime': { x: 690, y: 180 },
  'meeting-analysis': { x: 690, y: 280 },
  'tool-execution': { x: 870, y: 230 },
  context: { x: 870, y: 140 },
  'ai-telemetry': { x: 870, y: 390 },
  'google-oauth': { x: -238, y: 80, width: 120 },
  ses: { x: -238, y: 154, width: 120 },
  openai: { x: 1178, y: 160, width: 120 },
  linear: { x: 1178, y: 234, width: 120 },
  github: { x: 1178, y: 308, width: 120 },
  soniox: { x: -238, y: 360, width: 120 },
  pyannote: { x: -238, y: 434, width: 120 },
  grafana: { x: 1178, y: 512, width: 120 },
  langfuse: { x: 1178, y: 586, width: 120 },
  ...grid(['postgres-heymoa', 'redis', 's3', 'neo'], 250, 550, 2, 175, 74),
  sqs: { x: 670, y: 608 },
  'postgres-ai': { x: 900, y: 580 },
};

const SA: Record<string, Placement> = {
  user: { x: 20, y: 340 }, web: { x: 175, y: 340 },
  alb: { x: 400, y: 360 }, api: { x: 570, y: 280 }, realtime: { x: 570, y: 360 }, watchdog: { x: 570, y: 440 },
  'end-queue': { x: 500, y: 50 }, 'audio-assembly': { x: 680, y: 40, width: 190, height: 60 },
  s3: { x: 920, y: 20 }, 'assembly-queue': { x: 920, y: 90 },
  'analysis-queue': { x: 800, y: 240 }, dlq: { x: 980, y: 240 },
  ai: { x: 810, y: 350, width: 220 },
  soniox: { x: 1320, y: 400, width: 120 }, pyannote: { x: 1320, y: 480, width: 120 },
  openai: { x: 1600, y: 400 }, linear: { x: 1600, y: 480 }, github: { x: 1600, y: 560 },
  'google-oauth': { x: 1320, y: 120 }, ses: { x: 1320, y: 200 },
  grafana: { x: 1600, y: 40 }, langfuse: { x: 1600, y: 120 }, cloudwatch: { x: 1600, y: 200 },
  postgres: { x: 570, y: 690 }, redis: { x: 730, y: 690 },
};

const CA: Record<string, Placement> = {
  user: { x: -400, y: 350, height: 46 }, vercel: { x: -180, y: 270 }, cloudflare: { x: -180, y: 360 },
  'github-actions': { x: 1620, y: -20 }, operator: { x: 150, y: 720, height: 46 },
  igw: { x: 330, y: 330 }, alb: { x: 650, y: 45 }, 's3-endpoint': { x: 330, y: 690 },
  'nat-a': { x: 530, y: 190 }, 'api-a': { x: 530, y: 330 }, 'realtime-a': { x: 530, y: 410 }, 'ai-a': { x: 530, y: 490 },
  'rds-writer': { x: 530, y: 630 }, 'redis-a': { x: 530, y: 710 },
  'nat-b': { x: 780, y: 190 }, 'api-b': { x: 780, y: 330 }, 'realtime-b': { x: 780, y: 410 }, 'ai-b': { x: 780, y: 490 },
  'rds-standby': { x: 780, y: 630 }, 'redis-b': { x: 780, y: 710 },
  acm: { x: 1040, y: 180 }, ses: { x: 1225, y: 180 },
  iam: { x: 1080, y: 50 }, ecr: { x: 1215, y: 50 }, ecs: { x: 1370, y: 50 },
  sqs: { x: 1080, y: 320 }, 'audio-assembly': { x: 1215, y: 320 }, s3: { x: 1350, y: 320 },
  secrets: { x: 1100, y: 520 }, cloudwatch: { x: 1235, y: 520 }, ssm: { x: 1370, y: 520 },
  'google-oauth': { x: 30, y: 140 },
  soniox: { x: 30, y: 540 }, pyannote: { x: 30, y: 625 },
  langfuse: { x: 1620, y: 724 }, grafana: { x: 1620, y: 809 },
  linear: { x: 1620, y: 390 }, openai: { x: 1620, y: 475 }, github: { x: 1620, y: 560 },
};

const SA01: Record<string, Placement> = {
  ACT: { x: 20, y: 250, width: 160, height: 54 },
  CF: { x: 220, y: 250, width: 170, height: 54 },
  WEB: { x: 430, y: 250, width: 170, height: 54 },
  ALB: { x: 640, y: 250, width: 150, height: 54 },
  API: { x: 850, y: 120, width: 170, height: 54 },
  RT: { x: 850, y: 250, width: 170, height: 54 },
  AI: { x: 1090, y: 185, width: 180, height: 54 },
  WK: { x: 1090, y: 420, width: 180, height: 54 },
  ASY: { x: 850, y: 550, width: 160, height: 54 },
  STO: { x: 1330, y: 400, width: 200, height: 54 },
  EXT: { x: 1330, y: 130, width: 220, height: 54 },
};

const SA03: Record<string, Placement> = {
  WEB: { x: 20, y: 240, width: 180, height: 54 },
  ALB: { x: 240, y: 240, width: 120, height: 54 },
  API: { x: 440, y: 150, width: 180, height: 54 },
  RT: { x: 440, y: 300, width: 180, height: 54 },
  AI: { x: 700, y: 225, width: 190, height: 54 },
  LLM: { x: 970, y: 130, width: 150, height: 54 },
  TOOL: { x: 970, y: 290, width: 170, height: 54 },
  PG: { x: 700, y: 450, width: 200, height: 54 },
  RED: { x: 440, y: 450, width: 180, height: 54 },
};

const SA04: Record<string, Placement> = {
  WEB: { x: 20, y: 130, width: 190, height: 54 },
  WD: { x: 20, y: 270, width: 190, height: 54 },
  API: { x: 270, y: 200, width: 200, height: 54 },
  QD: { x: 550, y: 70, width: 180, height: 54 },
  WK: { x: 810, y: 70, width: 190, height: 54 },
  S3: { x: 1080, y: 70, width: 170, height: 54 },
  QM: { x: 810, y: 230, width: 190, height: 54 },
  PY: { x: 550, y: 300, width: 180, height: 54 },
  QA: { x: 550, y: 450, width: 180, height: 54 },
  AI: { x: 810, y: 450, width: 190, height: 54 },
  PG: { x: 1080, y: 450, width: 190, height: 54 },
  DLQ: { x: 810, y: 600, width: 190, height: 54 },
};

const MEETING05: Record<string, Placement> = {
  E: { x: 20, y: 240 },
  D1: { x: 220, y: 240 },
  M: { x: 440, y: 140 },
  D2: { x: 650, y: 140 },
  A: { x: 860, y: 240 },
  D3: { x: 1070, y: 240 },
  R: { x: 1280, y: 140 },
  CF: { x: 1480, y: 140 },
  SKIP: { x: 440, y: 340 },
  DEAD: { x: 440, y: 470 },
  NEVER: { x: 860, y: 70 },
  RETRY: { x: 1280, y: 340 },
};

const CA01: Record<string, Placement> = {
  ACT: { x: -260, y: 280, width: 140, height: 52 },
  CF: { x: -40, y: 280, width: 128 },
  GH: { x: -40, y: 80, width: 128 },
  EDGEL: { x: 260, y: 180 },
  APP: { x: 480, y: 180 },
  DATA: { x: 700, y: 280 },
  REG: { x: 760, y: 20 },
  SAAS: { x: 980, y: 180, width: 160 },
};

const CA02: Record<string, Placement> = {
  IGW: { x: 360, y: 250 },
  ALB: { x: 730, y: 70 },
  VPE: { x: 360, y: 570 },
  PUBA: { x: 620, y: 200 },
  APPA: { x: 590, y: 350, width: 160, height: 54 },
  DATA_A: { x: 620, y: 500 },
  PUBB: { x: 900, y: 200 },
  APPB: { x: 870, y: 350, width: 160, height: 54 },
  DATB: { x: 900, y: 500 },
  NET: { x: 1210, y: 300, width: 160, height: 54 },
};

const CA03: Record<string, Placement> = {
  ALB: { x: 20, y: 220 },
  TGA: { x: 220, y: 130, width: 170, height: 54 },
  TGR: { x: 220, y: 310, width: 170, height: 54 },
  SAPI: { x: 470, y: 130, width: 170, height: 54 },
  SRT: { x: 470, y: 310, width: 170, height: 54 },
  SAI: { x: 730, y: 220, width: 170, height: 54 },
  SWK: { x: 730, y: 390 },
  GH: { x: 120, y: 550, width: 150, height: 54 },
  ECR: { x: 430, y: 550 },
  CL: { x: 730, y: 550 },
};

const CA04: Record<string, Placement> = {
  GH: { x: 20, y: 240 }, GA: { x: 240, y: 240 }, ECR: { x: 460, y: 240 }, ECS: { x: 680, y: 240 },
  SA: { x: 940, y: 70 }, SR: { x: 940, y: 190 }, SW: { x: 940, y: 310 }, SI: { x: 940, y: 430 },
};

const CA05: Record<string, Placement> = {
  A: { x: 20, y: 130 }, B: { x: 240, y: 130 }, C: { x: 460, y: 130 }, D: { x: 680, y: 130 },
  E: { x: 680, y: 310 }, F: { x: 460, y: 310 }, G: { x: 240, y: 310 },
};

const CA06: Record<string, Placement> = {
  AI: { x: 20, y: 80, width: 170, height: 54 }, API: { x: 20, y: 220, width: 170, height: 54 },
  RT: { x: 20, y: 360, width: 170, height: 54 }, WK: { x: 20, y: 520 },
  RDS: { x: 390, y: 120 }, RED: { x: 390, y: 280 }, VPE: { x: 390, y: 440 }, NAT: { x: 390, y: 580 },
  SQS: { x: 740, y: 180 }, S3: { x: 740, y: 420 },
};

const CA07: Record<string, Placement> = {
  OP: { x: 20, y: 70, width: 160, height: 54 }, SSM: { x: 270, y: 70 },
  SM: { x: 20, y: 220 }, IAM: { x: 20, y: 340 }, SG: { x: 20, y: 460, width: 160, height: 54 },
  APPT: { x: 390, y: 280 }, CWL: { x: 700, y: 180 }, OBS: { x: 700, y: 340, width: 160, height: 54 },
};

const CA08: Record<string, Placement> = {
  U: { x: -300, y: 100, width: 140, height: 54 }, PY: { x: -300, y: 260, width: 140, height: 54 },
  OPS: { x: -300, y: 420, width: 140, height: 54 }, CF: { x: -40, y: 170, width: 128, height: 54 },
  ALB: { x: 180, y: 170 }, RT: { x: 390, y: 70, width: 150, height: 54 },
  AI: { x: 390, y: 190, width: 150, height: 54 }, API: { x: 390, y: 310, width: 150, height: 54 },
  APPT: { x: 390, y: 450, width: 150, height: 54 },
  RDS: { x: 760, y: 80 }, RED: { x: 760, y: 210 }, S3: { x: 760, y: 340 },
  NATG: { x: 760, y: 490 }, NET: { x: 1080, y: 490, width: 128, height: 54 }, WK: { x: 760, y: 620 },
};

const AGENT: Record<string, Placement> = {
  'chat-request': { x: 823, y: 80 },
  'profile-route': { x: 823, y: 140 },
  'profile-meeting': { x: 620, y: 200 },
  'profile-note': { x: 823, y: 200 },
  'profile-workspace': { x: 1026, y: 200 },
  orchestrate: { x: 823, y: 270 },
  'direct-tools': { x: 620, y: 340 },
  refusal: { x: 1026, y: 340 },
  'chat-end': { x: 823, y: 410 },

  'linear-prep': { x: 230, y: 350 },
  'linear-model': { x: 230, y: 405 },
  'linear-approval': { x: 80, y: 460 },
  'linear-tools': { x: 280, y: 460 },
  'linear-finish': { x: 80, y: 515 },
  'linear-stop': { x: 280, y: 515 },
  'linear-collect': { x: 230, y: 570 },

  'github-prep': { x: 1416, y: 350 },
  'github-model': { x: 1416, y: 405 },
  'github-approval': { x: 1316, y: 460 },
  'github-tools': { x: 1516, y: 460 },
  'github-finish': { x: 1316, y: 515 },
  'github-stop': { x: 1516, y: 515 },
  'github-collect': { x: 1416, y: 570 },

  'analysis-request': { x: 60, y: 840 },
  singleflight: { x: 250, y: 840 },
  archive: { x: 440, y: 840 },
  resend: { x: 630, y: 790 },
  'analysis-start': { x: 630, y: 890 },
  'section-overview': { x: 830, y: 790 },
  'section-actions': { x: 830, y: 840 },
  'section-decisions': { x: 830, y: 890 },
  merge: { x: 1030, y: 840 },
  store: { x: 1220, y: 790 },
  callback: { x: 1410, y: 840 },
  index: { x: 440, y: 890 },
  'analysis-end': { x: 1600, y: 840 },
};

const PLACEMENTS: Readonly<Record<string, Record<string, Placement>>> = {
  'aa.overview': AA,
  'sa.overview': SA,
  'sa.01': SA01,
  'sa.03': SA03,
  'sa.04': SA04,
  'ca.overview': CA,
  'ca.01': CA01,
  'ca.02': CA02,
  'ca.03': CA03,
  'ca.04': CA04,
  'ca.05': CA05,
  'ca.06': CA06,
  'ca.07': CA07,
  'ca.08': CA08,
  'meeting.05': MEETING05,
  'agent.overview': AGENT,
};

const DIMENSIONS = {
  'aa.overview': { width: 150, height: 54 },
  'sa.overview': { width: 140, height: 50 },
  'sa.01': { width: 170, height: 54 },
  'sa.03': { width: 170, height: 54 },
  'sa.04': { width: 180, height: 54 },
  'ca.overview': { width: 44, height: 70 },
  'ca.01': { width: 44, height: 70 },
  'ca.02': { width: 44, height: 70 },
  'ca.03': { width: 44, height: 70 },
  'ca.04': { width: 170, height: 60 },
  'ca.05': { width: 170, height: 54 },
  'ca.06': { width: 44, height: 70 },
  'ca.07': { width: 44, height: 70 },
  'ca.08': { width: 44, height: 70 },
  'meeting.05': { width: 160, height: 50 },
  'agent.overview': { width: 154, height: 44 },
} as const;

function intersectsSegment(a: Point, b: Point, node: RouteObstacle) {
  const left = node.position.x - 4;
  const right = node.position.x + node.width + 4;
  const top = node.position.y - 4;
  const bottom = node.position.y + node.height + 4;
  if (a.x === b.x) return a.x > left && a.x < right && Math.max(a.y, b.y) > top && Math.min(a.y, b.y) < bottom;
  return a.y > top && a.y < bottom && Math.max(a.x, b.x) > left && Math.min(a.x, b.x) < right;
}

function length(points: readonly Point[]) {
  return points.slice(1).reduce((sum, point, index) => sum + Math.abs(point.x - points[index].x) + Math.abs(point.y - points[index].y), 0);
}

function usesAwsIconPorts(node: PositionedNode) {
  return node.width === 44 && node.height === 70 && node.role !== 'external' && node.role !== 'person';
}

function allowsVerticalIconPorts(node: PositionedNode) {
  return !usesAwsIconPorts(node) || /^(alb|api-[ab]|realtime-[ab])$/i.test(node.id);
}

function horizontalPortBounds(node: PositionedNode) {
  const inset = usesAwsIconPorts(node) ? (node.width - 44) / 2 : 0;
  return { left: node.position.x + inset, right: node.position.x + node.width - inset };
}

function verticalPortBounds(node: PositionedNode) {
  return { top: node.position.y, bottom: node.position.y + (usesAwsIconPorts(node) ? 44 : node.height) };
}

function portSideAt(node: PositionedNode, point: Point): PortSide {
  const horizontal = horizontalPortBounds(node);
  const vertical = verticalPortBounds(node);
  const distances: Array<[PortSide, number]> = [
    ['left', Math.abs(point.x - horizontal.left)],
    ['right', Math.abs(point.x - horizontal.right)],
    ['top', Math.abs(point.y - vertical.top)],
    ['bottom', Math.abs(point.y - vertical.bottom)],
  ];
  return distances.sort((left, right) => left[1] - right[1])[0][0];
}

export function boundaryLabelObstacle(group: PositionedGroup): RouteObstacle {
  const technologyCount = [
    'Next.js', 'Spring Boot', 'Kotlin', 'FastAPI', 'LangGraph', 'PostgreSQL', 'Redis',
    'GitHub', 'Linear', 'OpenAI', 'Cloudflare', 'Vercel', 'Grafana',
  ].filter((technology) => group.label.toLocaleLowerCase().includes(technology.toLocaleLowerCase())).length;
  const textWidth = [...group.label].reduce((sum, character) => (
    sum + (/[^\u0000-\u00ff]/.test(character) ? 11 : 7.2)
  ), 0);
  const width = Math.max(42, textWidth + 18 + technologyCount * 19);
  return {
    id: `label:${group.id}`,
    position: {
      x: group.id.includes('provider') || group.depth % 2 === 1
        ? group.position.x + group.width - width - 8
        : group.position.x + 8,
      y: group.position.y + (group.depth >= 3 && group.depth % 2 === 1 ? 14 : 7),
    },
    width,
    height: 26,
  };
}

function routeEdgeCandidates(
  edge: DiagramEdge,
  nodes: readonly PositionedNode[],
  extraBlockers: readonly RouteObstacle[] = [],
): RoutedCandidate[] {
  const source = nodes.find((node) => node.id === edge.source);
  const target = nodes.find((node) => node.id === edge.target);
  if (!source || !target) return [];
  const sourceCenter = { x: source.position.x + source.width / 2, y: source.position.y + source.height / 2 };
  const targetCenter = { x: target.position.x + target.width / 2, y: target.position.y + target.height / 2 };
  const sourcePorts = horizontalPortBounds(source);
  const targetPorts = horizontalPortBounds(target);
  const startH = { x: targetCenter.x >= sourceCenter.x ? sourcePorts.right : sourcePorts.left, y: sourceCenter.y };
  const endH = { x: targetCenter.x >= sourceCenter.x ? targetPorts.left : targetPorts.right, y: targetCenter.y };
  const sourceVertical = verticalPortBounds(source);
  const targetVertical = verticalPortBounds(target);
  const startV = { x: sourceCenter.x, y: targetCenter.y >= sourceCenter.y ? sourceVertical.bottom : sourceVertical.top };
  const endV = { x: targetCenter.x, y: targetCenter.y >= sourceCenter.y ? targetVertical.top : targetVertical.bottom };
  const routingBounds = [...nodes, ...extraBlockers];
  const minX = Math.min(...routingBounds.map((node) => node.position.x)) - 14;
  const maxX = Math.max(...routingBounds.map((node) => node.position.x + node.width)) + 14;
  const minY = Math.min(...routingBounds.map((node) => node.position.y)) - 14;
  const maxY = Math.max(...routingBounds.map((node) => node.position.y + node.height)) + 14;
  const candidates: Point[][] = [];
  if (Math.abs(targetCenter.x - sourceCenter.x) < 4) {
    const left = Math.min(source.position.x, target.position.x);
    const right = Math.max(source.position.x + source.width, target.position.x + target.width);
    for (let x = minX + 8; x <= maxX - 8; x += 14) {
      if (x < left - 8) {
        const start = { x: sourcePorts.left, y: sourceCenter.y };
        const end = { x: targetPorts.left, y: targetCenter.y };
        candidates.push([start, { x, y: start.y }, { x, y: end.y }, end]);
      } else if (x > right + 8) {
        const start = { x: sourcePorts.right, y: sourceCenter.y };
        const end = { x: targetPorts.right, y: targetCenter.y };
        candidates.push([start, { x, y: start.y }, { x, y: end.y }, end]);
      }
    }
  }
  const hDirection = endH.x >= startH.x ? 1 : -1;
  const hStartX = startH.x + hDirection * 10;
  const hEndX = endH.x - hDirection * 10;
  for (let y = minY + 8; y <= maxY - 8; y += 14) {
    candidates.push([startH, { x: hStartX, y: startH.y }, { x: hStartX, y }, { x: hEndX, y }, { x: hEndX, y: endH.y }, endH]);
  }
  if (allowsVerticalIconPorts(source) && allowsVerticalIconPorts(target)) {
    const vDirection = endV.y >= startV.y ? 1 : -1;
    const vStartY = startV.y + vDirection * 10;
    const vEndY = endV.y - vDirection * 10;
    for (let x = minX + 8; x <= maxX - 8; x += 14) {
      candidates.push([startV, { x: startV.x, y: vStartY }, { x, y: vStartY }, { x, y: vEndY }, { x: endV.x, y: vEndY }, endV]);
    }
  }
  const ports = (node: PositionedNode) => {
    const center = { x: node.position.x + node.width / 2, y: node.position.y + node.height / 2 };
    const bounds = horizontalPortBounds(node);
    const horizontal = [
      { point: { x: bounds.left, y: center.y }, stub: { x: bounds.left - 10, y: center.y } },
      { point: { x: bounds.right, y: center.y }, stub: { x: bounds.right + 10, y: center.y } },
    ];
    return allowsVerticalIconPorts(node) ? [
      ...horizontal,
      { point: { x: center.x, y: verticalPortBounds(node).top }, stub: { x: center.x, y: verticalPortBounds(node).top - 10 } },
      { point: { x: center.x, y: verticalPortBounds(node).bottom }, stub: { x: center.x, y: verticalPortBounds(node).bottom + 10 } },
    ] : horizontal;
  };
  for (const from of ports(source)) {
    for (const to of ports(target)) {
      if (edge.overviewVisibility) {
        const fromHorizontal = from.point.y === from.stub.y;
        const toHorizontal = to.point.y === to.stub.y;
        if (fromHorizontal && toHorizontal) {
          const middleX = (from.point.x + to.point.x) / 2;
          const exitsForward = Math.sign(middleX - from.point.x) === Math.sign(from.stub.x - from.point.x);
          const entersForward = Math.sign(middleX - to.point.x) === Math.sign(to.stub.x - to.point.x);
          if (exitsForward && entersForward) candidates.push([
            from.point, { x: middleX, y: from.point.y }, { x: middleX, y: to.point.y }, to.point,
          ]);
        } else if (!fromHorizontal && !toHorizontal) {
          const middleY = (from.point.y + to.point.y) / 2;
          const exitsForward = Math.sign(middleY - from.point.y) === Math.sign(from.stub.y - from.point.y);
          const entersForward = Math.sign(middleY - to.point.y) === Math.sign(to.stub.y - to.point.y);
          if (exitsForward && entersForward) candidates.push([
            from.point, { x: from.point.x, y: middleY }, { x: to.point.x, y: middleY }, to.point,
          ]);
        } else if (fromHorizontal) {
          const elbow = { x: to.point.x, y: from.point.y };
          const exitsForward = Math.sign(elbow.x - from.point.x) === Math.sign(from.stub.x - from.point.x);
          const entersForward = Math.sign(elbow.y - to.point.y) === Math.sign(to.stub.y - to.point.y);
          if (exitsForward && entersForward) candidates.push([from.point, elbow, to.point]);
        } else {
          const elbow = { x: from.point.x, y: to.point.y };
          const exitsForward = Math.sign(elbow.y - from.point.y) === Math.sign(from.stub.y - from.point.y);
          const entersForward = Math.sign(elbow.x - to.point.x) === Math.sign(to.stub.x - to.point.x);
          if (exitsForward && entersForward) candidates.push([from.point, elbow, to.point]);
        }
      }
      candidates.push([
        from.point, from.stub, { x: to.stub.x, y: from.stub.y }, to.stub, to.point,
      ]);
      candidates.push([
        from.point, from.stub, { x: from.stub.x, y: to.stub.y }, to.stub, to.point,
      ]);
      for (const y of [minY - 10, maxY + 10]) {
        candidates.push([
          from.point, from.stub, { x: from.stub.x, y }, { x: to.stub.x, y }, to.stub, to.point,
        ]);
      }
      for (const x of [minX - 10, maxX + 10]) {
        candidates.push([
          from.point, from.stub, { x, y: from.stub.y }, { x, y: to.stub.y }, to.stub, to.point,
        ]);
      }
    }
  }
  const nodeBlockers = nodes.filter((node) => node.id !== edge.source && node.id !== edge.target);
  return candidates.map((points) => {
    const nodeCrossings = nodeBlockers.reduce((count, node) => count + points.slice(1)
      .filter((point, index) => intersectsSegment(points[index], point, node)).length, 0);
    const labelCrossings = extraBlockers.reduce((count, obstacle) => count + points.slice(1)
      .filter((point, index) => intersectsSegment(points[index], point, obstacle)).length, 0);
    return { points, nodeCrossings, labelCrossings, length: length(points), bendPriority: Boolean(edge.overviewVisibility) };
  });
}

function routeEdge(
  edge: DiagramEdge,
  nodes: readonly PositionedNode[],
  extraBlockers: readonly RouteObstacle[] = [],
): PositionedEdge {
  return selectParallelRoutes([edge], () => routeEdgeCandidates(edge, nodes, extraBlockers))[0] ?? edge;
}

export function routeOverviewEdges(
  nodes: readonly PositionedNode[],
  edges: readonly DiagramEdge[],
  groups: readonly PositionedGroup[],
): PositionedEdge[] {
  const labelObstacles = groups.map(boundaryLabelObstacle);
  const routeObstacles: RouteObstacle[] = [
    ...nodes.map((node) => ({ id: node.id, position: node.position, width: node.width, height: node.height })),
    ...labelObstacles,
  ];
  const bottomLane = Math.max(...nodes.map((node) => node.position.y + node.height)) + 24;
  const routed = selectParallelRoutes(edges, (edge) => {
    if (['ca-ecs-api-a', 'ca-ecs-rt-a', 'ca-ecs-ai-a'].includes(edge.id)) {
      const source = nodes.find((node) => node.id === edge.source);
      const target = nodes.find((node) => node.id === edge.target);
      if (source && target) {
        const start = { x: horizontalPortBounds(source).right, y: source.position.y + source.height / 2 };
        const end = { x: horizontalPortBounds(target).right, y: target.position.y + target.height / 2 };
        const laneX = 600;
        const points = [
          start,
          { x: start.x + 10, y: start.y },
          { x: start.x + 10, y: bottomLane },
          { x: laneX, y: bottomLane },
          { x: laneX, y: end.y },
          end,
        ];
        return [{ points, nodeCrossings: 0, labelCrossings: 0, length: length(points) }];
      }
    }
    if (edge.id === 'ca-task-cw') {
      const source = nodes.find((node) => node.id === edge.source);
      const target = nodes.find((node) => node.id === edge.target);
      if (source && target) {
        const start = { x: horizontalPortBounds(source).right, y: source.position.y + source.height / 2 };
        const end = { x: horizontalPortBounds(target).left, y: target.position.y + target.height / 2 };
        const points = [
          start,
          { x: 600, y: start.y },
          { x: 600, y: bottomLane },
          { x: end.x - 10, y: bottomLane },
          { x: end.x - 10, y: end.y },
          end,
        ];
        return [{ points, nodeCrossings: 0, labelCrossings: 0, length: length(points) }];
      }
    }
    if (edge.id === 'ca-app-endpoint-b') {
      const source = nodes.find((node) => node.id === edge.source);
      const target = nodes.find((node) => node.id === edge.target);
      const dataLabel = labelObstacles.find((obstacle) => obstacle.id === 'label:data-a');
      if (source && target && dataLabel) {
        const start = { x: horizontalPortBounds(source).right, y: source.position.y + source.height / 2 };
        const end = { x: horizontalPortBounds(target).left, y: target.position.y + target.height / 2 };
        const leftLaneX = dataLabel.position.x - 14;
        const points = [
          start,
          { x: start.x + 26, y: start.y },
          { x: start.x + 26, y: bottomLane },
          { x: leftLaneX, y: bottomLane },
          { x: leftLaneX, y: end.y },
          end,
        ];
        return [{ points, nodeCrossings: 0, labelCrossings: 0, length: length(points) }];
      }
    }
    if (edge.id === 'ca-app-writer-b') {
      const source = nodes.find((node) => node.id === edge.source);
      const target = nodes.find((node) => node.id === edge.target);
      const dataLabel = labelObstacles.find((obstacle) => obstacle.id === 'label:data-a');
      if (source && target && dataLabel) {
        const start = { x: horizontalPortBounds(source).right, y: source.position.y + source.height / 2 };
        const end = { x: horizontalPortBounds(target).left, y: target.position.y + target.height / 2 };
        const leftLaneX = dataLabel.position.x - 14;
        const points = [
          start,
          { x: start.x + 26, y: start.y },
          { x: start.x + 26, y: bottomLane },
          { x: leftLaneX, y: bottomLane },
          { x: leftLaneX, y: end.y },
          end,
        ];
        return [{ points, nodeCrossings: 0, labelCrossings: 0, length: length(points) }];
      }
    }
    if (edge.id === 'ca-app-redis-b') {
      const source = nodes.find((node) => node.id === edge.source);
      const target = nodes.find((node) => node.id === edge.target);
      if (source && target) {
        const start = { x: horizontalPortBounds(source).right, y: source.position.y + source.height / 2 };
        const end = { x: horizontalPortBounds(target).right, y: target.position.y + target.height / 2 };
        const laneX = start.x + 26;
        const points = [start, { x: laneX, y: start.y }, { x: laneX, y: end.y }, end];
        return [{ points, nodeCrossings: 0, labelCrossings: 0, length: length(points) }];
      }
    }
    if (edge.id === 'ca-app-endpoint-a') {
      const source = nodes.find((node) => node.id === edge.source);
      const target = nodes.find((node) => node.id === edge.target);
      const dataLabel = labelObstacles.find((obstacle) => obstacle.id === 'label:data-a');
      if (source && target && dataLabel) {
        const start = { x: horizontalPortBounds(source).left, y: source.position.y + source.height / 2 };
        const end = { x: horizontalPortBounds(target).left, y: target.position.y + target.height / 2 };
        const laneX = dataLabel.position.x - 14;
        const points = [start, { x: laneX, y: start.y }, { x: laneX, y: end.y }, end];
        return [{ points, nodeCrossings: 0, labelCrossings: 0, length: length(points) }];
      }
    }
    if (edge.id === 'ca-nat-a-google') {
      const source = nodes.find((node) => node.id === edge.source);
      const target = nodes.find((node) => node.id === edge.target);
      if (source && target) {
        const start = { x: horizontalPortBounds(source).left, y: source.position.y + source.height / 2 };
        const end = { x: target.position.x + target.width, y: target.position.y + target.height / 2 };
        const laneX = (start.x + end.x) / 2;
        const points = [start, { x: laneX, y: start.y }, { x: laneX, y: end.y }, end];
        return [{ points, nodeCrossings: 0, labelCrossings: 0, length: length(points) }];
      }
    }
    if (edge.id === 'ca-nat-b-soniox') {
      const source = nodes.find((node) => node.id === edge.source);
      const target = nodes.find((node) => node.id === edge.target);
      if (source && target) {
        const start = { x: horizontalPortBounds(source).left, y: source.position.y + source.height / 2 };
        const end = { x: target.position.x + target.width, y: target.position.y + target.height / 2 };
        const laneY = source.position.y + source.height + 20;
        const boundaryX = 300;
        const sourceStub = { x: start.x - 10, y: start.y };
        const points = [start, sourceStub, { x: sourceStub.x, y: laneY }, { x: boundaryX, y: laneY }, { x: boundaryX, y: end.y }, end];
        return [{
          points,
          nodeCrossings: 0,
          labelCrossings: 0,
          length: length(points),
        }];
      }
    }
    return routeEdgeCandidates(edge, nodes, labelObstacles);
  }, 8, routeObstacles);
  const ca08LabelPositions = new Map<string, Point>([
    ['sa.03.e6', { x: 340, y: 327 }],
    ['ca.08.e13', { x: 900, y: 430 }],
    ['ca.08.e11', { x: 650, y: 337 }],
    ['ca.08.e18', { x: 648, y: 361 }],
    ['ca.08.e20', { x: 600, y: 714 }],
  ]);
  const nodeById = new Map(nodes.map((node) => [node.id, node]));
  const sideHints = new Map(routed.flatMap((edge) => {
    const source = nodeById.get(edge.source);
    const target = nodeById.get(edge.target);
    const start = edge.points?.[0];
    const end = edge.points?.at(-1);
    return source && target && start && end ? [[edge.id, {
      source: portSideAt(source, start), target: portSideAt(target, end),
    }] as const] : [];
  }));
  const semanticSideHints = new Map<string, { source: PortSide; target: PortSide }>([
    ['sa-api-end', { source: 'top', target: 'bottom' }],
    ['sa-end-lambda', { source: 'right', target: 'left' }],
    ['sa-analysis-ai', { source: 'bottom', target: 'top' }],
    ['ca.02.e3', { source: 'bottom', target: 'left' }],
  ]);
  semanticSideHints.forEach((hint, edgeId) => sideHints.set(edgeId, hint));
  const centerPortEdges = new Set(['aa-web-agentchat', 'aa-web-workspace', 'sa-api-grafana']);
  const fixedOffsets = new Map<string, number>([...centerPortEdges].flatMap((edgeId) => [
    [`${edgeId}:source`, 0.5] as const,
    [`${edgeId}:target`, 0.5] as const,
  ]));
  [
    ['aa-web-workspace:source', 0.4], ['aa-web-workspace:target', 0.4],
    ['sa-api-end:source', 0.2], ['sa-api-end:target', 0.7],
    ['sa-end-lambda:source', 0.4], ['sa-end-lambda:target', 0.5],
    ['sa-analysis-ai:source', 6 / 7], ['sa-analysis-ai:target', 0.5],
  ].forEach(([key, offset]) => fixedOffsets.set(key as string, offset as number));
  const directPortEdges = new Set(['sa-api-end', 'sa-end-lambda', 'sa-analysis-ai']);
  const fixedLaneY = new Map<string, number>([
    ['aa-web-workspace', 152],
    ['aa-web-agentchat', 176],
    ['sa.01.e19', 173],
  ]);
  const preserveRouteEdges = new Set<string>();
  const assignments = assignEdgePorts(nodes, edges, { sideHints, fixedOffsets });
  const attached = routed.map((edge) => ({
    ...(() => {
      const assignment = assignments.get(edge.id);
      if (!assignment || !edge.points?.length) return edge;
      const fixedLane = fixedLaneY.get(edge.id);
      if (fixedLane !== undefined) return {
        ...edge,
        points: [
          assignment.source.point,
          assignment.source.stub,
          { x: assignment.source.stub.x, y: fixedLane },
          { x: assignment.target.stub.x, y: fixedLane },
          assignment.target.stub,
          assignment.target.point,
        ],
        sourcePortAssignment: assignment.source,
        targetPortAssignment: assignment.target,
      };
      if (edge.id === 'ca.02.e3') return {
        ...edge,
        points: [
          assignment.source.point,
          { x: assignment.source.point.x, y: assignment.target.point.y },
          assignment.target.point,
        ],
        sourcePortAssignment: assignment.source,
        targetPortAssignment: assignment.target,
      };
      if (directPortEdges.has(edge.id)) return {
        ...edge,
        points: [
          assignment.source.point,
          {
            x: (assignment.source.point.x + assignment.target.point.x) / 2,
            y: (assignment.source.point.y + assignment.target.point.y) / 2,
          },
          assignment.target.point,
        ],
        sourcePortAssignment: assignment.source,
        targetPortAssignment: assignment.target,
      };
      if (centerPortEdges.has(edge.id)) return {
        ...edge,
        sourcePortAssignment: assignment.source,
        targetPortAssignment: assignment.target,
      };
      if (preserveRouteEdges.has(edge.id)) return {
        ...edge,
        sourcePortAssignment: assignment.source,
        targetPortAssignment: assignment.target,
      };
      return {
        ...edge,
        points: attachEdgePorts(edge.points, assignment),
        sourcePortAssignment: assignment.source,
        targetPortAssignment: assignment.target,
      };
    })(),
    ...(ca08LabelPositions.has(edge.id) ? { labelPosition: ca08LabelPositions.get(edge.id) } : {}),
  }));
  const separated = separateCoincidentRoutes(attached, routeObstacles);
  return separateCoincidentRoutes([...separated].reverse(), routeObstacles).reverse();
}

export function compactOverviewLayout(
  diagram: TopologyDiagram | StateDiagram,
  nodes: readonly DiagramNode[],
  edges: readonly DiagramEdge[],
): { nodes: PositionedNode[]; edges: PositionedEdge[] } | null {
  const placements = PLACEMENTS[diagram.id];
  const dimensions = DIMENSIONS[diagram.id as keyof typeof DIMENSIONS];
  if (!placements || !dimensions) return null;
  const positioned = nodes.map((node, index) => ({
    ...node,
    boundaryMount: diagram.id === 'ca.02' && (node.id === 'IGW' || node.id === 'VPE') ? 'left' as const : node.boundaryMount,
    position: placements[node.id] ?? { x: 40 + (index % 8) * 170, y: 40 + Math.floor(index / 8) * 80 },
    width: placements[node.id]?.width ?? (diagram.id === 'ca.overview' && (node.role === 'external' || node.role === 'person') ? 128 : dimensions.width),
    height: placements[node.id]?.height ?? dimensions.height,
  }));
  const routed = edges.map((edge) => routeEdge(edge, positioned));
  const byId = new Map(positioned.map((node) => [node.id, node]));
  const sideHints = new Map(routed.flatMap((edge) => {
    const source = byId.get(edge.source);
    const target = byId.get(edge.target);
    const start = edge.points?.[0];
    const end = edge.points?.at(-1);
    return source && target && start && end ? [[edge.id, {
      source: portSideAt(source, start),
      target: portSideAt(target, end),
    }] as const] : [];
  }));
  const assignments = assignEdgePorts(positioned, edges, { sideHints });
  return {
    nodes: positioned,
    edges: routed.map((edge) => {
      const assignment = assignments.get(edge.id);
      return assignment && edge.points ? {
        ...edge,
        points: attachEdgePorts(edge.points, assignment),
        sourcePortAssignment: assignment.source,
        targetPortAssignment: assignment.target,
      } : edge;
    }),
  };
}
