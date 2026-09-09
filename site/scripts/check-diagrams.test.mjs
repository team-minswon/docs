import { describe, expect, it } from 'vitest';
import { validate } from './check-diagrams.mjs';

const doc = (content, path = 'architecture/x/README.md') => ({ path, content });
const codes = (files, available) => validate(files, new Set(available)).map((i) => i.code);

describe('문서가 부르는 그림과 실제 그림을 맞춘다', () => {
  it('부른 그림이 다 있고 남는 그림이 없으면 통과한다', () => {
    expect(codes([doc('<Diagram id="a" />\n<Diagram id="b" />')], ['a', 'b'])).toEqual([]);
  });

  it('없는 id 를 부르면 잡는다', () => {
    expect(codes([doc('<Diagram id="oops" />')], ['a'])).toContain('unknown-diagram');
  });

  it('아무도 안 쓰는 그림을 잡는다', () => {
    expect(codes([doc('<Diagram id="a" />')], ['a', 'b'])).toEqual(['orphan-diagram']);
  });

  it('같은 그림을 두 문서에서 쓰면 잡는다', () => {
    const files = [doc('<Diagram id="a" />', 'one.md'), doc('<Diagram id="a" />', 'two.md')];
    expect(codes(files, ['a'])).toEqual(['duplicate-diagram']);
  });

  it('id 가 첫 속성이 아니어도 읽는다', () => {
    // 못 읽던 시절에는 오타 id 가 통과하고, 멀쩡한 그림이 orphan 으로 오탐됐다.
    expect(codes([doc('<Diagram caption="현재 구성" id="a" />')], ['a'])).toEqual([]);
    expect(codes([doc('<Diagram caption="c" id="oops" />')], ['a']))
      .toEqual(['unknown-diagram', 'orphan-diagram']);
  });

  it('속성이 여러 줄에 걸쳐 있어도 읽는다', () => {
    expect(codes([doc('<Diagram\n  caption="c"\n  id="a"\n/>')], ['a'])).toEqual([]);
  });
});
