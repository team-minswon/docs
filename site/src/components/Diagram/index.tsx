import useBaseUrl from '@docusaurus/useBaseUrl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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

const ZOOM_MIN = 0.15;
const ZOOM_MAX = 4;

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

type View = { x: number; y: number; k: number };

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
  const shellRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const [model, setModel] = useState<Model | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [view, setView] = useState<View>({ x: 0, y: 0, k: 1 });
  const [full, setFull] = useState(false);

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

  /** 그림 전체가 보이도록 배율과 위치를 맞춘다. */
  const fit = useCallback(() => {
    const stage = stageRef.current;
    const svg = svgRef.current;
    if (!stage || !svg) return;
    const box = svg.viewBox.baseVal;
    if (!box.width || !box.height) return;
    const pad = 28;
    const kx = (stage.clientWidth - pad * 2) / box.width;
    const ky = (stage.clientHeight - pad * 2) / box.height;
    // 화면 트리처럼 세로로 아주 긴 그림은 통째로 맞추면 글자가 안 읽힌다.
    // 세로가 가로보다 한참 더 빡빡하면 **가로만** 맞추고 세로는 넘치게 둔다.
    const tall = ky < kx * 0.6;
    const k = Math.min(tall ? kx : Math.min(kx, ky), ZOOM_MAX);
    setView({
      k,
      x: (stage.clientWidth - box.width * k) / 2,
      y: tall ? pad : (stage.clientHeight - box.height * k) / 2,
    });
  }, []);

  useEffect(() => {
    if (model) fit();
  }, [model, fit, full]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const observer = new ResizeObserver(() => fit());
    observer.observe(stage);
    return () => observer.disconnect();
  }, [fit]);

  // draw.io 는 색을 `light-dark(밝은색, 어두운색)` 으로 낸다. 어느 쪽을 고를지는
  // SVG 의 color-scheme 이 정하므로 사이트 테마에 맞춰 직접 박아 준다.
  // 안 그러면 사이트는 밝은데 그림만 OS 설정을 따라 어두워진다.
  useEffect(() => {
    const svg = svgRef.current;
    if (svg) svg.style.colorScheme = colorMode === 'dark' ? 'dark' : 'light';
  }, [colorMode, model]);

  useEffect(() => {
    const onChange = () => {
      if (document.fullscreenElement === shellRef.current) setFull(true);
      else if (document.fullscreenElement === null) setFull(false);
    };
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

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

  const zoomBy = useCallback((factor: number, at?: { x: number; y: number }) => {
    const stage = stageRef.current;
    if (!stage) return;
    setView((v) => {
      const k = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, v.k * factor));
      const px = at?.x ?? stage.clientWidth / 2;
      const py = at?.y ?? stage.clientHeight / 2;
      const ratio = k / v.k;
      // 확대는 화면 가운데(또는 커서)를 축으로 돈다. 축을 안 잡으면
      // 확대할 때마다 보던 자리가 옆으로 밀린다.
      return { k, x: px - (px - v.x) * ratio, y: py - (py - v.y) * ratio };
    });
  }, []);

  /**
   * 휠은 **페이지를 굴리게 둔다.** 그림 위에서 휠이 확대로 바뀌면 문서를 읽다가
   * 그림에 커서가 닿는 순간 스크롤이 멈춰 버린다.
   * 확대는 버튼으로 하고, 휠은 ⌘/Ctrl 을 누른 동안에만 확대로 쓴다.
   */
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const rect = stage.getBoundingClientRect();
      zoomBy(Math.exp(-event.deltaY * 0.004), {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      });
    };
    stage.addEventListener('wheel', onWheel, { passive: false });
    return () => stage.removeEventListener('wheel', onWheel);
  }, [zoomBy]);

  /**
   * 끌어서 이동.
   *
   * `setPointerCapture` 는 쓰지 않는다 — 무대가 포인터를 잡으면 뒤따르는
   * click 이 전부 무대로 재조준돼서 **버튼도 노드도 눌리지 않는다.**
   * 대신 누르는 동안만 window 에 붙였다 뗀다.
   */
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const onPointerDown = (event: React.PointerEvent) => {
    if (event.button !== 0) return;
    // 조작 버튼 위에서 시작한 누름은 이동이 아니다.
    if ((event.target as Element).closest('button')) return;
    const start = { x: event.clientX, y: event.clientY, moved: false };
    drag.current = start;

    const move = (e: PointerEvent) => {
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      if (!start.moved && Math.hypot(dx, dy) < 4) return;
      if (!start.moved) stageRef.current?.setAttribute('data-dragging', '');
      start.moved = true;
      start.x = e.clientX;
      start.y = e.clientY;
      setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      stageRef.current?.removeAttribute('data-dragging');
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  const onStageClick = (event: React.MouseEvent) => {
    // 끌어서 옮긴 직후의 click 은 선택으로 치지 않는다.
    if (drag.current?.moved) {
      drag.current = null;
      return;
    }
    drag.current = null;
    // 조작 버튼은 무대 위에 떠 있다. 여기 눌린 것까지 "빈 곳"으로 치면
    // 확대하자마자 전체 보기로 돌아간다.
    if ((event.target as Element).closest('button')) return;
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

  /**
   * 전체화면.
   *
   * Fullscreen API 가 늘 되는 건 아니다 — iframe 안이거나 권한 정책이 막으면
   * 조용히 거부된다(그러면 버튼이 "아무 일도 안 하는" 것처럼 보인다).
   * 그래서 거부되면 화면을 덮는 방식으로 물러난다. 어디서든 동작한다.
   */
  const toggleFull = () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
      return;
    }
    if (full) {
      setFull(false);
      return;
    }
    const shell = shellRef.current;
    const request = shell?.requestFullscreen?.();
    if (request) request.then(undefined, () => setFull(true));
    else setFull(true);
  };


  if (error) {
    return (
      <div className={styles.error} role="alert">
        {error}
      </div>
    );
  }

  return (
    <div
      ref={shellRef}
      className={`hm-diagram ${styles.shell}`}
      data-diagram={id}
      data-full={full || undefined}
      role="region"
      aria-label={caption ?? id}
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return;
        if (full && !document.fullscreenElement) setFull(false);
        else clear();
      }}
    >
      <div
        ref={stageRef}
        className={styles.stage}
        title="요소를 누르면 연결된 것만 남는다 · 끌어서 이동 · 빈 곳을 누르면 전체 보기"
        onClick={onStageClick}
        onPointerDown={onPointerDown}
      >
        <div
          ref={canvasRef}
          className={styles.canvas}
          style={{
            transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})`,
          }}
        />

        <div className={styles.controls}>
          <button type="button" aria-label="축소" title="축소 · ⌘/Ctrl + 휠" onClick={() => zoomBy(1 / 1.7)}>
            −
          </button>
          <button type="button" aria-label="확대" title="확대 · ⌘/Ctrl + 휠" onClick={() => zoomBy(1.7)}>
            +
          </button>
          <button
            type="button"
            aria-label={full ? '전체화면 끄기' : '전체화면'}
            aria-pressed={full}
            onClick={toggleFull}
          >
            {full ? '↙' : '⤢'}
          </button>
        </div>

      </div>
    </div>
  );
}
