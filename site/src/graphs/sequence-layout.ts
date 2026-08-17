export function messageGeometry(sourceIndex: number, targetIndex: number, actorCount: number) {
  const denominator = Math.max(1, actorCount - 1);
  const from = Math.round((sourceIndex / denominator) * 10000) / 100;
  const to = Math.round((targetIndex / denominator) * 10000) / 100;
  const self = sourceIndex === targetIndex;
  return {
    from,
    to,
    left: Math.min(from, to),
    width: self ? 8 : Math.abs(to - from),
    reverse: targetIndex < sourceIndex,
    self,
  };
}

