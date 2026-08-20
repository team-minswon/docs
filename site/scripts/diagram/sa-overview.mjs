/**
 * SA · 시스템 전체 구성.
 *
 * 배치 규칙 — 실시간 경로는 **가로 한 줄**(사용자 → ALB → api·realtime → AI)로 두고,
 * 회의가 끝난 뒤에야 도는 조립·분석 경로는 **아래 띠**에 몰아 둔다.
 * 저장소는 왼쪽 아래, 외부 제공자는 오른쪽 끝. 그래서 가로선과 세로선이 섞이지 않는다.
 */

export default {
  id: "sa-overview",
  title: "SA · 시스템 전체 구성",
  page: { w: 1560, h: 1020 },

  groups: [
    { id: "system", label: "HeyMoa 내부", kind: "app", x: 40, y: 60, w: 1060, h: 850 },
    { id: "client-area", label: "웹 클라이언트", kind: "lane", x: 70, y: 210, w: 220, h: 250 },
    { id: "server-area", label: "서버 실행 단위", kind: "lane", x: 330, y: 110, w: 340, h: 460 },
    { id: "langgraph-runtime", label: "AI · LangGraph", kind: "lane", x: 710, y: 110, w: 340, h: 460 },
    { id: "storage-area", label: "실행 상태 저장", kind: "lane", x: 70, y: 640, w: 220, h: 230 },
    { id: "async-area", label: "회의 종료 후 조립", kind: "lane", x: 330, y: 640, w: 720, h: 230 },

    { id: "speech-area", label: "음성 처리", kind: "lane", x: 1160, y: 90, w: 340, h: 170 },
    { id: "tools-area", label: "외부 도구", kind: "lane", x: 1160, y: 290, w: 340, h: 230 },
    { id: "identity-area", label: "인증 · 메일", kind: "lane", x: 1160, y: 550, w: 340, h: 170 },
    { id: "ops-area", label: "관측", kind: "lane", x: 1160, y: 750, w: 340, h: 230 },
  ],

  nodes: [
    { id: "user", label: "사용자", icon: "users", tone: "general", parent: "client-area", x: 150, y: 250 },
    { id: "web", label: "heymoa-web", sub: "마이크 캡처 · REST · WS · SSE", kind: "app", parent: "client-area", x: 90, y: 380, w: 180, h: 56 },

    { id: "alb", label: "ALB + ACM", sub: "TLS 종료 · host routing", icon: "application_load_balancer", tone: "network", parent: "server-area", x: 360, y: 300 },
    { id: "api", label: "api", sub: "업무 규칙 · 승인 · 종료 후 workflow", icon: "fargate", tone: "compute", parent: "server-area", x: 550, y: 160 },
    { id: "realtime", label: "realtime", sub: "audio ingress · SSE fan-out", icon: "fargate", tone: "compute", parent: "server-area", x: 550, y: 320 },
    { id: "watchdog", label: "Session watchdog", sub: "미완료 session 정리", icon: "fargate", tone: "compute", parent: "server-area", x: 550, y: 470 },

    { id: "ai", label: "heymoa-ai", sub: "Agent stream · 분석 graph", icon: "fargate", tone: "compute", parent: "langgraph-runtime", x: 760, y: 160 },
    { id: "analysis-queue", label: "meeting-analysis", sub: "SQS · 화자 매핑 확정 뒤", icon: "sqs", tone: "integration", parent: "langgraph-runtime", x: 940, y: 160 },
    { id: "dlq", label: "Dead-letter queue", sub: "재시도 한도 초과", icon: "sqs", tone: "integration", parent: "langgraph-runtime", x: 940, y: 400 },

    { id: "postgres", label: "PostgreSQL", sub: "제품 상태 · checkpoint", icon: "rds", tone: "database", parent: "storage-area", x: 100, y: 690 },
    { id: "redis", label: "Redis", sub: "ticket · fan-out · 승인", icon: "elasticache_for_redis", tone: "database", parent: "storage-area", x: 210, y: 690 },

    { id: "end-queue", label: "meeting-end", sub: "SQS · 열린 실행 0", icon: "sqs", tone: "integration", parent: "async-area", x: 370, y: 690 },
    { id: "audio-assembly", label: "audio-assembly", sub: "AWS Lambda", icon: "lambda_function", tone: "compute", parent: "async-area", x: 540, y: 690 },
    { id: "s3", label: "S3", sub: "30초 segment · 합본", icon: "s3", tone: "storage", parent: "async-area", x: 710, y: 690 },
    { id: "assembly-queue", label: "audio-assembled", sub: "SQS · 조립 완료 통보", icon: "sqs", tone: "integration", parent: "async-area", x: 880, y: 690 },

    { id: "soniox", label: "Soniox", sub: "실시간 STT", kind: "external", parent: "speech-area", x: 1180, y: 126, w: 300, h: 44 },
    { id: "pyannote", label: "pyannote", sub: "종료 후 화자 분리", kind: "external", parent: "speech-area", x: 1180, y: 182, w: 300, h: 44 },
    { id: "openai", label: "OpenAI", sub: "Agent · 분석 model", kind: "external", parent: "tools-area", x: 1180, y: 326, w: 300, h: 44 },
    { id: "linear", label: "Linear", sub: "승인된 issue 쓰기", kind: "external", parent: "tools-area", x: 1180, y: 392, w: 300, h: 44 },
    { id: "github", label: "GitHub", sub: "승인된 repository 쓰기", kind: "external", parent: "tools-area", x: 1180, y: 448, w: 300, h: 44 },
    { id: "google-oauth", label: "Google OAuth2", sub: "사용자 인증", kind: "external", parent: "identity-area", x: 1180, y: 586, w: 300, h: 44 },
    { id: "ses", label: "Amazon SES", sub: "초대 · 알림 메일", kind: "external", parent: "identity-area", x: 1180, y: 642, w: 300, h: 44 },
    { id: "grafana", label: "Grafana Cloud", sub: "Collector 없이 직접 OTLP", kind: "external", parent: "ops-area", x: 1180, y: 786, w: 300, h: 44 },
    { id: "langfuse", label: "Langfuse", sub: "model 호출 · Agent trace", kind: "external", parent: "ops-area", x: 1180, y: 852, w: 300, h: 44 },
    { id: "cloudwatch", label: "CloudWatch", sub: "container · Lambda log · alarm", kind: "external", parent: "ops-area", x: 1180, y: 908, w: 300, h: 44 },
  ],

  edges: [
    { from: "user", to: "web", kind: "request", exit: "b", entry: "t" },
    { from: "web", to: "alb", label: "REST · WS · SSE", kind: "request", exit: "r", entry: "l", via: [[320, 408], [320, 330]] },
    { from: "alb", to: "api", label: "REST", kind: "request", exit: "t", entry: "l", via: [[390, 190]] },
    { from: "alb", to: "realtime", label: "WebSocket · SSE", kind: "stream", exit: "r", entry: "l", via: [[510, 330], [510, 350]] },

    { from: "api", to: "ai", label: "chat · analysis", kind: "request", exit: "r", entry: "l" },
    { from: "realtime", to: "ai", label: "Agent stream", kind: "stream", exit: "r", entry: "b", via: [[700, 350], [700, 268], [790, 268]] },
    { from: "ai", to: "api", label: "권한 검사된 context", kind: "request", exit: "t", entry: "t", via: [[790, 134], [580, 134]] },

    { from: "api", to: "redis", label: "ticket · 승인", kind: "data", exit: "l", entry: "t", via: [[522, 190], [522, 620], [240, 620]] },
    { from: "realtime", to: "redis", label: "ticket · fan-out", kind: "data", exit: "l", entry: "t", via: [[528, 350], [528, 626], [246, 626]] },
    { from: "realtime", to: "postgres", label: "session · 전사", kind: "data", exit: "l", entry: "t", via: [[534, 356], [534, 632], [130, 632]] },
    { from: "watchdog", to: "postgres", label: "끊긴 session 확인", kind: "data", exit: "l", entry: "t", via: [[310, 500], [310, 660], [124, 660]] },
    { from: "ai", to: "postgres", label: "checkpoint · 결과", kind: "data", exit: "b", entry: "r", via: [[790, 600], [316, 600], [316, 720]] },

    { from: "realtime", to: "soniox", label: "오디오 · 전사", kind: "stream", bidirectional: true, exit: "l", entry: "l", via: [[522, 350], [522, 100], [1146, 100], [1146, 148]] },
    { from: "realtime", to: "s3", label: "30초 오디오 segment", kind: "data", exit: "b", entry: "t", via: [[580, 610], [740, 610]] },

    { from: "ai", to: "openai", label: "model 요청", kind: "request", exit: "r", entry: "l", via: [[1120, 190], [1120, 348]] },
    { from: "ai", to: "linear", label: "승인된 쓰기", kind: "request", exit: "r", entry: "l", via: [[1114, 196], [1114, 414]] },
    { from: "ai", to: "github", kind: "request", exit: "r", entry: "l", via: [[1108, 202], [1108, 470]] },
    { from: "api", to: "google-oauth", label: "OAuth2", kind: "request", exit: "b", entry: "l", via: [[610, 300], [1102, 300], [1102, 608]] },
    { from: "api", to: "ses", label: "메일", kind: "request", exit: "b", entry: "l", via: [[604, 294], [1096, 294], [1096, 664]] },
    { from: "api", to: "pyannote", label: "presigned audio URL", kind: "request", exit: "t", entry: "l", via: [[586, 94], [1152, 94], [1152, 204]] },
    { from: "pyannote", to: "api", label: "서명된 webhook", kind: "event", exit: "l", entry: "t", via: [[1140, 204], [1140, 88], [592, 88]] },

    { from: "api", to: "end-queue", label: "열린 실행 0", kind: "event", exit: "b", entry: "t" },
    { from: "end-queue", to: "audio-assembly", label: "조립 요청", kind: "event" },
    { from: "audio-assembly", to: "s3", label: "GET segment · PUT 합본", kind: "data" },
    { from: "audio-assembly", to: "assembly-queue", label: "조립 완료", kind: "event", exit: "b", entry: "b", via: [[570, 800], [910, 800]] },
    { from: "assembly-queue", to: "api", label: "소비", kind: "event", exit: "t", entry: "b", via: [[910, 606], [598, 606]] },
    { from: "api", to: "analysis-queue", label: "화자 매핑 확정", kind: "event", exit: "t", entry: "t", via: [[580, 140], [970, 140]] },
    { from: "analysis-queue", to: "ai", label: "소비", kind: "event", exit: "b", entry: "r" },
    { from: "end-queue", to: "dlq", label: "재시도 한도 초과", kind: "event", exit: "t", entry: "l", via: [[400, 620], [910, 620], [910, 430]] },
    { from: "analysis-queue", to: "dlq", kind: "event", exit: "r", entry: "r", via: [[1030, 190], [1030, 430]] },

    { from: "api", to: "grafana", label: "OTLP", kind: "event", exit: "r", entry: "l", via: [[1090, 190], [1090, 808]] },
    { from: "realtime", to: "grafana", kind: "event", exit: "r", entry: "l", via: [[694, 350], [694, 596], [1084, 596], [1084, 814]] },
    { from: "ai", to: "grafana", kind: "event", exit: "b", entry: "l", via: [[820, 590], [1078, 590], [1078, 820]] },
    { from: "ai", to: "langfuse", label: "LLM trace", kind: "event", exit: "b", entry: "l", via: [[826, 584], [1072, 584], [1072, 874]] },
    { from: "audio-assembly", to: "cloudwatch", label: "log · error", kind: "event", exit: "b", entry: "l", via: [[576, 850], [1066, 850], [1066, 930]] },
    { from: "watchdog", to: "cloudwatch", label: "기동 · 비정상 종료", kind: "event", exit: "r", entry: "l", via: [[1060, 500], [1060, 936]] },
  ],
};
