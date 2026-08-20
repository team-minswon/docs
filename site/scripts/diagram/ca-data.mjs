/**
 * CA · 데이터가 머무는 곳.
 *
 * 왼쪽이 데이터를 만지는 실행 단위, 오른쪽이 저장소다.
 * 경로가 세 가지(VPC 안 직접, Gateway Endpoint, NAT)라서 세로로 층을 나눈다.
 */
export default {
  id: "ca-data",
  title: "CA · 데이터가 머무는 곳",
  page: { w: 1200, h: 820 },

  groups: [
    { id: "vpc", label: "VPC 안", kind: "vpc", x: 60, y: 60, w: 420, h: 520 },
    { id: "regional", label: "리전 서비스 · VPC 밖", kind: "plain", x: 760, y: 60, w: 380, h: 680 },
  ],

  nodes: [
    { id: "API", label: "api", icon: "fargate", tone: "compute", parent: "vpc", x: 110, y: 120 },
    { id: "RT", label: "realtime", icon: "fargate", tone: "compute", parent: "vpc", x: 110, y: 260 },
    { id: "AI", label: "ai", icon: "fargate", tone: "compute", parent: "vpc", x: 110, y: 400 },
    { id: "RDS", label: "RDS PostgreSQL", sub: "Multi-AZ · heymoa · heymoa_ai", icon: "rds", tone: "database", parent: "vpc", x: 340, y: 120 },
    { id: "RED", label: "ElastiCache Redis", icon: "elasticache_for_redis", tone: "database", parent: "vpc", x: 340, y: 300 },
    { id: "VPE", label: "S3 Gateway Endpoint", sub: "라우팅 테이블 항목", icon: "endpoint", tone: "network", x: 600, y: 240 },
    { id: "NAT", label: "NAT Gateway", sub: "outbound 전용", icon: "nat_gateway", tone: "network", x: 600, y: 440 },
    { id: "WK", label: "조립 함수", sub: "AWS Lambda · VPC 밖", icon: "lambda_function", tone: "compute", parent: "regional", x: 810, y: 600 },
    { id: "S3", label: "S3", sub: "세그먼트 · 합본", icon: "s3", tone: "storage", parent: "regional", x: 810, y: 120 },
    { id: "SQS", label: "SQS", sub: "회의 종료 뒤 작업", icon: "sqs", tone: "integration", parent: "regional", x: 1010, y: 120 },
  ],

  edges: [
    { from: "API", to: "RDS", label: "heymoa", kind: "data", exit: "r", entry: "l" },
    { from: "RT", to: "RDS", label: "heymoa", kind: "data", exit: "r", entry: "b", at: -0.6, via: [[300, 290], [300, 214], [370, 214]] },
    { from: "AI", to: "RDS", label: "heymoa_ai", kind: "data", exit: "r", entry: "bl", at: -0.75, via: [[290, 430], [290, 226], [358, 226]] },
    { from: "API", to: "RED", kind: "data", exit: "b", entry: "l", via: [[140, 340], [310, 340], [310, 330]] },
    { from: "RT", to: "RED", kind: "data", exit: "r", entry: "l" },

    { from: "RT", to: "VPE", label: "private route", kind: "data", exit: "t", entry: "l", via: [[140, 230], [540, 230], [540, 270]] },
    { from: "VPE", to: "S3", label: "Gateway Endpoint", kind: "data", exit: "r", entry: "l", via: [[720, 270], [720, 150]] },
    { from: "WK", to: "S3", label: "direct AWS API", kind: "data", exit: "t", entry: "b", via: [[840, 560], [840, 226]] },
    { from: "WK", to: "SQS", label: "소비 · 발행", kind: "event", exit: "r", entry: "b", via: [[1040, 630]] },
    { from: "WK", to: "RDS", label: "잡 행만", kind: "data", exit: "l", entry: "b", at: -0.4, via: [[700, 630], [700, 520], [382, 520], [382, 226]] },

    { from: "API", to: "NAT", label: "발행 · 소비", kind: "request", exit: "b", entry: "l", via: [[146, 500], [546, 500], [546, 470]] },
    { from: "AI", to: "NAT", label: "소비", kind: "request", exit: "r", entry: "l", via: [[560, 430], [560, 464]] },
    { from: "NAT", to: "SQS", kind: "request", exit: "r", entry: "b", via: [[1046, 470]] },
  ],
};
