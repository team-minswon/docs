/**
 * 배치 명세(`scripts/diagram/*.mjs`) → `diagrams/*.drawio`.
 *
 * .drawio 는 여기서 만들지만 **원본 자격은 .drawio 에 있다** — draw.io 로 열어 손으로
 * 고쳐도 된다. 선을 사람 손으로 정리하는 건 오히려 이쪽이 편하다.
 *
 * 그래서 손댄 파일은 덮어쓰지 않는다. draw.io 로 한 번 저장하면 `host` 가 바뀌므로,
 * 그걸 보고 건너뛴다. 명세 쪽을 다시 원본으로 삼겠다면 `--force` 로 밀어낸다.
 *
 * 저장소 루트가 아니라 `site/` 안에 둔다 — 루트는 문서(architecture·flows·adr)의
 * 자리고, .drawio 는 사이트가 그림을 뽑는 재료다. 명세·스크립트와 같은 지붕 아래 있어야
 * 파이프라인이 한 덩어리로 움직인다.
 */
import { readdir, readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { toDrawio } from "./diagram/kit.mjs";

const SITE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SPEC_DIR = path.join(SITE, "scripts", "diagram");
const OUT = path.join(SITE, "diagrams");

const args = process.argv.slice(2);
const force = args.includes("--force");
const only = args.find((a) => !a.startsWith("--"));

/** 우리가 쓴 파일의 표식. draw.io 데스크톱은 저장할 때 이걸 자기 것으로 바꾼다. */
const MINE = '<mxfile host="heymoa-docs"';

await mkdir(OUT, { recursive: true });
const files = (await readdir(SPEC_DIR))
  .filter((f) => f.endsWith(".mjs") && f !== "kit.mjs")
  .sort();

let made = 0;
let skipped = 0;
let matched = false;
for (const file of files) {
  // 경로를 그대로 넘기면 Node 가 URL 로 읽어서 `#`·`?` 가 든 폴더에서 죽는다.
  const spec = (await import(pathToFileURL(path.join(SPEC_DIR, file)).href)).default;
  // 이 폴더에는 다이어그램 명세와 그것을 만드는 kit 만 둔다. 다른 걸 두면
  // 여기서 명세로 읽혀 알아보기 어려운 곳에서 터진다.
  if (!spec?.id) throw new Error(`${file}: 다이어그램 명세가 아니다 (default export 에 id 가 없다)`);
  if (only && spec.id !== only) continue;
  matched = true;
  const dest = path.join(OUT, `${spec.id}.drawio`);
  const prev = await readFile(dest, "utf8").catch(() => "");
  if (prev && !prev.startsWith(MINE) && !force) {
    console.log(`  ${spec.id}.drawio — draw.io 로 고친 흔적이 있어 건너뛴다`);
    skipped += 1;
    continue;
  }
  await writeFile(dest, toDrawio(spec));
  const n = spec.nodes.length;
  const e = spec.edges?.length ?? 0;
  console.log(`  ${spec.id}.drawio — 노드 ${n} · 간선 ${e}`);
  made += 1;
}
if (only && !matched) {
  throw new Error(`${only} 라는 명세가 없다.`);
}
console.log(`다이어그램 ${made}개를 ${path.relative(process.cwd(), OUT)} 에 썼다.`);
if (skipped) {
  console.log(`손으로 고친 ${skipped}개는 그대로 뒀다. 명세로 되돌리려면 --force.`);
}
