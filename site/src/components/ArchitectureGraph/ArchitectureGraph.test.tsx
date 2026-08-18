// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import ArchitectureGraph from './index';
import { boundaryLabelOffset, boundaryLabelSide, edgeLabelForState, overviewEdgeVisible } from './TopologyCanvas';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('ArchitectureGraph', () => {
  it('알 수 없는 ID를 해당 그래프 자리에서 설명한다', () => {
    render(createElement(ArchitectureGraph, { id: 'missing.graph' }));
    expect(screen.getByRole('alert')).toHaveTextContent('missing.graph');
  });

  it('그래프 제목과 핵심 도구를 제공한다', async () => {
    const { container } = render(createElement(ArchitectureGraph, { id: 'sa.01' }));
    expect(await screen.findByRole('region', { name: '런타임 구성' })).toBeInTheDocument();
    expect(container.querySelector('[data-architecture-view="runtime"]')).toBeInTheDocument();
    expect(screen.getByRole('searchbox', { name: '노드 검색' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '전체 보기' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByRole('button', { name: '집중 모드' })).not.toBeInTheDocument();
  });

  it('실제 viewport와 콘텐츠 시작점을 기준으로 너비를 다시 맞춘다', async () => {
    let viewportWidth = 1366;
    let shellLeft = 280;
    vi.spyOn(document.documentElement, 'clientWidth', 'get').mockImplementation(() => viewportWidth);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() => ({
      x: shellLeft,
      y: 0,
      left: shellLeft,
      top: 0,
      right: shellLeft,
      bottom: 0,
      width: 0,
      height: 0,
      toJSON: () => ({}),
    }));

    render(createElement(ArchitectureGraph, { id: 'sa.01' }));
    const graph = await screen.findByRole('region', { name: '런타임 구성' });
    await waitFor(() => expect(graph).toHaveStyle('--graph-available-width: 1070px'));

    viewportWidth = 1024;
    shellLeft = 240;
    fireEvent(window, new Event('resize'));
    await waitFor(() => expect(graph).toHaveStyle('--graph-available-width: 768px'));
  });

  it.each([
    ['ia.01', 'information'],
    ['aa.01', 'application'],
    ['sa.01', 'runtime'],
    ['ca.01', 'deployment'],
    ['ca.04', 'flow'],
    ['meeting.01', 'state'],
    ['meeting.02', 'sequence'],
  ])('%s에 전용 %s 캔버스를 사용한다', async (id, view) => {
    const { container } = render(createElement(ArchitectureGraph, { id }));
    expect(await screen.findByRole('region')).toBeInTheDocument();
    expect(container.querySelector(`[data-architecture-view="${view}"]`)).toBeInTheDocument();
  });

  it.each([
    ['aa.01', '기술 선택'],
    ['sa.01', '실행 영역'],
    ['ca.01', '배포 경계'],
  ])('%s에 관점별 범례를 제공한다', async (id, legend) => {
    render(createElement(ArchitectureGraph, { id }));
    expect(await screen.findByText(legend)).toBeInTheDocument();
  });

  it.each([
    ['ia.01', '정보 구조'],
    ['aa.01', '애플리케이션 구조'],
    ['sa.01', '실행 구조'],
    ['ca.01', 'AWS 배포 구조'],
  ])('%s의 관점 이름을 한국어로 표시한다', async (id, label) => {
    render(createElement(ArchitectureGraph, { id }));
    expect(await screen.findByText(label)).toBeInTheDocument();
  });

  it('관계 그래프의 탐색 방향을 익숙한 용어로 표시한다', async () => {
    render(createElement(ArchitectureGraph, { id: 'sa.01' }));
    expect(await screen.findByRole('button', { name: 'Upstream' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Downstream' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '상류' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '하류' })).not.toBeInTheDocument();
  });

  it.each(['meeting.01', 'meeting.02'])('%s에는 방향별 경로 탐색을 노출하지 않는다', async (id) => {
    render(createElement(ArchitectureGraph, { id }));
    expect(await screen.findByRole('region')).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: '탐색 범위' })).not.toBeInTheDocument();
  });

  it('검색 결과를 선택하면 상세 패널을 연다', async () => {
    window.history.replaceState(null, '', '/architecture/system-architecture/');
    render(createElement(ArchitectureGraph, { id: 'sa.01' }));
    const search = await screen.findByRole('searchbox', { name: '노드 검색' });
    fireEvent.change(search, { target: { value: 'realtime' } });
    fireEvent.click(screen.getByRole('option', { name: /realtime/ }));
    expect(screen.getByRole('complementary', { name: '선택한 노드' })).toHaveTextContent('realtime');
    expect(screen.getByRole('button', { name: '전체 보기' })).toHaveAttribute('aria-pressed', 'false');
    expect(window.location.search).toContain('g=sa.01');

    fireEvent.click(screen.getByRole('button', { name: '전체 보기' }));
    expect(screen.queryByRole('complementary', { name: '선택한 노드' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '전체 보기' })).toHaveAttribute('aria-pressed', 'true');
    expect(window.location.search).not.toContain('node=');
  });

  it('노드 설명은 기본 화면에서 숨기고 선택한 상세 패널에서만 보여준다', async () => {
    window.history.replaceState(null, '', '/architecture/system-architecture/');
    render(createElement(ArchitectureGraph, { id: 'sa.01' }));

    expect(await screen.findByText('Cloudflare')).toBeInTheDocument();
    expect(screen.queryByText('Vercel · 정적과 웹')).not.toBeInTheDocument();

    const search = screen.getByRole('searchbox', { name: '노드 검색' });
    fireEvent.change(search, { target: { value: 'cloudflare' } });
    fireEvent.click(screen.getByRole('option', { name: /Cloudflare/ }));

    const details = screen.getByRole('complementary', { name: '선택한 노드' });
    expect(details).toHaveTextContent('Cloudflare');
    expect(details).toHaveTextContent('Vercel · 정적과 웹');
  });

  it('전체 구성도에서 선택한 경로의 edge 라벨만 표시한다', () => {
    expect(edgeLabelForState('ca.overview', false, false, 'meeting-end')).toBeUndefined();
    expect(edgeLabelForState('ca.overview', true, false, 'meeting-end')).toBeUndefined();
    expect(edgeLabelForState('ca.overview', true, true, 'internal request')).toBeUndefined();
    expect(edgeLabelForState('ca.01', false, false, 'HTTPS')).toBe('HTTPS');
  });

  it('전체 구성도는 기본 backbone만 보이고 Focus에서 traced secondary를 복원한다', () => {
    const primary = { id: 'primary', source: 'a', target: 'b', overviewVisibility: 'primary' as const };
    const secondary = { id: 'secondary', source: 'b', target: 'c', overviewVisibility: 'secondary' as const };

    expect(overviewEdgeVisible('ca.overview', null, null, primary)).toBe(true);
    expect(overviewEdgeVisible('ca.overview', null, null, secondary)).toBe(false);
    expect(overviewEdgeVisible('ca.overview', 'b', new Set(['secondary']), secondary)).toBe(true);
    expect(overviewEdgeVisible('ca.overview', 'b', new Set(['secondary']), primary)).toBe(false);
    expect(overviewEdgeVisible('ca.01', null, null, secondary)).toBe(true);
  });

  it('중첩 영역 제목을 깊이에 따라 좌우로 교대한다', () => {
    expect([0, 1, 2, 3].map(boundaryLabelSide)).toEqual(['start', 'end', 'start', 'end']);
    expect([0, 1, 2, 3].map(boundaryLabelOffset)).toEqual([7, 7, 7, 14]);
  });

  it('전체 구성도의 선택 노드 관계를 상세 패널에서 읽는다', async () => {
    window.history.replaceState(null, '', '/architecture/cloud-architecture/');
    render(createElement(ArchitectureGraph, { id: 'ca.overview' }));

    const search = await screen.findByRole('searchbox', { name: '노드 검색' });
    fireEvent.change(search, { target: { value: 'Amazon SQS' } });
    fireEvent.click(screen.getByRole('option', { name: /Amazon SQS/ }));

    const details = screen.getByRole('complementary', { name: '선택한 노드' });
    expect(details).toHaveTextContent('연결');
    expect(details).toHaveTextContent('audio-assembly');
    expect(details).toHaveTextContent('meeting-end');
    expect(details).toHaveTextContent('api task A');
  });

  it('그래프에 오른쪽 아래 MiniMap을 표시하지 않는다', async () => {
    const { container } = render(createElement(ArchitectureGraph, { id: 'sa.01' }));
    await screen.findByRole('region', { name: '런타임 구성' });
    expect(container.querySelector('.react-flow__minimap')).not.toBeInTheDocument();
  });
});
