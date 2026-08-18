import { describe, expect, it } from 'vitest';
import { actorPosition, messageGeometry } from './sequence-layout';

describe('messageGeometry', () => {
  it('첫 참여자에서 네 번째 참여자로 가는 선을 실제 열 사이에 둔다', () => {
    expect(messageGeometry(0, 3, 6)).toEqual({ from: 8.33, to: 58.33, left: 8.33, width: 50, reverse: false, self: false });
  });

  it('역방향 메시지는 화살표 방향을 뒤집는다', () => {
    expect(messageGeometry(4, 1, 6)).toEqual({ from: 75, to: 25, left: 25, width: 50, reverse: true, self: false });
  });

  it('자기 호출은 짧은 루프로 표시한다', () => {
    expect(messageGeometry(2, 2, 5)).toEqual({ from: 50, to: 50, left: 50, width: 8, reverse: false, self: true });
  });

  it('참여자 중심을 동일한 열 좌표계로 계산한다', () => {
    expect([0, 1, 2, 3].map((index) => actorPosition(index, 4))).toEqual([12.5, 37.5, 62.5, 87.5]);
  });
});
