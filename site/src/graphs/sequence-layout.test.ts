import { describe, expect, it } from 'vitest';
import { messageGeometry } from './sequence-layout';

describe('messageGeometry', () => {
  it('첫 참여자에서 네 번째 참여자로 가는 선을 실제 열 사이에 둔다', () => {
    expect(messageGeometry(0, 3, 6)).toEqual({ from: 0, to: 60, left: 0, width: 60, reverse: false, self: false });
  });

  it('역방향 메시지는 화살표 방향을 뒤집는다', () => {
    expect(messageGeometry(4, 1, 6)).toEqual({ from: 80, to: 20, left: 20, width: 60, reverse: true, self: false });
  });

  it('자기 호출은 짧은 루프로 표시한다', () => {
    expect(messageGeometry(2, 2, 5)).toEqual({ from: 50, to: 50, left: 50, width: 8, reverse: false, self: true });
  });
});

