import { describe, expect, it } from 'vitest';
import { extractGraph, plainLabel } from './graph.mjs';

const wrap = (cells) =>
  `<mxfile><diagram><mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/>${cells}</root></mxGraphModel></diagram></mxfile>`;

describe('라벨을 한 줄 글자로 편다', () => {
  it('줄바꿈 태그를 가운뎃점으로 잇는다', () => {
    expect(plainLabel('RDS PostgreSQL&lt;br&gt;&lt;font&gt;primary&lt;/font&gt;')).toBe(
      'RDS PostgreSQL · primary',
    );
  });

  it('문자 참조를 되돌린다', () => {
    expect(plainLabel('a&amp;amp;b')).toBe('a&b');
    expect(plainLabel('&#54924;&#51032;')).toBe('회의');
  });

  it('라벨이 없으면 빈 글자다', () => {
    expect(plainLabel(null)).toBe('');
  });
});

describe('.drawio 에서 그래프를 뽑는다', () => {
  it('노드·간선·포함 관계를 읽는다', () => {
    const g = extractGraph(
      wrap(
        '<mxCell id="vpc" value="VPC" style="container=1;" vertex="1" parent="1"/>' +
          '<mxCell id="a" value="API" vertex="1" parent="vpc"/>' +
          '<mxCell id="b" value="DB" vertex="1" parent="vpc"/>' +
          '<mxCell id="e1" value="TCP" edge="1" parent="1" source="a" target="b"/>',
      ),
    );
    expect(g.labels).toEqual({ vpc: 'VPC', a: 'API', b: 'DB' });
    expect(g.edges).toEqual([{ id: 'e1', from: 'a', to: 'b', label: 'TCP' }]);
    expect(g.parent).toEqual({ a: 'vpc', b: 'vpc' });
    expect(g.containers).toEqual(['vpc']);
  });

  it('라벨도 간선도 없는 장식 셀은 뺀다', () => {
    // 로고·구름·상자 뒤에 깔린 그림자 카드 같은 것. 고를 수 있게 두면
    // 눌러도 아무것도 알려 주지 못한다.
    const g = extractGraph(
      wrap(
        '<mxCell id="logo" style="shape=mxgraph.weblogos.github;" vertex="1" parent="1"/>' +
          '<mxCell id="a" value="API" vertex="1" parent="1"/>',
      ),
    );
    expect(Object.keys(g.labels)).toEqual(['a']);
  });

  it('라벨이 없어도 선이 붙어 있으면 남긴다', () => {
    const g = extractGraph(
      wrap(
        '<mxCell id="icon" style="shape=cloud;" vertex="1" parent="1"/>' +
          '<mxCell id="a" value="API" vertex="1" parent="1"/>' +
          '<mxCell id="e1" edge="1" parent="1" source="icon" target="a"/>',
      ),
    );
    expect(Object.keys(g.labels).sort()).toEqual(['a', 'icon']);
  });

  it('글자만 있는 주석 셀은 고를 대상이 아니다', () => {
    const g = extractGraph(wrap('<mxCell id="n" value="메모" style="text;html=1;" vertex="1" parent="1"/>'));
    expect(g.labels).toEqual({});
  });

  it('한쪽이 허공에 뜬 선은 관계가 아니다', () => {
    // 그림에는 그려지지만 따라갈 수 없다. 넣어 두면 뷰어가 없는 노드를 강조하려 한다.
    const g = extractGraph(
      wrap('<mxCell id="a" value="A" vertex="1" parent="1"/><mxCell id="e" edge="1" parent="1" source="a"/>'),
    );
    expect(g.edges).toEqual([]);
  });

  it('뿌리 셀 0·1 은 노드가 아니다', () => {
    expect(extractGraph(wrap('')).labels).toEqual({});
  });
});
