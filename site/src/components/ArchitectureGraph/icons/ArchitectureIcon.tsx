import type { ComponentType } from 'react';
import {
  AppWindow, Bot, Box, Braces, CircleUserRound, Component, Database,
  FileText, Globe2, Layers3, MonitorCog, Server, Waypoints,
} from 'lucide-react';
import AwsAcm from 'aws-react-icons/icons/ArchitectureServiceAWSCertificateManager';
import AwsAlb from 'aws-react-icons/icons/ArchitectureServiceElasticLoadBalancing';
import AwsEcs from 'aws-react-icons/icons/ArchitectureServiceAmazonElasticContainerService';
import AwsRds from 'aws-react-icons/icons/ArchitectureServiceAmazonRDS';
import AwsRoute53 from 'aws-react-icons/icons/ArchitectureServiceAmazonRoute53';
import AwsS3 from 'aws-react-icons/icons/ArchitectureServiceAmazonSimpleStorageService';
import AwsSqs from 'aws-react-icons/icons/ArchitectureServiceAmazonSimpleQueueService';
import AwsVpc from 'aws-react-icons/icons/ArchitectureServiceAmazonVirtualPrivateCloud';
import AwsNatGateway from 'aws-react-icons/icons/ResourceAmazonVPCNATGateway';
import AwsLambda from 'aws-react-icons/icons/ArchitectureServiceAWSLambda';
import AwsElastiCache from 'aws-react-icons/icons/ArchitectureServiceAmazonElastiCache';
import AwsEcr from 'aws-react-icons/icons/ArchitectureServiceAmazonElasticContainerRegistry';
import AwsSecretsManager from 'aws-react-icons/icons/ArchitectureServiceAWSSecretsManager';
import AwsCloudWatch from 'aws-react-icons/icons/ArchitectureServiceAmazonCloudWatch';
import AwsIam from 'aws-react-icons/icons/ArchitectureServiceAWSIdentityandAccessManagement';
import AwsSystemsManager from 'aws-react-icons/icons/ArchitectureServiceAWSSystemsManager';
import AwsInternetGateway from 'aws-react-icons/icons/ResourceAmazonVPCInternetGateway';
import AwsVpcEndpoint from 'aws-react-icons/icons/ResourceAmazonVPCEndpoints';
import AwsEcsTask from 'aws-react-icons/icons/ResourceAmazonElasticContainerServiceTask';
import AwsSes from 'aws-react-icons/icons/ArchitectureServiceAmazonSimpleEmailService';
import type { IconName } from './registry';
import styles from '../styles.module.css';

type IconComponent = ComponentType<{ size?: number | string; 'aria-hidden'?: boolean }>;

const ICONS: Readonly<Record<IconName, IconComponent>> = {
  user: CircleUserRound,
  browser: AppWindow,
  page: FileText,
  component: Component,
  function: Braces,
  server: Server,
  ai: Bot,
  database: Database,
  queue: Layers3,
  file: Box,
  external: Globe2,
  'aws-alb': AwsAlb,
  'aws-ecs': AwsEcs,
  'aws-rds': AwsRds,
  'aws-s3': AwsS3,
  'aws-sqs': AwsSqs,
  'aws-vpc': AwsVpc,
  'aws-nat-gateway': AwsNatGateway,
  'aws-route-53': AwsRoute53,
  'aws-acm': AwsAcm,
  'aws-lambda': AwsLambda,
  'aws-elasticache': AwsElastiCache,
  'aws-ecr': AwsEcr,
  'aws-secrets-manager': AwsSecretsManager,
  'aws-cloudwatch': AwsCloudWatch,
  'aws-iam': AwsIam,
  'aws-systems-manager': AwsSystemsManager,
  'aws-internet-gateway': AwsInternetGateway,
  'aws-vpc-endpoint': AwsVpcEndpoint,
  'aws-ecs-task': AwsEcsTask,
  'aws-ses': AwsSes,
};

export default function ArchitectureIcon({
  name,
  label,
  size = 28,
}: {
  name: IconName;
  label: string;
  size?: number;
}) {
  const Icon = ICONS[name] ?? MonitorCog;
  return (
    <span className={styles.icon} role="img" aria-label={label}>
      <Icon size={size} aria-hidden />
    </span>
  );
}
