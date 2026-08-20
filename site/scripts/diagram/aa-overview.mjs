/**
 * AA · 애플리케이션 전체 구성.
 *
 * 배치 규칙 — **모듈을 가로 한 줄로 세우고, 그 모듈이 부르는 것을 바로 아래에 둔다.**
 *
 * 모듈을 세로로 쌓으면 위아래 여백이 하나뿐이라, 가운데 모듈이 무언가를 부를 때마다
 * 이웃을 타고 넘어야 한다. 가로로 세우면 **모듈마다 자기 세로 통로**가 생겨서
 * 위(web)에서 내려오는 선도, 아래(외부·저장소)로 내려가는 선도 서로 만나지 않는다.
 *
 *   위      heymoa-web 이 7개 모듈로 곧장 내려온다
 *   아래    모듈이 부르는 외부 제공자를 그 모듈 바로 밑에 놓는다
 *   더 아래 저장소 · AI · 관측
 *
 * 이 배치의 값은 "외부 제공자를 한곳에 모으지 않는다"는 것이다. 모아 두면 보기에는
 * 정리돼 보이지만, 부르는 쪽이 아홉 군데로 흩어져 있어 선이 전부 화면을 가로지른다.
 */

/** 모듈 한 줄. 왼쪽부터 순서대로 서고, 각 모듈이 자기 세로 통로를 갖는다. */
const MOD = { w: 196, h: 84, y: 190 };
const COL = [50, 260, 470, 680, 890, 1100, 1310, 1520, 1730];
const m = (i) => COL[i];

export default {
  id: "aa-overview",
  title: "AA · 애플리케이션 전체 구성",
  page: { w: 1990, h: 850 },

  groups: [
    { id: "frontend-area", label: "heymoa-web", kind: "lane", x: 820, y: 40, w: 320, h: 110 },
    { id: "server-area", label: "heymoa-server · Spring Boot · Kotlin", kind: "lane", x: 30, y: 156, w: 1916, h: 148 },
    { id: "ai-area", label: "heymoa-ai · FastAPI", kind: "lane", x: 1100, y: 330, w: 520, h: 380 },
    { id: "langgraph-area", label: "LangGraph workflows", kind: "lane", x: 1116, y: 440, w: 488, h: 186 },
    { id: "data-area", label: "서버가 가진 데이터", kind: "lane", x: 30, y: 470, w: 830, h: 118 },
    { id: "ai-data-area", label: "AI 가 가진 상태", kind: "lane", x: 1650, y: 330, w: 296, h: 90 },
    { id: "tool-area", label: "외부 · 모델 · 이슈 트래커", kind: "lane", x: 1650, y: 440, w: 296, h: 186 },
    { id: "obs-area", label: "관측", kind: "lane", x: 1650, y: 646, w: 296, h: 150 },
  ],

  nodes: [
    { id: "web", label: "heymoa-web", sub: "화면 · 마이크 캡처 · REST · WS · SSE", kind: "app", parent: "frontend-area", x: 840, y: 80, w: 280, h: 56 },

    { id: "auth", label: "auth", sub: "로그인 · OAuth2 callback · 권한", kind: "app", parent: "server-area", x: m(0), y: MOD.y, w: MOD.w, h: MOD.h },
    { id: "workspace", label: "workspace", sub: "워크스페이스 · 구성원 · 접근 범위", kind: "app", parent: "server-area", x: m(1), y: MOD.y, w: MOD.w, h: MOD.h },
    { id: "transcription", label: "transcription", sub: "ticket · 오디오 segment · 실시간 연결", kind: "app", parent: "server-area", x: m(2), y: MOD.y, w: MOD.w, h: MOD.h },
    { id: "note", label: "note", sub: "회의 노트 · 전사 segment", kind: "app", parent: "server-area", x: m(3), y: MOD.y, w: MOD.w, h: MOD.h },
    { id: "analysis", label: "analysis", sub: "종료 · 화자 매핑 · 분석 제출", kind: "app", parent: "server-area", x: m(4), y: MOD.y, w: MOD.w, h: MOD.h },
    { id: "agentchat", label: "agent-chat", sub: "대화 요청 · SSE · 도구 승인", kind: "app", parent: "server-area", x: m(5), y: MOD.y, w: MOD.w, h: MOD.h },
    { id: "agentcontext", label: "agent-context", sub: "권한 검사 뒤 context 제공", kind: "app", parent: "server-area", x: m(6), y: MOD.y, w: MOD.w, h: MOD.h },
    { id: "integration", label: "integration", sub: "Linear · GitHub 연결과 쓰기 중계", kind: "app", parent: "server-area", x: m(7), y: MOD.y, w: MOD.w, h: MOD.h },
    { id: "server-telemetry", label: "Server telemetry", sub: "trace · metric · log", kind: "state", parent: "server-area", x: m(8), y: MOD.y, w: MOD.w, h: MOD.h },

    { id: "google-oauth", label: "Google OAuth2", kind: "external", x: m(0) + 12, y: 350, w: 172, h: 44 },
    { id: "ses", label: "Amazon SES", sub: "초대 · 알림 메일", kind: "external", x: m(1) + 12, y: 350, w: 172, h: 44 },
    { id: "soniox", label: "Soniox", sub: "실시간 전사", kind: "external", x: m(2) + 12, y: 350, w: 172, h: 44 },
    { id: "pyannote", label: "pyannote", sub: "화자 분리", kind: "external", x: m(4) + 12, y: 350, w: 172, h: 44 },
    { id: "sqs", label: "SQS queue", sub: "분석 작업 인계", kind: "queue", x: m(4) + 12, y: 412, w: 172, h: 44 },

    { id: "context", label: "Context service", sub: "context 조회 · 정규화 · cache", kind: "ai", parent: "ai-area", x: 1240, y: 366, w: 276, h: 52 },
    { id: "agent-runtime", label: "Agent runtime", sub: "profile routing · interrupt · resume", kind: "ai", parent: "langgraph-area", x: 1136, y: 470, w: 380, h: 44 },
    { id: "meeting-analysis", label: "Meeting analysis", sub: "요약 · 결정 · action item 병렬 실행", kind: "ai", parent: "langgraph-area", x: 1136, y: 522, w: 380, h: 44 },
    { id: "tool-execution", label: "Tool execution", sub: "승인된 쓰기 작업 수행", kind: "ai", parent: "langgraph-area", x: 1136, y: 574, w: 380, h: 44 },
    { id: "ai-telemetry", label: "AI telemetry", sub: "OTel 신호 · LLM trace", kind: "state", parent: "ai-area", x: 1120, y: 646, w: 396, h: 48 },

    { id: "postgres-heymoa", label: "PostgreSQL · heymoa", sub: "사용자 · 회의 · 전사", kind: "data", parent: "data-area", x: 56, y: 508, w: 180, h: 56 },
    { id: "redis", label: "Redis", sub: "ticket · fan-out · 승인 알림", kind: "data", parent: "data-area", x: 262, y: 508, w: 180, h: 56 },
    { id: "s3", label: "S3", sub: "오디오 segment · 합본", kind: "data", parent: "data-area", x: 468, y: 508, w: 180, h: 56 },
    { id: "neo", label: "NEO 검색 색인", sub: "회의 · 지식 검색", kind: "data", parent: "data-area", x: 674, y: 508, w: 160, h: 56 },

    { id: "postgres-ai", label: "PostgreSQL · heymoa_ai", sub: "checkpoint · thread · 결과", kind: "data", parent: "ai-data-area", x: 1670, y: 366, w: 256, h: 44 },

    { id: "openai", label: "OpenAI", sub: "language model", kind: "external", parent: "tool-area", x: 1670, y: 476, w: 256, h: 44 },
    { id: "linear", label: "Linear", sub: "issue 생성 · 수정", kind: "external", parent: "tool-area", x: 1670, y: 528, w: 256, h: 44 },
    { id: "github", label: "GitHub", sub: "repository · issue", kind: "external", parent: "tool-area", x: 1670, y: 572, w: 256, h: 44 },

    { id: "grafana", label: "Grafana Cloud", sub: "trace · metric · log", kind: "external", parent: "obs-area", x: 1670, y: 682, w: 256, h: 44 },
    { id: "langfuse", label: "Langfuse", sub: "LLM trace · prompt", kind: "external", parent: "obs-area", x: 1670, y: 736, w: 256, h: 44 },
  ],

  edges: [
    // web 은 모듈 줄 위에 있다. 모듈마다 자기 세로 통로가 있어 곧장 내려오면 끝난다.
    { from: "web", to: "auth", label: "로그인 · 세션", kind: "request", exit: "l", entry: "t", at: 0.85, via: [[148, 108]] },
    { from: "web", to: "workspace", kind: "request", exit: "l", entry: "t", via: [[358, 114]] },
    { from: "web", to: "transcription", label: "오디오 · ticket", kind: "stream", exit: "l", entry: "t", at: 0.8, via: [[568, 120]] },
    { from: "web", to: "note", label: "노트 · 전사", kind: "stream", exit: "l", entry: "t", at: 0.8, via: [[778, 126]] },
    { from: "web", to: "analysis", kind: "request", exit: "b", entry: "t", via: [[988, 160]] },
    { from: "web", to: "agentchat", label: "대화 · SSE", kind: "stream", exit: "r", entry: "t", at: 0.8, via: [[1198, 120]] },
    { from: "web", to: "integration", kind: "request", exit: "r", entry: "t", via: [[1618, 108]] },

    // 모듈이 부르는 외부는 바로 아래 칸이다. 곧장 내려간다.
    { from: "auth", to: "google-oauth", label: "OAuth2", kind: "request", exit: "b", entry: "t" },
    { from: "workspace", to: "ses", label: "초대 메일", kind: "request", exit: "b", entry: "t" },
    { from: "transcription", to: "soniox", label: "오디오 · 전사", kind: "stream", bidirectional: true, exit: "b", entry: "t" },
    { from: "analysis", to: "pyannote", label: "화자 분리", kind: "request", exit: "b", entry: "t" },
    { from: "analysis", to: "sqs", label: "분석 작업 발행", kind: "event", exit: "br", entry: "r", at: 0.6, via: [[1080, 434]] },
    { from: "integration", to: "linear", label: "OAuth · 메타데이터", kind: "request", exit: "b", entry: "l", at: -0.25, via: [[1618, 550]] },
    { from: "integration", to: "github", kind: "request", exit: "br", entry: "l", via: [[1652, 594]] },

    // 저장소는 각 모듈의 통로를 따라 내려간 뒤, 데이터 띠 바로 위 복도에서만 좌우로 움직인다.
    { from: "auth", to: "postgres-heymoa", label: "신원", kind: "data", exit: "b", entry: "t" },
    { from: "workspace", to: "postgres-heymoa", kind: "data", exit: "bl", entry: "tr", via: [[309, 462], [200, 462]] },
    { from: "note", to: "postgres-heymoa", label: "노트 · segment", kind: "data", exit: "bl", entry: "tl", at: -0.85, via: [[729, 470], [92, 470]] },
    { from: "analysis", to: "postgres-heymoa", label: "회의 상태", kind: "data", exit: "bl", entry: "l", at: -0.9, via: [[939, 452], [20, 452], [20, 536]] },
    { from: "note", to: "redis", label: "fan-out", kind: "data", exit: "b", entry: "tr", via: [[778, 478], [396, 478]] },
    { from: "transcription", to: "redis", label: "ticket", kind: "data", exit: "br", entry: "t", via: [[617, 486], [352, 486]] },
    { from: "transcription", to: "s3", label: "오디오 segment", kind: "data", exit: "b", entry: "t" },
    { from: "analysis", to: "s3", label: "합본", kind: "data", exit: "br", entry: "tr", via: [[1037, 494], [602, 494]] },
    { from: "analysis", to: "neo", label: "회의 색인", kind: "data", exit: "b", entry: "t", at: 0.3, via: [[988, 470], [754, 470]] },

    // 서버 → AI. AI 를 부르는 두 모듈이 AI 칸 바로 위에 선다.
    { from: "agentchat", to: "agent-runtime", label: "Agent 요청 · 스트림", kind: "stream", exit: "b", entry: "t", at: -0.45, via: [[1198, 492]] },
    { from: "analysis", to: "meeting-analysis", label: "분석 작업", kind: "event", exit: "br", entry: "l", at: -0.35, via: [[1086, 544]] },
    { from: "sqs", to: "meeting-analysis", label: "작업 소비", kind: "event", exit: "r", entry: "l", at: -0.3, via: [[1096, 434], [1096, 544]] },
    { from: "context", to: "agentcontext", label: "권한 검사된 context", kind: "request", exit: "t", entry: "b" },
    { from: "agent-runtime", to: "context", label: "context 조회", kind: "request", exit: "t", entry: "b", via: [[1400, 444]] },
    { from: "meeting-analysis", to: "context", label: "회의 context", kind: "request", exit: "r", entry: "r", at: 0.85, via: [[1526, 544], [1526, 392]] },
    { from: "agent-runtime", to: "tool-execution", label: "조건부 도구 실행", kind: "request", exit: "l", entry: "l", via: [[1124, 492], [1124, 596]] },

    // AI 가 부르는 외부와 AI 가 가진 상태는 AI 칸 오른쪽 한 줄에 모여 있다.
    { from: "agent-runtime", to: "openai", label: "모델 호출", kind: "request", exit: "r", entry: "l", at: 0.75, via: [[1532, 492], [1532, 498]] },
    { from: "meeting-analysis", to: "openai", label: "", kind: "request", exit: "r", entry: "l", via: [[1546, 544], [1546, 506]] },
    { from: "tool-execution", to: "linear", label: "승인된 쓰기", kind: "request", exit: "r", entry: "l", at: 0.7, via: [[1560, 596], [1560, 550]] },
    { from: "tool-execution", to: "github", kind: "request", exit: "r", entry: "l", via: [[1574, 596], [1574, 594]] },
    { from: "agent-runtime", to: "postgres-ai", label: "checkpoint · thread", kind: "data", exit: "r", entry: "l", at: 0.72, via: [[1588, 492], [1588, 388]] },
    { from: "meeting-analysis", to: "postgres-ai", label: "분석 결과", kind: "data", exit: "r", entry: "b", at: 0.35, via: [[1602, 544], [1798, 544]] },

    // 관측은 두 telemetry 노드 사이에 둔다.
    { from: "server-telemetry", to: "grafana", label: "OTLP", kind: "event", exit: "b", entry: "t", at: -0.1 },
    { from: "ai-telemetry", to: "grafana", kind: "event", exit: "r", entry: "l", via: [[1540, 670], [1540, 704]] },
    { from: "ai-telemetry", to: "langfuse", label: "LLM trace", kind: "event", exit: "b", entry: "l", at: -0.4, via: [[1318, 740], [1620, 740], [1620, 758]] },
  ],
};
