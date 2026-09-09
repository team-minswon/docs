/**
 * 문서 사이의 링크가 실제로 도착하는지 검사한다.
 *
 * 절 번호를 재배열하면 앵커가 조용히 죽는다. 사이트는 404 를 내지 않고 페이지 맨 위로
 * 보내므로 **눈으로는 안 잡힌다.** CI 에 걸지 않는다 — 문서를 고친 사람이 돌리면 된다.
 */
import { readdir, readFile } from 'node:fs/promises';
import { existsSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const REPO = path.dirname(SITE);

const SKIP_DIRS = new Set(['site', 'node_modules']);

/** 날짜별 기록은 고치지 않는다. 고칠 수 없는 경고는 실제 문제까지 함께 묻기 때문이다. */
const FROZEN = /^\d{4}-\d{2}-\d{2}\.md$/;

/**
 * github-slugger 와 같은 규칙. **순서가 전부다** — 지우고 나서 공백을 하이픈으로 바꾼다.
 * 그래서 `A — B` 의 공백 둘이 각각 살아남아 `a--b` 가 된다. 하이픈을 합치면 안 된다.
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

// 하이픈을 합치도록 "정리"하면 전부 거짓 통과한다. 그래서 여기서 잠근다.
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
    } else if (e.name.endsWith('.md') && !FROZEN.test(e.name)) {
      out.push(p);
    }
  }
  return out;
}

/**
 * 코드 펜스 밖의 줄만 돌려준다. 펜스 안의 `# 주석`·링크는 문서가 아니다.
 *
 * 펜스를 만날 때마다 뒤집기만 하면 **패리티가 한 번 어긋나는 순간 그 파일의 나머지
 * 링크가 통째로 침묵한다.** 백틱으로 시작하는 인라인 코드(`` ```mermaid``` 은 … ``)
 * 하나면 그렇게 된다. CommonMark 대로 연 펜스의 표시를 기억하고 같은 문자로 그만큼
 * 이상 길게 닫힐 때만 닫는다.
 */
export function* codeFreeLines(text) {
  let fence = null;
  let i = 0;
  for (const raw of text.split('\n')) {
    i += 1;
    const m = raw.match(/^\s*(`{3,}|~{3,})(.*)$/);
    if (m) {
      const mark = { char: m[1][0], len: m[1].length };
      if (!fence) {
        // 여는 펜스의 언어 표시에는 백틱이 못 들어간다. 들어 있으면 인라인 코드다.
        if (!(mark.char === '`' && m[2].includes('`'))) {
          fence = mark;
          continue;
        }
      } else if (mark.char === fence.char && mark.len >= fence.len && !m[2].trim()) {
        fence = null;
        continue;
      }
    }
    if (!fence) yield [i, raw];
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
export function* linksOf(text) {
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

// realpath 로 비교한다. 이 가드가 없으면 import 만 해도 전수 스캔이 돌아 테스트할 수 없다.
if (realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
