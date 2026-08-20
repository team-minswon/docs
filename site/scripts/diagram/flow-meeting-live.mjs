/**
 * 흐름 · 회의 중에는 run 이 시간을 나눈다.
 *
 * 순서를 읽는 그림이라 배치는 계산으로 뽑는다 (kit 의 sequence).
 * 참여자를 누르면 그 참여자가 주고받는 메시지만 남는다.
 */
import { sequence } from "./kit.mjs";

export default sequence({
  id: "flow-meeting-live",
  title: "흐름 · 회의 중 중지와 재개",
  actors: [
    { id: "B", label: "브라우저", sub: "진행자" },
    { id: "API", label: "api" },
    { id: "RT", label: "realtime" },
    { id: "SN", label: "Soniox" },
    { id: "S3", label: "S3" },
    { id: "DB", label: "RDS" },
    { id: "V", label: "브라우저", sub: "뷰어" },
  ],
  steps: [
    { note: "첫 번째 전사 세션 시작" },
    { msg: ["B", "API"], label: "회의 시작" },
    { msg: ["API", "DB"], label: "상태 = IN_PROGRESS" },
    { msg: ["B", "API"], label: "티켓 요청" },
    { msg: ["API", "B"], label: "ticket · 30초 · 일회용", dashed: true },
    { msg: ["B", "RT"], label: "WebSocket 연결" },
    { msg: ["RT", "DB"], label: "run 1 열림 · offset 0" },
    { frame: "loop", label: "발화 중" },
    { msg: ["B", "RT"], label: "WebM/Opus 청크 + 캡처 오프셋" },
    { msg: ["RT", "SN"], label: "중계" },
    { msg: ["SN", "RT"], label: "토큰", dashed: true },
    { msg: ["RT", "V"], label: "확정 전 문장 팬아웃 · 유실 허용", dashed: true },
    { msg: ["SN", "RT"], label: "문장 끝 신호", dashed: true },
    { msg: ["RT", "DB"], label: "세그먼트 1행" },
    { msg: ["RT", "S3"], label: "30초마다 오브젝트 하나" },
    { msg: ["RT", "V"], label: "확정 줄", dashed: true },
    { end: true },
    { note: "진행자가 회의를 중지" },
    { msg: ["B", "API"], label: "중지" },
    { msg: ["API", "DB"], label: "상태 = PAUSED" },
    { msg: ["API", "RT"], label: "세션 종료 지시" },
    { msg: ["RT", "SN"], label: "finalize" },
    { msg: ["SN", "RT"], label: "남은 토큰 + 종료", dashed: true },
    { msg: ["RT", "S3"], label: "남은 꼬리를 오브젝트로" },
    { msg: ["RT", "DB"], label: "run 1 닫힘 · duration 기록" },
    { note: "재개할 때 새 전사 세션을 만든다" },
    { msg: ["B", "API"], label: "재개" },
    { msg: ["API", "DB"], label: "상태 = IN_PROGRESS" },
    { msg: ["B", "RT"], label: "새 WebSocket · 새 티켓" },
    { msg: ["RT", "DB"], label: "run 2 열림 · offset = 앞선 run duration 합" },
    { note: "전사 run 사이의 중지 시간은 오디오에 넣지 않는다" },
  ],
});
