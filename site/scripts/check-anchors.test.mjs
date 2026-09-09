import { describe, expect, it } from 'vitest';
import { codeFreeLines, linksOf } from './check-anchors.mjs';

const hrefs = (text) => [...linksOf(text)].map((l) => l.href);
const lines = (text) => [...codeFreeLines(text)].map(([, raw]) => raw);

describe('코드 펜스 밖만 문서로 읽는다', () => {
  it('펜스 안의 링크는 세지 않는다', () => {
    expect(hrefs('[a](./a.md)\n```\n[b](./b.md)\n```\n[c](./c.md)')).toEqual(['./a.md', './c.md']);
  });

  it('백틱으로 시작하는 인라인 코드가 펜스를 열지 않는다', () => {
    // 뒤집기만 하던 시절에는 이 한 줄이 파일의 나머지 링크를 통째로 삼켰다.
    const text = ['```mermaid``` 은 언어 표시다', '[a](./a.md)', '[b](./b.md)'].join('\n');
    expect(hrefs(text)).toEqual(['./a.md', './b.md']);
  });

  it('연 것보다 짧은 펜스로는 닫히지 않는다', () => {
    const text = ['````', '```', '[in](./in.md)', '````', '[out](./out.md)'].join('\n');
    expect(hrefs(text)).toEqual(['./out.md']);
  });

  it('닫는 펜스 뒤에 글자가 붙으면 닫힌 것으로 치지 않는다', () => {
    expect(lines('```js\ncode\n```도 있다\n```\n뒤')).toEqual(['뒤']);
  });

  it('이미지와 바깥 링크는 버린다', () => {
    expect(hrefs('![i](./x.png)\n[h](https://example.com)\n[a](./a.md#절)')).toEqual(['./a.md#절']);
  });
});
