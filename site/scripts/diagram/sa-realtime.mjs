/**
 * SA · 실시간 전사 경로.
 *
 * 오디오가 브라우저에서 나와 전사와 저장소로 갈라지는 지점만 본다.
 * 위 줄은 요청·중계, 아래 줄은 저장소. 갈라지는 곳이 realtime 하나뿐이라
 * 선이 만나는 자리도 하나다.
 */
export default {
  id: "sa-realtime",
  title: "SA · 실시간 전사 경로",
  page: { w: 1300, h: 800 },

  groups: [
    { id: "vpc", label: "VPC 안", kind: "vpc", x: 320, y: 60, w: 560, h: 680 },
  ],

  nodes: [
    { id: "WEB", label: "heymoa-web", sub: "마이크 캡처 · 뷰어", kind: "app", x: 60, y: 200, w: 200, h: 56 },
    { id: "ALB", label: "ALB", sub: "host routing", icon: "application_load_balancer", tone: "network", parent: "vpc", x: 380, y: 200 },
    { id: "API", label: "api", sub: "티켓 발급", icon: "fargate", tone: "compute", parent: "vpc", x: 580, y: 110 },
    { id: "RT", label: "realtime", sub: "수신 · 중계 · 팬아웃 · 적재", icon: "fargate", tone: "compute", parent: "vpc", x: 580, y: 290 },
    { id: "SN", label: "Soniox", sub: "실시간 STT", kind: "external", x: 900, y: 280, w: 220, h: 52 },
    { id: "RED", label: "Redis", sub: "티켓 · 팬아웃", icon: "elasticache_for_redis", tone: "database", parent: "vpc", x: 380, y: 590 },
    { id: "PG", label: "PostgreSQL · heymoa", sub: "세션 · 세그먼트", icon: "rds", tone: "database", parent: "vpc", x: 610, y: 590 },
    { id: "S3", label: "S3", sub: "30초 오디오 세그먼트", icon: "s3", tone: "storage", x: 960, y: 590 },
  ],

  edges: [
    { from: "WEB", to: "ALB", label: "REST · 티켓 요청", kind: "request", exit: "rt", entry: "lt", at: -0.75 },
    { from: "WEB", to: "ALB", id: "WEB__ALB_ws", label: "STOMP over WebSocket · WebM/Opus", kind: "stream", exit: "r", entry: "l", at: -0.8 },
    { from: "WEB", to: "ALB", id: "WEB__ALB_sse", label: "SSE · 전사와 상태", kind: "stream", exit: "rb", entry: "lb", at: -0.75 },
    { from: "ALB", to: "API", kind: "request", exit: "t", entry: "l", via: [[410, 140]] },
    { from: "ALB", to: "RT", kind: "stream", exit: "b", entry: "l", via: [[410, 320]] },
    { from: "API", to: "RED", label: "티켓 발급", kind: "data", exit: "l", entry: "t", via: [[550, 140], [550, 560], [410, 560]] },
    { from: "RT", to: "RED", label: "ticket consume · fan-out", kind: "data", exit: "b", entry: "t", via: [[610, 560], [416, 560]] },
    { from: "RT", to: "PG", label: "session · segment 쓰기", kind: "data", exit: "b", entry: "t" },
    { from: "RT", to: "S3", label: "S3 PUT · 30초 세그먼트", kind: "data", exit: "b", entry: "t", via: [[616, 566], [990, 566]] },
    { from: "RT", to: "SN", label: "WebSocket · audio relay", kind: "stream", exit: "r", entry: "l", at: -0.3 },
    { from: "SN", to: "RT", label: "interim · final transcript", kind: "event", exit: "l", entry: "r", at: 0.3, via: [[920, 306], [920, 340], [700, 340]] },
  ],
};
