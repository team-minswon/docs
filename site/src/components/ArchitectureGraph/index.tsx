import { useEffect, useMemo, useRef, useState } from 'react';
import { getDiagram } from '../../graphs/catalog';
import { nodeCopy } from '../../graphs/node-copy';
import { isNodeDiagram, type GraphViewState, type TraceScope } from '../../graphs/schema';
import { parseGraphState, serializeGraphState } from '../../graphs/url-state';
import { presentationFor } from '../../graphs/presentation';
import { resolveDiagramView } from '../../graphs/view';
import ApplicationCanvas from './ApplicationCanvas';
import CloudCanvas from './CloudCanvas';
import FlowCanvas from './FlowCanvas';
import InformationCanvas from './InformationCanvas';
import styles from './styles.module.css';
import SystemCanvas from './SystemCanvas';
import TopologyCanvas from './TopologyCanvas';
import SequenceCanvas from './SequenceCanvas';
import StateCanvas from './StateCanvas';
const SCOPE: Array<[TraceScope, string]> = [['neighbors', '이웃'], ['upstream', 'Upstream'], ['downstream', 'Downstream'], ['both', '전체 경로']];

const VIEW_LABELS = {
  information: '정보 구조', application: '애플리케이션 구조', runtime: '실행 구조',
  deployment: 'AWS 배포 구조', flow: '처리 흐름', state: '상태 변화', sequence: '호출 순서',
} as const;

const CAPABILITY_LABELS = {
  collapse: '접기 · 펼치기', boundaries: '구성요소 경계', technologies: '기술 선택',
  lanes: '실행 영역', 'flow-direction': '진행 방향', 'deployment-boundaries': '배포 경계',
  transitions: '상태 전이', participants: '참여자 · 메시지',
} as const;

export default function ArchitectureGraph({ id }: { id: string }) {
  const diagram = getDiagram(id);
  const shellRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const [fitSignal, setFitSignal] = useState(0);
  const [expandAllSignal, setExpandAllSignal] = useState(0);
  const [state, setState] = useState<GraphViewState>(() => {
    const fallback = { selectedNodeId: null, scope: 'neighbors' as const, visibleLayers: diagram?.layers.map((layer) => layer.id) ?? [] };
    if (!diagram || typeof window === 'undefined') return fallback;
    const params = new URLSearchParams(window.location.search);
    return params.get('g') === id ? parseGraphState(window.location.search, diagram) : fallback;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (state.selectedNodeId) {
      const queryString = serializeGraphState(id, state);
      window.history.replaceState(null, '', `${window.location.pathname}?${queryString}${window.location.hash}`);
      return;
    }
    const params = new URLSearchParams(window.location.search);
    if (params.get('g') !== id) return;
    for (const key of ['g', 'node', 'scope', 'layers']) params.delete(key);
    const queryString = params.toString();
    window.history.replaceState(null, '', `${window.location.pathname}${queryString ? `?${queryString}` : ''}${window.location.hash}`);
  }, [id, state]);

  useEffect(() => {
    const shell = shellRef.current;
    if (!shell) return;
    let frame = 0;
    const fitToViewport = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const availableWidth = Math.max(320, document.documentElement.clientWidth - shell.getBoundingClientRect().left - 16);
        shell.style.setProperty('--graph-available-width', `${availableWidth}px`);
        setFitSignal((value) => value + 1);
      });
    };
    fitToViewport();
    window.addEventListener('resize', fitToViewport);
    window.visualViewport?.addEventListener('resize', fitToViewport);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', fitToViewport);
      window.visualViewport?.removeEventListener('resize', fitToViewport);
    };
  }, []);

  const choices = diagram ? (isNodeDiagram(diagram) ? diagram.nodes : diagram.actors) : [];
  const results = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase('ko');
    return needle ? choices.filter((item) => `${item.label} ${item.id}`.toLocaleLowerCase('ko').includes(needle)).slice(0, 8) : [];
  }, [choices, query]);
  if (!diagram) return <div className={styles.error} role="alert">그래프 <code>{id}</code>를 찾지 못했습니다. 카탈로그 ID를 확인하세요.</div>;
  const selected = choices.find((item) => item.id === state.selectedNodeId);
  const view = resolveDiagramView(diagram.id, diagram.kind);
  const presentation = presentationFor(diagram.id);
  const supportsTrace = view !== 'state' && view !== 'sequence';
  const selectedCopy = selected
    ? nodeCopy(selected.label, 'detail' in selected && typeof selected.detail === 'string' ? selected.detail : undefined)
    : null;
  const relationships = selected && isNodeDiagram(diagram)
    ? diagram.edges.filter((edge) => edge.source === selected.id || edge.target === selected.id).map((edge) => {
      const incoming = edge.target === selected.id;
      const counterpartId = incoming ? edge.source : edge.target;
      const counterpart = diagram.nodes.find((node) => node.id === counterpartId);
      return {
        id: edge.id,
        direction: incoming ? '←' : '→',
        counterpart: counterpart ? nodeCopy(counterpart.label).title : counterpartId,
        relation: edge.label ?? edge.kind ?? '연결',
      };
    })
    : [];
  return (
    <div ref={shellRef} data-graph-id={id} className={`hm-architecture-graph ${styles.shell}`} role="region" aria-label={diagram.title}>
      <header className={styles.toolbar}>
        <div className={styles.identity}>
          <span className={styles.eyebrow}>{VIEW_LABELS[view]}</span>
          <strong>{diagram.title}</strong>
          <span>{isNodeDiagram(diagram) ? `${diagram.nodes.length}개 노드 · ${diagram.edges.length}개 연결` : `${diagram.actors.length}명 · ${diagram.steps.length}단계`}</span>
        </div>
        <div className={styles.tools}>
          <div className={styles.search}>
            <input type="search" aria-label="노드 검색" placeholder="노드 검색" value={query} onChange={(event) => setQuery(event.target.value)} />
            {results.length ? <div className={styles.searchResults} role="listbox">{results.map((item) => (
              <button key={item.id} role="option" aria-selected={state.selectedNodeId === item.id} onClick={() => { setState((value) => ({ ...value, selectedNodeId: item.id })); setQuery(''); }}>
                {item.label}<small>{item.id}</small>
              </button>
            ))}</div> : null}
          </div>
          <button
            type="button"
            aria-label="전체 보기"
            aria-pressed={!state.selectedNodeId}
            onClick={() => {
              setState((value) => ({ ...value, selectedNodeId: null }));
              setFitSignal((value) => value + 1);
            }}
          >전체 보기</button>
          <button
            type="button"
            aria-label="전체화면"
            onClick={() => {
              if (document.fullscreenElement) void document.exitFullscreen();
              else void shellRef.current?.requestFullscreen?.();
              setFitSignal((value) => value + 1);
            }}
          >전체화면</button>
          {presentation.capabilities.includes('collapse') ? (
            <button type="button" aria-label="모두 펼치기" onClick={() => setExpandAllSignal((value) => value + 1)}>모두 펼치기</button>
          ) : null}
        </div>
      </header>
      <div className={styles.subtools}>
        {supportsTrace ? <div role="group" aria-label="탐색 범위">{SCOPE.map(([value, label]) => (
          <button key={value} type="button" aria-pressed={state.scope === value} onClick={() => setState((current) => ({ ...current, scope: value }))}>{label}</button>
        ))}</div> : null}
        <div className={styles.legend} aria-label="표현 범례">
          {presentation.capabilities.map((capability) => <span key={capability}>{CAPABILITY_LABELS[capability]}</span>)}
        </div>
        {diagram.layers.length ? <div className={styles.layers} aria-label="레이어 필터">{diagram.layers.map((layer) => (
          <label key={layer.id}><input type="checkbox" checked={state.visibleLayers.includes(layer.id)} onChange={() => setState((current) => ({ ...current, visibleLayers: current.visibleLayers.includes(layer.id) ? current.visibleLayers.filter((item) => item !== layer.id) : [...current.visibleLayers, layer.id] }))} />{layer.label}</label>
        ))}</div> : null}
      </div>
      <div className={styles.canvas}>
        {(() => {
          const props = { diagram, state, onSelect: (selectedNodeId: string | null) => setState((value) => ({ ...value, selectedNodeId })), fitSignal, expandAllSignal };
          if (view === 'information') return <InformationCanvas {...props} />;
          if (view === 'application') return <ApplicationCanvas {...props} />;
          if (view === 'runtime') return <SystemCanvas {...props} />;
          if (view === 'deployment') return <CloudCanvas {...props} />;
          if (view === 'flow') return <FlowCanvas {...props} />;
          if (view === 'state') return <StateCanvas {...props} />;
          if (view === 'sequence') return <SequenceCanvas {...props} />;
          return <TopologyCanvas {...props} view={view} />;
        })()}
        {selected ? <aside className={styles.details} aria-label="선택한 노드">
          <button type="button" aria-label="상세 패널 닫기" onClick={() => setState((value) => ({ ...value, selectedNodeId: null }))}>×</button>
          <span>{selected.id}</span><strong>{selectedCopy?.title}</strong>
          {selectedCopy?.detail ? <p>{selectedCopy.detail}</p> : null}
          {relationships.length ? <div className={styles.relationships}>
            <h4>연결</h4>
            <ul>{relationships.map((relationship) => <li key={relationship.id}>
              <span>{relationship.direction}</span>
              <strong>{relationship.counterpart}</strong>
              <small>{relationship.relation}</small>
            </li>)}</ul>
          </div> : null}
        </aside> : null}
      </div>
      <footer className={styles.hint}>휠로 확대 · 드래그로 이동 · 노드를 선택해 경로를 좁힙니다</footer>
    </div>
  );
}
