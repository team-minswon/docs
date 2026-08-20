/**
 * CA · AWS 목표 구성.
 *
 * 배치 규칙 — 방향을 하나씩 정해 두면 선이 겹칠 자리가 남지 않는다.
 *   들어오는 트래픽은 **왼쪽 위**에서 들어와 아래로 떨어진다 (사용자 → IGW → ALB → task).
 *   나가는 트래픽은 **오른쪽으로** 빠진다 (task → NAT → 외부 제공자).
 *   비동기·배포·운영은 **VPC 아래 리전 서비스 띠**에 두고 위아래로만 잇는다.
 *   AZ 는 나란한 두 기둥이고, 서브넷은 public → app → data 로 내려간다.
 *
 * AZ A 와 B 는 구성이 같다. 같은 뜻의 선이 여섯 개씩 생기므로 **라벨은 한 번만** 붙인다.
 */

/** AZ 하나의 내부 x 좌표. 서브넷 폭과 아이콘 세 칸이 여기서 나온다. */
const AZ = (x) => ({ box: x, sub: x + 20, n1: x + 55, n2: x + 225, n3: x + 395 });
const A = AZ(425);
const B = AZ(1005);

const Y = {
  gw: 195,
  pubTop: 355,
  pub: 375,
  appTop: 505,
  app: 525,
  dataTop: 665,
  data: 685,
};
const SUBNET_W = 460;

export default {
  id: "ca-overview",
  title: "CA · AWS 목표 구성",
  page: { w: 1990, h: 1470 },

  groups: [
    { id: "g-entry", label: "진입", kind: "lane" },
    { id: "g-ops-in", label: "배포 · 운영 주체", kind: "lane" },
    { id: "g-speech", label: "음성 처리", kind: "lane" },
    { id: "g-tools", label: "모델 · 이슈 트래커", kind: "lane" },
    { id: "g-idp", label: "인증", kind: "lane" },
    { id: "g-obs", label: "관측", kind: "lane" },

    { id: "aws", label: "AWS Cloud", kind: "cloud", x: 340, y: 60, w: 1300, h: 1350 },
    { id: "region", label: "Region · ap-northeast-2", kind: "region", parent: "aws", x: 366, y: 104, w: 1240, h: 1270 },

    { id: "vpc", label: "VPC", kind: "vpc", parent: "region", x: 396, y: 150, w: 1180, h: 830 },
    { id: "az-a", label: "가용 영역 A", kind: "az", parent: "vpc", x: A.box, y: 330, w: 500, h: 490 },
    { id: "pub-a", label: "Public subnet A", kind: "public", parent: "az-a", x: A.sub, y: Y.pubTop, w: SUBNET_W, h: 120 },
    { id: "app-a", label: "Private app subnet A", kind: "private", parent: "az-a", x: A.sub, y: Y.appTop, w: SUBNET_W, h: 130 },
    { id: "data-a", label: "Private data subnet A", kind: "private", parent: "az-a", x: A.sub, y: Y.dataTop, w: SUBNET_W, h: 130 },
    { id: "az-b", label: "가용 영역 B", kind: "az", parent: "vpc", x: B.box, y: 330, w: 500, h: 490 },
    { id: "pub-b", label: "Public subnet B", kind: "public", parent: "az-b", x: B.sub, y: Y.pubTop, w: SUBNET_W, h: 120 },
    { id: "app-b", label: "Private app subnet B", kind: "private", parent: "az-b", x: B.sub, y: Y.appTop, w: SUBNET_W, h: 130 },
    { id: "data-b", label: "Private data subnet B", kind: "private", parent: "az-b", x: B.sub, y: Y.dataTop, w: SUBNET_W, h: 130 },

    { id: "regional", label: "리전 서비스 · VPC 밖", kind: "plain", parent: "region", x: 420, y: 1020, w: 1120, h: 320 },
    { id: "async", label: "비동기 처리 · 회의 종료 뒤", kind: "lane", parent: "regional", x: 444, y: 1058, w: 500, h: 130 },
    { id: "delivery", label: "배포 제어", kind: "lane", parent: "regional", x: 1004, y: 1058, w: 500, h: 130 },
    { id: "runtime", label: "운영 · 관측 · 보안 · 메일", kind: "lane", parent: "regional", x: 444, y: 1218, w: 1060, h: 100 },
  ],

  nodes: [
    { id: "user", label: "사용자", icon: "users", tone: "general", parent: "g-entry", x: 130, y: 100 },
    { id: "cloudflare", label: "Cloudflare", sub: "REST host proxy", kind: "vendor", parent: "g-entry", x: 60, y: 230, w: 220, h: 48 },
    { id: "vercel", label: "Vercel · Next.js", sub: "heymoa-web 배포", kind: "vendor", parent: "g-entry", x: 60, y: 296, w: 220, h: 48 },

    { id: "github-actions", label: "GitHub Actions", sub: "OIDC · image build · deploy", kind: "external", parent: "g-ops-in", x: 60, y: 1090, w: 220, h: 48 },
    { id: "operator", label: "운영자", icon: "user", tone: "general", parent: "g-ops-in", x: 130, y: 1190 },

    { id: "soniox", label: "Soniox", sub: "실시간 STT", kind: "external", parent: "g-speech", x: 1700, y: 210, w: 230, h: 48 },
    { id: "pyannote", label: "pyannote", sub: "speaker diarization", kind: "external", parent: "g-speech", x: 1700, y: 276, w: 230, h: 48 },
    { id: "openai", label: "OpenAI", sub: "model API", kind: "external", parent: "g-tools", x: 1700, y: 420, w: 230, h: 48 },
    { id: "linear", label: "Linear", sub: "승인 후 issue 쓰기", kind: "external", parent: "g-tools", x: 1700, y: 486, w: 230, h: 48 },
    { id: "github", label: "GitHub", sub: "승인 후 repository 쓰기", kind: "external", parent: "g-tools", x: 1700, y: 552, w: 230, h: 48 },
    { id: "google-oauth", label: "Google OAuth", sub: "로그인 · 연동 인증", kind: "external", parent: "g-idp", x: 1700, y: 700, w: 230, h: 48 },
    { id: "grafana", label: "Grafana Cloud", sub: "metric · trace", kind: "external", parent: "g-obs", x: 1700, y: 1060, w: 230, h: 48 },
    { id: "langfuse", label: "Langfuse", sub: "LLM · Agent trace", kind: "external", parent: "g-obs", x: 1700, y: 1126, w: 230, h: 48 },

    { id: "igw", label: "Internet Gateway", icon: "internet_gateway", tone: "network", parent: "vpc", x: 430, y: Y.gw },
    { id: "alb", label: "ALB", sub: "ACM 인증서 · TLS 종료", icon: "application_load_balancer", tone: "network", parent: "vpc", x: 760, y: Y.gw },

    { id: "nat-a", label: "NAT Gateway A", icon: "nat_gateway", tone: "network", parent: "pub-a", x: A.n3, y: Y.pub },
    { id: "api-a", label: "api task A", sub: "Spring Boot", icon: "fargate", tone: "compute", parent: "app-a", x: A.n1, y: Y.app },
    { id: "realtime-a", label: "realtime task A", sub: "Spring Boot", icon: "fargate", tone: "compute", parent: "app-a", x: A.n2, y: Y.app },
    { id: "ai-a", label: "ai task A", sub: "FastAPI · LangGraph", icon: "fargate", tone: "compute", parent: "app-a", x: A.n3, y: Y.app },
    { id: "rds-writer", label: "RDS writer", sub: "Multi-AZ primary", icon: "rds", tone: "database", parent: "data-a", x: A.n1, y: Y.data },
    { id: "redis-a", label: "Redis node A", icon: "elasticache_for_redis", tone: "database", parent: "data-a", x: A.n3, y: Y.data },

    { id: "nat-b", label: "NAT Gateway B", icon: "nat_gateway", tone: "network", parent: "pub-b", x: B.n3, y: Y.pub },
    { id: "api-b", label: "api task B", sub: "Spring Boot", icon: "fargate", tone: "compute", parent: "app-b", x: B.n1, y: Y.app },
    { id: "realtime-b", label: "realtime task B", sub: "Spring Boot", icon: "fargate", tone: "compute", parent: "app-b", x: B.n2, y: Y.app },
    { id: "ai-b", label: "ai task B", sub: "FastAPI · LangGraph", icon: "fargate", tone: "compute", parent: "app-b", x: B.n3, y: Y.app },
    { id: "rds-standby", label: "RDS standby", sub: "동기 대기", icon: "rds", tone: "database", parent: "data-b", x: B.n1, y: Y.data },
    { id: "redis-b", label: "Redis node B", icon: "elasticache_for_redis", tone: "database", parent: "data-b", x: B.n3, y: Y.data },

    { id: "s3-endpoint", label: "S3 Gateway Endpoint", icon: "endpoint", tone: "network", parent: "vpc", x: 935, y: 845 },

    { id: "sqs", label: "Amazon SQS", icon: "sqs", tone: "integration", parent: "async", x: 480, y: 1085 },
    { id: "audio-assembly", label: "audio-assembly", sub: "AWS Lambda", icon: "lambda_function", tone: "compute", parent: "async", x: 650, y: 1085 },
    { id: "s3", label: "Amazon S3", icon: "s3", tone: "storage", parent: "async", x: 820, y: 1085 },

    { id: "ecr", label: "Amazon ECR", icon: "ecr", tone: "compute", parent: "delivery", x: 1040, y: 1085 },
    { id: "ecs", label: "Amazon ECS", icon: "ecs", tone: "compute", parent: "delivery", x: 1210, y: 1085 },
    { id: "iam", label: "AWS IAM", icon: "identity_and_access_management", tone: "security", parent: "delivery", x: 1380, y: 1085 },

    { id: "secrets", label: "Secrets Manager", icon: "secrets_manager", tone: "security", parent: "runtime", x: 480, y: 1232, w: 44, h: 44 },
    { id: "cloudwatch", label: "CloudWatch", icon: "cloudwatch", tone: "management", parent: "runtime", x: 690, y: 1232, w: 44, h: 44 },
    { id: "ssm", label: "Systems Manager", icon: "systems_manager", tone: "management", parent: "runtime", x: 900, y: 1232, w: 44, h: 44 },
    { id: "acm", label: "Certificate Manager", icon: "certificate_manager", tone: "security", parent: "runtime", x: 1110, y: 1232, w: 44, h: 44 },
    { id: "ses", label: "Amazon SES", icon: "simple_email_service", tone: "integration", parent: "runtime", x: 1320, y: 1232, w: 44, h: 44 },
  ],

  edges: [
    { from: "user", to: "vercel", label: "web", kind: "request" },
    { from: "vercel", to: "cloudflare", label: "REST host", kind: "request" },
    { from: "cloudflare", to: "igw", label: "프록시", kind: "request", at: -0.4 },
    { from: "user", to: "igw", label: "realtime host", kind: "stream", exit: "r", entry: "t", at: -0.5 },
    { from: "igw", to: "alb", label: "HTTPS", kind: "request" },

    { from: "alb", to: "api-a", label: "api 대상 그룹", kind: "request", exit: "b", entry: "t", at: -0.5 },
    { from: "alb", to: "realtime-a", label: "realtime 대상 그룹", kind: "stream", exit: "b", entry: "t", at: 0.4 },
    { from: "alb", to: "api-b", kind: "request", exit: "r", entry: "t", via: [[1060, 225]] },
    { from: "alb", to: "realtime-b", kind: "stream", exit: "r", entry: "t", via: [[1235, 240]] },

    { from: "api-a", to: "ai-a", label: "내부 요청", kind: "request", exit: "rt", entry: "lt" },
    { from: "realtime-a", to: "ai-a", label: "Agent 스트림", kind: "stream", exit: "rb", entry: "lb" },
    { from: "api-b", to: "ai-b", kind: "request", exit: "rt", entry: "lt" },
    { from: "realtime-b", to: "ai-b", kind: "stream", exit: "rb", entry: "lb" },

    { from: "api-a", to: "rds-writer", label: "읽기 · 쓰기", kind: "data", exit: "b", entry: "t" },
    { from: "api-b", to: "rds-writer", label: "읽기 · 쓰기", kind: "data", exit: "b", entry: "b", at: -0.8, via: [[1050, 634], [962, 634], [962, 775], [512, 775]] },
    { from: "rds-writer", to: "rds-standby", label: "동기 복제", kind: "data", exit: "r", entry: "l", via: [[948, 715]] },
    { from: "rds-standby", to: "rds-writer", label: "자동 장애 조치", kind: "event", exit: "b", entry: "bl", via: [[1060, 805], [488, 805]] },
    { from: "realtime-a", to: "redis-a", label: "티켓 · 팬아웃", kind: "data", exit: "b", entry: "t" },
    { from: "realtime-b", to: "redis-b", kind: "data", exit: "b", entry: "t" },

    { from: "realtime-a", to: "s3-endpoint", label: "private route", kind: "data", exit: "br", entry: "l", at: 0.6, via: [[860, 875]] },
    { from: "realtime-b", to: "s3-endpoint", kind: "data", exit: "bl", entry: "r", via: [[1200, 875]] },
    { from: "s3-endpoint", to: "s3", label: "Gateway Endpoint", kind: "data", exit: "b", entry: "t" },

    { from: "api-a", to: "nat-a", label: "outbound 전용", kind: "request", exit: "t", entry: "bl", at: 0.45 },
    { from: "realtime-a", to: "nat-a", kind: "stream", exit: "t", entry: "b" },
    { from: "ai-a", to: "nat-a", kind: "request", exit: "t", entry: "br" },
    { from: "api-b", to: "nat-b", kind: "request", exit: "t", entry: "bl" },
    { from: "realtime-b", to: "nat-b", kind: "stream", exit: "t", entry: "b" },
    { from: "ai-b", to: "nat-b", kind: "request", exit: "t", entry: "br" },

    { from: "nat-b", to: "soniox", label: "STT 스트림", kind: "stream", exit: "r", entry: "l", via: [[1620, 405], [1620, 234]] },
    { from: "nat-a", to: "pyannote", label: "화자 분리", kind: "request", exit: "t", entry: "l", via: [[850, 296], [1662, 296]] },
    { from: "nat-a", to: "openai", label: "model API", kind: "request", exit: "r", entry: "l", via: [[962, 396], [962, 444], [1662, 444]] },
    { from: "nat-a", to: "linear", label: "승인 후 쓰기", kind: "request", exit: "r", entry: "l", at: 0.8, via: [[956, 402], [956, 510], [1656, 510]] },
    { from: "nat-b", to: "github", kind: "request", exit: "r", entry: "l", via: [[1614, 411], [1614, 576]] },
    { from: "nat-a", to: "google-oauth", label: "OAuth", kind: "request", exit: "r", entry: "l", via: [[950, 408], [950, 724], [1650, 724]] },
    { from: "nat-a", to: "ses", label: "invitation 메일", kind: "request", exit: "b", entry: "t", via: [[875, 480], [1342, 480], [1342, 1204]] },

    { from: "api-a", to: "sqs", label: "meeting-end · meeting-analysis", kind: "event", exit: "l", entry: "t", at: -0.75, via: [[408, 555], [408, 1004], [510, 1004]] },
    { from: "sqs", to: "audio-assembly", label: "meeting-end", kind: "event" },
    { from: "audio-assembly", to: "s3", label: "GET 세그먼트 · PUT 합본", kind: "data", at: 0.25 },
    { from: "audio-assembly", to: "sqs", label: "audio-assembled", kind: "event", exit: "t", entry: "t", via: [[680, 1068], [510, 1068]] },
    { from: "sqs", to: "ai-a", label: "meeting-analysis", kind: "event", exit: "t", entry: "b", at: 0.7, via: [[490, 996], [850, 996]] },
    { from: "sqs", to: "api-a", label: "audio-assembled", kind: "event", exit: "l", entry: "bl", at: 0.8, via: [[416, 1012], [416, 640], [470, 640]] },

    { from: "github-actions", to: "iam", label: "OIDC assume role", kind: "dependency", exit: "r", entry: "t", at: 0.6, via: [[364, 1052], [1410, 1052]] },
    { from: "github-actions", to: "ecr", label: "image push", kind: "event", exit: "r", entry: "t", at: 0.6, via: [[352, 1040], [1070, 1040]] },
    { from: "github-actions", to: "ecs", label: "task definition · service 갱신", kind: "event", exit: "r", entry: "t", at: 0.55, via: [[358, 1046], [1240, 1046]] },
    { from: "ecr", to: "ecs", label: "image source", kind: "dependency" },
    { from: "iam", to: "ecs", label: "deploy · execution · task role", kind: "dependency", exit: "t", entry: "t", via: [[1410, 1068], [1240, 1068]] },
    { from: "secrets", to: "ecs", label: "기동 시 secret 주입", kind: "dependency", exit: "t", entry: "b", via: [[502, 1204], [1240, 1204]] },
    { from: "acm", to: "alb", label: "TLS 인증서", kind: "dependency", exit: "r", entry: "r", via: [[1560, 1254], [1560, 225]] },

    { from: "ecs", to: "app-a", label: "롤링 교체", kind: "event", exit: "l", entry: "b", at: 0.6, via: [[990, 1076], [990, 660], [675, 660]] },
    { from: "ecs", to: "app-b", label: "롤링 교체", kind: "event", exit: "t", entry: "b", via: [[1240, 1040], [1255, 1040], [1255, 660]] },

    { from: "operator", to: "ssm", label: "운영 접근", kind: "request", exit: "r", entry: "b", via: [[922, 1332]] },
    { from: "ssm", to: "ecs", label: "ECS Exec", kind: "request", exit: "t", entry: "b", via: [[922, 1196], [1234, 1196]] },

    { from: "api-a", to: "cloudwatch", label: "컨테이너 로그", kind: "event", exit: "l", entry: "l", at: -0.85, via: [[400, 565], [400, 1254]] },
    { from: "audio-assembly", to: "cloudwatch", label: "함수 로그", kind: "event", exit: "b", entry: "t" },

    { from: "api-a", to: "grafana", label: "직접 OTLP", kind: "event", exit: "l", entry: "l", at: 0.85, via: [[386, 545], [386, 1002], [1662, 1002], [1662, 1084]] },
    { from: "ai-a", to: "grafana", kind: "event", exit: "r", entry: "l", via: [[944, 555], [944, 996], [1668, 996], [1668, 1078]] },
    { from: "ai-a", to: "langfuse", label: "LLM trace", kind: "event", exit: "r", entry: "l", at: 0.92, via: [[952, 562], [952, 990], [1674, 990], [1674, 1150]] },
  ],

  notes: [
    { id: "note-az", label: "가용 영역 B 도 같은 구성이다.\n리전 서비스·외부 제공자로 가는 경로는 A 와 같아 한 번만 그렸다.", x: 1060, y: 862, w: 460, h: 40, align: "left" },
  ],
};
