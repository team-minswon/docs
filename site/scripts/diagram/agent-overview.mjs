/**
 * 흐름 · AI 실행 전체 구조.
 *
 * 두 덩어리를 나란히 둔다 — 왼쪽은 채팅 요청, 오른쪽은 회의 후 분석.
 * 채팅 쪽은 orchestrate 가 갈림길이라 **orchestrate 를 세로 기둥**으로 세우고
 * 담당 Agent 두 개를 그 오른쪽에 같은 높이로 붙였다. 돌아오는 ToolMessage 는
 * 각 상자의 아래쪽 한 줄로만 되돌아오게 해서 오가는 선이 겹치지 않는다.
 */
const S = { w: 230, h: 56, kind: "state" };
const N = { w: 210, h: 52, kind: "state" };

/** 담당 Agent 한 칸. Linear 와 GitHub 는 구조가 같으므로 같은 함수로 찍는다. */
function agentNodes(p, x, label) {
  return [
    { id: `${p}-prep`, label: "작업만 전달 · prep", sub: "부모 대화 대신 이번 task 만", ...N, parent: `${p}-agent`, x, y: 320 },
    { id: `${p}-model`, label: "다음 행동 선택 · model", sub: `${label} intent 에 허용된 도구만`, ...N, kind: "ai", parent: `${p}-agent`, x, y: 400 },
    { id: `${p}-approval`, label: "쓰기 승인 대기", sub: "같은 chat_id checkpoint 에서 재개", ...N, kind: "accent", parent: `${p}-agent`, x, y: 480 },
    { id: `${p}-tools`, label: "권한 확인 · 실행", sub: `intent · 연동 · 승인 · ${label} guard`, ...N, parent: `${p}-agent`, x, y: 560 },
    { id: `${p}-finish`, label: "완료 결과 정리", sub: "마지막 모델 답변을 결과로", ...N, parent: `${p}-agent`, x, y: 660 },
    { id: `${p}-stop`, label: "중단 결과 정리", sub: "반복 호출 · 연속 실패 · 상한", ...N, parent: `${p}-agent`, x, y: 740 },
    { id: `${p}-collect`, label: "대화로 결과 반환", sub: "원래 tool call 에 대응하는 결과", ...N, parent: `${p}-agent`, x, y: 830 },
  ];
}

function agentEdges(p, backY) {
  return [
    { from: `${p}-prep`, to: `${p}-model`, kind: "transition" },
    { from: `${p}-model`, to: `${p}-approval`, label: "쓰기 포함", kind: "transition" },
    { from: `${p}-approval`, to: `${p}-tools`, label: "승인 · 거절 반영", kind: "transition" },
    { from: `${p}-tools`, to: `${p}-model`, label: "계속 실행", kind: "transition", exit: "r", entry: "r", via: [[backY, 586], [backY, 426]] },
    { from: `${p}-model`, to: `${p}-finish`, label: "도구 호출 없음", kind: "transition", exit: "l", entry: "l", via: [[backY - 250, 426], [backY - 250, 686]] },
    { from: `${p}-model`, to: `${p}-stop`, label: "같은 호출 반복", kind: "transition", exit: "l", entry: "l", via: [[backY - 244, 432], [backY - 244, 766]] },
    { from: `${p}-tools`, to: `${p}-stop`, label: "실패 · 단계 상한", kind: "transition", exit: "l", entry: "t", via: [[backY - 238, 586]] },
    { from: `${p}-finish`, to: `${p}-collect`, label: "완료 요약", kind: "transition" },
    { from: `${p}-stop`, to: `${p}-collect`, label: "중단 · 부분 실행 요약", kind: "transition" },
  ];
}

export default {
  id: "agent-overview",
  title: "흐름 · AI 실행 전체 구조",
  page: { w: 1900, h: 1060 },

  groups: [
    { id: "chat-flow", label: "채팅 · 요청 판단과 도구 실행", kind: "app", x: 40, y: 60, w: 1180, h: 930 },
    { id: "linear-agent", label: "Linear Agent · Linear 작업 책임", kind: "lane", x: 590, y: 280, w: 280, h: 630 },
    { id: "github-agent", label: "GitHub Agent · GitHub 작업 책임", kind: "lane", x: 910, y: 280, w: 280, h: 630 },
    { id: "analysis-flow", label: "회의 후 분석 · 병렬 workflow", kind: "app", x: 1270, y: 60, w: 580, h: 930 },
  ],

  nodes: [
    { id: "chat-request", label: "채팅 요청", kind: "accent", parent: "chat-flow", x: 80, y: 110, w: 230, h: 50 },
    { id: "profile-route", label: "대화 맥락 선택 · profile", sub: "요청 위치에 맞는 prompt · context · tool", ...S, parent: "chat-flow", x: 80, y: 190 },
    { id: "profile-meeting", label: "공유 회의록 맥락", sub: "meeting profile", ...S, parent: "chat-flow", x: 80, y: 280 },
    { id: "profile-note", label: "개인 회의록 맥락", sub: "note profile", ...S, parent: "chat-flow", x: 80, y: 350 },
    { id: "profile-workspace", label: "워크스페이스 맥락", sub: "회의록 목록과 검색 도구", ...S, parent: "chat-flow", x: 80, y: 420 },
    { id: "orchestrate", label: "이번 실행 책임 결정", sub: "orchestrate · 호출 묶음 전체를 맡을 갈래 하나", kind: "ai", parent: "chat-flow", x: 80, y: 530, w: 230, h: 70 },
    { id: "direct-tools", label: "HeyMoa 내부 조회", sub: "direct_tools · 읽기 도구 실행", ...S, parent: "chat-flow", x: 80, y: 650 },
    { id: "refusal", label: "잘못된 호출 정리", sub: "refusal · 미처리 tool call 에 오류 결과", ...S, parent: "chat-flow", x: 80, y: 730 },
    { id: "chat-end", label: "사용자에게 답변", kind: "note", parent: "chat-flow", x: 80, y: 850, w: 230, h: 50 },

    ...agentNodes("linear", 610, "Linear"),
    ...agentNodes("github", 930, "GitHub"),

    { id: "analysis-request", label: "회의 분석 요청", kind: "accent", parent: "analysis-flow", x: 1310, y: 110, w: 230, h: 50 },
    { id: "singleflight", label: "중복 실행 확인", sub: "analysis_id 가 같으면 한 번만", ...S, parent: "analysis-flow", x: 1310, y: 190 },
    { id: "archive", label: "보관 결과 조회", kind: "data", parent: "analysis-flow", x: 1310, y: 270, w: 230, h: 50 },
    { id: "resend", label: "기존 결과 재전송", kind: "queue", parent: "analysis-flow", x: 1590, y: 270, w: 220, h: 50 },
    { id: "analysis-start", label: "새 분석 시작", sub: "세 section 을 동시에", ...S, parent: "analysis-flow", x: 1310, y: 350 },
    { id: "section-overview", label: "회의 개요 분석", kind: "ai", parent: "analysis-flow", x: 1300, y: 450, w: 165, h: 50 },
    { id: "section-actions", label: "할 일 분석", kind: "ai", parent: "analysis-flow", x: 1480, y: 450, w: 155, h: 50 },
    { id: "section-decisions", label: "결정 사항 분석", kind: "ai", parent: "analysis-flow", x: 1650, y: 450, w: 165, h: 50 },
    { id: "merge", label: "세 분석 결과 합치기", sub: "sections reducer", ...S, parent: "analysis-flow", x: 1420, y: 550 },
    { id: "store", label: "분석 결과 보관", kind: "data", parent: "analysis-flow", x: 1420, y: 640, w: 230, h: 50 },
    { id: "callback", label: "분석 결과 전달", sub: "callback", kind: "queue", parent: "analysis-flow", x: 1420, y: 730, w: 230, h: 52 },
    { id: "index", label: "전사 색인", sub: "분석과 동시 · text-embedding-3-small", kind: "data", parent: "analysis-flow", x: 1300, y: 730, w: 100, h: 52 },
    { id: "analysis-end", label: "전달 완료", kind: "note", parent: "analysis-flow", x: 1420, y: 850, w: 230, h: 50 },
  ],

  edges: [
    { from: "chat-request", to: "profile-route", kind: "transition" },
    { from: "profile-route", to: "profile-meeting", label: "공유 회의록", kind: "transition" },
    { from: "profile-route", to: "profile-note", label: "개인 회의록", kind: "transition", exit: "l", entry: "l", via: [[60, 218], [60, 376]] },
    { from: "profile-route", to: "profile-workspace", label: "그 밖의 요청", kind: "transition", exit: "l", entry: "l", via: [[54, 212], [54, 446]] },
    { from: "profile-meeting", to: "orchestrate", kind: "transition", exit: "r", entry: "r", via: [[330, 308], [330, 552]] },
    { from: "profile-note", to: "orchestrate", kind: "transition", exit: "r", entry: "r", via: [[336, 376], [336, 564]] },
    { from: "profile-workspace", to: "orchestrate", kind: "transition" },

    { from: "orchestrate", to: "direct-tools", label: "HeyMoa 호출만", kind: "transition" },
    { from: "direct-tools", to: "orchestrate", label: "ToolMessage", kind: "transition", exit: "r", entry: "r", via: [[350, 676], [350, 588]] },
    { from: "orchestrate", to: "refusal", label: "혼합 · 미등록 호출", kind: "transition", exit: "l", entry: "l", via: [[64, 565], [64, 756]] },
    { from: "refusal", to: "orchestrate", label: "오류 ToolMessage", kind: "transition", exit: "r", entry: "r", via: [[356, 756], [356, 594]] },
    { from: "orchestrate", to: "chat-end", label: "도구 호출 없음", kind: "transition", exit: "b", entry: "t", via: [[195, 800]] },

    { from: "orchestrate", to: "linear-prep", label: "Linear handoff", kind: "transition", exit: "r", entry: "l", via: [[560, 552], [560, 346]] },
    { from: "linear-collect", to: "orchestrate", label: "ToolMessage", kind: "transition", exit: "l", entry: "b", via: [[566, 856], [566, 940], [230, 940], [230, 620]] },
    { from: "orchestrate", to: "github-prep", label: "GitHub handoff", kind: "transition", exit: "r", entry: "l", via: [[566, 570], [566, 250], [900, 250], [900, 346]] },
    { from: "github-collect", to: "orchestrate", label: "ToolMessage", kind: "transition", exit: "l", entry: "b", via: [[890, 856], [890, 960], [220, 960], [220, 614]] },

    ...agentEdges("linear", 850),
    ...agentEdges("github", 1170),

    { from: "analysis-request", to: "singleflight", kind: "transition" },
    { from: "singleflight", to: "archive", label: "새 실행 가능", kind: "transition" },
    { from: "archive", to: "resend", label: "결과 있음", kind: "transition" },
    { from: "archive", to: "analysis-start", label: "결과 없음", kind: "transition" },
    { from: "analysis-start", to: "section-overview", kind: "transition", exit: "b", entry: "t", via: [[1382, 420]] },
    { from: "analysis-start", to: "section-actions", kind: "transition", exit: "b", entry: "t", via: [[1425, 420], [1557, 420]] },
    { from: "analysis-start", to: "section-decisions", kind: "transition", exit: "r", entry: "t", via: [[1732, 378], [1732, 428]] },
    { from: "section-overview", to: "merge", kind: "transition", exit: "b", entry: "l", via: [[1382, 520], [1400, 520], [1400, 578]] },
    { from: "section-actions", to: "merge", kind: "transition", exit: "b", entry: "t" },
    { from: "section-decisions", to: "merge", kind: "transition", exit: "b", entry: "r", via: [[1732, 526], [1670, 526], [1670, 578]] },
    { from: "merge", to: "store", kind: "transition" },
    { from: "store", to: "callback", kind: "transition" },
    { from: "resend", to: "callback", label: "그대로 다시 보낸다", kind: "transition", exit: "r", entry: "r", via: [[1836, 295], [1836, 756]] },
    { from: "callback", to: "analysis-end", kind: "transition" },
    { from: "analysis-request", to: "index", label: "동시에 시작", kind: "transition", exit: "l", entry: "t", via: [[1290, 135], [1290, 700], [1350, 700]] },
    { from: "index", to: "analysis-end", kind: "transition", exit: "b", entry: "l", via: [[1350, 875]] },
  ],
};
