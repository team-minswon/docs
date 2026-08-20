/**
 * 다이어그램 명세 → draw.io(mxGraphModel) XML.
 *
 * 좌표는 **명세에 적힌 픽셀 그대로** 쓴다. 자동 배치를 쓰지 않는 이유는 하나다 —
 * 선이 꼬이지 않게 놓는 일은 사람이 판단해야 하고, 자동 배치는 매번 다른 답을 낸다.
 * 대신 손으로 하면 반드시 틀리는 것 둘만 자동으로 한다:
 * 그룹 상자 크기(자식 bbox + 여백)와 간선 붙는 면(두 노드의 상대 위치).
 */

/** AWS 아이콘 노드의 표준 크기. 라벨은 아이콘 아래에 붙는다. */
export const ICON = 60;

const FONT = "Helvetica";

/** AWS 그룹(컨테이너) 종류별 테두리 색과 아이콘. draw.io AWS17+ 팔레트 값이다. */
const GROUP_KIND = {
  cloud: { icon: "group_aws_cloud_alt", stroke: "#232F3E", dashed: 0 },
  region: { icon: "group_region", stroke: "#00A4A6", dashed: 1 },
  vpc: { icon: "group_vpc2", stroke: "#8C4FFF", dashed: 0 },
  az: { icon: "group_availability_zone", stroke: "#00A4A6", dashed: 1 },
  /** subnet 아이콘은 하나뿐이다. public 과 private 은 AWS 규약대로 색으로만 가른다. */
  public: { icon: "group_subnet", stroke: "#7AA116", dashed: 0 },
  private: { icon: "group_subnet", stroke: "#00A4A6", dashed: 0 },
  security: { icon: "group_security_group", stroke: "#DD3522", dashed: 1 },
  account: { icon: "group_account", stroke: "#E7157B", dashed: 0 },
  /** AWS 밖의 묶음. AWS 팔레트를 쓰지 않고 중립 회색 상자로 둔다. */
  plain: null,
  app: null,
  lane: null,
};

/** 중립 상자(AWS 밖)의 종류별 색. 배경은 아주 옅게 깔아 층을 구분한다. */
const PLAIN_GROUP = {
  plain: { stroke: "#a8a29e", fill: "none", font: "#57534e", dashed: 1 },
  /** 시퀀스의 loop·alt 묶음. 배경 없이 테두리만 둘러 메시지를 가리지 않는다. */
  frame: { stroke: "#9aa1ab", fill: "none", font: "#5b6472", dashed: 0 },
  app: { stroke: "#7c7f93", fill: "#f7f7fb", font: "#4c4f69", dashed: 0 },
  lane: { stroke: "#c9c6c1", fill: "#faf9f7", font: "#77716a", dashed: 0 },
};

/** 노드 종류별 상자 색. AWS 아이콘을 쓰지 않는 노드에만 적용된다. */
export const BOX = {
  external: { fill: "#f0efed", stroke: "#777169", font: "#1c1917" },
  vendor: { fill: "#fbeef1", stroke: "#b06a7e", font: "#1c1917" },
  app: { fill: "#e8eefc", stroke: "#4c6fbf", font: "#152449" },
  ai: { fill: "#efe8fb", stroke: "#7c5cc4", font: "#251646" },
  data: { fill: "#e6f2ec", stroke: "#3f8f6d", font: "#10281e" },
  queue: { fill: "#fdf1e0", stroke: "#c07d20", font: "#2b1c05" },
  /**
   * 화면 구조(IA)의 세 층. 층이 내려갈수록 색이 빠진다 —
   * 페이지는 채워진 보라, 컴포넌트는 청록, 기능은 흰 상자다.
   * 색상이 아니라 **명도**로도 갈리므로 흑백으로 뽑아도 층이 보인다.
   */
  page: { fill: "#e6def9", stroke: "#6b46d6", font: "#241063" },
  component: { fill: "#d6efec", stroke: "#0f8a7e", font: "#06342f" },
  feature: { fill: "#ffffff", stroke: "#bcc0c7", font: "#1c1917" },
  /** 아직 정하지 않은 칸. 색을 더 쓰지 않고 점선으로만 구분한다. */
  undecided: { fill: "#ffffff", stroke: "#a8a29e", font: "#57534e", dashed: true },
  ui: { fill: "#ffffff", stroke: "#b8bcc4", font: "#1c1917" },
  state: { fill: "#f3f4f6", stroke: "#6b7280", font: "#111827" },
  accent: { fill: "#fff7d6", stroke: "#b8912f", font: "#3b2c05" },
  note: { fill: "none", stroke: "none", font: "#57534e" },
};

/** 간선 종류별 선 모양. 실선은 동기 호출, 점선은 비동기·의존이다. */
export const EDGE = {
  request: { stroke: "#3f4a5a", dashed: 0, width: 1.4 },
  stream: { stroke: "#1f7a8c", dashed: 0, width: 2 },
  data: { stroke: "#3f8f6d", dashed: 0, width: 1.4 },
  event: { stroke: "#b26a00", dashed: 1, width: 1.4 },
  dependency: { stroke: "#8a8f98", dashed: 1, width: 1.2 },
  transition: { stroke: "#3f4a5a", dashed: 0, width: 1.4 },
};

const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/** 아이콘 라벨은 아래에 붙으므로 노드 높이에 글자 자리를 더해 bbox 를 잡는다. */
const LABEL_ROOM = 46;

/**
 * 이름과 부제를 한 라벨로 합친다. 부제는 한 단계 작고 흐리게 —
 * 같은 크기로 두면 어느 쪽이 이름인지 한눈에 안 들어온다.
 *
 * draw.io 는 라벨 HTML 을 속성 안에 이스케이프해 넣는다. 그래서 글자는 `esc` 로,
 * 태그는 이미 이스케이프된 형태로 직접 쓴다.
 */
function labelHtml(label, sub) {
  if (!sub) return esc(label);
  return (
    esc(label) +
    "&lt;br&gt;&lt;span style=&quot;font-size:9px;opacity:0.72&quot;&gt;" +
    esc(sub) +
    "&lt;/span&gt;"
  );
}

function iconStyle(resIcon, tone) {
  const t = tone ?? "#4D72F3|#3334B9";
  const [grad, fill] = t.split("|");
  return (
    // 아이콘은 60px 인데 라벨은 훨씬 길다. labelWidth 로 감싸지 않으면
    // 옆 아이콘의 라벨과 글자가 겹쳐 읽을 수 없게 된다.
    "sketch=0;outlineConnect=0;dashed=0;verticalLabelPosition=bottom;verticalAlign=top;align=center;html=1;" +
    "whiteSpace=wrap;labelWidth=140;spacingTop=2;" +
    `fontFamily=${FONT};fontSize=11;fontColor=#232F3E;strokeColor=#ffffff;` +
    `gradientDirection=north;gradientColor=${grad};fillColor=${fill};` +
    "aspect=fixed;shape=mxgraph.aws4.resourceIcon;resIcon=mxgraph.aws4." +
    resIcon +
    ";"
  );
}

/** 서비스 계열별 AWS 브랜드 색(그라디언트|본색). draw.io 팔레트와 같은 값이다. */
export const TONE = {
  compute: "#F78E04|#D05C17",
  network: "#F78E04|#8C4FFF",
  storage: "#60A337|#277116",
  database: "#4D72F3|#3334B9",
  integration: "#FF48A0|#E7157B",
  management: "#E7157B|#B0084D",
  security: "#F54749|#C7131F",
  analytics: "#945DF2|#5A30B5",
  ai: "#00A4A6|#116C6E",
  general: "#7D8998|#5A6B86",
};

function groupStyle(kind, label) {
  const plain = PLAIN_GROUP[kind];
  if (plain) {
    return (
      "rounded=0;whiteSpace=wrap;html=1;verticalAlign=top;align=left;spacingLeft=12;spacingTop=2;" +
      `fontFamily=${FONT};fontSize=12;fontStyle=1;container=1;collapsible=0;pointerEvents=0;` +
      `fillColor=${plain.fill};strokeColor=${plain.stroke};fontColor=${plain.font};dashed=${plain.dashed};`
    );
  }
  const g = GROUP_KIND[kind] ?? GROUP_KIND.region;
  if (!g.icon) {
    return (
      "rounded=0;whiteSpace=wrap;html=1;verticalAlign=top;align=left;spacingLeft=12;spacingTop=2;" +
      `fontFamily=${FONT};fontSize=12;fontStyle=1;container=1;collapsible=0;pointerEvents=0;` +
      `fillColor=none;strokeColor=${g.stroke};fontColor=${g.stroke};dashed=${g.dashed};`
    );
  }
  return (
    "sketch=0;outlineConnect=0;gradientColor=none;html=1;whiteSpace=wrap;" +
    `fontFamily=${FONT};fontSize=12;fontStyle=1;container=1;pointerEvents=0;collapsible=0;recursiveResize=0;` +
    `shape=mxgraph.aws4.group;grIcon=mxgraph.aws4.${g.icon};` +
    `strokeColor=${g.stroke};fillColor=none;verticalAlign=top;align=left;spacingLeft=32;fontColor=${g.stroke};dashed=${g.dashed};` +
    (label ? "" : "")
  );
}

/** 참여자 한 명. 머리 상자와 아래로 내려가는 생명선이 셀 하나다. */
function lifelineStyle(head) {
  return (
    "shape=umlLifeline;perimeter=lifelinePerimeter;whiteSpace=wrap;html=1;container=1;" +
    "collapsible=0;recursiveResize=0;outlineConnect=0;dropTarget=0;portConstraint=eastwest;" +
    `fontFamily=${FONT};fontSize=11;fontStyle=1;verticalAlign=top;spacingTop=6;` +
    `size=${head};rounded=1;arcSize=8;strokeWidth=1;` +
    "fillColor=#eef2f6;strokeColor=#6b7d8f;fontColor=#12202b;lifelineColor=#9aa1ab;"
  );
}

function boxStyle(kind, opts = {}) {
  const c = BOX[kind] ?? BOX.ui;
  const strokeDecl = c.stroke === "none" ? "strokeColor=none;" : `strokeColor=${c.stroke};`;
  return (
    `rounded=1;arcSize=8;whiteSpace=wrap;html=1;verticalAlign=middle;align=center;fontFamily=${FONT};` +
    `fontSize=${opts.fontSize ?? 11};fillColor=${c.fill};${strokeDecl}fontColor=${c.font};` +
    (opts.dashed ?? c.dashed ? "dashed=1;dashPattern=4 3;" : "") +
    (opts.bold ? "fontStyle=1;" : "")
  );
}

/**
 * 두 노드의 상대 위치로 간선이 붙는 면을 고른다.
 * 가로 거리가 세로 거리보다 크면 좌우로, 아니면 위아래로 붙인다 —
 * 이것만으로 "상자를 관통하는 선"의 대부분이 사라진다.
 */
function sides(a, b) {
  const ac = { x: a.x + a.w / 2, y: a.y + a.h / 2 };
  const bc = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
  const dx = bc.x - ac.x;
  const dy = bc.y - ac.y;
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx >= 0
      ? { exit: [1, 0.5], entry: [0, 0.5] }
      : { exit: [0, 0.5], entry: [1, 0.5] };
  }
  return dy >= 0
    ? { exit: [0.5, 1], entry: [0.5, 0] }
    : { exit: [0.5, 0], entry: [0.5, 1] };
}

const SIDE_POINT = {
  l: [0, 0.5],
  r: [1, 0.5],
  t: [0.5, 0],
  b: [0.5, 1],
  tl: [0.25, 0],
  tr: [0.75, 0],
  bl: [0.25, 1],
  br: [0.75, 1],
  lt: [0, 0.25],
  lb: [0, 0.75],
  rt: [1, 0.25],
  rb: [1, 0.75],
};

/**
 * 명세 하나를 draw.io XML 로 만든다.
 *
 * spec.groups / spec.nodes 는 **절대 좌표**(픽셀)로 적는다. 그룹은 x/y/w/h 를
 * 적지 않으면 자식 bbox 에서 자동으로 잡는다. 자식이 부모 그룹 안에 들어가도
 * 좌표는 항상 캔버스 기준으로 쓰고, 여기서 부모 기준으로 바꾼다.
 */
export function toDrawio(spec) {
  const groups = new Map(spec.groups?.map((g) => [g.id, { ...g }]) ?? []);
  const nodes = new Map(spec.nodes.map((n) => [n.id, { ...n }]));

  for (const n of nodes.values()) {
    n.w ??= n.icon ? ICON : 160;
    n.h ??= n.icon ? ICON : 44;
    n.bboxH = n.icon ? n.h + LABEL_ROOM : n.h;
  }

  // 그룹 크기: 자식(노드 + 하위 그룹) bbox + 여백. 깊은 그룹부터 채운다.
  const depth = (g) => (g.parent ? depth(groups.get(g.parent)) + 1 : 0);
  const byDepth = [...groups.values()].sort((a, b) => depth(b) - depth(a));
  for (const g of byDepth) {
    if (g.w != null && g.h != null && g.x != null && g.y != null) continue;
    const kids = [
      ...[...nodes.values()].filter((n) => n.parent === g.id),
      ...[...groups.values()].filter((c) => c.parent === g.id),
    ];
    if (!kids.length) throw new Error(`빈 그룹: ${g.id}`);
    const pad = g.pad ?? { t: 34, r: 18, b: 18, l: 18 };
    const x0 = Math.min(...kids.map((k) => k.x));
    const y0 = Math.min(...kids.map((k) => k.y));
    const x1 = Math.max(...kids.map((k) => k.x + k.w));
    const y1 = Math.max(...kids.map((k) => k.y + (k.bboxH ?? k.h)));
    g.x ??= x0 - pad.l;
    g.y ??= y0 - pad.t;
    g.w ??= x1 - x0 + pad.l + pad.r;
    g.h ??= y1 - y0 + pad.t + pad.b;
  }

  const cells = [];
  const abs = (id) => groups.get(id) ?? nodes.get(id);
  /**
   * 부모 기준 상대 좌표. draw.io 는 컨테이너 자식을 **바로 위 부모** 기준으로 읽는다.
   * 명세의 좌표는 전부 캔버스 절대값이므로 부모 좌표 한 번만 빼면 된다 —
   * 조상 전체를 빼면 중첩이 깊을수록 어긋난다.
   */
  const rel = (item) => {
    const p = item.parent ? groups.get(item.parent) : null;
    return p ? { x: item.x - p.x, y: item.y - p.y } : { x: item.x, y: item.y };
  };

  for (const g of [...groups.values()].sort((a, b) => depth(a) - depth(b))) {
    const { x, y } = rel(g);
    cells.push(
      `<mxCell id="${esc(g.id)}" value="${esc(g.label)}" style="${groupStyle(g.kind, g.label)}" vertex="1" parent="${esc(g.parent ?? "1")}">` +
        `<mxGeometry x="${x}" y="${y}" width="${g.w}" height="${g.h}" as="geometry"/></mxCell>`,
    );
  }

  for (const n of spec.nodes) {
    const node = nodes.get(n.id);
    const { x, y } = rel(node);
    const style = n.icon
      ? iconStyle(n.icon, TONE[n.tone ?? "general"])
      : n.kind === "lifeline"
        ? lifelineStyle(n.lifelineHead ?? 96)
        : boxStyle(n.kind ?? "ui", n);
    cells.push(
      `<mxCell id="${esc(n.id)}" value="${labelHtml(n.label, n.sub)}" style="${style}" vertex="1" parent="${esc(n.parent ?? "1")}">` +
        `<mxGeometry x="${x}" y="${y}" width="${node.w}" height="${node.h}" as="geometry"/></mxCell>`,
    );
  }

  const seen = new Set();
  for (const e of spec.edges ?? []) {
    const a = abs(e.from);
    const b = abs(e.to);
    if (!a) throw new Error(`간선 출발 노드 없음: ${e.from}`);
    if (!b) throw new Error(`간선 도착 노드 없음: ${e.to}`);
    const id = e.id ?? `${e.from}__${e.to}`;
    if (seen.has(id)) throw new Error(`간선 id 중복: ${id}`);
    seen.add(id);

    const auto = sides(
      { ...a, h: a.bboxH ?? a.h },
      { ...b, h: b.bboxH ?? b.h },
    );
    const [ex, ey] = e.exitPoint ?? (e.exit ? SIDE_POINT[e.exit] : auto.exit);
    const [nx, ny] = e.entryPoint ?? (e.entry ? SIDE_POINT[e.entry] : auto.entry);
    const k = EDGE[e.kind ?? "request"];
    const style =
      // 선이 겹치는 자리는 한쪽이 넘어가게 둔다 — 어느 선이 어디로 가는지
      // 눈으로 따라갈 수 있는 유일한 방법이다.
      `edgeStyle=orthogonalEdgeStyle;rounded=1;arcSize=6;html=1;jettySize=14;` +
      `jumpStyle=arc;jumpSize=8;` +
      `fontFamily=${FONT};fontSize=10;fontColor=#4b5563;labelBackgroundColor=#ffffff;` +
      `strokeColor=${k.stroke};strokeWidth=${k.width};dashed=${e.dashed ?? k.dashed};` +
      (e.dashed ?? k.dashed ? "dashPattern=6 4;" : "") +
      `exitX=${ex};exitY=${ey};exitDx=0;exitDy=0;entryX=${nx};entryY=${ny};entryDx=0;entryDy=0;` +
      (e.bidirectional ? "startArrow=classic;startFill=1;" : "") +
      "endArrow=classic;endFill=1;";
    const points = e.via?.length
      ? `<Array as="points">${e.via.map(([px, py]) => `<mxPoint x="${px}" y="${py}"/>`).join("")}</Array>`
      : "";
    // 라벨은 기본이 선의 한가운데다. 짧은 선이 모이면 글자끼리 겹치므로
    // `at`(-1 출발쪽 ~ 1 도착쪽) 과 `nudge`([dx,dy]) 로 비켜 놓는다.
    const at = e.at != null ? ` x="${e.at}"` : "";
    const nudge = e.nudge
      ? `<mxPoint as="offset" x="${e.nudge[0]}" y="${e.nudge[1]}"/>`
      : "";
    cells.push(
      `<mxCell id="${esc(id)}" value="${esc(e.label ?? "")}" style="${style}" edge="1" parent="1" source="${esc(e.from)}" target="${esc(e.to)}">` +
        `<mxGeometry relative="1"${at} as="geometry">${points}${nudge}</mxGeometry></mxCell>`,
    );
  }

  for (const t of spec.notes ?? []) {
    cells.push(
      `<mxCell id="${esc(t.id)}" value="${esc(t.label)}" style="text;html=1;align=${t.align ?? "left"};verticalAlign=middle;whiteSpace=wrap;fillColor=none;strokeColor=none;fontFamily=${FONT};fontSize=${t.fontSize ?? 11};fontColor=#57534e;pointerEvents=0;" vertex="1" parent="${esc(t.parent ?? "1")}">` +
        `<mxGeometry x="${t.x}" y="${t.y}" width="${t.w ?? 220}" height="${t.h ?? 24}" as="geometry"/></mxCell>`,
    );
  }

  return (
    `<mxfile host="heymoa-docs" type="device">\n` +
    `  <diagram name="${esc(spec.title)}" id="${esc(spec.id)}">\n` +
    `    <mxGraphModel dx="1400" dy="900" grid="0" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="${spec.page?.w ?? 1600}" pageHeight="${spec.page?.h ?? 1100}" math="0" shadow="0">\n` +
    `      <root>\n        <mxCell id="0"/>\n        <mxCell id="1" parent="0"/>\n        ` +
    cells.join("\n        ") +
    `\n      </root>\n    </mxGraphModel>\n  </diagram>\n</mxfile>\n`
  );
}

/* ────────────────────────────────────────────────────────────────────────────
 * 시퀀스 다이어그램
 *
 * 호출 순서는 위에서 아래로 읽는 그림이라 배치를 손으로 잡을 이유가 없다.
 * 참여자 칸 너비와 줄 간격만 정하면 나머지는 계산이다.
 * 참여자 하나가 셀 하나이므로 뷰어에서 참여자를 눌러 그 참여자의 메시지만 볼 수 있다.
 * ──────────────────────────────────────────────────────────────────────────── */

const SEQ = { col: 200, head: 96, row: 46, noteRow: 42, top: 60, pad: 26 };

/**
 * @param spec.actors 참여자 목록. 화면 왼쪽부터 이 순서대로 선다.
 * @param spec.steps  `{ msg: [from, to], label, dashed }` 메시지,
 *                    `{ note }` 가로로 걸치는 설명,
 *                    `{ frame, label }` … `{ end: true }` 반복·분기 묶음.
 */
export function sequence(spec) {
  const nodes = [];
  const edges = [];
  const groups = [];
  const notes = [];
  const x = (i) => 60 + i * SEQ.col;
  const index = new Map(spec.actors.map((a, i) => [a.id, i]));

  let y = SEQ.top + SEQ.head + SEQ.pad;
  const open = [];
  const frames = [];

  for (const [n, step] of (spec.steps ?? []).entries()) {
    if (step.end) {
      const f = open.pop();
      if (f) frames.push({ ...f, y1: y + 6 });
      y += 14;
      continue;
    }
    if (step.frame) {
      open.push({ kind: step.frame, label: step.label, y0: y - 8, id: `frame-${n}` });
      y += 30;
      continue;
    }
    if (step.note) {
      notes.push({
        id: `note-${n}`,
        label: step.note,
        x: 60,
        y,
        w: spec.actors.length * SEQ.col - 40,
        h: 24,
        align: "center",
      });
      y += SEQ.noteRow;
      continue;
    }
    const [from, to] = step.msg;
    const a = index.get(from);
    const b = index.get(to);
    if (a == null || b == null) throw new Error(`참여자 없음: ${from} → ${to}`);
    edges.push({
      id: `m${n}`,
      from,
      to,
      label: step.label,
      kind: step.dashed ? "event" : "request",
      // 라이프라인은 세로로 길다. 몇 번째 줄인지는 y 비율로 정한다.
      exit: null,
      entry: null,
      seqY: y,
      self: a === b,
    });
    y += SEQ.row;
  }

  const height = y + SEQ.pad;
  for (const [i, actor] of spec.actors.entries()) {
    nodes.push({
      id: actor.id,
      label: actor.label,
      sub: actor.sub,
      kind: "lifeline",
      x: x(i),
      y: SEQ.top,
      w: 160,
      h: height - SEQ.top,
      lifelineHead: SEQ.head,
    });
  }
  for (const f of frames) {
    groups.push({
      id: f.id,
      label: `${f.kind} · ${f.label}`,
      kind: "frame",
      x: 40,
      y: f.y0,
      w: spec.actors.length * SEQ.col - 10,
      h: f.y1 - f.y0,
    });
  }

  // 메시지 y 를 라이프라인 높이에 대한 비율로 바꾼다.
  const span = height - SEQ.top;
  for (const e of edges) {
    const t = (e.seqY - SEQ.top) / span;
    e.exitPoint = [e.self ? 1 : (index.get(e.from) < index.get(e.to) ? 1 : 0), t];
    e.entryPoint = [e.self ? 1 : (index.get(e.from) < index.get(e.to) ? 0 : 1), t + (e.self ? 0.012 : 0)];
    if (e.self) e.via = [[x(index.get(e.from)) + 210, e.seqY], [x(index.get(e.from)) + 210, e.seqY + 24]];
  }

  return {
    id: spec.id,
    title: spec.title,
    page: { w: spec.actors.length * SEQ.col + 80, h: height + 40 },
    groups,
    nodes,
    edges,
    notes,
  };
}

/* ────────────────────────────────────────────────────────────────────────────
 * 좌우로 뻗는 트리 (화면 구조 같은 계층)
 *
 * 계층을 한 방향으로만 펴면 잎 수만큼 세로로 길어져서 한 페이지에 안 들어간다.
 * 줄기를 가운데 세우고 갈래를 **양쪽으로** 나누면 높이가 절반이 되고 가로세로
 * 비율이 종이에 맞는다. 깊이가 x, 잎의 차례가 y 인 건 그대로라 선은 여전히
 * 구조적으로 교차하지 않는다.
 * ──────────────────────────────────────────────────────────────────────────── */

const TREE = { row: 34, gap: 22, boxH: 26, colGap: 55 };

/**
 * @param spec.trunk 가운데 세로축에 쌓을 노드들 (위 → 아래).
 * @param spec.cols  깊이 1부터의 상자 폭. 가장 깊은 갈래만큼 필요하다.
 * @param spec.right 오른쪽으로 뻗을 갈래. `from` 으로 줄기의 어느 노드에 붙일지 정한다.
 * @param spec.left  왼쪽으로 뻗을 갈래.
 */
export function mirrorTree(spec) {
  const nodes = [];
  const edges = [];
  const trunkW = spec.trunkW ?? 190;

  // 깊이별 x. 왼쪽은 같은 거리만큼 반대로 접는다. 중심은 나중에 더한다.
  const offsets = [];
  let run = trunkW / 2 + TREE.colGap;
  for (const w of spec.cols) {
    offsets.push([run, w]);
    run += w + TREE.colGap;
  }
  const reach = run - TREE.colGap;

  const place = (node, depth, side, parent, cursor) => {
    const [off, w] = offsets[Math.min(depth - 1, offsets.length - 1)];
    const x = side === "right" ? off : -off - w;
    const kids = node.children ?? [];
    let y;
    if (!kids.length) {
      y = cursor.at;
      cursor.at += TREE.row;
    } else {
      const ys = kids.map((k) => place(k, depth + 1, side, node.id, cursor));
      y = (ys[0] + ys[ys.length - 1]) / 2;
    }
    nodes.push({
      id: node.id,
      label: node.label,
      sub: node.sub,
      kind: node.kind ?? "ui",
      x,
      y,
      w,
      h: TREE.boxH,
      fontSize: 11,
      bold: depth <= 2,
      side,
    });
    edges.push({
      from: parent,
      to: node.id,
      kind: "dependency",
      exit: side === "right" ? "r" : "l",
      entry: side === "right" ? "l" : "r",
    });
    return y;
  };

  // 두 갈래는 세로 공간을 나눠 쓰지 않는다 — 각자 위에서부터 채운다.
  const last = spec.trunk[spec.trunk.length - 1].id;
  const sides = [];
  for (const [side, list] of [["right", spec.right], ["left", spec.left]]) {
    const cursor = { at: 0 };
    for (const sub of list ?? []) {
      place(sub, 1, side, sub.from ?? last, cursor);
      cursor.at += TREE.gap;
    }
    sides.push(cursor.at - TREE.gap);
  }
  const height = Math.max(...sides);

  // 줄기는 전체 높이의 한가운데에 선다.
  const trunkH = spec.trunk.length * (TREE.boxH + 24) - 24;
  let ty = (height - trunkH) / 2;
  for (const [i, node] of spec.trunk.entries()) {
    nodes.push({
      id: node.id,
      label: node.label,
      kind: node.kind ?? "page",
      x: -trunkW / 2,
      y: ty,
      w: trunkW,
      h: TREE.boxH + 4,
      fontSize: 12,
      bold: true,
    });
    if (i > 0) {
      edges.push({ from: spec.trunk[i - 1].id, to: node.id, kind: "dependency", exit: "b", entry: "t" });
    }
    ty += TREE.boxH + 24;
  }

  // 지금까지는 중심이 0 이었다. 여백을 붙여 모두 양수로 민다.
  const pad = 40;
  for (const n of nodes) {
    n.x += reach + pad;
    n.y += pad;
  }

  return {
    id: spec.id,
    title: spec.title,
    page: { w: (reach + pad) * 2, h: height + pad * 2 },
    nodes,
    edges,
  };
}
