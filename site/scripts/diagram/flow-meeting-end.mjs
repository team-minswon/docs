/**
 * 흐름 · 종료 요청 뒤에는 세 실행 주체가 이어받는다.
 */
import { sequence } from "./kit.mjs";

export default sequence({
  id: "flow-meeting-end",
  title: "흐름 · 종료 후 회의록 생성",
  actors: [
    { id: "B", label: "브라우저" },
    { id: "API", label: "api" },
    { id: "RT", label: "realtime" },
    { id: "DB", label: "RDS" },
    { id: "Q", label: "잡 큐", sub: "SQS" },
    { id: "WK", label: "조립 함수", sub: "Lambda" },
    { id: "S3", label: "S3" },
    { id: "PY", label: "pyannote" },
    { id: "AI", label: "heymoa-ai" },
  ],
  steps: [
    { msg: ["B", "API"], label: "종료 · 또는 워치독 타임아웃" },
    { msg: ["API", "RT"], label: "진행 중 run 종료 지시" },
    { msg: ["RT", "S3"], label: "남은 꼬리를 오브젝트로" },
    { msg: ["RT", "DB"], label: "run 닫힘 · duration 기록" },
    { msg: ["API", "DB"], label: "상태 = ENDED" },
    { msg: ["API", "Q"], label: "조립 잡 발행 · 열린 run 0 확인 후" },
    { msg: ["Q", "WK"], label: "소비" },
    { msg: ["WK", "S3"], label: "세그먼트들을 순서대로 읽는다" },
    { note: "조립 함수는 ffmpeg -c copy 를 쓰고 run 사이를 채우지 않는다" },
    { msg: ["WK", "S3"], label: ".ogg 합본 하나로 쓴다" },
    { msg: ["WK", "Q"], label: "조립 완료 발행" },
    { msg: ["Q", "API"], label: "소비" },
    { msg: ["API", "PY"], label: "presigned URL + webhook" },
    { msg: ["API", "DB"], label: "제출 시각 기록 · 워치독용" },
    { msg: ["PY", "API"], label: "서명된 webhook", dashed: true },
    { msg: ["API", "DB"], label: "화자 구간 + 겹침 최장 기계 매핑" },
    { msg: ["API", "B"], label: "화자 확인 알림", dashed: true },
    { note: "사용자가 화자를 확인할 때까지 기다린다" },
    { msg: ["B", "API"], label: "화자 매핑 · 수정 · 확인" },
    { msg: ["API", "Q"], label: "분석 잡 발행" },
    { msg: ["Q", "AI"], label: "전사 + 확정된 화자" },
    { msg: ["AI", "DB"], label: "요약 · 결정 · 액션" },
    { msg: ["API", "B"], label: "회의 분석 완료 알림", dashed: true },
    { msg: ["B", "API"], label: "검토 후 확정" },
  ],
});
