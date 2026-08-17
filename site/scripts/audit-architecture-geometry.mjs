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
    const leaves = [...shell.querySelectorAll('.react-flow__node:not([data-id^="group:"])')]
      .filter((element) => !element.classList.contains('react-flow__node-default'))
      .map((element) => ({ id: element.getAttribute('data-id'), rect: box(element) }));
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
    const outside = [...leaves, ...boundaries]
      .filter(({ rect }) => rect.left < shellRect.left - 1 || rect.top < shellRect.top - 1 || rect.right > shellRect.right + 1 || rect.bottom > shellRect.bottom + 1)
      .map(({ id }) => id);
    const viewport = shell.querySelector('.react-flow__viewport');
    const transform = viewport ? getComputedStyle(viewport).transform : 'none';
    const scale = transform === 'none' ? 1 : new DOMMatrixReadOnly(transform).a;
    return {
      nodeOverlaps, boundaryOverlaps, labelNodeOverlaps, edgeNodeCrossings, outside,
      boundaryLabelOverlaps, boundaryLabelNodeOverlaps, boundaryLabelBoundaryOverlaps, boundaryLabelEdgeCrossings,
      scale, nodeCount: leaves.length,
    };
  });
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
        results.push({ id, route, ...geometry });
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
    outside: sum.outside + result.outside.length,
  }), {
    nodeOverlaps: 0, boundaryOverlaps: 0, labelNodeOverlaps: 0, edgeNodeCrossings: 0, outside: 0,
    boundaryLabelOverlaps: 0, boundaryLabelNodeOverlaps: 0, boundaryLabelBoundaryOverlaps: 0, boundaryLabelEdgeCrossings: 0,
  });
  await writeFile(path.join(outputDir, 'audit.json'), `${JSON.stringify({ viewport: '1920x1080', totals, results }, null, 2)}\n`);
  console.log(`아키텍처 기하 검사 — ${results.length}개 · ${JSON.stringify(totals)} · ${outputDir}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
