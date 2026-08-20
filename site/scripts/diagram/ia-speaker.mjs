/**
 * IA · 화자 확인.
 *
 * 회의 종료부터 확정까지의 한 줄 흐름. 대응 화면이 없는 칸을 아래에 따로 달아
 * "여기가 비어 있다"가 그림에서 바로 보이게 한다.
 */
const S = { w: 170, h: 56, kind: "state" };
export default {
  id: "ia-speaker",
  title: "IA · 화자 확인",
  page: { w: 1240, h: 360 },

  nodes: [
    { id: "A", label: "종료", ...S, x: 60, y: 100 },
    { id: "B", label: "화자 분리 중", ...S, x: 250, y: 100 },
    { id: "C", label: "화자 확인 대기", ...S, x: 440, y: 100, kind: "accent" },
    { id: "D", label: "요약 생성 중", ...S, x: 630, y: 100 },
    { id: "E", label: "검토 대기", ...S, x: 820, y: 100 },
    { id: "F", label: "확정", ...S, x: 1010, y: 100 },
    { id: "G", label: "이 칸에 대응하는 화면이 IA 에 없다", kind: "note", x: 380, y: 240, w: 290, h: 56, dashed: true },
  ],

  edges: [
    { from: "A", to: "B", kind: "transition" },
    { from: "B", to: "C", kind: "transition" },
    { from: "C", to: "D", kind: "transition" },
    { from: "D", to: "E", kind: "transition" },
    { from: "E", to: "F", kind: "transition" },
    { from: "G", to: "C", kind: "dependency", exit: "t", entry: "b" },
  ],
};
