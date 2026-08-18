// @vitest-environment jsdom

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import BoundaryLabel from './BoundaryLabel';

describe('BoundaryLabel', () => {
  it('영역 이름과 framework 아이콘을 같은 header에 표시한다', () => {
    render(<BoundaryLabel label="AI · heymoa-ai · FastAPI · LangGraph" />);

    expect(screen.getByText('AI · heymoa-ai · FastAPI · LangGraph')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'FastAPI' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'LangGraph' })).toBeInTheDocument();
  });
});
