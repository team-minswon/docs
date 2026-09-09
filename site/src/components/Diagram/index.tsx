import useBaseUrl from '@docusaurus/useBaseUrl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import DiagramShell, { type ShellApi } from '../DiagramShell';
import styles from './styles.module.css';

/**
 * draw.io 로 그린 다이어그램을 읽고, 눌러서 따라갈 수 있게 만든다.
 *
 * 그림은 `static/diagrams/<id>.svg`, 관계는 그 옆의 `<id>.graph.json` 이다. 둘 다
 * 같은 `.drawio` 하나에서 빌드 때 나란히 뽑으므로 서로 어긋날 수 없다.
 * draw.io 가 셀마다 붙여 주는 `data-cell-id` 가 둘을 잇는 열쇠다.
 */

type Edge = { id: string; from: string; to: string; label?: string };

type Graph = {
  width: number;
  height: number;
  /** 셀 id → 라벨. 여기 든 것만 고를 수 있다(장식은 빌드 때 빠진다). */
  labels: Record<string, string>;
  edges: Edge[];
  /** 셀 id → 바로 위 상자. */
  parent: Record<string, string>;
  containers: string[];
};

type Model = {
  graph: Graph;
  /** 노드 id → 붙어 있는 간선. 이웃 강조가 매번 전체를 훑지 않게 미리 모은다. */
  incident: Map<string, Edge[]>;
  containers: Set<string>;
  /** 상자 id → 그 안에 든 모든 셀(중첩 포함). */
  inside: Map<string, Set<string>>;
};

function buildModel(graph: Graph): Model {
  const incident = new Map<string, Edge[]>();
  for (const edge of graph.edges) {
    for (const end of [edge.from, edge.to]) {
      const list = incident.get(end);
      if (list) list.push(edge);
      else incident.set(end, [edge]);
    }
  }

  const containers = new Set(graph.containers);
  const inside = new Map<string, Set<string>>();
  for (const id of Object.keys(graph.labels)) {
    // 조상 전부에 넣는다 — VPC 를 눌렀을 때 그 안의 서브넷까지 남아야 한다.
    for (let up = graph.parent[id]; up; up = graph.parent[up]) {
      const set = inside.get(up) ?? new Set<string>();
      set.add(id);
      inside.set(up, set);
    }
  }
  return { graph, incident, containers, inside };
}

/**
 * 고른 것과 함께 남길 셀.
 *
 * 이웃과 그 사이의 선은 늘 남긴다. 상자라면 **거기에 더해** 안에 든 것과 안에서만
 * 오가는 선까지 남긴다 — ECS Service 처럼 상자이면서 선도 붙은 셀이 있어서,
 * 둘 중 하나만 고르면 나머지 절반을 잃는다.
 *
 * 상자를 "빈 곳"으로 치던 예전에는 VPC 를 누르면 선택이 통째로 풀렸다 —
 * 정작 "이 VPC 안에 뭐가 있나"가 이 그림들에서 제일 자주 묻는 질문인데.
 */
function keepFor(model: Model, id: string): Set<string> {
  const keep = new Set<string>([id]);
  for (const edge of model.incident.get(id) ?? []) {
    keep.add(edge.id);
    keep.add(edge.from);
    keep.add(edge.to);
  }
  if (model.containers.has(id)) {
    for (const child of model.inside.get(id) ?? []) keep.add(child);
    for (const edge of model.graph.edges) {
      if (keep.has(edge.from) && keep.has(edge.to)) keep.add(edge.id);
    }
  }
  return keep;
}

/**
 * Docusaurus 는 테마를 `<html data-theme>` 에 적는다. 그 값만 필요하므로
 * `@docusaurus/theme-common` 을 끌어오지 않고 직접 본다.
 */
function useColorMode(): 'light' | 'dark' {
  const [mode, setMode] = useState<'light' | 'dark'>('light');
  useEffect(() => {
    const root = document.documentElement;
    const read = () => setMode(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
    read();
    const observer = new MutationObserver(read);
    observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);
  return mode;
}

export default function Diagram({ id, caption }: { id: string; caption?: string }) {
  const svgUrl = useBaseUrl(`/diagrams/${id}.svg`);
  const graphUrl = useBaseUrl(`/diagrams/${id}.graph.json`);
  const colorMode = useColorMode();
  const canvasRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const [model, setModel] = useState<Model | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setModel(null);
    setError(null);
    setSelected(null);

    const get = (url: string) =>
      fetch(url).then((res) => {
        if (!res.ok) throw new Error(`${url.split('/').pop()} ${res.status}`);
        return res;
      });

    Promise.all([get(svgUrl).then((r) => r.text()), get(graphUrl).then((r) => r.json())])
      .then(([text, graph]: [string, Graph]) => {
        if (!alive || !canvasRef.current) return;
        canvasRef.current.innerHTML = text;
        const svg = canvasRef.current.querySelector('svg');
        if (!svg) throw new Error('SVG 를 찾지 못했다');
        svgRef.current = svg;
        for (const edge of graph.edges) {
          // 간선 표시. 두 가지를 한다 —
          // 클릭을 통과시키고(draw.io 는 간선을 노드 **위에** 그려서, 아이콘 위를
          // 지나는 선이 클릭을 가로챈다), 강조 굵기를 상자와 따로 준다.
          svg
            .querySelector<SVGGElement>(`g[data-cell-id="${CSS.escape(edge.id)}"]`)
            ?.classList.add(styles.link);
        }
        // 누를 수 있는 것에만 손 모양이 뜬다. 장식 위에서는 아무 일도 안 일어난다.
        for (const cellId of Object.keys(graph.labels)) {
          svg
            .querySelector<SVGGElement>(`g[data-cell-id="${CSS.escape(cellId)}"]`)
            ?.classList.add(styles.hit);
        }
        setModel(buildModel(graph));
      })
      .catch((e: Error) => {
        if (alive) setError(`다이어그램 ${id} 를 불러오지 못했다 (${e.message})`);
      });
    return () => {
      alive = false;
    };
  }, [svgUrl, graphUrl, id]);

  // draw.io 는 색을 `light-dark(밝은색, 어두운색)` 으로 낸다. 어느 쪽을 고를지는
  // SVG 의 color-scheme 이 정하므로 사이트 테마에 맞춰 직접 박아 준다.
  // 안 그러면 사이트는 밝은데 그림만 OS 설정을 따라 어두워진다.
  useEffect(() => {
    const svg = svgRef.current;
    if (svg) svg.style.colorScheme = colorMode === 'dark' ? 'dark' : 'light';
  }, [colorMode, model]);

  const keep = useMemo(
    () => (model && selected ? keepFor(model, selected) : null),
    [model, selected],
  );

  /**
   * 흐릴 수 있는 셀. 노드의 **간선까지** 넣어야 한다 —
   * 간선을 빼 두면 상관없는 선이 그대로 진하게 남아서 어느 선이 이어진 선인지
   * 구분이 안 된다. 상자는 뺀다. SVG 는 그룹이 중첩돼 있어서 상자를 흐리면
   * 안에 든 것까지 같이 흐려진다.
   */
  const dimmable = useMemo(() => {
    const ids = new Set<string>();
    if (!model) return ids;
    for (const cellId of Object.keys(model.graph.labels)) {
      if (!model.containers.has(cellId)) ids.add(cellId);
    }
    for (const edge of model.graph.edges) ids.add(edge.id);
    return ids;
  }, [model]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !model) return;
    for (const el of Array.from(svg.querySelectorAll<SVGGElement>('[data-cell-id]'))) {
      const cellId = el.getAttribute('data-cell-id')!;
      const inKeep = keep?.has(cellId) ?? false;
      // 세 단계로 나눈다 — 고른 것, 거기 걸린 이웃과 선, 나머지.
      el.classList.toggle(styles.pick, keep != null && cellId === selected);
      el.classList.toggle(styles.near, inKeep && cellId !== selected);
      el.classList.toggle(styles.dim, keep != null && !inKeep && dimmable.has(cellId));
    }
  }, [keep, model, selected, dimmable]);

  /** 확대·이동·전체화면은 껍데기가 맡는다. 여기서는 전체 보기만 다시 부른다. */
  const shell = useRef<ShellApi | null>(null);

  /** 선택을 풀면 전체가 다시 보이게 되돌린다 — '전체 보기' 버튼을 대신한다. */
  const clear = useCallback(() => {
    setSelected(null);
    shell.current?.fit();
  }, []);

  const cellAt = useCallback(
    (target: EventTarget | null) => {
      const hit = (target as Element | null)?.closest?.('[data-cell-id]');
      const cellId = hit?.getAttribute('data-cell-id');
      return cellId && model?.graph.labels[cellId] != null ? cellId : null;
    },
    [model],
  );

  if (error) {
    return (
      <div className={styles.error} role="alert">
        {error}
      </div>
    );
  }

  return (
    <DiagramShell
      label={caption ?? id}
      diagramId={id}
      title="요소를 누르면 연결된 것만 남는다 · 끌어서 이동 · 빈 곳을 누르면 전체 보기"
      canvasRef={canvasRef}
      apiRef={shell}
      onStageClick={(event) => {
        const cellId = cellAt(event.target);
        if (!cellId || cellId === selected) clear();
        else setSelected(cellId);
      }}
      onEscape={clear}
    />
  );
}
