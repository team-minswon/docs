// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import ArchitectureGraph from './index';

afterEach(cleanup);

describe('InformationCanvas', () => {
  it('기본 보기에서 전체 IA를 펼쳐 두고 가지마다 접기 단추를 둔다', async () => {
    render(<ArchitectureGraph id="ia.01" />);

    expect(await screen.findByText('Heymoa')).toBeVisible();
    expect(screen.getByText('사이드 바')).toBeVisible();
    expect(screen.getByText('워크스페이스 전환')).toBeVisible();
    expect(await screen.findByText('회의 주제 이탈 경고')).toBeVisible();
    expect(screen.queryByRole('button', { name: '모두 펼치기' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /하위 .* 접기/ }).length).toBeGreaterThan(0);
  });

  it('페이지 area 경계를 표시하지 않는다', async () => {
    const { container } = render(<ArchitectureGraph id="ia.01" />);

    expect(await screen.findByText('회의 주제 이탈 경고')).toBeVisible();
    expect(container.querySelectorAll('.react-flow__node-boundary')).toHaveLength(0);
  });
});
