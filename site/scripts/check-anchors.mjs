/**
 * 문서 사이의 링크가 실제로 도착하는지 검사한다.
 *
 * 절 번호를 재배열하면 앵커가 조용히 죽는다. 사이트는 404 를 내지 않고
 * 그냥 페이지 맨 위로 보내므로 **눈으로는 절대 안 잡힌다.** 그래서 기계가 본다.
 *
 * - 대상: 저장소의 모든 `.md` (`site/` 는 sync-content.mjs 가 만드는 생성물이라 제외)
 * - 검사 둘: ① 상대 경로 대상 파일이 있나 ② 앵커가 가리키는 제목이 그 문서에 있나
 * - 앵커 규칙은 Docusaurus 가 쓰는 github-slugger 를 그대로 흉내낸다.
 *   **em dash(`—`) 는 지워지고 앞뒤 공백이 각각 `-` 가 되어 하이픈이 둘이 된다.**
 *   `## 8. 비용 — 추정` → `#8-비용--추정`. 이 규칙 하나 때문에 손으로 앵커를 짜면 틀린다.
 *
 * CI 에 걸지 않는다. 문서를 고친 사람이 `npm run check-anchors` 로 돌리면 충분하다.
 */
import { readdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const REPO = path.dirname(SITE);

/** 생성물·의존성은 보지 않는다. 원본만 본다. 숨김 폴더(`.git` 등)는 아래 walk 이 통째로 건넌다. */
const SKIP_DIRS = new Set(['site', 'node_modules']);

/**
 * github-slugger 와 같은 규칙으로 제목을 앵커로 바꾼다.
 *
 * 순서가 전부다 — 지우고 나서 공백을 하이픈으로 바꾼다.
 * 그래서 `A — B` 의 공백 둘이 각각 살아남아 `a--b` 가 된다. 하이픈을 합치지 않는다.
 */
export function slug(heading) {
  return heading
    .replace(/`([^`]*)`/g, '$1') // 코드 스팬
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1') // 링크·이미지는 라벨만 남는다
    .replace(/\*\*|__|\*|~~/g, '') // 굵게·기울임·취소선
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{Nd}\s_-]/gu, '') // 글자·숫자·공백·`_`·`-` 만 남긴다
    .replace(/\s/g, '-');
}

// slug 규칙이 이 스크립트의 전부다. 특히 아래 둘째 줄 — 하이픈을 합치도록 "정리"하면 전부 거짓 통과한다.
for (const [heading, want] of [
  ['## 16. 비용 — 추정', '16-비용--추정'],
  ['## 8. 오디오 경로 — 릴레이에서 S3, S3 에서 pyannote', '8-오디오-경로--릴레이에서-s3-s3-에서-pyannote'],
  ['## 3. `voice_prints` — 스키마부터 다르다', '3-voice_prints--스키마부터-다르다'],
]) {
  if (slug(heading.replace(/^#+\s+/, '')) !== want) throw new Error(`slug 규칙이 깨졌다: ${heading}`);
}

async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (SKIP_DIRS.has(e.name)) continue;
      out.push(...(await walk(p)));
    } else if (e.name.endsWith('.md')) {
      out.push(p);
    }
  }
  return out;
}

/** 코드 펜스 밖의 줄만 돌려준다. 펜스 안의 `# 주석`·링크는 문서가 아니다. */
function* codeFreeLines(text) {
  let inFence = false;
  let i = 0;
  for (const raw of text.split('\n')) {
    i += 1;
    if (/^\s*(```|~~~)/.test(raw)) {
      inFence = !inFence;
      continue;
    }
    if (!inFence) yield [i, raw];
  }
}

/** 문서가 실제로 갖는 앵커 집합. 같은 제목이 둘이면 뒤엣것에 `-1`, `-2` 가 붙는다. */
const anchorCache = new Map();
async function anchorsOf(file) {
  if (anchorCache.has(file)) return anchorCache.get(file);
  const set = new Set();
  const seen = new Map();
  if (existsSync(file)) {
    for (const [, line] of codeFreeLines(await readFile(file, 'utf8'))) {
      const m = line.match(/^(#{1,6})\s+(.+?)\s*$/);
      if (!m) continue;
      const base = slug(m[2]);
      const n = seen.get(base) ?? 0;
      seen.set(base, n + 1);
      set.add(n ? `${base}-${n}` : base);
    }
  }
  anchorCache.set(file, set);
  return set;
}

/** `[라벨](대상 "제목")` 에서 대상만. 이미지(`![]`)와 바깥 링크는 버린다. */
function* linksOf(text) {
  for (const [line, raw] of codeFreeLines(text)) {
    for (const m of raw.matchAll(/(!?)\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
      if (m[1] === '!') continue;
      const href = m[2];
      if (/^(https?:|mailto:|#\/|\/)/.test(href)) continue;
      yield { line, link: m[0], href };
    }
  }
}

async function main() {
  const broken = [];
  const files = await walk(REPO);

  for (const file of files) {
    const text = await readFile(file, 'utf8');
    for (const { line, link, href } of linksOf(text)) {
      const [rel, anchor] = href.split('#');
      const target = rel ? path.resolve(path.dirname(file), rel) : file;
      const where = `${path.relative(REPO, file)}:${line}`;

      if (rel && !existsSync(target)) {
        broken.push(`${where}  ${link}  → 파일이 없다`);
        continue;
      }
      if (!anchor || !target.endsWith('.md')) continue;

      const anchors = await anchorsOf(target);
      if (!anchors.has(decodeURIComponent(anchor))) {
        broken.push(`${where}  ${link}  → 그 제목이 없다`);
      }
    }
  }

  for (const b of broken) console.log(b);
  console.log(
    broken.length
      ? `\n깨진 링크 ${broken.length}개 · 문서 ${files.length}개`
      : `문서 ${files.length}개 · 깨진 링크 없다`,
  );
  if (broken.length) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
