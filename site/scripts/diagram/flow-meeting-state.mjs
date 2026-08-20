/**
 * 흐름 · 회의 상태 변화.
 *
 * 위 줄이 회의 중, 아래 줄이 종료 뒤다. 되돌아가는 전이(재개·재수정)만 곡선처럼
 * 위아래로 빼서, 앞으로 가는 선은 전부 한 방향으로 곧게 남긴다.
 * 오른쪽 아래에는 각 단계가 실패했을 때 멈추는 자리를 따로 모았다.
 */
const S = { w: 150, h: 52, kind: "state" };
const T = { w: 150, h: 52, kind: "accent" };
const R1 = 120;
const R2 = 330;

export default {
  id: "flow-meeting-state",
  title: "흐름 · 회의 상태와 종료 후 상태",
  page: { w: 1420, h: 700 },

  groups: [
    { id: "live", label: "회의 중", kind: "lane", x: 40, y: 60, w: 1000, h: 160 },
    { id: "post", label: "회의 종료 뒤", kind: "lane", x: 40, y: 270, w: 1340, h: 160 },
    { id: "stuck", label: "실패했을 때 멈추는 자리", kind: "lane", x: 300, y: 480, w: 1080, h: 150 },
  ],

  nodes: [
    { id: "begin", label: "시작", kind: "note", parent: "live", x: 60, y: R1, w: 90, h: 52 },
    { id: "NOT_STARTED", label: "NOT_STARTED", ...S, parent: "live", x: 180, y: R1 },
    { id: "IN_PROGRESS", label: "IN_PROGRESS", ...S, parent: "live", x: 400, y: R1 },
    { id: "PAUSED", label: "PAUSED", ...S, parent: "live", x: 620, y: R1 },
    { id: "ENDED", label: "ENDED", ...S, parent: "live", x: 840, y: R1 },

    { id: "diar", label: "화자분리중", ...S, parent: "post", x: 60, y: R2 },
    { id: "confirm", label: "화자확인대기", ...T, parent: "post", x: 300, y: R2 },
    { id: "summarize", label: "요약생성중", ...S, parent: "post", x: 540, y: R2 },
    { id: "review", label: "검토대기", ...S, parent: "post", x: 780, y: R2 },
    { id: "final", label: "확정", ...S, parent: "post", x: 1020, y: R2 },
    { id: "done", label: "종료", kind: "note", parent: "post", x: 1250, y: R2, w: 90, h: 52 },

    { id: "dead", label: "잡이 죽었다", sub: "지금은 1회 재시도가 끝", kind: "note", parent: "stuck", x: 330, y: 530, w: 220, h: 60, dashed: true },
    { id: "never", label: "사람이 영영 안 들어온다", sub: "자동 생성할지 계속 기다릴지 미정", kind: "note", parent: "stuck", x: 590, y: 530, w: 240, h: 60, dashed: true },
    { id: "retry", label: "분석 실패", sub: "워치독이 1회 재디스패치 · 그 뒤 미정", kind: "note", parent: "stuck", x: 870, y: 530, w: 240, h: 60, dashed: true },
  ],

  edges: [
    { from: "begin", to: "NOT_STARTED", label: "회의록 생성", kind: "transition" },
    { from: "NOT_STARTED", to: "IN_PROGRESS", label: "진행자가 시작", kind: "transition" },
    { from: "IN_PROGRESS", to: "PAUSED", label: "진행자가 중지", kind: "transition", exit: "rt", entry: "lt" },
    { from: "PAUSED", to: "IN_PROGRESS", label: "진행자가 재개", kind: "transition", exit: "b", entry: "b", via: [[695, 210], [475, 210]] },
    { from: "PAUSED", to: "ENDED", label: "진행자가 종료", kind: "transition" },
    { from: "IN_PROGRESS", to: "ENDED", label: "중지 없이 종료", kind: "transition", exit: "t", entry: "t", via: [[475, 100], [915, 100]] },

    { from: "ENDED", to: "diar", label: "잡 발행", kind: "transition", exit: "b", entry: "t", via: [[915, 250], [135, 250]] },
    { from: "diar", to: "confirm", label: "화자 구간 도착", kind: "transition" },
    { from: "confirm", to: "summarize", label: "사람이 매핑을 확정", kind: "transition" },
    { from: "diar", to: "summarize", label: "화자 분리 실패 시 매핑 생략", kind: "transition", exit: "b", entry: "b", via: [[135, 420], [615, 420]] },
    { from: "summarize", to: "review", label: "분석 완료", kind: "transition" },
    { from: "review", to: "final", label: "사람이 확정", kind: "transition", exit: "rt", entry: "lt" },
    { from: "final", to: "review", label: "참여자가 다시 수정", kind: "transition", exit: "b", entry: "b", via: [[1095, 420], [855, 420]] },
    { from: "final", to: "done", kind: "transition" },

    { from: "diar", to: "dead", label: "벤더 실패 · 잡 소실", kind: "dependency", exit: "b", entry: "l", via: [[135, 560]] },
    { from: "confirm", to: "never", label: "확인이 오지 않는다", kind: "dependency", exit: "b", entry: "t" },
    { from: "summarize", to: "retry", label: "분석 실패", kind: "dependency", exit: "b", entry: "t", via: [[615, 470], [990, 470]] },
  ],
};
