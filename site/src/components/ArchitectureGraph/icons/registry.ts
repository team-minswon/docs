import type { DiagramNode } from '../../../graphs/schema';
import type { DiagramView } from '../../../graphs/view';

export type IconName =
  | 'user' | 'browser' | 'page' | 'component' | 'function'
  | 'server' | 'ai' | 'database' | 'queue' | 'file' | 'external'
  | 'aws-alb' | 'aws-ecs' | 'aws-rds' | 'aws-s3' | 'aws-sqs'
  | 'aws-vpc' | 'aws-nat-gateway' | 'aws-route-53' | 'aws-acm'
  | 'aws-lambda' | 'aws-elasticache' | 'aws-ecr' | 'aws-secrets-manager'
  | 'aws-cloudwatch' | 'aws-iam' | 'aws-systems-manager'
  | 'aws-internet-gateway' | 'aws-vpc-endpoint' | 'aws-ecs-task' | 'aws-ses';

const AWS_IDS: Readonly<Record<string, IconName>> = {
  ALB: 'aws-alb',
  ACM: 'aws-acm',
  ECS: 'aws-ecs',
  RDS: 'aws-rds',
  S3: 'aws-s3',
  SQS: 'aws-sqs',
  QD: 'aws-sqs',
  QM: 'aws-sqs',
  QA: 'aws-sqs',
  NAT: 'aws-nat-gateway',
  NATG: 'aws-nat-gateway',
  VPC: 'aws-vpc',
  R53: 'aws-route-53',
  'AUDIO-ASSEMBLY': 'aws-lambda',
  'REDIS-A': 'aws-elasticache',
  'REDIS-B': 'aws-elasticache',
  ECR: 'aws-ecr',
  SECRETS: 'aws-secrets-manager',
  CLOUDWATCH: 'aws-cloudwatch',
  IAM: 'aws-iam',
  SSM: 'aws-systems-manager',
  SES: 'aws-ses',
  IGW: 'aws-internet-gateway',
  'S3-ENDPOINT': 'aws-vpc-endpoint',
  'API-A': 'aws-ecs-task',
  'API-B': 'aws-ecs-task',
  'REALTIME-A': 'aws-ecs-task',
  'REALTIME-B': 'aws-ecs-task',
  'AI-A': 'aws-ecs-task',
  'AI-B': 'aws-ecs-task',
};

const AWS_LABELS: ReadonlyArray<[RegExp, IconName]> = [
  [/Gateway Endpoint/i, 'aws-vpc-endpoint'],
  [/Internet Gateway/i, 'aws-internet-gateway'],
  [/Secrets Manager/i, 'aws-secrets-manager'],
  [/Systems Manager|\bSSM\b/i, 'aws-systems-manager'],
  [/CloudWatch/i, 'aws-cloudwatch'],
  [/Amazon SES|Simple Email Service/i, 'aws-ses'],
  [/ElastiCache/i, 'aws-elasticache'],
  [/AWS Lambda|\bLambda\b/i, 'aws-lambda'],
  [/\bECR\b/i, 'aws-ecr'],
  [/\bIAM\b/i, 'aws-iam'],
  [/ECS task/i, 'aws-ecs-task'],
  [/\bALB\b|load balancer/i, 'aws-alb'],
  [/\bECS\b|Fargate/i, 'aws-ecs'],
  [/\bRDS\b/i, 'aws-rds'],
  [/\bS3\b/i, 'aws-s3'],
  [/\bSQS\b/i, 'aws-sqs'],
  [/\bNAT(?:\s+GW|\s+Gateway)?\b/i, 'aws-nat-gateway'],
  [/Route\s*53/i, 'aws-route-53'],
  [/\bVPC\b/i, 'aws-vpc'],
  [/\bACM\b/i, 'aws-acm'],
];

const ROLE_ICONS: Readonly<Record<DiagramNode['role'], IconName>> = {
  person: 'user', web: 'browser', edge: 'external', service: 'server', ai: 'ai',
  data: 'database', queue: 'queue', external: 'external', state: 'component',
  page: 'page', component: 'component', function: 'function', unknown: 'component',
};

export function iconForNode(node: DiagramNode, view: DiagramView): IconName {
  const awsIcon = AWS_IDS[node.id.toUpperCase()];
  if (awsIcon) return awsIcon;
  const labelIcon = AWS_LABELS.find(([pattern]) => pattern.test(node.label))?.[1];
  if (labelIcon) return labelIcon;
  return ROLE_ICONS[node.role];
}
