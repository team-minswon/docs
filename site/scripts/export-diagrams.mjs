/**
 * `site/diagrams/*.drawio` → `site/static/diagrams/*.svg`.
 *
 * 내보낸 SVG 는 두 가지를 갖고 있어야 뷰어가 동작한다.
 *   - `data-cell-id` — draw.io 가 셀마다 붙여 준다. 클릭·강조가 이걸로 붙는다.
 *   - `content` — `--embed-diagram` 이 넣는 원본 XML. 어느 노드가 어느 노드에
 *     연결됐는지는 SVG 만 봐서는 모르므로 여기서 읽는다.
 *
 * draw.io 데스크톱이 있어야 한다. CI 에는 없으므로 **결과 SVG 를 커밋한다**.
 *
 * 빌드가 이 스크립트를 부를 때는 `--optional` 을 붙인다 — draw.io 가 없으면 조용히
 * 물러나야 CI 가 안 깨진다. 사람이 직접 부를 때는 없는 게 곧 실패다.
 *
 * 한 장에 2초 가까이 걸린다(파일마다 Electron 을 띄운다). 그래서 `.svg` 가 `.drawio`
 * 보다 새것이면 건너뛴다 — 고친 것만 다시 뽑는다. 전부 다시 뽑으려면 `--force`.
 */
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { readdir, mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SITE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SRC = path.join(SITE, "diagrams");
const OUT = path.join(SITE, "static", "diagrams");

const CANDIDATES = [
  "/Applications/draw.io.app/Contents/MacOS/draw.io",
  "/usr/bin/drawio",
  "/usr/local/bin/drawio",
  "/snap/bin/drawio",
  "/mnt/c/Program Files/draw.io/draw.io.exe",
];

const args = process.argv.slice(2);
const force = args.includes("--force");
const optional = args.includes("--optional");
const only = args.find((a) => !a.startsWith("--"));

const cli = process.env.DRAWIO_CLI ?? CANDIDATES.find((p) => existsSync(p));
if (!cli) {
  const why =
    "draw.io 데스크톱을 찾지 못했다. 설치하거나 DRAWIO_CLI 로 경로를 넘겨라.\n" +
    "SVG 는 저장소에 커밋돼 있으므로, 다이어그램을 고치지 않는다면 이 단계는 건너뛰어도 된다.";
  if (optional) {
    console.log("다이어그램 내보내기를 건너뛴다 — draw.io 없음. 커밋된 SVG 를 쓴다.");
    process.exit(0);
  }
  console.error(why);
  process.exit(1);
}

/** `.svg` 가 `.drawio` 보다 새것이면 다시 뽑을 이유가 없다. */
async function fresh(src, dest) {
  const [a, b] = await Promise.all([stat(src), stat(dest).catch(() => null)]);
  return b != null && b.mtimeMs >= a.mtimeMs;
}

/**
 * 라벨 하나가 통째로 PNG 로 박혀 나온다 — 파일의 8할이 그 base64다.
 *
 * draw.io 는 라벨을 `<switch><foreignObject requiredFeatures=…>HTML</foreignObject>
 * <image href="data:image/png…"/></switch>` 로 낸다. `requiredFeatures` 는 SVG2 에서
 * 사라져 브라우저가 항상 거짓으로 보므로, 그대로 두면 브라우저는 **PNG 쪽**을 고른다.
 * 속성만 떼면 글자가 진짜 글자로 그려지고(선택·검색·확대에 강하다) PNG 는 필요 없어진다.
 *
 * 앞머리의 XML 선언과 DOCTYPE 도 같이 걷어낸다 — innerHTML 로 꽂을 것이라서.
 *
 * 그라디언트 id 의 무작위 토큰도 지운다. draw.io 는 내보낼 때마다 새로 뽑으므로, 그림이
 * 하나도 안 바뀌었는데 파일은 매번 달라진다 — 그러면 `git status` 가 거짓말을 하게 된다.
 * 파일당 토큰은 하나뿐이고 id 의 나머지가 색을 담고 있어, 떼어내도 id 는 여전히 서로 다르다.
 *
 * 임베드된 원본 XML 의 `dx`/`dy` 도 같은 이유로 뗀다 — 그건 draw.io 로 열었을 때의
 * **스크롤 위치**라, 그림이 하나도 안 바뀌어도 사람이 한 번 열었다 저장하면 값이 달라진다.
 */
function slim(svg) {
  const start = svg.indexOf("<svg");
  return svg
    .slice(start < 0 ? 0 : start)
    .replaceAll(
      ' requiredFeatures="http://www.w3.org/TR/SVG11/feature#Extensibility"',
      "",
    )
    .replace(/<image[^>]*xlink:href="data:image\/png[^"]*"[^>]*\/>/g, "")
    .replace(/drawio-svg-[A-Za-z0-9_-]{20}-/g, "drawio-svg-")
    .replace(/ dx=(&quot;|")-?\d+\1 dy=(&quot;|")-?\d+\2/g, "");
}

await mkdir(OUT, { recursive: true });

const files = (await readdir(SRC)).filter((f) => f.endsWith(".drawio")).sort();
if (only && !files.includes(`${only}.drawio`)) {
  throw new Error(`${only} 라는 다이어그램이 없다. 있는 것: ${files.map((f) => f.replace(/\.drawio$/, "")).join(", ")}`);
}
let done = 0;
let skipped = 0;
for (const file of files) {
  const id = file.replace(/\.drawio$/, "");
  if (only && id !== only) continue;
  const src = path.join(SRC, file);
  const dest = path.join(OUT, `${id}.svg`);
  if (!only && !force && (await fresh(src, dest))) {
    skipped += 1;
    continue;
  }
  // 임시 파일에 뽑아 검사까지 통과한 것만 자리에 놓는다. 곧바로 dest 에 쓰면
  // 검사에 걸려 throw 할 때 **깨진 파일이 새 mtime 으로 남아** fresh() 가 그 뒤로
  // 영원히 건너뛴다. 중간에 Ctrl-C 를 맞아도 같다.
  const tmp = `${dest}.tmp`;
  let raw;
  let svg;
  try {
    execFileSync(cli, ["-x", "-f", "svg", "-e", "-b", "12", "-o", tmp, src], {
      // 잘린 .drawio 를 물리면 Electron 이 렌더러를 못 띄우고 그대로 매달린다.
      stdio: ["ignore", "ignore", "inherit"],
      timeout: 60_000,
    });
    raw = await readFile(tmp, "utf8");
    if (!raw.includes("content=")) {
      throw new Error(`${id}: 원본 XML 이 SVG 에 안 들어갔다 (-e 실패)`);
    }
    svg = slim(raw);
    if (svg.includes("data:image/png") || svg.includes("requiredFeatures")) {
      throw new Error(`${id}: 라벨 PNG 를 못 걷었다 — draw.io 출력 형식이 바뀌었다`);
    }
    await writeFile(dest, svg);
  } finally {
    await rm(tmp, { force: true });
  }

  const cells = (svg.match(/data-cell-id="/g) ?? []).length;
  const kb = (n) => `${Math.round(n / 1024)}KB`;
  console.log(`  ${id}.svg — 셀 ${cells} · ${kb(raw.length)} → ${kb(svg.length)}`);
  done += 1;
}
const where = path.relative(process.cwd(), OUT);
console.log(
  skipped
    ? `SVG ${done}개를 ${where} 에 썼다. 안 바뀐 ${skipped}개는 건너뛰었다.`
    : `SVG ${done}개를 ${where} 에 썼다.`,
);
