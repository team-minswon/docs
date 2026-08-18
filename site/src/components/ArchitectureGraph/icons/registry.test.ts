import { describe, expect, it } from 'vitest';
import type { DiagramNode } from '../../../graphs/schema';
import { iconForNode } from './registry';

const node = (id: string, label: string, role: DiagramNode['role']): DiagramNode => ({ id, label, role });

describe('iconForNode', () => {
  it.each([
    [node('RDS', 'RDS PostgreSQL', 'data'), 'deployment', 'aws-rds'],
    [node('S3', 'S3', 'data'), 'deployment', 'aws-s3'],
    [node('SQS', 'SQS', 'queue'), 'deployment', 'aws-sqs'],
    [node('ALB', 'ALB + ACM', 'edge'), 'deployment', 'aws-alb'],
    [node('DB', 'PostgreSQL', 'data'), 'runtime', 'database'],
    [node('WEB', '브라우저', 'web'), 'runtime', 'browser'],
    [node('Q', '잡 큐', 'queue'), 'runtime', 'queue'],
    [node('PAGE', '프로젝트', 'page'), 'information', 'page'],
    [node('DATA_A', 'private data · RDS 인스턴스', 'data'), 'deployment', 'aws-rds'],
    [node('PUBA', 'public 서브넷 · NAT GW', 'edge'), 'deployment', 'aws-nat-gateway'],
    [node('APP', 'private app · ECS Fargate', 'service'), 'deployment', 'aws-ecs'],
    [node('audio-assembly', 'audio-assembly · AWS Lambda', 'service'), 'runtime', 'aws-lambda'],
    [node('redis-a', 'ElastiCache Redis · node A', 'data'), 'deployment', 'aws-elasticache'],
    [node('ecr', 'ECR', 'service'), 'deployment', 'aws-ecr'],
    [node('secrets', 'Secrets Manager', 'service'), 'deployment', 'aws-secrets-manager'],
    [node('cloudwatch', 'CloudWatch', 'service'), 'deployment', 'aws-cloudwatch'],
    [node('iam', 'IAM task role', 'service'), 'deployment', 'aws-iam'],
    [node('ssm', 'SSM · ECS Exec', 'service'), 'deployment', 'aws-systems-manager'],
    [node('ses', 'Amazon SES', 'service'), 'deployment', 'aws-ses'],
    [node('igw', 'Internet Gateway', 'edge'), 'deployment', 'aws-internet-gateway'],
    [node('s3-endpoint', 'S3 Gateway Endpoint', 'edge'), 'deployment', 'aws-vpc-endpoint'],
  ] as const)('%s에 맞는 아이콘을 고른다', (input, view, expected) => {
    expect(iconForNode(input, view)).toBe(expected);
  });
});
