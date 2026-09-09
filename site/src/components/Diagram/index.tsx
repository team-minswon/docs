import useBaseUrl from '@docusaurus/useBaseUrl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import DiagramShell, { type ShellApi } from '../DiagramShell';
import styles from './styles.module.css';

/**
 * draw.io 로 그린 다이어그램을 읽고, 눌러서 따라갈 수 있게 만든다.
 *
 * 그림 자체는 `static/diagrams/<id>.svg` 다. draw.io 가 셀마다 `data-cell-id` 를
 * 붙여 두므로 클릭·강조는 그걸로 건다. 어느 노드가 어느 노드에 연결됐는지는
 * SVG 만 봐서는 모르는데, 내보낼 때 원본 XML 을 `content` 속성에 심어 두었으므로
 * 거기서 읽는다. 그림과 관계가 **같은 파일** 안에 있으니 둘이 어긋날 수가 없다.
 */

type Cell = {
  id: string;
  label: string;
  container: boolean;
};

type Link = {
  id: string;
  from: string;
  to: string;
  label: string;
};

type Model = {
  cells: Map<string, Cell>;
  links: Link[];
  /** 노드 id → 붙어 있는 간선. 이웃 강조가 매번 전체를 훑지 않게 미리 모은다. */
  incident: Map<string, Link[]>;
};

/**
 * 라벨을 한 줄짜리 글자로 편다.
 *
 * draw.io 는 SVG 의 `content` 로 XML 을 다시 넣으면서 한 번 더 이스케이프한다.
 * 그래서 XML 파서를 거쳐도 `&#10;` 같은 문자 참조가 글자 그대로 남는다 — 여기서 푼다.
 */
function plainLabel(raw: string | null): string {
  if (!raw) return '';
  return raw
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/\s*\n\s*/g, ' · ')
    .trim();
}

function parseModel(svg: SVGSVGElement): Model {
  const cells = new Map<string, Cell>();
  const links: Link[] = [];
  const incident = new Map<string, Link[]>();

  const content = svg.getAttribute('content');
  if (!content) return { cells, links, incident };

  const doc = new DOMParser().parseFromString(content, 'text/xml');

  for (const cell of Array.from(doc.querySelectorAll('mxCell'))) {
    const id = cell.getAttribute('id');
    if (!id || id === '0' || id === '1') continue;
    const style = cell.getAttribute('style') ?? '';
    const label = plainLabel(cell.getAttribute('value'));

    if (cell.getAttribute('edge') === '1') {
      const from = cell.getAttribute('source');
      const to = cell.getAttribute('target');
      if (!from || !to) continue;
      const link = { id, from, to, label };
      links.push(link);
      for (const end of [from, to]) {
        const list = incident.get(end);
        if (list) list.push(link);
        else incident.set(end, [link]);
      }
      continue;
    }
    // 글자만 있는 주석 셀은 고를 대상이 아니다.
    if (style.startsWith('text;')) continue;
    cells.set(id, { id, label, container: style.includes('container=1') });
  }
  return { cells, links, incident };
}


/**
 * Docusaurus 는 테마를 `<html data-theme>` 에 적는다. 그 값만 필요하므로
 * `@docusaurus/theme-common` 을 끌어오지 않고 직접 본다.
 */
function useColorMode(): 'light' | 'dark' {
  const [mode, setMode] = useState<'light' | 'dark'>('light');
  useEffect(() => {
    const root = document.documentElement;
    const read = () =>
      setMode(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
    read();
    const observer = new MutationObserver(read);
    observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);
  return mode;
}

export default function Diagram({
  id,
  caption,
}: {
  id: string;
  caption?: string;
}) {
  const src = useBaseUrl(`/diagrams/${id}.svg`);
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
    fetch(src)
      .then((res) => {
        if (!res.ok) throw new Error(`${res.status}`);
        return res.text();
      })
      .then((text) => {
        if (!alive || !canvasRef.current) return;
        canvasRef.current.innerHTML = text;
        const svg = canvasRef.current.querySelector('svg');
        if (!svg) throw new Error('SVG 를 찾지 못했다');
        // 크기는 viewBox 그대로 못박는다. 지우면 감싼 div 에 폭이 없어 0 으로 접힌다.
        const box = svg.viewBox.baseVal;
        svg.setAttribute('width', `${box.width}`);
        svg.setAttribute('height', `${box.height}`);
        svgRef.current = svg;
        const parsed = parseModel(svg);
        for (const link of parsed.links) {
          const el = svg.querySelector<SVGGElement>(
            `g[data-cell-id="${CSS.escape(link.id)}"]`,
          );
          if (!el) continue;
          // 간선 표시. 두 가지를 한다 —
          // 클릭을 통과시키고(draw.io 는 간선을 노드 **위에** 그려서, 아이콘 위를
          // 지나는 선이 클릭을 가로챈다), 강조 굵기를 상자와 따로 준다.
          el.classList.add(styles.link);
        }
        setModel(parsed);
      })
      .catch((e: Error) => {
        if (alive) setError(`다이어그램 ${id} 를 불러오지 못했다 (${e.message})`);
      });
    return () => {
      alive = false;
    };
  }, [src, id]);

  /** 확대·이동·전체화면은 껍데기가 맡는다. 여기서는 전체 보기만 다시 부른다. */
  const shell = useRef<ShellApi | null>(null);
  const fit = useCallback(() => shell.current?.fit(), []);

  // draw.io 는 색을 `light-dark(밝은색, 어두운색)` 으로 낸다. 어느 쪽을 고를지는
  // SVG 의 color-scheme 이 정하므로 사이트 테마에 맞춰 직접 박아 준다.
  // 안 그러면 사이트는 밝은데 그림만 OS 설정을 따라 어두워진다.
  useEffect(() => {
    const svg = svgRef.current;
    if (svg) svg.style.colorScheme = colorMode === 'dark' ? 'dark' : 'light';
  }, [colorMode, model]);


  /**
 * 고른 노드와 그 이웃만 남기고 나머지 노드·간선을 흐린다.
 *
 * 확대는 하지 않는다 — 이 그림들은 큰 흐름을 보려고 여는 것이라,
 * 고를 때마다 화면이 당겨지면 방금 보던 자리를 잃는다.
 */
  const focus = useMemo(() => {
    if (!model || !selected) return null;
    const near = model.incident.get(selected) ?? [];
    const keep = new Set<string>([selected]);
    for (const link of near) {
      keep.add(link.id);
      keep.add(link.from);
      keep.add(link.to);
    }
    return keep;
  }, [model, selected]);

  /**
   * 흐릴 수 있는 셀. 노드의 **간선까지** 넣어야 한다 —
   * 간선을 빼 두면 상관없는 선이 그대로 진하게 남아서 어느 선이 이어진 선인지
   * 구분이 안 된다. 상자(컨테이너)와 mxGraph 뿌리 레이어(0, 1)는 뺀다.
   * SVG 는 그룹이 중첩돼 있어서 저걸 흐리면 안에 든 것까지 같이 흐려진다.
   */
  const dimmable = useMemo(() => {
    const ids = new Set<string>();
    if (!model) return ids;
    for (const cell of model.cells.values()) if (!cell.container) ids.add(cell.id);
    for (const link of model.links) ids.add(link.id);
    return ids;
  }, [model]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !model) return;
    for (const el of Array.from(svg.querySelectorAll<SVGGElement>('[data-cell-id]'))) {
      const cellId = el.getAttribute('data-cell-id')!;
      const inFocus = focus?.has(cellId) ?? false;
      // 세 단계로 나눈다 — 고른 것, 거기 걸린 이웃과 선, 나머지.
      el.classList.toggle(styles.pick, focus != null && cellId === selected);
      el.classList.toggle(styles.near, inFocus && cellId !== selected);
      el.classList.toggle(styles.dim, focus != null && !inFocus && dimmable.has(cellId));
    }
  }, [focus, model, selected, dimmable]);

  /** 선택을 풀면 전체가 다시 보이게 되돌린다 — '전체 보기' 버튼을 대신한다. */
  const clear = useCallback(() => {
    setSelected(null);
    fit();
  }, [fit]);

  /** 무대에서 온 클릭. 끌기와 조작 버튼은 껍데기가 이미 걸러 준다. */
  const onStageClick = (event: React.MouseEvent) => {
    const hit = (event.target as Element).closest('[data-cell-id]');
    const cellId = hit?.getAttribute('data-cell-id');
    const cell = cellId ? model?.cells.get(cellId) : undefined;
    // 큰 상자(VPC·서브넷·레인)는 지도지 대상이 아니다. 빈 곳을 누른 것으로 친다.
    if (!cell || cell.container) {
      clear();
      return;
    }
    if (cell.id === selected) clear();
    else setSelected(cell.id);
  };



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
      fitMode="width-first"
      canvasRef={canvasRef}
      apiRef={shell}
      onStageClick={onStageClick}
      onEscape={clear}
    />
  );
}
