/**
 * `.drawio` XML → 뷰어가 쓰는 그래프.
 *
 * 예전에는 이 일을 브라우저가 했다. 내보낼 때 원본 XML 을 SVG 의 `content` 속성에
 * 심어 두고(`--embed-diagram`), 페이지에서 `DOMParser` 로 다시 팠다. 그림과 관계가
 * 한 파일 안에 있어 어긋날 수 없다는 게 그 방식의 이유였는데, **여기서 뽑아도 같은
 * `.drawio` 한 곳에서 나오므로 그 성질은 그대로다.** 대신 셋을 얻는다 —
 * 페이지에서 파싱이 사라지고, SVG 의 31% 를 차지하던 원본 XML 이 빠지고,
 * 무엇보다 그래프가 **빌드 때 손에 들어와** 검사할 수 있게 된다.
 */

/** XML 속성값의 이스케이프를 푼다. 파일 안에서 한 겹 걸려 있다. */
const unescape = (s) =>
  s
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");

/**
 * 라벨을 한 줄짜리 글자로 편다.
 *
 * 라벨은 `html=1` 이라 속성값이 곧 HTML 소스다. 줄바꿈은 가운뎃점으로 잇는다 —
 * 힌트 한 줄에 그대로 들어가야 하므로.
 */
export function plainLabel(raw) {
  if (!raw) return "";
  return unescape(raw)
    .replace(/&nbsp;/g, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/\s*\n\s*/g, " · ")
    .replace(/[ \t]+/g, " ")
    .trim();
}

const attr = (tag, name) => {
  const m = tag.match(new RegExp(`\\s${name}="([^"]*)"`));
  return m ? m[1] : null;
};

/**
 * mxGraph XML 에서 노드·간선·포함 관계를 뽑는다.
 *
 * 여는 태그만 훑는다 — 속성값 안의 `>` 는 파일에서 `&gt;` 로 escape 돼 있으므로
 * 이 정규식이 태그 경계를 잘못 잡을 수 없다. 자식은 `mxGeometry` 뿐이라 안 본다.
 */
export function extractGraph(xml) {
  const labels = {};
  const parent = {};
  const containers = [];
  const edges = [];

  for (const [, tag] of xml.matchAll(/<mxCell\b([^>]*?)\/?>/g)) {
    const id = attr(tag, "id");
    if (!id || id === "0" || id === "1") continue;
    const style = attr(tag, "style") ?? "";
    const label = plainLabel(attr(tag, "value"));

    if (attr(tag, "edge") === "1") {
      const from = attr(tag, "source");
      const to = attr(tag, "target");
      // 한쪽이 허공에 뜬 선은 관계가 아니다. 그림에는 그려지지만 따라갈 수 없다.
      if (from && to) edges.push(label ? { id, from, to, label } : { id, from, to });
      continue;
    }
    // 글자만 있는 주석 셀은 고를 대상이 아니다.
    if (style.startsWith("text;")) continue;

    labels[id] = label;
    if (style.includes("container=1")) containers.push(id);
    const up = attr(tag, "parent");
    if (up && up !== "1" && up !== "0") parent[id] = up;
  }

  // 라벨도 간선도 없고 상자도 아닌 셀은 장식이다 — 로고, 구름, 상자 뒤에 깔린
  // 그림자 카드 같은 것. 고를 수 있게 두면 눌러도 아무것도 알려 주지 못한다.
  const wired = new Set(edges.flatMap((e) => [e.from, e.to]));
  const box = new Set(containers);
  for (const id of Object.keys(labels)) {
    if (labels[id] || box.has(id) || wired.has(id)) continue;
    delete labels[id];
    delete parent[id];
  }

  return { labels, edges, parent, containers };
}
