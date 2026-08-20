/**
 * SA · 회의를 끝낸 뒤의 비동기 처리.
 *
 * api 가 모든 단계의 가운데에 있다. 그래서 api 를 왼쪽 기둥으로 세우고
 * 세 갈래(조립 · 화자 분리 · 분석)를 **가로 레인 세 줄**로 나란히 뽑았다.
 * 레인끼리는 서로 넘나들지 않으므로 선이 만날 일이 없다.
 */
export default {
  id: "sa-postmeeting",
  title: "SA · 회의를 끝낸 뒤의 비동기 처리",
  page: { w: 1420, h: 900 },

  groups: [
    { id: "lane-assemble", label: "1. 오디오 조립", kind: "lane", x: 420, y: 60, w: 900, h: 200 },
    { id: "lane-speaker", label: "2. 화자 분리와 확인", kind: "lane", x: 420, y: 300, w: 900, h: 160 },
    { id: "lane-analysis", label: "3. 회의 분석", kind: "lane", x: 420, y: 500, w: 900, h: 200 },
  ],

  nodes: [
    { id: "WEB", label: "heymoa-web", sub: "종료 · 화자 확인 · 검토", kind: "app", x: 40, y: 200, w: 200, h: 56 },
    { id: "WD", label: "워치독", sub: "돌아오지 않는 회의", icon: "fargate", tone: "compute", x: 100, y: 400 },
    { id: "API", label: "api", sub: "게이트 · 제출 · 결과 수용 · 매핑", icon: "fargate", tone: "compute", x: 290, y: 300 },

    { id: "QD", label: "meeting-end", sub: "SQS 표준 큐", icon: "sqs", tone: "integration", x: 460, y: 120 },
    { id: "WK", label: "조립 함수", sub: "세그먼트를 하나로 잇는다", icon: "lambda_function", tone: "compute", x: 660, y: 120 },
    { id: "S3", label: "S3", sub: "세그먼트 · 합본", icon: "s3", tone: "storage", x: 860, y: 120 },
    { id: "QM", label: "audio-assembled", sub: "SQS 표준 큐", icon: "sqs", tone: "integration", x: 1080, y: 120 },

    { id: "PY", label: "pyannote", sub: "화자 분리", kind: "external", x: 620, y: 350, w: 220, h: 52 },

    { id: "QA", label: "meeting-analysis", sub: "SQS 표준 큐", icon: "sqs", tone: "integration", x: 460, y: 560 },
    { id: "AI", label: "heymoa-ai", sub: "회의 분석", icon: "fargate", tone: "compute", x: 700, y: 560 },
    { id: "PG", label: "PostgreSQL", sub: "heymoa · heymoa_ai", icon: "rds", tone: "database", x: 1080, y: 560 },

    { id: "DLQ", label: "Dead-letter queue", sub: "처리 실패의 종착", icon: "sqs", tone: "integration", x: 660, y: 790 },
  ],

  edges: [
    { from: "WEB", to: "API", label: "회의 종료", kind: "request", exit: "r", entry: "l", at: -0.4 },
    { from: "WEB", to: "API", id: "WEB__API_map", label: "화자 매핑 확정", kind: "request", exit: "b", entry: "l", via: [[140, 420], [260, 420], [260, 348]] },
    { from: "WD", to: "API", label: "타임아웃 종료", kind: "dependency", exit: "r", entry: "b" },

    { from: "API", to: "QD", label: "열린 실행 0 이면 발행", kind: "event", exit: "t", entry: "l", via: [[320, 150]] },
    { from: "QD", to: "WK", label: "소비", kind: "event" },
    { from: "WK", to: "S3", label: "GET 세그먼트 · PUT 합본", kind: "data" },
    { from: "WK", to: "QM", label: "발행", kind: "event", exit: "b", entry: "b", via: [[690, 230], [1110, 230]] },
    { from: "QM", to: "API", label: "소비", kind: "event", exit: "t", entry: "t", via: [[1110, 90], [1360, 90], [1360, 40], [320, 40], [320, 280]] },

    { from: "API", to: "PY", label: "presigned URL 요청", kind: "request", exit: "r", entry: "l", at: -0.4 },
    { from: "PY", to: "API", label: "서명된 webhook", kind: "event", exit: "b", entry: "b", via: [[730, 430], [320, 430]] },
    { from: "API", to: "PG", label: "화자 결과 · 자동 매핑", kind: "data", exit: "b", entry: "t", via: [[320, 730], [1110, 730]] },

    { from: "API", to: "QA", label: "매핑 확정 뒤 발행", kind: "event", exit: "b", entry: "l", via: [[320, 590]] },
    { from: "QA", to: "AI", label: "소비", kind: "event" },
    { from: "AI", to: "PG", label: "요약 · 결정 · 할 일", kind: "data" },

    { from: "QD", to: "DLQ", label: "재시도 한도 초과", kind: "dependency", exit: "b", entry: "t", via: [[490, 260], [400, 260], [400, 760], [690, 760]] },
    { from: "QM", to: "DLQ", kind: "dependency", exit: "b", entry: "r", via: [[1110, 270], [1370, 270], [1370, 820], [780, 820]] },
    { from: "QA", to: "DLQ", kind: "dependency", exit: "b", entry: "l", via: [[490, 700], [630, 700], [630, 820]] },
  ],
};
