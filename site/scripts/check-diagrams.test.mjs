import { describe, expect, it } from 'vitest';
import { checkArtifact, validate } from './check-diagrams.mjs';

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

describe('그림 파일 안을 본다', () => {
  const svg = (...cells) =>
    `<svg viewBox="0 0 10 10">${cells.map((c) => `<g data-cell-id="${c}"></g>`).join('')}</svg>`;
  const graph = (labels, edges = []) => JSON.stringify({ labels, edges });
  const codes = (...args) => checkArtifact('x', ...args).map((i) => i.code);

  it('그래프의 셀이 그림에 다 있으면 통과한다', () => {
    expect(codes(svg('a', 'b', 'e1'), graph({ a: 'A', b: 'B' }, [{ id: 'e1', from: 'a', to: 'b' }]))).toEqual([]);
  });

  it('빈 SVG 를 잡는다', () => {
    // 파일 이름만 보던 시절에는 0바이트 파일도 통과했다.
    expect(codes('', graph({ a: 'A' }))).toEqual(['empty-svg']);
  });

  it('그래프가 없거나 깨졌으면 잡는다', () => {
    expect(codes(svg('a'), null)).toEqual(['missing-graph']);
    expect(codes(svg('a'), '{ 깨진')).toEqual(['missing-graph']);
  });

  it('그래프에는 있는데 그림에 없는 셀을 잡는다', () => {
    // 둘 중 하나가 낡은 것이다. 이러면 페이지에서 클릭이 에러 없이 죽는다.
    expect(codes(svg('a'), graph({ a: 'A', b: 'B' }))).toEqual(['graph-out-of-sync']);
    expect(codes(svg('a', 'b'), graph({ a: 'A', b: 'B' }, [{ id: 'e1', from: 'a', to: 'b' }])))
      .toEqual(['graph-out-of-sync']);
  });

  it('노드가 하나도 없는 그래프를 잡는다', () => {
    expect(codes(svg(), graph({}))).toEqual(['empty-graph']);
  });
});
