/**
 * mermaid 흐름도 탐색기 — 노드를 클릭하면 화살표를 따라 흐름이 전파된다.
 *
 * Docusaurus 의 mermaid 테마는 `.docusaurus-mermaid-container` 안에 SVG 를
 * **클라이언트에서** 그린다. 그래서 라우트 전환만으로는 못 잡고, SVG 가 실제로
 * 붙는 순간을 MutationObserver 로 기다렸다가 배선한다.
 * 테마를 바꾸면 mermaid 가 SVG 를 새로 그리므로 표식은 컨테이너가 아니라 **SVG** 에 둔다.
 *
 * 흐름도(flowchart/graph)에만 배선한다. 시퀀스·ER 등은 전체화면 버튼만 붙는다.
 */

// ELK 레이아웃 등록 — 기본 dagre 보다 교차선·서브그래프 배치가 훨씬 낫다.
// Docusaurus 의 theme-mermaid 와 **같은 mermaid 인스턴스**여야 먹으므로
// mermaid 를 직접 의존성으로 두고 여기서 로더를 붙인다.
//
// 아이콘 노드(`@{ icon: … }`)는 쓰지 않는다 — ELK 렌더러가 그 모양을 그리지 않는다.
// AWS 아이콘 구성도가 필요하면 draw.io(`.drawio.svg`)로 간다.
if (typeof window !== 'undefined') {
  Promise.all([import('mermaid'), import('@mermaid-js/layout-elk/dist/mermaid-layout-elk.core.mjs')])
    .then(([m, elk]) => {
      const mermaid = m.default ?? m;
      mermaid.registerLayoutLoaders?.(elk.default ?? elk);
    })
    .catch(() => {
      /* 못 붙으면 기본 레이아웃으로 그려진다 */
    });
}

const WIRED = 'hmWired';
/**
 * **첫 항목이 기본값이다.**
 *
 * '이웃'이 기본이다 — 바로 붙은 것만 남기므로 어느 노드를 눌러도 답이 비지 않는다.
 * 끝까지 따라가는 '하류'/'상류'는 촘촘한 그림에서 이어진 것이 곧 전부가 되어 아무것도
 * 안 걸러지고, 말단 노드에서는 반대로 텅 빈다. 넓혀 보고 싶을 때 바꾸면 된다.
 */
const DIRS = [
  ['near', '이웃'],
  ['down', '하류'],
  ['up', '상류'],
  ['both', '양쪽'],
];

function labelOf(g) {
  const el = g.querySelector('.nodeLabel');
  const t = (el && el.innerText) || g.textContent || '';
  return (t.trim().split('\n')[0] || '').trim();
}

/** `flowchart-<이름>-<번호>` 형태의 id 에서 노드 이름만 꺼낸다. */
function nameOf(g) {
  return g.id.replace(/^.*?-flowchart-/, '').replace(/-\d+$/, '');
}

/**
 * 화살표 id 는 `L_<출발>_<도착>_<번호>` 인데 노드 이름에도 `_` 가 들어갈 수 있다.
 * 실제 노드 이름 집합과 대조해서 자르는 지점을 찾는다.
 */
function endsOf(pathEl, names) {
  const core = (pathEl.dataset.id || '').replace(/^L_/, '').replace(/_\d+$/, '');
  const parts = core.split('_');
  for (let i = 1; i < parts.length; i += 1) {
    const from = parts.slice(0, i).join('_');
    const to = parts.slice(i).join('_');
    if (names.has(from) && names.has(to)) return { from, to };
  }
  return null;
}

function buildGraph(svg) {
  const nodes = [...svg.querySelectorAll('.node, .icon-shape')];
  const edgeEls = [...svg.querySelectorAll('.flowchart-link')];
  if (!nodes.length || !edgeEls.length) return null;

  const names = new Set(nodes.map(nameOf));
  // 양방향(A <--> B)은 화살촉이 양쪽에 달린다 → 인접 리스트 양쪽에 넣는다.
  const links = edgeEls
    .map((el) => {
      const e = endsOf(el, names);
      return e && { el, ...e, bi: !!el.getAttribute('marker-start') };
    })
    .filter(Boolean);

  const out = new Map();
  const inn = new Map();
  const push = (m, k, v) => m.set(k, (m.get(k) || []).concat(v));
  links.forEach((l) => {
    push(out, l.from, l);
    push(inn, l.to, l);
    if (l.bi) {
      push(out, l.to, l);
      push(inn, l.from, l);
    }
  });

  const step = (d) => (n) => {
    if (d === 'up') return inn.get(n) || [];
    if (d === 'down') return out.get(n) || [];
    return [...(out.get(n) || []), ...(inn.get(n) || [])];
  };

  /** 시작 노드에서 방향을 따라 끝까지 퍼뜨린다. hop 은 흐름 애니메이션 지연에 쓴다. */
  const walk = (start, d) => {
    const seenN = new Map([[start, 0]]);
    const seenE = new Set();
    if (d === 'near') {
      step('both')(start).forEach((l) => {
        seenE.add(l);
        seenN.set(l.from, 1);
        seenN.set(l.to, 1);
      });
      seenN.set(start, 0);
      return { seenN, seenE };
    }
    const nextOf = step(d);
    for (let q = [start], hop = 0; q.length; hop += 1) {
      const wave = q;
      q = [];
      wave.forEach((n) =>
        nextOf(n).forEach((l) => {
          seenE.add(l);
          const other = l.from === n ? l.to : l.from;
          if (!seenN.has(other)) {
            seenN.set(other, hop + 1);
            q.push(other);
          }
        }),
      );
    }
    return { seenN, seenE };
  };

  const clusters = [...svg.querySelectorAll('.cluster')];
  // 간선 라벨은 mermaid 가 식별자를 주지 않는다(클러스터 id 도 ELK 조합에서 깨진다).
  // 그래서 둘 다 **화면 좌표**로 매칭한다.
  const labels = [...svg.querySelectorAll('g.edgeLabels > g.edgeLabel')];

  return { nodes, edgeEls, links, walk, clusters, labels };
}

/**
 * 경로를 화면 좌표 점들로 펼친다. 라벨마다 다시 샘플링하면
 * (라벨 수 × 화살표 수 × 24) 번 getPointAtLength 를 부르게 되므로 한 번만 뽑아 재사용한다.
 */
function samplePath(path, samples = 24) {
  const m = path.getScreenCTM();
  const len = path.getTotalLength?.() ?? 0;
  if (!m || !len) return [];
  const pts = [];
  for (let i = 0; i <= samples; i += 1) {
    pts.push(path.getPointAtLength((len * i) / samples).matrixTransform(m));
  }
  return pts;
}

/**
 * 전체화면은 라이트 모드로 본다 — 다이어그램 색은 mermaid 가 그릴 때 굳어서
 * CSS 로는 못 바꾼다. Docusaurus 의 테마 토글을 눌러 **다시 그리게** 하는 게 유일하게
 * 확실한 방법이다. 나갈 때 원래 테마로 되돌린다.
 */
function themeToggleButton() {
  return document.querySelector(
    '.navbar [class*="toggleButton"], .navbar button[class*="colorModeToggle"]',
  );
}

function forceLight() {
  if (document.documentElement.getAttribute('data-theme') !== 'dark') return false;
  themeToggleButton()?.click();
  return true;
}

/**
 * 확대·이동 — 무대(stage) 안의 내부 레이어(inner)를 transform 한다.
 *
 *   .docusaurus-mermaid-container  = 무대 (overflow:hidden, 고정 높이)
 *   └── .hm-mmd-inner              = transform: translate(tx,ty) scale(s)
 *       └── svg                    = viewBox 원본 크기 그대로
 *
 * SVG 의 width/height 를 키우는 방식은 확대할 때 그림이 **좌상단에 박힌다.**
 * translate 를 함께 쓰면 어디로든 놓을 수 있어서 축소하면 가운데 정렬되고,
 * 확대하면 커서 아래 지점을 붙잡아 둘 수 있다.
 *
 * 포인터 캡처는 쓰지 않는다 — 캡처하면 click 이 컨테이너로 재타깃돼 노드 선택이 죽는다.
 * 누르는 동안만 window 에 리스너를 단다.
 */
function makeZoom(container, bar) {
  const label = bar.querySelector('.hm-mmd-zoom-val');
  let inner = null;
  let nat = null; // viewBox 원본 크기
  let scale = 1;
  let tx = 0;
  let ty = 0;

  const apply = () => {
    if (!inner) return;
    inner.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
    if (label && nat) label.textContent = `${Math.round((scale / fit()) * 100)}%`;

    // 배경 점자를 내용과 함께 움직인다 — 이게 없으면 끌어도 움직이는 느낌이 안 난다.
    // 확대하면 간격도 같이 벌어지되, 너무 촘촘해지면 두 배씩 성기게 만든다.
    let step = 24 * scale;
    while (step > 0 && step < 14) step *= 2;
    container.style.backgroundSize = `${step}px ${step}px`;
    container.style.backgroundPosition = `${tx}px ${ty}px`;
  };

  const PAD = 28; // 맞춤일 때 사방에 남기는 여백

  const fit = () => {
    if (!nat) return 1;
    const w = container.clientWidth - PAD * 2;
    const h = container.clientHeight - PAD * 2;
    return Math.min(w / nat.w, h / nat.h) || 1;
  };

  /** 무대 가운데 놓이도록 맞춘다. */
  const reset = () => {
    if (!nat) return;
    scale = fit();
    tx = (container.clientWidth - nat.w * scale) / 2;
    ty = (container.clientHeight - nat.h * scale) / 2;
    clampPan();
    apply();
  };

  /**
   * 이동 범위를 가둔다.
   *
   * 가장자리에 딱 붙여 막으면 **그래프의 특정 부분을 화면 가운데로 못 가져온다.**
   * 여유를 내용 크기에 묶으면 옆으로 긴 그림은 세로로 거의 안 움직인다.
   * 그래서 **내용 크기와 무관하게** 가장자리에 KEEP 만큼만 남기고 자유롭게 움직이게 둔다.
   * 너무 멀리 밀어냈으면 '맞춤' 으로 돌아온다.
   */
  const clampPan = () => {
    if (!nat) return { hitX: true, hitY: true };
    const cw = nat.w * scale;
    const ch = nat.h * scale;
    const sw = container.clientWidth;
    const sh = container.clientHeight;

    const KEEP = 60; // 화면에 최소한 남겨 둘 내용의 두께
    const fix = (v, content, stage) => {
      const max = stage - KEEP;
      const min = KEEP - content;
      if (v > max) return { v: max, hit: true };
      if (v < min) return { v: min, hit: true };
      return { v, hit: false };
    };
    const x = fix(tx, cw, sw);
    const y = fix(ty, ch, sh);
    tx = x.v;
    ty = y.v;
    return { hitX: x.hit, hitY: y.hit };
  };

  /** (cx, cy) 아래 지점을 고정한 채 배율만 바꾼다. */
  const zoomTo = (next, cx, cy) => {
    const f = fit();
    const clamped = Math.min(f * 16, Math.max(f * 0.25, next));
    if (clamped === scale) return;
    tx = cx - ((cx - tx) * clamped) / scale;
    ty = cy - ((cy - ty) * clamped) / scale;
    scale = clamped;
    clampPan();
    apply();
  };

  const zoomCenter = (factor) =>
    zoomTo(scale * factor, container.clientWidth / 2, container.clientHeight / 2);

  const attach = () => {
    const svg = container.querySelector('svg');
    if (!svg) return;

    const vb = (svg.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number);
    if (vb.length !== 4 || !vb[2] || !vb[3]) return;
    nat = { w: vb[2], h: vb[3] };

    // 무대 높이는 원본 비율로 잡되 너무 납작하거나 길지 않게 가둔다.
    const h = Math.max(420, Math.min(760, Math.round(container.clientWidth / (nat.w / nat.h)) + PAD * 2));
    container.style.height = `${h}px`;

    inner = container.querySelector(':scope > .hm-mmd-inner');
    if (!inner) {
      inner = document.createElement('div');
      inner.className = 'hm-mmd-inner';
      container.append(inner);
    }
    if (svg.parentElement !== inner) inner.append(svg);

    // 내부에서는 원본 크기로 그린다. 크기 변화는 transform 이 맡는다.
    svg.style.maxWidth = 'none';
    svg.setAttribute('width', nat.w);
    svg.setAttribute('height', nat.h);

    reset();
  };

  // ── 휠 ──
  // Ctrl/⌘ 일 때만 확대한다.
  // **맨휠은 건드리지 않는다** — 문서를 읽어 내려가다 커서가 그림 위를 지날 때
  // 페이지가 안 내려가면 그게 더 불편하다. 이동은 드래그로만.
  container.addEventListener(
    'wheel',
    (e) => {
      if (!inner || !nat || e.target.closest?.('.hm-mmd-bar')) return;

      if (!e.ctrlKey && !e.metaKey) return; // 맨휠 → 페이지 스크롤

      e.preventDefault();
      const r = container.getBoundingClientRect();
      // 한 칸(deltaY 100) ≈ 2.5배. 버튼(1.5배)보다 크게 잡는다 — 멀리 갈 때 쓰는 손이다.
      zoomTo(scale * Math.exp(-e.deltaY * 0.00916), e.clientX - r.left, e.clientY - r.top);
    },
    { passive: false },
  );

  // ── 드래그 이동 ──
  let drag = null;
  const onMove = (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    drag.moved = true;
    container.classList.add('hm-dragging');
    tx = drag.tx + dx;
    ty = drag.ty + dy;
    clampPan();
    apply();
  };
  const onUp = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    drag = null;
    container.classList.remove('hm-dragging');
  };
  container.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !inner || e.target.closest?.('.hm-mmd-bar')) return;
    drag = { x: e.clientX, y: e.clientY, tx, ty, moved: false };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  });

  // ── 두 손가락 핀치 ──
  let pinch = null;
  const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  container.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length === 2) pinch = { d: dist(e.touches), s: scale };
    },
    { passive: true },
  );
  container.addEventListener(
    'touchmove',
    (e) => {
      if (e.touches.length !== 2 || !pinch) return;
      e.preventDefault();
      const r = container.getBoundingClientRect();
      zoomTo(
        pinch.s * (dist(e.touches) / pinch.d),
        (e.touches[0].clientX + e.touches[1].clientX) / 2 - r.left,
        (e.touches[0].clientY + e.touches[1].clientY) / 2 - r.top,
      );
    },
    { passive: false },
  );
  container.addEventListener('touchend', () => {
    pinch = null;
  });

  return {
    attach,
    detach: () => {
      inner = null;
      nat = null;
    },
    // **버튼은 눈금이고 휠이 가속이다.** 버튼은 흔한 1.5배로 두어 원하는 배율에 세워 놓기
    // 좋게 하고, 크게 뛰는 일은 휠이 맡는다 — 한 칸에 2.5배다.
    zoomIn: () => zoomCenter(1.5),
    zoomOut: () => zoomCenter(1 / 1.5),
    reset,
    refit: () => {
      attach();
    },
  };
}

/**
 * 툴바는 스크롤 무대 **밖**에 있어야 한다. 안에 넣으면 확대했을 때 다이어그램과 함께
 * 밀려나 버튼 위치가 바뀐다. 그래서 래퍼로 감싸고 그 안에 [툴바][무대] 순으로 둔다.
 * 전체화면도 래퍼를 대상으로 해야 툴바가 화면에 남는다.
 */
function makeToolbar(container, { interactive }) {
  let wrap = container.parentElement;
  if (!wrap?.classList.contains('hm-mmd-wrap')) {
    wrap = document.createElement('div');
    wrap.className = 'hm-mmd-wrap';
    container.insertAdjacentElement('beforebegin', wrap);
    wrap.append(container);
  }

  let bar = wrap.querySelector(':scope > .hm-mmd-bar');
  if (bar) return bar;

  // 무대 **위**에 놓는 컨트롤 줄. 왼쪽은 흐름 방향, 오른쪽은 배율·전체화면.
  // 그림 위에 겹치면 노드를 가린다.
  bar = document.createElement('div');
  bar.className = 'hm-mmd-bar';

  const left = document.createElement('div');
  left.className = 'hm-mmd-hud';
  const right = document.createElement('div');
  right.className = 'hm-mmd-hud';

  if (interactive) {
    const group = document.createElement('div');
    group.className = 'hm-mmd-dirs';
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', '흐름 방향');
    DIRS.forEach(([value, label], i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'hm-mmd-btn';
      b.dataset.dir = value;
      b.textContent = label;
      if (i === 0) b.setAttribute('aria-pressed', 'true');
      group.append(b);
    });
    left.append(group);
  }

  const status = document.createElement('span');
  status.className = 'hm-mmd-status';
  left.append(status);

  const zoomBox = document.createElement('div');
  zoomBox.className = 'hm-mmd-dirs hm-mmd-zoom';
  zoomBox.setAttribute('role', 'group');
  zoomBox.setAttribute('aria-label', '확대 축소');
  // 배율은 버튼이 아니라 표시값이다. 되돌리기는 '맞춤' 이 맡는다.
  zoomBox.innerHTML =
    '<button type="button" class="hm-mmd-btn" data-zoom="reset">맞춤</button>' +
    '<button type="button" class="hm-mmd-btn" data-zoom="out" aria-label="축소">−</button>' +
    '<span class="hm-mmd-zoom-val" aria-live="polite">100%</span>' +
    '<button type="button" class="hm-mmd-btn" data-zoom="in" aria-label="확대">+</button>';
  right.append(zoomBox);

  const tip = document.createElement('span');
  tip.className = 'hm-mmd-tip';
  tip.textContent = '드래그 이동 · Ctrl+휠 확대';
  right.append(tip);

  const fs = document.createElement('button');
  fs.type = 'button';
  fs.className = 'hm-mmd-btn hm-mmd-fs';
  fs.textContent = '전체화면';
  right.append(fs);

  bar.append(left, right);

  const zoom = makeZoom(container, bar);
  bar._zoom = zoom;

  zoomBox.addEventListener('click', (e) => {
    const b = e.target.closest('[data-zoom]');
    if (!b) return;
    e.stopPropagation();
    if (b.dataset.zoom === 'reset') zoom.reset();
    else if (b.dataset.zoom === 'in') zoom.zoomIn();
    else zoom.zoomOut();
  });

  let flipped = false;
  fs.addEventListener('click', (e) => {
    e.stopPropagation();
    if (document.fullscreenElement === wrap) {
      document.exitFullscreen?.();
      return;
    }
    flipped = forceLight();
    wrap.requestFullscreen?.();
  });

  // 컨테이너마다 document 에 리스너를 붙이면 페이지를 옮겨도 안 떨어져서 쌓인다.
  // 상태는 툴바에 걸어두고, 리스너는 아래에서 **문서 전체에 하나만** 둔다.
  bar._fs = {
    container: wrap,
    button: fs,
    exitLight: () => {
      if (!flipped) return;
      flipped = false;
      themeToggleButton()?.click();
    },
    refit: zoom.refit,
  };

  wrap.prepend(bar);
  return bar;
}

/**
 * 문서 전역 리스너는 **여기 세 개가 전부다.**
 *
 * 다이어그램마다 document·window 에 리스너를 달면 라우트를 옮겨도 안 떨어져서
 * 페이지를 옮길 때마다 죽은 DOM 을 붙잡은 리스너가 쌓인다. 상태는 전부 툴바(bar)와
 * 컨테이너에 걸어두고, 리스너는 살아 있는 것만 골라 호출한다.
 */
if (typeof document !== 'undefined') {
  const liveBars = () => [...document.querySelectorAll('.hm-mmd-bar')].filter((b) => b.isConnected);

  // ① 창 크기 변경 — 무대 높이가 컨테이너 폭에서 나오므로 reset 이 아니라 refit 이어야 한다.
  //    reset 만 하면 창을 좁혔을 때 예전 폭으로 잡힌 높이가 그대로 남는다.
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => liveBars().forEach((b) => b._fs?.refit()), 120);
  });

  // ② ESC — 선택 중인 다이어그램만 해제한다.
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    document
      .querySelectorAll('.docusaurus-mermaid-container.hm-picking')
      .forEach((c) => c._hmClear?.());
  });

  // ③ 전체화면 상태 반영.
  document.addEventListener('fullscreenchange', () => {
    liveBars().forEach((bar) => {
      const s = bar._fs;
      if (!s) return;
      const on = document.fullscreenElement === s.container;
      s.button.textContent = on ? '닫기' : '전체화면';
      // 크기가 바뀐 건 들어가거나 나온 **그 다이어그램 하나뿐**이다.
      // 전부 다시 맞추면 남이 확대해 둔 것까지 풀린다.
      if (on || bar._wasFs) requestAnimationFrame(s.refit);
      if (!on) s.exitLight();
      bar._wasFs = on;
    });
  });
}

function enhance(container, svg) {
  if (svg.dataset[WIRED]) return;
  svg.dataset[WIRED] = '1';

  const graph = buildGraph(svg);
  const bar = makeToolbar(container, { interactive: !!graph });
  const status = bar.querySelector('.hm-mmd-status');

  // 테마를 바꾸면 mermaid 가 SVG 를 새로 그린다. 이전 인스턴스를 먼저 떼야
  // 죽은 SVG 를 붙잡고 있지 않는다.
  bar._zoom.detach();
  bar._zoom.attach();

  if (!graph) {
    status.textContent = '';
    return;
  }

  const { nodes, links, walk, clusters, labels } = graph;
  let picked = null;
  let dir = DIRS[0][0];

  // hover 로 미리보기를 해봤는데 마우스를 조금만 움직여도 화면이 계속 바뀌어
  // 읽을 수가 없었다. **클릭으로만** 선택한다.
  const active = () => picked;

  const repaint = () => {
    const cur = active();
    container.classList.toggle('hm-picking', !!cur);
    const { seenN, seenE } = cur
      ? walk(cur, dir)
      : { seenN: new Map(), seenE: new Set() };

    links.forEach((l) => {
      const on = seenE.has(l);
      l.el.classList.toggle('hm-on', on);
      // 시작점에서 멀수록 늦게 흐르게 해서 방향이 눈에 보이게 한다
      l.el.style.animationDelay = on ? `${(seenN.get(l.from) ?? 0) * 0.12}s` : '';
    });

    nodes.forEach((g) => {
      const me = nameOf(g);
      g.classList.toggle('hm-on', seenN.has(me));
      g.classList.toggle('hm-pick', me === cur);
      // 아이콘 노드는 첫 도형이 로고 path 라 칠하면 로고가 망가진다 → 글로우(CSS)만.
      if (g.classList.contains('icon-shape')) return;
      // classDef 는 `#<svg-id> .cls>*{stroke:…!important}` 로 나와 CSS 로는 못 이긴다 → 인라인으로 덮는다.
      const shape = g.querySelector('rect,circle,polygon,path');
      if (!shape) return;
      if (me === cur) {
        shape.style.setProperty('stroke', 'var(--hm-mmd-pick)', 'important');
        shape.style.setProperty('stroke-width', '2.5px', 'important');
      } else {
        shape.style.removeProperty('stroke');
        shape.style.removeProperty('stroke-width');
      }
    });

    // 서브그래프 박스: 강조된 노드를 품고 있으면 같이 살린다.
    const onRects = nodes
      .filter((g) => seenN.has(nameOf(g)))
      .map((g) => g.getBoundingClientRect());
    clusters.forEach((cl) => {
      const r = cl.getBoundingClientRect();
      const holds = onRects.some(
        (n) => n.left >= r.left - 2 && n.right <= r.right + 2 && n.top >= r.top - 2 && n.bottom <= r.bottom + 2,
      );
      cl.classList.toggle('hm-on', holds);
    });

    // 간선 라벨: 강조된 화살표 근처에 있으면 살린다.
    const onPts = links.filter((l) => seenE.has(l)).map((l) => samplePath(l.el));
    labels.forEach((lb) => {
      const r = lb.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const reach = Math.max(28, r.width / 2 + 16);
      const near = onPts.some((pts) => pts.some((p) => Math.hypot(p.x - cx, p.y - cy) < reach));
      lb.classList.toggle('hm-on', near);
    });

    const curEl = nodes.find((g) => nameOf(g) === cur);
    const word = Object.fromEntries(DIRS)[dir];
    // 간선 id 를 못 읽으면 그 화살표는 조용히 강조에서 빠진다 → 침묵시키지 않는다.
    const miss = graph.edgeEls.length - links.length;
    const warn = miss ? ` ⚠ 화살표 ${miss}개는 형식이 달라 못 읽었다` : '';
    status.textContent = cur
      ? `${labelOf(curEl)} · ${word} · 노드 ${seenN.size - 1} · 화살표 ${seenE.size}${warn}`
      : `노드를 클릭하면 이어진 것만 남는다 · 범위는 왼쪽에서 넓힌다${warn}`;
  };

  nodes.forEach((g) => {
    g.style.cursor = 'pointer';
  });


  // 노드 선택은 click 이 아니라 **pointerdown/up 의 위치 비교**로 판정한다.
  // 같은 컨테이너가 드래그 이동도 받으므로, 누른 곳에서 4px 넘게 움직였으면
  // 그건 이동이지 선택이 아니다. click 하나로는 이 둘을 구분할 수 없다.
  let down = null;
  container.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest?.('.hm-mmd-bar')) return;
    down = { x: e.clientX, y: e.clientY, node: e.target.closest?.('.node, .icon-shape') };
  });
  container.addEventListener('pointerup', (e) => {
    const d = down;
    down = null;
    if (!d) return;
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) >= 4) return; // 끌었다 = 이동
    const up = e.target.closest?.('.node, .icon-shape');
    if (d.node && up === d.node) {
      const name = nameOf(d.node);
      picked = picked === name ? null : name;
    } else if (!up) {
      picked = null; // 빈 곳을 누르면 선택 해제
    } else {
      return;
    }
    repaint();
  });

  // ESC 해제 — 리스너는 문서에 하나뿐이고(위 ②), 여기서는 걸쇠만 남긴다.
  container._hmClear = () => {
    if (!picked) return;
    picked = null;
    repaint();
  };

  bar.querySelectorAll('[data-dir]').forEach((b) =>
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      dir = b.dataset.dir;
      bar
        .querySelectorAll('[data-dir]')
        .forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      repaint();
    }),
  );

  repaint();
}

function scan() {
  document.querySelectorAll('.docusaurus-mermaid-container').forEach((c) => {
    const svg = c.querySelector('svg');
    if (svg) enhance(c, svg);
  });
}

if (typeof window !== 'undefined') {
  // 디바운스는 타이머로 한다. 불리언 플래그 + requestAnimationFrame 을 쓰면
  // 콜백이 한 번이라도 안 돌 때 플래그가 true 로 박혀 이후 알림이 전부 무시된다.
  let timer = null;
  const kick = () => {
    clearTimeout(timer);
    timer = setTimeout(scan, 50);
  };

  // mermaid 는 비동기로 SVG 를 붙이고, 테마를 바꾸면 다시 그린다.
  const start = () => {
    scan();
    new MutationObserver(kick).observe(document.documentElement, {
      childList: true,
      subtree: true,
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
}

export function onRouteDidUpdate() {
  scan();
}
