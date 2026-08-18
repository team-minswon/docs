// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import TechnologyIcon, { technologiesInText } from './TechnologyIcon';

afterEach(cleanup);

describe('TechnologyIcon', () => {
  it.each([
    ['Next.js', 'Next.js'],
    ['Spring Boot', 'Spring Boot'],
    ['Kotlin', 'Kotlin'],
    ['FastAPI', 'FastAPI'],
    ['PostgreSQL', 'PostgreSQL'],
    ['Redis', 'Redis'],
    ['GitHub', 'GitHub'],
    ['Linear', 'Linear'],
    ['LangGraph', 'LangGraph'],
    ['OpenAI', 'OpenAI'],
    ['Cloudflare', 'Cloudflare'],
    ['Vercel', 'Vercel'],
    ['Grafana', 'Grafana'],
  ] as const)('%s 로고에 접근 가능한 이름을 붙인다', (technology, label) => {
    render(<TechnologyIcon technology={technology} />);
    expect(screen.getByRole('img', { name: label })).toBeInTheDocument();
  });

  it('지원하지 않는 기술은 로고를 꾸며내지 않고 텍스트 배지로 표시한다', () => {
    render(<TechnologyIcon technology={'Unknown' as never} />);
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByText('Unknown')).toHaveAttribute('data-technology-fallback', 'true');
  });
});

describe('technologiesInText', () => {
  it('노드 문구에서 중복 없이 기술을 찾고 긴 이름을 우선한다', () => {
    expect(technologiesInText('Spring Boot · Kotlin · PostgreSQL / Redis')).toEqual([
      'Spring Boot',
      'Kotlin',
      'PostgreSQL',
      'Redis',
    ]);
  });

  it('근거 없는 일반 단어를 기술로 승격하지 않는다', () => {
    expect(technologiesInText('AI 분석 서비스와 데이터 저장소')).toEqual([]);
  });
});
