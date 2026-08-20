/**
 * CA · 외부 진입과 외부 연결.
 *
 * 들어오는 길(왼쪽 → 오른쪽)과 나가는 길(아래 → 인터넷)을 층으로 나눈다.
 * 엣지 → app 층 → data 층은 아래로 내려가고, 외부로 나가는 것은 전부 NAT 한 점으로 모은다.
 */
export default {
  id: "ca-connectivity",
  title: "CA · 외부 진입과 외부 연결",
  page: { w: 1340, h: 940 },

  groups: [
    { id: "outside", label: "VPC 밖에서 들어오는 쪽 · 운영 주체", kind: "lane", x: 40, y: 80, w: 260, h: 560 },
    { id: "vpc", label: "VPC", kind: "vpc", x: 330, y: 60, w: 700, h: 700 },
    { id: "edge", label: "엣지 · public 층", kind: "public", x: 360, y: 120, w: 300, h: 320 },
    { id: "appt", label: "app 층 · private", kind: "private", x: 700, y: 120, w: 300, h: 320 },
    { id: "datt", label: "data 층 · private", kind: "private", x: 700, y: 480, w: 300, h: 220 },
    { id: "egress", label: "나가는 길", kind: "public", x: 360, y: 480, w: 300, h: 220 },
  ],

  nodes: [
    { id: "U", label: "사용자", icon: "users", tone: "general", parent: "outside", x: 90, y: 130 },
    { id: "PY", label: "pyannote", sub: "배포 webhook", kind: "external", parent: "outside", x: 70, y: 260, w: 190, h: 48 },
    { id: "OPS", label: "운영자", icon: "user", tone: "general", parent: "outside", x: 135, y: 370 },

    { id: "CF", label: "Cloudflare", sub: "API 호스트 프록시", kind: "vendor", parent: "edge", x: 385, y: 180, w: 190, h: 52 },
    { id: "ALB", label: "ALB", sub: "TLS 종료 · host routing", icon: "application_load_balancer", tone: "network", parent: "edge", x: 560, y: 300 },

    { id: "API", label: "api", icon: "fargate", tone: "compute", parent: "appt", x: 740, y: 170 },
    { id: "RT", label: "realtime", icon: "fargate", tone: "compute", parent: "appt", x: 900, y: 170 },
    { id: "AI", label: "ai", icon: "fargate", tone: "compute", parent: "appt", x: 820, y: 310 },

    { id: "RDS", label: "RDS", sub: "업무 · AI 데이터", icon: "rds", tone: "database", parent: "datt", x: 760, y: 540 },
    { id: "RED", label: "Redis", sub: "실행 상태", icon: "elasticache_for_redis", tone: "database", parent: "datt", x: 900, y: 540 },

    { id: "VPE", label: "S3 Gateway Endpoint", icon: "endpoint", tone: "network", parent: "egress", x: 400, y: 540 },
    { id: "NATG", label: "NAT Gateway", sub: "outbound 전용", icon: "nat_gateway", tone: "network", parent: "egress", x: 560, y: 540 },

    { id: "S3", label: "S3", sub: "리전 서비스", icon: "s3", tone: "storage", x: 1090, y: 540 },
    { id: "NET", label: "인터넷", sub: "외부 vendor · 리전 서비스", kind: "external", x: 1080, y: 800, w: 230, h: 52 },
    { id: "APPT", label: "ECS 애플리케이션 서비스", sub: "SSM 접속 · 인바운드 포트 없음", icon: "ecs", tone: "compute", parent: "outside", x: 135, y: 500 },
  ],

  edges: [
    { from: "U", to: "CF", label: "API 호스트", kind: "request", exit: "r", entry: "l" },
    { from: "CF", to: "ALB", label: "프록시", kind: "request", exit: "b", entry: "l", via: [[430, 330]] },
    { from: "U", to: "ALB", label: "실시간 호스트 · DNS 프록시 없음", kind: "stream", exit: "r", entry: "l", at: -0.55, via: [[318, 160], [318, 344], [516, 344]] },
    { from: "PY", to: "ALB", label: "서명된 webhook", kind: "event", exit: "r", entry: "l", at: -0.5, via: [[326, 284], [326, 352], [524, 352]] },

    { from: "ALB", to: "API", label: "REST", kind: "request", exit: "t", entry: "l", via: [[590, 200]] },
    { from: "ALB", to: "RT", label: "WebSocket · SSE", kind: "stream", exit: "t", entry: "t", via: [[596, 150], [930, 150]] },
    { from: "API", to: "AI", label: "API 요청", kind: "request", exit: "b", entry: "l", via: [[770, 340]] },
    { from: "RT", to: "AI", label: "응답 중계", kind: "stream", exit: "b", entry: "r", via: [[930, 340]] },

    { from: "API", to: "RDS", label: "업무 데이터", kind: "data", exit: "l", entry: "t", via: [[716, 200], [716, 510], [790, 510]] },
    { from: "RT", to: "RDS", kind: "data", exit: "r", entry: "t", via: [[984, 200], [984, 504], [796, 504]] },
    { from: "AI", to: "RDS", label: "AI 데이터", kind: "data", exit: "b", entry: "t" },
    { from: "API", to: "RED", label: "실행 상태", kind: "data", exit: "b", entry: "t", at: 0.4, via: [[770, 460], [930, 460]] },

    { from: "RT", to: "VPE", label: "S3 Gateway Endpoint", kind: "data", exit: "l", entry: "t", at: 0.85, via: [[684, 200], [684, 466], [430, 466]] },
    { from: "VPE", to: "S3", label: "private route", kind: "data", exit: "b", entry: "b", via: [[430, 730], [1120, 730]] },

    { from: "RT", to: "NATG", label: "Soniox 전사", kind: "request", exit: "b", entry: "t", at: 0.6, via: [[930, 450], [676, 450], [676, 500], [590, 500]] },
    { from: "API", to: "NATG", label: "pyannote · SES", kind: "request", exit: "l", entry: "t", at: 0.8, via: [[710, 194], [710, 472], [584, 472]] },
    { from: "AI", to: "NATG", label: "OpenAI · Linear · GitHub", kind: "request", exit: "l", entry: "r", at: 0.7, via: [[670, 340], [670, 570]] },
    { from: "APPT", to: "NATG", label: "관측 · 기동 · 작업 큐", kind: "dependency", exit: "r", entry: "l", at: -0.5, via: [[336, 530], [336, 604], [530, 604]] },
    { from: "NATG", to: "NET", kind: "request", exit: "b", entry: "l", via: [[590, 826]] },

    { from: "OPS", to: "APPT", label: "SSM 접속", kind: "dependency", exit: "b", entry: "t" },
  ],
};
