// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ReactFlowProvider } from '@xyflow/react';
import InformationNode from './InformationNode';
import ApplicationNode from './ApplicationNode';
import SystemNode from './SystemNode';
import CloudNode from './CloudNode';
import FlowNode from './FlowNode';
import StateNode from './StateNode';
import DiagramNode from '../DiagramNode';

afterEach(cleanup);

describe('관점별 노드', () => {
  it('IA 페이지를 아이콘 없이 화면 종류로만 표시한다', () => {
    const { container } = render(<InformationNode node={{ id: 'PAGE', label: '프로젝트', role: 'page' }} />);
    expect(container.firstChild).toHaveAttribute('data-node-shape', 'screen');
    expect(screen.queryByRole('img', { name: '페이지' })).not.toBeInTheDocument();
  });

  it('Heymoa 루트를 IA 허브로 표시한다', () => {
    const { container } = render(<InformationNode node={{ id: 'ROOT', label: 'Heymoa', role: 'unknown' }} />);
    expect(container.firstChild).toHaveAttribute('data-node-shape', 'hub');
  });

  it('AA 서비스를 애플리케이션 경계로 표시한다', () => {
    const { container } = render(<ApplicationNode node={{ id: 'API', label: 'heymoa-server · Spring Boot · Kotlin', role: 'service' }} />);
    expect(container.firstChild).toHaveAttribute('data-node-shape', 'application');
    expect(screen.getByRole('img', { name: 'Spring Boot' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Kotlin' })).toBeInTheDocument();
  });

  it('SA 데이터 노드를 저장소로 표시한다', () => {
    const { container } = render(<SystemNode node={{ id: 'DB', label: 'PostgreSQL', role: 'data' }} />);
    expect(container.firstChild).toHaveAttribute('data-node-shape', 'database');
    expect(screen.getByRole('img', { name: '데이터베이스' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'PostgreSQL' })).toBeInTheDocument();
  });

  it.each([
    [{ id: 'postgres', label: 'PostgreSQL', role: 'data' }, 'database'],
    [{ id: 'redis', label: 'Redis cache', role: 'data' }, 'cache'],
    [{ id: 's3', label: 'S3 object storage', role: 'data' }, 'object-storage'],
    [{ id: 'sqs', label: 'SQS queue', role: 'queue' }, 'message-bus'],
    [{ id: 'openai', label: 'OpenAI', role: 'external' }, 'cloud'],
  ] as const)('SA의 %s 노드에 표준 인프라 형태를 적용한다', (node, shape) => {
    const { container } = render(<SystemNode node={node} />);
    expect(container.firstChild).toHaveAttribute('data-node-shape', shape);
  });

  it.each([
    [{ id: 'postgres', label: 'PostgreSQL', role: 'data' }, 'database'],
    [{ id: 'redis', label: 'Redis cache', role: 'data' }, 'cache'],
    [{ id: 's3', label: 'S3 object storage', role: 'data' }, 'object-storage'],
    [{ id: 'openai', label: 'OpenAI', role: 'external' }, 'cloud'],
  ] as const)('AA의 %s 노드에 표준 인프라 형태를 적용한다', (node, shape) => {
    const { container } = render(<ApplicationNode node={node} />);
    expect(container.firstChild).toHaveAttribute('data-node-shape', shape);
  });

  it('CA RDS를 AWS 서비스 아이콘으로 표시한다', () => {
    const { container } = render(<CloudNode node={{ id: 'RDS', label: 'RDS PostgreSQL', role: 'data' }} />);
    expect(container.firstChild).toHaveAttribute('data-node-shape', 'aws-service');
    expect(screen.getByRole('img', { name: 'AWS 서비스' })).toBeInTheDocument();
  });

  it('CA AWS 노드는 아이콘 아래에 짧은 라벨만 표시한다', () => {
    render(<CloudNode node={{
      id: 'API-A',
      label: 'api task A · Spring Boot · OTel Java Agent',
      detail: 'private app subnet에서 실행',
      role: 'service',
    }} />);

    expect(screen.getByText('api task A')).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'Spring Boot' })).not.toBeInTheDocument();
    expect(screen.queryByText(/private app subnet/)).not.toBeInTheDocument();
  });

  it('CA AWS 노드의 연결점을 아이콘 외곽에 고정한다', () => {
    const awsProps = { data: {
      id: 'S3', label: 'Amazon S3', role: 'data', view: 'deployment',
      dimmed: false, selected: false, branching: false, terminal: false, iconAnchored: true,
    } } as unknown as Parameters<typeof DiagramNode>[0];
    const externalProps = { data: {
      id: 'OPENAI', label: 'OpenAI', role: 'external', view: 'deployment',
      dimmed: false, selected: false, branching: false, terminal: false, iconAnchored: false,
    } } as unknown as Parameters<typeof DiagramNode>[0];
    const { container, rerender } = render(<ReactFlowProvider><DiagramNode {...awsProps} /></ReactFlowProvider>);
    expect(container.firstChild).toHaveAttribute('data-handle-anchor', 'aws-icon');

    rerender(<ReactFlowProvider><DiagramNode {...externalProps} /></ReactFlowProvider>);
    expect(container.firstChild).toHaveAttribute('data-handle-anchor', 'node-box');
  });

  it('CA 외부 API를 cloud silhouette로 표시한다', () => {
    const { container } = render(<CloudNode node={{ id: 'OPENAI', label: 'OpenAI', role: 'external' }} />);
    expect(container.firstChild).toHaveAttribute('data-node-shape', 'cloud');
  });

  it('의사결정의 분기점과 결과를 다른 형태로 표시한다', () => {
    const { container, rerender } = render(<FlowNode node={{ id: 'Q1', label: '누가 끊었나', role: 'unknown' }} branching terminal={false} />);
    expect(container.firstChild).toHaveAttribute('data-node-shape', 'decision');

    rerender(<FlowNode node={{ id: 'DONE', label: '종료', role: 'state' }} branching={false} terminal />);
    expect(container.firstChild).toHaveAttribute('data-node-shape', 'outcome');
  });

  it('상태도의 시작과 종료 경계를 상태 셀과 구분한다', () => {
    const { container } = render(<StateNode node={{ id: '__boundary_0', label: '시작', role: 'state' }} />);
    expect(container.firstChild).toHaveAttribute('data-node-shape', 'state-boundary');
  });
});
