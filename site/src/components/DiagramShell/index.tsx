import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import styles from '../Diagram/styles.module.css';

/**
 * 그림을 담는 껍데기 — 확대·이동·전체화면만 맡는다.
 *
 * `Diagram`(draw.io)과 mermaid 블록이 같은 조작을 갖도록 여기로 뺐다. 무엇을
 * 그리는지는 모른다. 무대 안에 `<svg>` 하나가 생기면 그걸 화면에 맞춘다 —
 * mermaid 는 렌더가 비동기라 나중에 나타나므로 `MutationObserver` 로 기다린다.
 */

const ZOOM_MIN = 0.15;
const ZOOM_MAX = 4;

type View = { x: number; y: number; k: number };

export type ShellApi = { fit: () => void };

type Props = {
  /** 스크린리더가 읽을 이름. */
  label: string;
  title?: string;
/** 껍데기에 붙는 `data-diagram` 값. draw.io 그림만 넘긴다 — custom.css 가 이걸로
   * 목차를 접을 문서를 가른다. mermaid 는 넘기지 않는다. */
  diagramId?: string;
  /** 그림을 직접 밀어 넣는 쪽(`Diagram`)이 캔버스를 잡을 수 있게 넘겨준다. */
  canvasRef?: React.RefObject<HTMLDivElement | null>;
  /** 바깥에서 `fit()` 을 부를 수 있게 열어 둔다. */
  apiRef?: React.MutableRefObject<ShellApi | null>;
  /**
   * 처음 배율을 어떻게 잡나.
   *   contain     — 그림 전체가 들어오게. mermaid 처럼 세로로 긴 그림의 기본값이다.
   *   width-first — 세로가 훨씬 빡빡하면 가로만 맞추고 세로는 넘치게 둔다.
   *                 draw.io 의 화면 트리처럼 글자가 작아지면 못 읽는 그림에 쓴다.
   */
  fitMode?: 'contain' | 'width-first';
  onStageClick?: (event: React.MouseEvent) => void;
  onEscape?: () => void;
  children?: React.ReactNode;
};

/**
 * viewBox 로 크기를 못박고 mermaid 가 걸어 둔 `max-width` 를 걷는다.
 *
 * 둘 다 안 하면 감싼 div 가 폭을 못 잡아 0 으로 접히거나, 확대해도 원래 폭에
 * 갇힌다. 이미 맞춰 둔 그림에는 아무 일도 하지 않는다.
 */
function normalize(svg: SVGSVGElement): void {
  const box = svg.viewBox.baseVal;
  if (!box.width || !box.height) return;
  svg.style.maxWidth = 'none';
  if (svg.getAttribute('width') !== `${box.width}`) {
    svg.setAttribute('width', `${box.width}`);
    svg.setAttribute('height', `${box.height}`);
  }
}

export default function DiagramShell({
  label,
  title,
  diagramId,
  canvasRef,
  apiRef,
  fitMode = 'contain',
  onStageClick,
  onEscape,
  children,
}: Props) {
  const shellRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const ownCanvasRef = useRef<HTMLDivElement | null>(null);
  const canvas = canvasRef ?? ownCanvasRef;

  const [view, setView] = useState<View>({ x: 0, y: 0, k: 1 });
  const [full, setFull] = useState(false);
  /** 네이티브 전체화면에 들어간 게 **이 껍데기**였는지. 남의 퇴장에 같이 나가지 않게 본다. */
  const wasFull = useRef(false);
  // 배율을 잡기 전에는 그림을 내보이지 않는다. 안 그러면 원래 크기로 한 번
  // 그려졌다가 맞는 크기로 튀는 게 보인다.
  const [ready, setReady] = useState(false);

  // 사용자가 한 번이라도 확대·이동했으면 그 자리를 지킨다. 창 크기가 바뀔 때마다
  // 전체 보기로 되돌리면 라벨을 읽으려 확대해 둔 것이 스크롤 한 번에 풀린다.
  const touched = useRef(false);

  /** 그림 전체가 보이도록 배율과 위치를 맞춘다. */
  const fit = useCallback(() => {
    const stage = stageRef.current;
    const svg = canvas.current?.querySelector('svg');
    if (!stage || !svg) return;
    normalize(svg);
    const box = svg.viewBox.baseVal;
    if (!box.width || !box.height) return;
    const pad = 28;
    // 무대가 아직 자리를 못 잡았으면(탭이 숨어 있거나 첫 그림 전) 손대지 않는다.
    // 여기서 계산하면 배율이 음수가 된다. 크기가 잡히면 ResizeObserver 가 다시 부른다.
    if (stage.clientWidth <= pad * 2 || stage.clientHeight <= pad * 2) return;
    const kx = (stage.clientWidth - pad * 2) / box.width;
    const ky = (stage.clientHeight - pad * 2) / box.height;
    // 세로가 가로보다 한참 더 빡빡할 때만 가로를 우선한다. 그 판단은 부르는 쪽이 한다.
    const tall = fitMode === 'width-first' && ky < kx * 0.6;
    const k = Math.min(tall ? kx : Math.min(kx, ky), ZOOM_MAX);
    setView({
      k,
      x: (stage.clientWidth - box.width * k) / 2,
      y: tall ? pad : (stage.clientHeight - box.height * k) / 2,
    });
    touched.current = false;
    setReady(true);
  }, [canvas, fitMode]);

  /**
   * 그림이 끝내 안 오면 기다리다 그냥 있는 것을 내보인다.
   *
   * `fit()` 은 `<svg>` 가 있어야 `ready` 를 켠다. mermaid 문법이 틀리면 원본
   * 컴포넌트가 `<svg>` 없이 에러 상자만 내므로, 이게 없으면 **오류가 "로딩 중"으로
   * 위장된다.** 작성자도 사용자도 원인을 못 본다.
   */
  useEffect(() => {
    if (ready) return;
    const timer = setTimeout(() => setReady(true), 3000);
    return () => clearTimeout(timer);
  }, [ready]);

  useEffect(() => {
    if (!apiRef) return;
    apiRef.current = { fit };
    return () => {
      apiRef.current = null;
    };
  }, [apiRef, fit]);

  // `children` 은 넣지 않는다 — 부모가 다시 그릴 때마다 새 객체라, 사이트 테마를
  // 토글하는 것만으로 배율이 초기화된다. 늦게 오는 SVG 는 아래 MutationObserver 가 잡는다.
  useLayoutEffect(() => {
    fit();
  }, [fit, full]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const observer = new ResizeObserver(() => {
      if (!touched.current) fit();
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, [fit]);

  // mermaid 는 렌더가 끝나야 SVG 가 들어온다. 들어오는 순간 한 번 맞춰 준다.
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const observer = new MutationObserver(() => fit());
    observer.observe(el, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [canvas, fit]);

  // 한 문서에 그림이 여럿이다. 다른 그림의 전체화면이 끝났다고 내 상태를 끄면 안 된다.
  useEffect(() => {
    const onChange = () => {
      if (document.fullscreenElement === shellRef.current) setFull(true);
      else if (document.fullscreenElement === null && wasFull.current) setFull(false);
      wasFull.current = document.fullscreenElement === shellRef.current;
    };
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const zoomBy = useCallback((factor: number, at?: { x: number; y: number }) => {
    const stage = stageRef.current;
    if (!stage) return;
    touched.current = true;
    const cx = stage.clientWidth / 2;
    const cy = stage.clientHeight / 2;
    setView((v) => {
      const k = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, v.k * factor));
      const px = at?.x ?? cx;
      const py = at?.y ?? cy;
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
  const stopDrag = useRef<(() => void) | null>(null);
  useEffect(() => () => stopDrag.current?.(), []);

  const onPointerDown = (event: React.PointerEvent) => {
    if (event.button !== 0) return;
    // 조작 버튼 위에서 시작한 누름은 이동이 아니다.
    if ((event.target as Element).closest('button')) return;
    // 손가락 둘이면 이동 루프가 둘이 되어 같은 view 를 서로 민다. 먼저 온 것만 받는다.
    if (stopDrag.current) return;
    const id = event.pointerId;
    const start = { x: event.clientX, y: event.clientY, moved: false };
    drag.current = start;

    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      if (!start.moved && Math.hypot(dx, dy) < 4) return;
      start.moved = true;
      touched.current = true;
      start.x = e.clientX;
      start.y = e.clientY;
      setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      stopDrag.current?.();
    };
    stopDrag.current = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      stopDrag.current = null;
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  const onClick = (event: React.MouseEvent) => {
    // 끌어서 옮긴 직후의 click 은 선택으로 치지 않는다.
    const moved = drag.current?.moved;
    drag.current = null;
    if (moved) return;
    // 조작 버튼은 무대 위에 떠 있다. 여기 눌린 것까지 "빈 곳"으로 치면
    // 확대하자마자 전체 보기로 돌아간다.
    if ((event.target as Element).closest('button')) return;
    onStageClick?.(event);
  };

  /**
   * 전체화면.
   *
   * Fullscreen API 가 늘 되는 건 아니다 — iframe 안이거나 권한 정책이 막으면
   * 조용히 거부된다(그러면 버튼이 "아무 일도 안 하는" 것처럼 보인다).
   * 그래서 거부되면 화면을 덮는 방식으로 물러난다. 어디서든 동작한다.
   */
  const toggleFull = () => {
    if (document.fullscreenElement === shellRef.current) {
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

  return (
    <div
      ref={shellRef}
      className={`hm-diagram ${styles.shell}`}
      data-diagram={diagramId}
      data-full={full || undefined}
      role="region"
      aria-label={label}
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return;
        // 네이티브 전체화면은 브라우저가 알아서 끈다. 여기서 더 하면 선택까지 풀린다.
        if (document.fullscreenElement) return;
        if (full) setFull(false);
        else onEscape?.();
      }}
    >
      <div
        ref={stageRef}
        className={styles.stage}
        title={title}
        onClick={onClick}
        onPointerDown={onPointerDown}
      >
        <div
          ref={canvas}
          className={styles.canvas}
          style={{
            transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})`,
            visibility: ready ? undefined : 'hidden',
          }}
        >
          {children}
        </div>

        {!ready && <div className={styles.spinner} aria-hidden />}

        <div className={styles.controls}>
          <button
            type="button"
            aria-label="축소"
            title="축소 · ⌘/Ctrl + 휠"
            onClick={() => zoomBy(1 / 1.7)}
          >
            −
          </button>
          <button
            type="button"
            aria-label="확대"
            title="확대 · ⌘/Ctrl + 휠"
            onClick={() => zoomBy(1.7)}
          >
            +
          </button>
          <button
            type="button"
            aria-label="전체화면"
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
