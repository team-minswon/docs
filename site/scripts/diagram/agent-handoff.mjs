/**
 * 흐름 · 담당 Agent 의 준비 · 실행 · 회수 경계.
 *
 * 세로 한 줄로 내려가는 것이 정상 경로다. 되돌아 올라가는 것은 반복(tools → model)
 * 하나뿐이라 오른쪽 바깥으로 뺐다. 실패로 빠지는 길은 전부 왼쪽으로 모았다.
 */
const S = { w: 260, h: 60, kind: "state" };

export default {
  id: "agent-handoff",
  title: "흐름 · 담당 Agent 의 준비 · 실행 · 회수",
  page: { w: 900, h: 1060 },

  groups: [
    { id: "handoff", label: "handoff_{provider} · Handoff subgraph", kind: "app", x: 60, y: 60, w: 720, h: 940 },
    { id: "provider-loop", label: "{provider} · Provider subgraph", kind: "lane", x: 110, y: 310, w: 620, h: 520 },
  ],

  nodes: [
    { id: "start", label: "START", kind: "note", parent: "handoff", x: 360, y: 110, w: 120, h: 44 },
    { id: "prep", label: "작업 상태 준비 · prep", sub: "task 만 남기고 provider 상태 초기화", ...S, parent: "handoff", x: 290, y: 200 },

    { id: "model", label: "다음 행동 결정 · model", sub: "gpt-5.6-luna · reasoning medium", ...S, parent: "provider-loop", x: 290, y: 360, kind: "ai" },
    { id: "approval", label: "사용자 결정 대기 · approval", sub: "interrupt · 쓰기 호출만 대상", ...S, parent: "provider-loop", x: 290, y: 470, kind: "accent" },
    { id: "tools", label: "허용 확인과 실행 · tools", sub: "intent · 연동 · 승인 · provider 규칙 검사", ...S, parent: "provider-loop", x: 290, y: 580 },
    { id: "finish", label: "완료 요약 · finish", sub: "마지막 모델 답변을 부모에게 올릴 요약으로 저장", ...S, parent: "provider-loop", x: 290, y: 700 },
    { id: "stop", label: "중단 요약 · stop", sub: "중단 사유와 이미 실행한 작업을 함께 저장", ...S, parent: "provider-loop", x: 140, y: 700, w: 130 },

    { id: "collect", label: "부모 대화에 결과 추가 · collect", sub: "handoff 호출에 대응하는 ToolMessage 생성", ...S, parent: "handoff", x: 290, y: 870 },
    { id: "end", label: "END", kind: "note", parent: "handoff", x: 360, y: 950, w: 120, h: 40 },
  ],

  edges: [
    { from: "start", to: "prep", kind: "transition" },
    { from: "prep", to: "model", label: "provider 입력 준비", kind: "transition" },
    { from: "model", to: "approval", label: "쓰기 포함", kind: "transition" },
    { from: "approval", to: "tools", label: "승인 결과 반영", kind: "transition" },
    { from: "model", to: "tools", label: "읽기만", kind: "transition", exit: "r", entry: "r", via: [[600, 390], [600, 610]] },
    { from: "tools", to: "model", label: "계속 실행", kind: "transition", exit: "r", entry: "r", via: [[690, 610], [690, 390]] },
    { from: "model", to: "finish", label: "도구 호출 없음", kind: "transition", exit: "l", entry: "l", via: [[270, 390], [270, 730]] },
    { from: "model", to: "stop", label: "같은 호출 반복", kind: "transition", exit: "l", entry: "t", via: [[200, 390]] },
    { from: "tools", to: "stop", label: "연속 실패 · 단계 상한", kind: "transition", exit: "l", entry: "r", via: [[276, 610], [276, 730]] },
    { from: "finish", to: "collect", label: "완료 요약", kind: "transition" },
    { from: "stop", to: "collect", label: "중단 사유와 실행 결과", kind: "transition", exit: "b", entry: "l", via: [[205, 850]] },
    { from: "collect", to: "end", kind: "transition" },
  ],
};
