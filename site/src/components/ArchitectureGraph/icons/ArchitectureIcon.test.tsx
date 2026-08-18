// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import ArchitectureIcon from './ArchitectureIcon';

afterEach(cleanup);

describe('ArchitectureIcon', () => {
  it('아이콘 이름을 접근 가능한 이름으로 제공한다', () => {
    render(<ArchitectureIcon name="database" label="데이터베이스" />);
    expect(screen.getByRole('img', { name: '데이터베이스' })).toBeInTheDocument();
  });

  it('AWS 서비스 아이콘도 같은 접근성 계약을 따른다', () => {
    render(<ArchitectureIcon name="aws-rds" label="Amazon RDS" />);
    expect(screen.getByRole('img', { name: 'Amazon RDS' })).toBeInTheDocument();
  });
});
