import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

export function rectanglesOverlap(a, b, inset = 0) {
  return a.left + inset < b.right - inset
    && a.right - inset > b.left + inset
    && a.top + inset < b.bottom - inset
    && a.bottom - inset > b.top + inset;
}

export function pathHitsRect(points, rect, inset = 0) {
  return points.some(({ x, y }) => (
    x > rect.left + inset && x < rect.right - inset
    && y > rect.top + inset && y < rect.bottom - inset
  ));
}

export function rectangleTouchesBorder(rect, boundary, band = 2) {
  const horizontalOverlap = rect.left < boundary.right && rect.right > boundary.left;
  const verticalOverlap = rect.top < boundary.bottom && rect.bottom > boundary.top;
  return (horizontalOverlap && (
    Math.abs(rect.top - boundary.top) <= band || Math.abs(rect.bottom - boundary.bottom) <= band
  )) || (verticalOverlap && (
    Math.abs(rect.left - boundary.left) <= band || Math.abs(rect.right - boundary.right) <= band
  ));
}

export function pointTouchesRectangleBorder(point, rect, band = 10) {
  const withinHorizontalSpan = point.x >= rect.left - band && point.x <= rect.right + band;
  const withinVerticalSpan = point.y >= rect.top - band && point.y <= rect.bottom + band;
  return (withinHorizontalSpan && (
    Math.abs(point.y - rect.top) <= band || Math.abs(point.y - rect.bottom) <= band
  )) || (withinVerticalSpan && (
    Math.abs(point.x - rect.left) <= band || Math.abs(point.x - rect.right) <= band
  ));
}

export const FOCUS_AUDIT_IDS = new Set(['aa.overview', 'sa.overview', 'ca.overview', 'agent.overview']);

export const AUDIT_ROUTES = {
  '/architecture/information-architecture/': ['ia.01', 'ia.02'],
  '/architecture/application-architecture/': ['aa.overview', 'aa.01', 'aa.02', 'aa.03', 'aa.04'],
  '/architecture/system-architecture/': ['sa.overview', 'sa.01', 'sa.02', 'sa.03', 'sa.04'],
  '/architecture/cloud-architecture/': ['ca.overview', 'ca.01', 'ca.02', 'ca.03', 'ca.04', 'ca.05', 'ca.06', 'ca.07', 'ca.08'],
  '/architecture/meeting-lifecycle/': ['meeting.01', 'meeting.02', 'meeting.03', 'meeting.04', 'meeting.05'],
  '/architecture/ai-agent/': ['agent.overview', 'agent.01', 'agent.02', 'agent.03', 'agent.04', 'agent.05', 'agent.06', 'agent.07'],
};

function option(name, fallback) {
  const at = process.argv.indexOf(name);
  return at >= 0 ? process.argv[at + 1] : fallback;
}

async function inspectGraph(graph) {
  return graph.evaluate((shell) => {
    const box = (element) => {
      const rect = element.getBoundingClientRect();
      return { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom };
    };
    const overlaps = (a, b, inset = 0) => a.left + inset < b.right - inset
      && a.right - inset > b.left + inset
      && a.top + inset < b.bottom - inset
      && a.bottom - inset > b.top + inset;
    const contains = (outer, inner, tolerance = 1) => outer.left <= inner.left + tolerance
      && outer.top <= inner.top + tolerance
      && outer.right >= inner.right - tolerance
      && outer.bottom >= inner.bottom - tolerance;
    const touchesBorder = (rect, boundary, band = 2) => {
      const horizontalOverlap = rect.left < boundary.right && rect.right > boundary.left;
      const verticalOverlap = rect.top < boundary.bottom && rect.bottom > boundary.top;
      return (horizontalOverlap && (
        Math.abs(rect.top - boundary.top) <= band || Math.abs(rect.bottom - boundary.bottom) <= band
      )) || (verticalOverlap && (
        Math.abs(rect.left - boundary.left) <= band || Math.abs(rect.right - boundary.right) <= band
      ));
    };
    const pointTouchesBorder = (point, rect, band = 10) => {
      const withinHorizontalSpan = point.x >= rect.left - band && point.x <= rect.right + band;
      const withinVerticalSpan = point.y >= rect.top - band && point.y <= rect.bottom + band;
      return (withinHorizontalSpan && (
        Math.abs(point.y - rect.top) <= band || Math.abs(point.y - rect.bottom) <= band
      )) || (withinVerticalSpan && (
        Math.abs(point.x - rect.left) <= band || Math.abs(point.x - rect.right) <= band
      ));
    };
    const leafElements = [...shell.querySelectorAll('.react-flow__node:not([data-id^="group:"])')]
      .filter((element) => !element.classList.contains('react-flow__node-default'))
    const leaves = leafElements.map((element) => ({ id: element.getAttribute('data-id'), rect: box(element) }));
    const boundaries = [...shell.querySelectorAll('.react-flow__node[data-id^="group:"]')]
      .map((element) => ({ id: element.getAttribute('data-id'), rect: box(element) }));
    const boundaryLabels = [...shell.querySelectorAll('.react-flow__node[data-id^="group:"] [class*="boundaryLabel"]')]
      .filter((element) => !element.parentElement?.closest('[class*="boundaryLabel"]'))
      .map((element) => ({
        id: element.closest('.react-flow__node')?.getAttribute('data-id'),
        rect: box(element),
      }));
    const labels = [...shell.querySelectorAll('.react-flow__edge-text')]
      .map((element) => {
        const edge = element.closest('.react-flow__edge');
        return {
          id: edge?.getAttribute('data-id'),
          endpoints: (edge?.getAttribute('aria-label') ?? '').match(/^(.+)에서 (.+)로$/)?.slice(1) ?? [],
          rect: box(element),
        };
      });
    const shellRect = box(shell.querySelector('.react-flow') ?? shell);
    const duplicatePortEndpoints = [];
    const handles = [...shell.querySelectorAll('.react-flow__handle')].map((element) => {
      const rect = box(element);
      return {
        node: element.closest('.react-flow__node')?.getAttribute('data-id'),
        id: element.getAttribute('data-handleid') ?? element.id,
        x: Math.round((rect.left + rect.right) * 2) / 4,
        y: Math.round((rect.top + rect.bottom) * 2) / 4,
      };
    });
    const pointTouchesHandle = (point, edgeId, endpoint, band = 5) => {
      const handle = handles.find((candidate) => candidate.id === `${edgeId}:${endpoint}`);
      return handle ? Math.abs(point.x - handle.x) <= band && Math.abs(point.y - handle.y) <= band : null;
    };
    for (let a = 0; a < handles.length; a += 1) {
      for (let b = a + 1; b < handles.length; b += 1) {
        if (handles[a].node === handles[b].node && handles[a].x === handles[b].x && handles[a].y === handles[b].y) {
          duplicatePortEndpoints.push([handles[a].node, handles[a].id, handles[b].id]);
        }
      }
    }
    const nodeOverlaps = [];
    for (let a = 0; a < leaves.length; a += 1) {
      for (let b = a + 1; b < leaves.length; b += 1) {
        if (overlaps(leaves[a].rect, leaves[b].rect, 1)) nodeOverlaps.push([leaves[a].id, leaves[b].id]);
      }
    }
    const boundaryOverlaps = [];
    for (let a = 0; a < boundaries.length; a += 1) {
      for (let b = a + 1; b < boundaries.length; b += 1) {
        if (contains(boundaries[a].rect, boundaries[b].rect) || contains(boundaries[b].rect, boundaries[a].rect)) continue;
        if (overlaps(boundaries[a].rect, boundaries[b].rect, 1)) boundaryOverlaps.push([boundaries[a].id, boundaries[b].id]);
      }
    }
    const labelNodeOverlaps = labels.flatMap((label) => leaves
      .filter((node) => !label.endpoints.includes(node.id) && overlaps(label.rect, node.rect, 1))
      .map((node) => [label.id, node.id]));
    const boundaryLabelOverlaps = [];
    for (let a = 0; a < boundaryLabels.length; a += 1) {
      for (let b = a + 1; b < boundaryLabels.length; b += 1) {
        if (overlaps(boundaryLabels[a].rect, boundaryLabels[b].rect, 1)) boundaryLabelOverlaps.push([boundaryLabels[a].id, boundaryLabels[b].id]);
      }
    }
    const boundaryLabelNodeOverlaps = boundaryLabels.flatMap((label) => leaves
      .filter((node) => overlaps(label.rect, node.rect, 1))
      .map((node) => [label.id, node.id]));
    const boundaryLabelBoundaryOverlaps = boundaryLabels.flatMap((label) => boundaries
      .filter((boundary) => boundary.id !== label.id && touchesBorder(label.rect, boundary.rect, 2))
      .map((boundary) => [label.id, boundary.id]));
    const edgeNodeCrossings = [];
    const boundaryLabelEdgeCrossings = [];
    const endpointGaps = [];
    const edgeCanvasClippings = [];
    const overBentEdges = [];
    const uTurnEdges = [];
    const diagonalEdges = [];
    const firstStubs = [];
    const routedSegments = [];
    for (const pathElement of shell.querySelectorAll('.react-flow__edge-path')) {
      const length = pathElement.getTotalLength();
      const matrix = pathElement.getScreenCTM();
      if (!matrix || !length) continue;
      const points = Array.from({ length: 41 }, (_, index) => {
        const point = pathElement.getPointAtLength(length * index / 40).matrixTransform(matrix);
        return { x: point.x, y: point.y };
      });
      const edgeElement = pathElement.closest('.react-flow__edge');
      const ariaLabel = edgeElement?.getAttribute('aria-label') ?? '';
      const endpoints = ariaLabel.match(/^(.+)에서 (.+)로$/)?.slice(1) ?? [];
      const edgeId = edgeElement?.getAttribute('data-id');
      const pathData = pathElement.getAttribute('d') ?? '';
      const commands = [...pathData.matchAll(/[ML]\s*(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g)]
        .map((match) => ({ x: Number(match[1]), y: Number(match[2]) }));
      const compact = commands.filter((point, index) => index === 0 || point.x !== commands[index - 1].x || point.y !== commands[index - 1].y)
        .filter((point, index, all) => index === 0 || index === all.length - 1 || !(
          (all[index - 1].x === point.x && point.x === all[index + 1].x)
          || (all[index - 1].y === point.y && point.y === all[index + 1].y)
        ));
      compact.slice(1).forEach((to, index) => {
        const from = compact[index];
        if (from.x !== to.x || from.y !== to.y) routedSegments.push({ edgeId, from, to });
      });
      const diagonalSegments = compact.slice(1).filter((point, index) => (
        point.x !== compact[index].x && point.y !== compact[index].y
      )).length;
      if (diagonalSegments) diagonalEdges.push([edgeId, diagonalSegments]);
      const directions = compact.slice(1).map((point, index) => ({
        axis: point.x === compact[index].x ? 'v' : 'h',
        sign: point.x === compact[index].x ? Math.sign(point.y - compact[index].y) : Math.sign(point.x - compact[index].x),
      }));
      const bends = directions.slice(1).filter((direction, index) => direction.axis !== directions[index].axis).length;
      if (bends > 3) overBentEdges.push([edgeId, bends]);
      const startPoint = compact[0];
      const endPoint = compact.at(-1);
      const unnecessaryTurn = directions.slice(2).some((direction, index) => {
        const earlier = directions[index];
        if (direction.axis !== earlier.axis || direction.sign !== -earlier.sign) return false;
        const turnPoint = compact[index + 2];
        return direction.axis === 'h'
          ? turnPoint.x < Math.min(startPoint.x, endPoint.x) - 2 || turnPoint.x > Math.max(startPoint.x, endPoint.x) + 2
          : turnPoint.y < Math.min(startPoint.y, endPoint.y) - 2 || turnPoint.y > Math.max(startPoint.y, endPoint.y) + 2;
      });
      if (unnecessaryTurn) {
        uTurnEdges.push(edgeId);
      }
      if (compact.length > 1) firstStubs.push({ edgeId, from: compact[0], to: compact[1] });
      const source = leaves.find((node) => node.id === endpoints[0]);
      const target = leaves.find((node) => node.id === endpoints[1]);
      const sourceTouchesHandle = pointTouchesHandle(points[0], edgeId, 'source');
      const targetTouchesHandle = pointTouchesHandle(points.at(-1), edgeId, 'target');
      if (source && !pointTouchesBorder(points[0], source.rect) && sourceTouchesHandle !== true) endpointGaps.push([edgeId, 'source', source.id]);
      if (target && !pointTouchesBorder(points.at(-1), target.rect) && targetTouchesHandle !== true) endpointGaps.push([edgeId, 'target', target.id]);
      if (points.some((point) => point.x < shellRect.left - 2 || point.x > shellRect.right + 2 || point.y < shellRect.top - 2 || point.y > shellRect.bottom + 2)) {
        edgeCanvasClippings.push(edgeId);
      }
      for (const node of leaves) {
        if (endpoints.includes(node.id)) continue;
        if (points.some(({ x, y }) => x > node.rect.left + 3 && x < node.rect.right - 3 && y > node.rect.top + 3 && y < node.rect.bottom - 3)) {
          edgeNodeCrossings.push([edgeElement?.getAttribute('data-id'), node.id]);
        }
      }
      for (const label of boundaryLabels) {
        if (points.some(({ x, y }) => x > label.rect.left + 2 && x < label.rect.right - 2 && y > label.rect.top + 2 && y < label.rect.bottom - 2)) {
          boundaryLabelEdgeCrossings.push([edgeElement?.getAttribute('data-id'), label.id]);
        }
      }
    }
    const firstStubOverlaps = [];
    for (let a = 0; a < firstStubs.length; a += 1) {
      for (let b = a + 1; b < firstStubs.length; b += 1) {
        const left = firstStubs[a];
        const right = firstStubs[b];
        const same = left.from.x === right.from.x && left.from.y === right.from.y
          && left.to.x === right.to.x && left.to.y === right.to.y;
        if (same) firstStubOverlaps.push([left.edgeId, right.edgeId]);
      }
    }
    const coincidentEdgeSegments = [];
    for (let a = 0; a < routedSegments.length; a += 1) {
      for (let b = a + 1; b < routedSegments.length; b += 1) {
        const left = routedSegments[a];
        const right = routedSegments[b];
        if (left.edgeId === right.edgeId) continue;
        const leftHorizontal = left.from.y === left.to.y;
        const rightHorizontal = right.from.y === right.to.y;
        if (leftHorizontal !== rightHorizontal) continue;
        const leftTrack = leftHorizontal ? left.from.y : left.from.x;
        const rightTrack = rightHorizontal ? right.from.y : right.from.x;
        if (leftTrack !== rightTrack) continue;
        const leftSpan = leftHorizontal ? [left.from.x, left.to.x] : [left.from.y, left.to.y];
        const rightSpan = rightHorizontal ? [right.from.x, right.to.x] : [right.from.y, right.to.y];
        const overlap = Math.max(0, Math.min(Math.max(...leftSpan), Math.max(...rightSpan))
          - Math.max(Math.min(...leftSpan), Math.min(...rightSpan)));
        if (overlap >= 20) coincidentEdgeSegments.push([left.edgeId, right.edgeId, overlap]);
      }
    }
    const sequenceEndpointErrors = [...shell.querySelectorAll('[data-sequence-message]')].flatMap((message) => {
      const source = shell.querySelector(`[data-sequence-actor="${message.getAttribute('data-source')}"]`);
      const target = shell.querySelector(`[data-sequence-actor="${message.getAttribute('data-target')}"]`);
      const track = message.querySelector('[class*="messageTrack"]');
      if (!source || !target || !track) return [];
      const sourceRect = box(source);
      const targetRect = box(target);
      const trackRect = box(track);
      const sourceX = (sourceRect.left + sourceRect.right) / 2;
      const targetX = (targetRect.left + targetRect.right) / 2;
      const reverse = targetX < sourceX;
      const self = message.getAttribute('data-source') === message.getAttribute('data-target');
      const actualSource = reverse ? trackRect.right : trackRect.left;
      const actualTarget = self ? trackRect.left : reverse ? trackRect.left : trackRect.right;
      const sourceError = Math.abs(actualSource - sourceX);
      const targetError = Math.abs(actualTarget - targetX);
      return sourceError > 2 || targetError > 2
        ? [[message.getAttribute('data-sequence-message'), sourceError, targetError]] : [];
    });
    const outside = [...leaves, ...boundaries]
      .filter(({ rect }) => rect.left < shellRect.left - 1 || rect.top < shellRect.top - 1 || rect.right > shellRect.right + 1 || rect.bottom > shellRect.bottom + 1)
      .map(({ id }) => id);
    const labelCanvasClippings = [...labels, ...boundaryLabels]
      .filter(({ rect }) => !contains(shellRect, rect, 1))
      .map(({ id }) => id);
    const nodeContentOverflows = leafElements
      .filter((element) => [...element.querySelectorAll('*')].some((child) => (
        ['auto', 'clip', 'hidden', 'scroll'].includes(getComputedStyle(child).overflow)
        && (child.scrollWidth > child.clientWidth + 1 || child.scrollHeight > child.clientHeight + 1)
      )))
      .map((element) => element.getAttribute('data-id'));
    const viewport = shell.querySelector('.react-flow__viewport');
    const transform = viewport ? getComputedStyle(viewport).transform : 'none';
    const scale = transform === 'none' ? 1 : new DOMMatrixReadOnly(transform).a;
    return {
      nodeOverlaps, boundaryOverlaps, labelNodeOverlaps, edgeNodeCrossings, outside,
      boundaryLabelOverlaps, boundaryLabelNodeOverlaps, boundaryLabelBoundaryOverlaps, boundaryLabelEdgeCrossings,
      endpointGaps, edgeCanvasClippings, labelCanvasClippings, nodeContentOverflows,
      duplicatePortEndpoints, firstStubOverlaps, coincidentEdgeSegments, overBentEdges, uTurnEdges, diagonalEdges, sequenceEndpointErrors,
      visibleEdgeIds: [...shell.querySelectorAll('.react-flow__edge')].map((edge) => edge.getAttribute('data-id')),
      leafIds: leaves.map(({ id }) => id), scale, nodeCount: leaves.length,
    };
  });
}

function uniqueFindings(findings) {
  return [...new Map(findings.map((finding) => [JSON.stringify(finding), finding])).values()];
}

async function inspectEveryFocus(graph, leafIds) {
  const findings = { edgeNodeCrossings: [], boundaryLabelEdgeCrossings: [], endpointGaps: [], visibleEdgeIds: [] };
  for (const selectedNodeId of leafIds) {
    await graph.locator(`.react-flow__node[data-id="${selectedNodeId}"]`).evaluate((element) => {
      element.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    await graph.page().waitForTimeout(180);
    const geometry = await inspectGraph(graph);
    for (const key of ['edgeNodeCrossings', 'boundaryLabelEdgeCrossings', 'endpointGaps', 'visibleEdgeIds']) {
      findings[key].push(...geometry[key].map((finding) => [selectedNodeId, ...(Array.isArray(finding) ? finding : [finding])]));
    }
  }
  return Object.fromEntries(Object.entries(findings).map(([key, values]) => [key, uniqueFindings(values)]));
}

async function main() {
  const baseUrl = option('--base-url', 'http://192.168.1.7:4173');
  const outputDir = path.resolve(option('--output-dir', '/tmp/heymoa-architecture-audit'));
  await mkdir(outputDir, { recursive: true });
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
    ?? (existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined);
  const browser = await chromium.launch({ headless: true, executablePath });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const results = [];
  try {
    for (const [route, ids] of Object.entries(AUDIT_ROUTES)) {
      await page.goto(new URL(route, baseUrl).href, { waitUntil: 'networkidle' });
      for (const id of ids) {
        const graph = page.locator(`[data-graph-id="${id}"]`);
        await graph.scrollIntoViewIfNeeded();
        await page.waitForTimeout(450);
        const geometry = await inspectGraph(graph);
        await graph.screenshot({ path: path.join(outputDir, `${id}.png`) });
        const focus = FOCUS_AUDIT_IDS.has(id) ? await inspectEveryFocus(graph, geometry.leafIds) : null;
        results.push({ id, route, ...geometry, focus });
      }
    }
  } finally {
    await browser.close();
  }
  const totals = results.reduce((sum, result) => ({
    nodeOverlaps: sum.nodeOverlaps + result.nodeOverlaps.length,
    boundaryOverlaps: sum.boundaryOverlaps + result.boundaryOverlaps.length,
    labelNodeOverlaps: sum.labelNodeOverlaps + result.labelNodeOverlaps.length,
    edgeNodeCrossings: sum.edgeNodeCrossings + result.edgeNodeCrossings.length,
    boundaryLabelOverlaps: sum.boundaryLabelOverlaps + result.boundaryLabelOverlaps.length,
    boundaryLabelNodeOverlaps: sum.boundaryLabelNodeOverlaps + result.boundaryLabelNodeOverlaps.length,
    boundaryLabelBoundaryOverlaps: sum.boundaryLabelBoundaryOverlaps + result.boundaryLabelBoundaryOverlaps.length,
    boundaryLabelEdgeCrossings: sum.boundaryLabelEdgeCrossings + result.boundaryLabelEdgeCrossings.length,
    endpointGaps: sum.endpointGaps + result.endpointGaps.length,
    edgeCanvasClippings: sum.edgeCanvasClippings + result.edgeCanvasClippings.length,
    labelCanvasClippings: sum.labelCanvasClippings + result.labelCanvasClippings.length,
    nodeContentOverflows: sum.nodeContentOverflows + result.nodeContentOverflows.length,
    duplicatePortEndpoints: sum.duplicatePortEndpoints + result.duplicatePortEndpoints.length,
    firstStubOverlaps: sum.firstStubOverlaps + result.firstStubOverlaps.length,
    coincidentEdgeSegments: sum.coincidentEdgeSegments + result.coincidentEdgeSegments.length,
    overBentEdges: sum.overBentEdges + result.overBentEdges.length,
    uTurnEdges: sum.uTurnEdges + result.uTurnEdges.length,
    diagonalEdges: sum.diagonalEdges + result.diagonalEdges.length,
    sequenceEndpointErrors: sum.sequenceEndpointErrors + result.sequenceEndpointErrors.length,
    focusEdgeNodeCrossings: sum.focusEdgeNodeCrossings + (result.focus?.edgeNodeCrossings.length ?? 0),
    focusBoundaryLabelEdgeCrossings: sum.focusBoundaryLabelEdgeCrossings + (result.focus?.boundaryLabelEdgeCrossings.length ?? 0),
    focusEndpointGaps: sum.focusEndpointGaps + (result.focus?.endpointGaps.length ?? 0),
    outside: sum.outside + result.outside.length,
  }), {
    nodeOverlaps: 0, boundaryOverlaps: 0, labelNodeOverlaps: 0, edgeNodeCrossings: 0, outside: 0,
    boundaryLabelOverlaps: 0, boundaryLabelNodeOverlaps: 0, boundaryLabelBoundaryOverlaps: 0, boundaryLabelEdgeCrossings: 0,
    endpointGaps: 0, edgeCanvasClippings: 0, labelCanvasClippings: 0, nodeContentOverflows: 0,
    duplicatePortEndpoints: 0, firstStubOverlaps: 0, coincidentEdgeSegments: 0, overBentEdges: 0, uTurnEdges: 0, diagonalEdges: 0, sequenceEndpointErrors: 0,
    focusEdgeNodeCrossings: 0, focusBoundaryLabelEdgeCrossings: 0, focusEndpointGaps: 0,
  });
  await writeFile(path.join(outputDir, 'audit.json'), `${JSON.stringify({ viewport: '1920x1080', totals, results }, null, 2)}\n`);
  console.log(`아키텍처 기하 검사 — ${results.length}개 · ${JSON.stringify(totals)} · ${outputDir}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
